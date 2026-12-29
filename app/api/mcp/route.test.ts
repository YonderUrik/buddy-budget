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
import { oauthClient, oauthClientResource, oauthConsent, oauthResource } from "@/lib/db/schema/oauth";
import { instruments } from "@/lib/db/schema/investments";
import { transactions } from "@/lib/db/schema/transactions";
import { NextRequest } from "next/server";
import { POST as resetData } from "@/app/api/user/reset/route";
import { runAsMcpUser } from "@/lib/mcp/acting-user";
import { GET, POST } from "./route";
import { APP_TOOLS } from "./tools";

const ORIGIN = "http://localhost:3000";
const RESOURCE = `${ORIGIN}/api/mcp`;
const REDIRECT = "https://claude.ai/api/mcp/auth_callback";
const FULL_SCOPE = "finance:read finance:write offline_access";
const READ_ONLY_SCOPE = "finance:read offline_access";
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
    response_type: "code", client_id: clientId, redirect_uri: REDIRECT, scope: FULL_SCOPE, state: "state-123",
    code_challenge: challenge, code_challenge_method: "S256", resource: RESOURCE, ...overrides,
  })}`;
}

const token = (body: Record<string, string>) =>
  auth.handler(new Request(`${ORIGIN}/api/auth/oauth2/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: clientId, ...body }) }));

