# Read-only MCP endpoint with our own OAuth server

Data: 2026-12-28

**Decision**: AI applications (Claude first) read a user's figures at `/api/mcp`, off unless `MCP_ENABLED=true`. Five tools, none writes: overview, month spending, accounts, budget, investments. They reuse the loaders in `lib/views`.
**Access**: `@better-auth/mcp` makes the app an OAuth server, because the endpoint is for every user and not only for the owner of the instance. Its tables and names (`lib/db/schema/oauth.ts`) follow the plugin. Session tokens are not accepted: they would also allow writes.
**Clients**: only Client ID Metadata Documents, no open registration endpoint. Consequence: applications that support only dynamic registration cannot connect.
**Revocation**: signed tokens last an hour, so the endpoint reads the consent at every call and «Scollega» in Impostazioni takes effect at once. The account gates of `proxy.ts` are applied in the route.
**Spending**: `get_month_spending` reports savings, investments and pension apart (`setAside`), while the app still adds them to «speso». To align when that calculation changes.
**Open**: the server must be reachable from the internet (staging is only on Tailscale); the privacy page does not mention this access yet; no per-user rate limit on `/api/mcp`.
