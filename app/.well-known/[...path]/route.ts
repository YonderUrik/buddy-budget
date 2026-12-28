import { auth } from "@/lib/auth";
import { isMcpEnabled } from "@/lib/mcp/config";
import { withRoute } from "@/lib/observability";

const DISCOVERY = /^\/\.well-known\/oauth-(authorization-server|protected-resource)(\/|$)/;

/** OAuth discovery documents: better-auth writes them, but they live outside its /api/auth base path. */
async function handleGet(request: Request): Promise<Response> {
  if (!isMcpEnabled() || !DISCOVERY.test(new URL(request.url).pathname)) return new Response(null, { status: 404 });
  return auth.handler(request);
}

export const GET = withRoute("oauth.discovery", handleGet);