/** The whole trip of an application: authorize, consent (`allowed` narrows what it asked for), code, tokens. */
async function connect(cookie: string, allowed?: string) {
  const verifier = randomBytes(32).toString("base64url");
  const started = await auth.handler(new Request(authorizeUrl(createHash("sha256").update(verifier).digest("base64url")), { headers: { cookie } }));
  const consentPage = new URL(started.headers.get("location")!, ORIGIN);
  expect(consentPage.pathname).toBe("/oauth/consent");
  const answer = await auth.handler(
    new Request(`${ORIGIN}/api/auth/oauth2/consent`, { method: "POST", headers: { "Content-Type": "application/json", Origin: ORIGIN, cookie }, body: JSON.stringify({ accept: true, ...(allowed ? { scope: allowed } : {}), oauth_query: consentPage.search.slice(1) }) }),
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

/** Calls a tool that must succeed and returns its data. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function done(accessToken: string, name: string, args: object = {}): Promise<any> {
  const answer = await call(accessToken, name, args);
  expect(answer.isError, `${name}: ${answer.content[0].text}`).not.toBe(true);
  return JSON.parse(answer.content[0].text);
}

/** Calls a tool that must be refused and returns the reason. */
async function refused(accessToken: string, name: string, args: object = {}): Promise<string> {
  const answer = await call(accessToken, name, args);
  expect(answer.isError, name).toBe(true);
  return answer.content[0].text;
}

describe("MCP endpoint", () => {
  beforeAll(async () => {
    await auth.$context;
    await db.insert(oauthResource).values({ id: `res-${run}`, identifier: RESOURCE, name: "BuddyBudget" }).onConflictDoNothing();
    await db.insert(oauthClient).values({ id: clientId, clientId, name: "Claude", redirectUris: [REDIRECT], tokenEndpointAuthMethod: "none", grantTypes: ["authorization_code", "refresh_token"], responseTypes: ["code"], scopes: FULL_SCOPE.split(" "), createdAt: now, updatedAt: now });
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
    expect(refused.headers.get("WWW-Authenticate")).toContain('scope="finance:read finance:write"');
    const metadataUrl = /resource_metadata="([^"]+)"/.exec(refused.headers.get("WWW-Authenticate") ?? "")?.[1];
    expect(metadataUrl).toBe(`${ORIGIN}/.well-known/oauth-protected-resource/api/mcp`);

    const resource = await (await discovery(new Request(metadataUrl!))).json();
    expect(resource).toMatchObject({ resource: RESOURCE, authorization_servers: [`${ORIGIN}/api/auth`], scopes_supported: ["finance:read", "finance:write"] });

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
    const tokens = await connect(mine.cookie, READ_ONLY_SCOPE);

    const listed = await result(await rpc(tokens.access_token, "tools/list"));
    expect(listed.tools.map((tool: { name: string }) => tool.name)).toEqual(expect.arrayContaining(["get_budget", "get_investments", "get_month_spending", "get_overview", "list_accounts", "list_transactions"]));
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
    expect(await listed.json()).toMatchObject([{ clientId, name: "Claude", canWrite: true }]);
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

  it("changes nothing without the write permission, in the consent and in the token", async () => {
    const user = await newUser("10.00");
    const { access_token } = await connect(user.cookie, READ_ONLY_SCOPE);
    const names = (await result(await rpc(access_token, "tools/list"))).tools.map((tool: { name: string }) => tool.name);
    for (const tool of APP_TOOLS) expect(names.includes(tool.name), tool.name).toBe(tool.access === "read");
    const attempt = async () => {
      const response = await rpc(access_token, "tools/call", { name: "update_account", arguments: { id: user.accountId, balance: 999 } });
      expect(await response.text()).toMatch(/not found/i);
    };
    await attempt();
    // A consent widened later does not widen a token issued before.
    await db.update(oauthConsent).set({ scopes: FULL_SCOPE.split(" ") }).where(eq(oauthConsent.userId, user.id));
    await attempt();
    // And a consent narrowed later narrows a token issued before. (Narrow first: a consent that covers the request is not asked again.)
    await db.update(oauthConsent).set({ scopes: READ_ONLY_SCOPE.split(" ") }).where(eq(oauthConsent.userId, user.id));
    const wide = await connect(user.cookie);
    await db.update(oauthConsent).set({ scopes: READ_ONLY_SCOPE.split(" ") }).where(eq(oauthConsent.userId, user.id));
    expect(await (await rpc(wide.access_token, "tools/call", { name: "update_account", arguments: { id: user.accountId, balance: 999 } })).text()).toMatch(/not found/i);
    const [account] = await db.select().from(accounts).where(eq(accounts.id, user.accountId));
    expect(account.balance).toBe("10.00");
  });

  it("categorizes spending and manages categories, rules, budgets and accounts", async () => {
    const user = await newUser("100.00");
    const { access_token: t } = await connect(user.cookie);
    const listed = (await result(await rpc(t, "tools/list"))).tools as { name: string; annotations: { readOnlyHint: boolean; destructiveHint: boolean } }[];
    expect(listed.find((tool) => tool.name === "delete_account")!.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true });

    const categoryList = await done(t, "list_categories");
    const groceries = categoryList.find((row: { defaultKey: string }) => row.defaultKey === "spesa");
    const fallback = categoryList.find((row: { isFallback: boolean }) => row.isFallback);
    expect(JSON.stringify(categoryList)).not.toContain(user.id);

    const first = await done(t, "create_transaction", { accountId: user.accountId, categoryId: fallback.id, description: "ESSELUNGA MILANO", amount: 30, date: today });
    const second = await done(t, "create_transaction", { accountId: user.accountId, categoryId: fallback.id, description: "ESSELUNGA MILANO", amount: 12, date: today });
    expect((await done(t, "list_accounts")).accounts[0]).toMatchObject({ id: user.accountId, balance: 58, linked: false });

    const waiting = await done(t, "list_uncategorized");
    expect(waiting.total).toBe(1);
    const [group] = waiting.groups;
    expect(new Set(group.transactionIds)).toEqual(new Set([first.id, second.id]));
    expect(await refused(t, "categorize_transactions", { groups: [{ transactionIds: [first.id], categoryId: groceries.id, createRule: true }] })).toMatch(/merchantKey/);
    expect(await done(t, "categorize_transactions", { groups: [{ transactionIds: group.transactionIds, categoryId: groceries.id, createRule: true, merchantKey: group.merchantKey }] })).toMatchObject({ applied: 2, rulesCreated: 1 });
    expect(await done(t, "categorize_transactions", { groups: [{ transactionIds: [first.id], categoryId: groceries.id }] })).toMatchObject({ applied: 1, rulesCreated: 0 });
    expect((await done(t, "list_transactions", { categoryId: groceries.id, limit: 1 })).items).toHaveLength(1);
    expect((await done(t, "list_categorization_rules"))[0]).toMatchObject({ categoryId: groceries.id });
    await done(t, "update_transaction", { id: first.id, note: "cena", excludedAmount: 10 });
    expect(JSON.stringify(await done(t, "get_transaction", { id: first.id }))).toContain("cena");

    await done(t, "set_budget", { categoryId: groceries.id, monthlyAmount: 200 });
    expect((await done(t, "get_budget")).categories).toMatchObject([{ categoryId: groceries.id, available: 200 }]);
    await done(t, "remove_budget", { categoryId: groceries.id });

    const pets = await done(t, "create_category", { name: "Gatto", type: "voluta" });
    expect(await refused(t, "create_category", { name: "Gatto", type: "voluta" })).toMatch(/category_exists/);
    await done(t, "update_category", { id: pets.id, icon: "paw-print" });
    const rule = await done(t, "create_categorization_rule", { matchType: "contains", pattern: "crocchette", categoryId: pets.id });
    await done(t, "update_categorization_rule", { id: rule.id, pattern: "lettiera" });
    await done(t, "delete_categorization_rule", { id: rule.id });
    await done(t, "delete_category", { id: pets.id });
    await done(t, "preview_recategorization");
    await done(t, "delete_transaction", { id: second.id });

    const savings = await done(t, "create_account", { name: "Risparmi", type: "Conto risparmio", balance: 5 });
    await done(t, "update_account", { id: savings.id, balance: 7 });
    expect(await refused(t, "sync_account", { accountId: savings.id })).toMatch(/not linked/);
    const { token: confirmation } = await done(t, "preview_account_deletion", { id: savings.id });
    await done(t, "delete_account", { id: savings.id, token: confirmation });
    expect((await done(t, "list_accounts")).accounts).toHaveLength(1);
  });

  it("manages subscriptions, goals, loans, pension, investments and preferences", async () => {
    const user = await newUser("5000.00");
    const { access_token: t } = await connect(user.cookie);

    const subscription = await done(t, "create_subscription", { name: "Palestra", amount: 40, cadence: "mensile", nextDate: "2999-01-01" });
    await done(t, "update_subscription", { id: subscription.id, amount: 45 });
    await done(t, "list_subscriptions");
    await done(t, "delete_subscription", { id: subscription.id });

    const goal = await done(t, "create_goal", { name: "Viaggio", kind: "viaggio", targetAmount: 1000, sources: [{ accountId: user.accountId, amount: 100 }] });
    await done(t, "update_goal", { id: goal.id, monthlyAmount: 50 });
    await done(t, "reorder_goals", { ids: [goal.id] });
    expect((await done(t, "list_goals")).goals).toHaveLength(1);
    await done(t, "delete_goal", { id: goal.id });

    const debt = await done(t, "create_debt", { name: "Auto", startMode: "nuovo", principal: 1200, annualRate: 0, installments: 24, firstInstallmentDate: "2020-01-31" });
    await done(t, "update_debt", { id: debt.id, name: "Auto nuova" });
    const event = await done(t, "add_debt_event", { debtId: debt.id, event: { type: "payment", installmentNumber: 1, date: "2020-01-31", amount: 50 } });
    expect((await done(t, "list_debts")).debts[0]).toMatchObject({ name: "Auto nuova", unpaidInstallments: expect.arrayContaining([expect.objectContaining({ number: 2 })]) });
    await done(t, "delete_debt_event", { debtId: debt.id, eventId: event.id });
    expect(await done(t, "mark_installments_paid", { debtId: debt.id, upToInstallment: 3 })).toMatchObject({ count: 3 });
    await done(t, "delete_debt", { id: debt.id });

    const fund = await done(t, "create_pension_fund", { name: "Cometa", adhesionDate: "2015-01-01" });
    await done(t, "update_pension_fund", { id: fund.id, name: "Cometa 2" });
    const snapshot = await done(t, "save_pension_snapshot", { fundId: fund.id, date: "2024-01-01", netContributions: 100, value: 120 });
    expect((await done(t, "list_pension_funds")).funds[0].snapshots).toHaveLength(1);
    await done(t, "delete_pension_snapshot", { fundId: fund.id, snapshotId: snapshot.id });
    await done(t, "delete_pension_fund", { id: fund.id });

    const instrument = await done(t, "create_instrument", { instrument: { source: "manuale", name: "Quote Srl", type: "azione", currency: "EUR" } });
    await done(t, "rename_instrument", { id: instrument.id, name: "Quote Spa" });
    await done(t, "set_instrument_price", { id: instrument.id, date: "2024-02-01", close: 12 });
    const operation = await done(t, "create_investment_operation", { instrumentId: instrument.id, type: "acquisto", date: "2024-01-01", quantity: 10, price: 10 });
    expect(await refused(t, "create_investment_operation", { instrumentId: instrument.id, type: "vendita", date: "2024-01-02", quantity: 11, price: 10 })).toBeTruthy();
    await done(t, "update_investment_operation", { id: operation.id, type: "acquisto", date: "2024-01-01", quantity: 20, price: 10 });
    expect((await done(t, "list_investment_operations", { from: "2024-01-01" })).operations).toMatchObject([{ quantity: 20, name: "Quote Spa", imported: false }]);
    await done(t, "set_target_allocation", { targets: [{ instrumentId: instrument.id, weight: 1 }] });
    await done(t, "set_instrument_watched", { id: instrument.id, watched: true });
    expect(await refused(t, "create_price_alert", { instrumentId: instrument.id, direction: "sopra", targetPrice: 50 })).toMatch(/prezzi automatici/);
    const [quoted] = await db.insert(instruments).values({ name: "Quoted", type: "azione", currency: "EUR" }).returning();
    const alert = await done(t, "create_price_alert", { instrumentId: quoted.id, direction: "sopra", targetPrice: 50 });
    const loss = await done(t, "add_past_tax_loss", { year: 2023, amount: 300 });
    await done(t, "update_portfolio", { taxRegime: "dichiarativo" });
    await done(t, "update_instrument_settings", { id: instrument.id, taxRate: null, taxHarmonized: null, couponRate: null, couponFrequency: null, maturityDate: null });
    await done(t, "update_instrument_breakdown", { id: instrument.id, sectors: null, areas: null });
    await done(t, "dismiss_dividends", { items: [{ instrumentId: instrument.id, date: "2024-05-01" }] });
    await done(t, "dismiss_dividends", { items: [{ instrumentId: instrument.id, date: "2024-05-01" }], restore: true });
    expect(await done(t, "get_investment_settings")).toMatchObject({ targets: [{ weight: 1 }], watchlist: [{ instrumentId: instrument.id }], priceAlerts: [{ id: alert.id }], pastTaxLosses: [{ id: loss.id }] });
    await done(t, "set_instrument_watched", { id: instrument.id, watched: false });
    await done(t, "delete_price_alert", { instrumentId: quoted.id, alertId: alert.id });
    await done(t, "delete_past_tax_loss", { id: loss.id });
    await done(t, "delete_instrument_price", { id: instrument.id, date: "2024-02-01" });
    await done(t, "delete_investment_operation", { id: operation.id });

    await done(t, "update_settings", { hideAmounts: true });
    await done(t, "update_notifications", { budgetAlertsEnabled: true });
    await done(t, "update_categorization_settings", { instructions: "Bar = colazione" });
    await done(t, "update_analytics_assumptions", { withdrawalRate: 0.04 });
    expect(await done(t, "get_settings")).toMatchObject({ profile: { hideAmounts: true }, notifications: { budgetAlertsEnabled: true }, categorization: { instructions: "Bar = colazione" }, analytics: { assumptions: { withdrawalRate: 0.04 } } });
  });

  it("never touches another user's data, also with calls running together", async () => {
    const [mine, other] = [await newUser("1.00"), await newUser("2.00")];
    const [a, b] = [await connect(mine.cookie), await connect(other.cookie)];
    expect(await refused(a.access_token, "update_account", { id: other.accountId, balance: 999 })).toMatch(/account_not_found/);
    const { token: confirmation } = await done(b.access_token, "preview_account_deletion", { id: other.accountId });
    await refused(a.access_token, "delete_account", { id: other.accountId, token: confirmation });

    const add = (accessToken: string, name: string) => done(accessToken, "create_account", { name, type: "Contanti", balance: 1 });
    await Promise.all(Array.from({ length: 6 }, (_, index) => (index % 2 ? add(b.access_token, `other-${index}`) : add(a.access_token, `mine-${index}`))));
    const names = async (userId: string) => (await db.select().from(accounts).where(eq(accounts.userId, userId))).map((row) => row.name).filter((name) => name !== "Conto").sort();
    expect(await names(mine.id)).toEqual(["mine-0", "mine-2", "mine-4"]);
    expect(await names(other.id)).toEqual(["other-1", "other-3", "other-5"]);
    expect(await auth.api.getSession({ headers: new Headers() })).toBeNull();
  });

  it("follows the country's rules and cannot pass for a recent sign-in", async () => {
    const user = await newUser("1.00");
    const { access_token } = await connect(user.cookie);
    await db.update(authUser).set({ productCountry: "OTHER" }).where(eq(authUser.id, user.id));
    expect(await refused(access_token, "create_pension_fund", { name: "Fondo", adhesionDate: "2020-01-01" })).toMatch(/country/);

    const [row] = await db.select().from(authUser).where(eq(authUser.id, user.id));
    const response = await runAsMcpUser(row, () => resetData(new NextRequest(`${ORIGIN}/api/user/reset`, { method: "POST", headers: { Origin: ORIGIN }, body: "{}" })));
    expect(response.status).toBe(403);
    expect(await db.select().from(accounts).where(eq(accounts.userId, user.id))).toHaveLength(1);
  });
});
