import { isMcpEnabled, loginPathForAuthorization } from "@/lib/mcp/config";
import { withRoute } from "@/lib/observability";

/** GET /oauth/login — from an application's authorization request to the normal login page, and back afterwards. */
function handleGet(request: Request): Response {
  if (!isMcpEnabled()) return new Response(null, { status: 404 });
  return new Response(null, { status: 302, headers: { Location: loginPathForAuthorization(new URL(request.url).searchParams) } });
}

export const GET = withRoute("oauth.login", handleGet);
