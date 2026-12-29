# MCP tools that change data

Data: 2026-12-28

**Decision**: AI applications connected at `/api/mcp` can do what the user does in the app: categorize, and manage transactions, categories, rules, budgets, accounts, subscriptions, goals, loans, pension funds, investments and preferences. Follows `2026-12-28-mcp-read-only-oauth.md`. No migration.
**Permission**: a second scope, `finance:write`. The consent page offers «Consenti lettura e modifiche», «Consenti solo la lettura» and «Rifiuta». Write tools exist only when both the token and the standing consent carry the scope, so connections made before stay read-only until the user connects the app again.
**How**: a tool runs the app's own route handler in process (`app/api/mcp/tools/`), so validation, ownership, side effects, logs and metrics are the same as on the screens. `getSession` answers with the token's user through an `AsyncLocalStorage` (`lib/mcp/acting-user.ts`), which no request can set; that session is dated 1970, so routes asking for a recent sign-in refuse. The country rule of `proxy.ts` is applied before the call.
**Deleting**: delete tools carry `destructiveHint`, so the application asks first; deleting an account also needs the token of its preview, as in the app.
**Left out on purpose**: sign-in, sessions, connected apps, legal acceptance, export, reset, deactivating or deleting the user; connecting or disconnecting banks and brokers (credentials); file imports; turning on the app's own AI (consent to share data); the German financial plan.
**Observability**: logs `mcp.tool.completed`, `mcp.tool.rejected`, `mcp.tool.failed` with the tool name in `reason`, plus the logs of the route used; Umami `connected_app_allowed` with `access` read or write.
**Open**: no per-user rate limit on `/api/mcp`; the privacy page does not mention AI applications yet; no history of the changes made by an application, and no general undo.
