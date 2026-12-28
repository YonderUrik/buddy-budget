import { createHash, randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

vi.hoisted(() => {
  Object.assign(process.env, {
    MCP_ENABLED: "true",
    APP_URL: "http://localhost:3000",
    BETTER_AUTH_URL: "http://localhost:3000",
    AUTH_PASSWORD: "true",
    ALLOW_SIGNUPS: "true",
    SELF_HOSTED: "true",
    SELFHOST_LOCAL: "",
  });
});

import { GET as discovery } from "@/app/.well-known/[...path]/route";
import { DELETE as disconnect, GET as connectedApps } from "@/app/api/user/connected-apps/route";
import { GET as oauthLogin } from "@/app/oauth/login/route";
import { auth } from "@/lib/auth";
import { client, db } from "@/lib/db/client";
import { accounts } from "@/lib/db/schema/accounts";
import { authUser } from "@/lib/db/schema/auth";
import { categories } from "@/lib/db/schema/categories";
import { oauthClient, oauthClientResource, oauthResource } from "@/lib/db/schema/oauth";
import { transactions } from "@/lib/db/schema/transactions";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";

const ORIGIN = "http://localhost:3000";
const RESOURCE = `${ORIGIN}/api/mcp`;
const REDIRECT = "https://claude.ai/api/mcp/auth_callback";
const run = crypto.randomUUID();
const clientId = `test-mcp-${run}`;
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

const createdUsers: string[] = [];

/** Signs a new user up (cookie of the session) with an account of the given balance. */
async function newUser(balance: string) {
  const email = `mcp-${crypto.randomUUID()}@example.com`;
  const response = await auth.handler(
    new Request(`${ORIGIN}/api/auth/sign-up/email`, { method: "POST", headers: { "Content-Type": "application/json", Origin: ORIGIN }, body: JSON.stringify({ email, name: "Test", password: randomBytes(12).toString("hex") }) }),
  );
  expect(response.status).toBe(200);
  const cookie = response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const [user] = await db.update(authUser).set({ onboardingCompleted: true }).where(eq(authUser.email, email)).returning();
  createdUsers.push(user.id);
  const [account] = await db.insert(accounts).values({ userId: user.id, name: "Conto", type: "Conto corrente", balance }).returning();
  return { id: user.id, cookie, accountId: account.id };
}

function authorizeUrl(challenge: string, overrides: Record<string, string> = {}) {
  return `${ORIGIN}/api/auth/oauth2/authorize?${new URLSearchParams({
    response_type: "code", client_id: clientId, redirect_uri: REDIRECT, scope: "finance:read offline_access", state: "state-123",
    code_challenge: challenge, code_challenge_method: "S256", resource: RESOURCE, ...overrides,
  })}`;
}

const token = (body: Record<string, string>) =>
  auth.handler(new Request(`${ORIGIN}/api/auth/oauth2/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: clientId, ...body }) }));

/** The whole trip of an application: authorize, consent, code, tokens. */
async function connect(cookie: string) {
  const verifier = randomBytes(32).toString("base64url");
  const started = await auth.handler(new Request(authorizeUrl(createHash("sha256").update(verifier).digest("base64url")), { headers: { cookie } }));
  const consentPage = new URL(started.headers.get("location")!, ORIGIN);
  expect(consentPage.pathname).toBe("/oauth/consent");
  const answer = await auth.handler(
    new Request(`${ORIGIN}/api/auth/oauth2/consent`, { method: "POST", headers: { "Content-Type": "application/json", Origin: ORIGIN, cookie }, body: JSON.stringify({ accept: true, oauth_query: consentPage.search.slice(1) }) }),
  );
  const back = new URL(((await answer.json()) as { url: string }).url);
  expect(back.origin + back.pathname).toBe(REDIRECT);
  expect(back.searchParams.get("state")).toBe("state-123");
  const response = await token({ grant_type: "authorization_code", code: back.searchParams.get("code")!, redirect_uri: REDIRECT, code_verifier: verifier, resource: RESOURCE });
  expect(response.status).toBe(200);
  return (await response.json()) as { access_token: string; refresh_token: string };
}

const rpc = (accessToken: string | null, method: string, params: object = {}) =>
  POST(new Request(RESOURCE, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  }));

/** JSON-RPC result from a JSON or a single-event SSE response. */
async function result(response: Response) {
  const text = await response.text();
  const data = text.split("\n").find((line) => line.startsWith("data: "));
  return JSON.parse(data ? data.slice(6) : text).result;
}

async function call(accessToken: string, name: string, args: object = {}) {
  const response = await rpc(accessToken, "tools/call", { name, arguments: args });
  expect(response.status).toBe(200);
  return result(response);
}

describe("MCP endpoint", () => {
  beforeAll(async () => {
    await auth.$context;
    await db.insert(oauthResource).values({ id: `res-${run}`, identifier: RESOURCE, name: "BuddyBudget" }).onConflictDoNothing();
    await db.insert(oauthClient).values({ id: clientId, clientId, name: "Claude", redirectUris: [REDIRECT], tokenEndpointAuthMethod: "none", grantTypes: ["authorization_code", "refresh_token"], responseTypes: ["code"], scopes: ["finance:read", "offline_access"], createdAt: now, updatedAt: now });
    await db.insert(oauthClientResource).values({ id: clientId, clientId, resourceId: RESOURCE, createdAt: now });
  });

  afterAll(async () => {
    for (const id of createdUsers) await db.delete(authUser).where(eq(authUser.id, id));
    await db.delete(oauthClient).where(eq(oauthClient.clientId, clientId));
    await client.end();
  });

  it("tells applications where to sign in", async () => {
    const refused = await rpc(null, "tools/list");
    expect(refused.status).toBe(401);
    const metadataUrl = /resource_metadata="([^"]+)"/.exec(refused.headers.get("WWW-Authenticate") ?? "")?.[1];
    expect(metadataUrl).toBe(`${ORIGIN}/.well-known/oauth-protected-resource/api/mcp`);

    const resource = await (await discovery(new Request(metadataUrl!))).json();
    expect(resource).toMatchObject({ resource: RESOURCE, authorization_servers: [`${ORIGIN}/api/auth`], scopes_supported: ["finance:read"] });

    const server = await (await discovery(new Request(`${ORIGIN}/.well-known/oauth-authorization-server/api/auth`))).json();
    expect(server).toMatchObject({ issuer: `${ORIGIN}/api/auth`, code_challenge_methods_supported: ["S256"], client_id_metadata_document_supported: true });
    expect(server.token_endpoint_auth_methods_supported).toContain("none");
    expect((await discovery(new Request(`${ORIGIN}/.well-known/other`))).status).toBe(404);
  });

  it("brings a signed-out user back to the same request after the login page", async () => {
    const started = await auth.handler(new Request(authorizeUrl("a".repeat(43))));
    const toLogin = await oauthLogin(new Request(new URL(started.headers.get("location")!, ORIGIN)));
    const login = new URL(toLogin.headers.get("location")!, ORIGIN);
    expect(login.pathname).toBe("/login");
    const again = new URL(login.searchParams.get("redirect")!, ORIGIN);
    expect(again.toString()).toBe(new URL(authorizeUrl("a".repeat(43))).toString());

    const { cookie } = await newUser("1.00");
    const resumed = await auth.handler(new Request(again, { headers: { cookie } }));
    expect(new URL(resumed.headers.get("location")!, ORIGIN).pathname).toBe("/oauth/consent");
  });

  it("does not send the user to an address the application did not declare", async () => {
    const { cookie } = await newUser("1.00");
    const response = await auth.handler(new Request(authorizeUrl("a".repeat(43), { redirect_uri: "https://evil.example/cb" }), { headers: { cookie } }));
    expect(response.headers.get("location") ?? "").not.toContain("https://evil.example");
  });

  it("reads each user's own figures and keeps savings out of spending", async () => {
    const mine = await newUser("1500.00");
    const other = await newUser("77.00");
    const rows = await db.select().from(categories).where(eq(categories.userId, mine.id));
    const spend = { userId: mine.id, accountId: mine.accountId, date: today, source: "manuale" as const };
    await db.insert(transactions).values([
      { ...spend, categoryId: rows.find((row) => row.defaultKey === "spesa")!.id, description: "Coop", amount: "-102.00" },
      { ...spend, categoryId: rows.find((row) => row.defaultKey === "investimenti")!.id, description: "Broker", amount: "-4300.00" },
    ]);
    const tokens = await connect(mine.cookie);

    const listed = await result(await rpc(tokens.access_token, "tools/list"));
    expect(listed.tools.map((tool: { name: string }) => tool.name).sort()).toEqual(["get_budget", "get_investments", "get_month_spending", "get_overview", "list_accounts"]);
    expect(listed.tools.every((tool: { annotations: { readOnlyHint: boolean } }) => tool.annotations.readOnlyHint)).toBe(true);

    for (const name of ["get_overview", "get_budget", "get_investments"]) expect((await call(tokens.access_token, name)).isError, name).not.toBe(true);
    expect(JSON.parse((await call(tokens.access_token, "get_month_spending")).content[0].text)).toMatchObject({ spent: 102, setAside: 4300, totalOutflow: 4402 });
    expect((await call(tokens.access_token, "get_month_spending", { month: "2999-01" })).isError).toBe(true);
    expect(JSON.parse((await call(tokens.access_token, "list_accounts")).content[0].text).accounts).toMatchObject([{ balance: 1500 }]);

    const others = await connect(other.cookie);
    expect(JSON.parse((await call(others.access_token, "list_accounts")).content[0].text).accounts).toMatchObject([{ balance: 77 }]);
  });

  it("cuts access as soon as the user disconnects the application", async () => {
    const { cookie } = await newUser("1.00");
    const first = await connect(cookie);
    const refreshed = await token({ grant_type: "refresh_token", refresh_token: first.refresh_token, resource: RESOURCE });
    expect(refreshed.status).toBe(200);
    const tokens = (await refreshed.json()) as { access_token: string; refresh_token: string };
    expect((await rpc(tokens.access_token, "tools/list")).status).toBe(200);

    const listed = await connectedApps(new NextRequest(`${ORIGIN}/api/user/connected-apps`, { headers: { cookie } }));
    expect(await listed.json()).toMatchObject([{ clientId, name: "Claude" }]);
    const removed = await disconnect(new NextRequest(`${ORIGIN}/api/user/connected-apps?clientId=${clientId}`, { method: "DELETE", headers: { cookie } }));
    expect(removed.status).toBe(204);

    expect((await rpc(tokens.access_token, "tools/list")).status).toBe(401);
    expect((await token({ grant_type: "refresh_token", refresh_token: tokens.refresh_token, resource: RESOURCE })).status).toBe(400);
  });

  it("refuses deactivated accounts, session tokens and a disabled endpoint", async () => {
    const user = await newUser("1.00");
    const tokens = await connect(user.cookie);
    await db.update(authUser).set({ deletionScheduledAt: new Date() }).where(eq(authUser.id, user.id));
    expect((await rpc(tokens.access_token, "tools/list")).status).toBe(403);

    const session = decodeURIComponent(/session_token=([^;]+)/.exec(user.cookie)![1]);
    expect((await rpc(session, "tools/list")).status).toBe(401);

    vi.stubEnv("MCP_ENABLED", "false");
    expect((await GET(new Request(RESOURCE))).status).toBe(404);
    vi.unstubAllEnvs();
  });

  it("does not let an access token into the rest of the app", async () => {
    const { cookie } = await newUser("1.00");
    const { access_token } = await connect(cookie);
    expect(await auth.api.getSession({ headers: new Headers({ Authorization: `Bearer ${access_token}` }) })).toBeNull();
  });
});
