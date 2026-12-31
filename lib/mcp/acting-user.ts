import { AsyncLocalStorage } from "node:async_hooks";
import { createAuthMiddleware } from "better-auth/api";
import type { BetterAuthPlugin } from "better-auth";
import type { AuthUser } from "@/lib/db/schema/auth";

/**
 * User an MCP tool acts for while it runs one of the app's own route handlers. It lives only in this process's async
 * context and is set after the access token and the consent were checked: nothing in a request can set it.
 */
const actingUser = new AsyncLocalStorage<AuthUser>();

/** Runs `fn` with `user` signed in for every `auth.api.getSession` call it makes. */
export function runAsMcpUser<T>(user: AuthUser, fn: () => T): T {
  return actingUser.run(user, fn);
}

/**
 * Session seen by the handler. No session row exists; the epoch `createdAt` makes every route that asks for a recent
 * sign-in (password, account deletion, reset) refuse, whatever tool might call it.
 */
function actingSession(user: AuthUser) {
  const epoch = new Date(0);
  return {
    user,
    session: { id: "mcp", token: "", userId: user.id, createdAt: epoch, updatedAt: epoch, expiresAt: new Date(Date.now() + 60_000), ipAddress: null, userAgent: null },
  };
}

/** better-auth plugin answering `getSession` with the user of the running MCP tool; without one it does nothing. */
export function mcpActingUserPlugin() {
  return {
    id: "mcp-acting-user",
    hooks: {
      before: [
        {
          matcher: (ctx) => ctx.path === "/get-session" && actingUser.getStore() !== undefined,
          handler: createAuthMiddleware(async () => actingSession(actingUser.getStore()!)),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}
