import { createMcpHandler } from "@modelcontextprotocol/server";
import { requireMcpAuth } from "@better-auth/mcp";
import { eq } from "drizzle-orm";
import { accountGate } from "@/lib/account/gates";
import { touchLastActive } from "@/lib/account/last-active";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { authUser } from "@/lib/db/schema/auth";
import { mcpResourceUrl, MCP_READ_SCOPE } from "@/lib/mcp/config";
import { hasReadConsent } from "@/lib/mcp/connections";
import { createFinanceMcpServer } from "@/lib/mcp/server";
import { bindRequestUser, requestLogger, withRoute } from "@/lib/observability";
import { isPublicDemoUserId } from "@/lib/public-demo/config";

/** The investments tool runs the whole engine, like /api/investments/view. */
export const maxDuration = 60;

/** Using the account through an application counts as activity, written at most once a day. */
const ACTIVITY_INTERVAL_MS = 24 * 3600_000;

/**
 * POST /api/mcp — the user's figures for AI applications (Model Context Protocol), read-only. The access token comes
 * from the app's own OAuth server; `proxy.ts` lets this path through, so the account gates are applied here.
 */
async function handle(request: Request): Promise<Response> {
  const resource = mcpResourceUrl();
  if (!resource) return new Response(null, { status: 404 });

  return requireMcpAuth(
    auth,
    async (authorized, claims) => {
      const userId = claims.sub;
      const clientId = typeof claims.azp === "string" ? claims.azp : null;
      const [user] = userId ? await db.select().from(authUser).where(eq(authUser.id, userId)).limit(1) : [];
      // The signature stays valid until the token expires, the consent does not: reading it makes a revocation immediate.
      if (!user || !clientId || !(await hasReadConsent(user.id, clientId))) {
        requestLogger().warn("mcp.request.refused", { reason: "consent_revoked" });
        const metadata = new URL("/.well-known/oauth-protected-resource/api/mcp", resource);
        return new Response(null, { status: 401, headers: { "WWW-Authenticate": `Bearer error="invalid_token", resource_metadata="${metadata}"` } });
      }
      bindRequestUser(user.id);
      const gate = isPublicDemoUserId(user.id) ? "public_demo" : accountGate(user);
      if (gate) {
        requestLogger().warn("mcp.request.refused", { reason: gate });
        return Response.json({ code: gate, error: "Apri BuddyBudget per completare o riattivare il tuo account." }, { status: 403 });
      }
      if (Date.now() - user.lastActiveAt.getTime() > ACTIVITY_INTERVAL_MS) await touchLastActive(user.id);
      const response = await createMcpHandler(() => createFinanceMcpServer(user)).fetch(authorized);
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    },
    { resource, requiredScopes: [MCP_READ_SCOPE] },
  )(request);
}

export const POST = withRoute("mcp", handle);
export const GET = withRoute("mcp", handle);
export const DELETE = withRoute("mcp", handle);
