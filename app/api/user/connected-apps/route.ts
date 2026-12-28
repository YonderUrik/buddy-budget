import { sessionOrUnauthorized } from "@/lib/account/route-session";
import { listConnectedApps, revokeConnectedApp } from "@/lib/mcp/connections";
import { requestLogger, withRoute } from "@/lib/observability";

/** Applications the user allowed to read their data. */
async function handleGet(request: Request) {
  const session = await sessionOrUnauthorized(request);
  if (session instanceof Response) return session;
  return Response.json(await listConnectedApps(session.user.id));
}

export const GET = withRoute("user.connected_apps.list", handleGet);

/** `?clientId=` — disconnects one application. The id can be a URL, so it is a parameter and not part of the path. */
async function handleDelete(request: Request) {
  const session = await sessionOrUnauthorized(request);
  if (session instanceof Response) return session;
  const clientId = new URL(request.url).searchParams.get("clientId");
  if (!clientId || !(await revokeConnectedApp(session.user.id, clientId))) return Response.json({ error: "App non trovata" }, { status: 404 });
  requestLogger().info("user.connected_app.revoked");
  return new Response(null, { status: 204 });
}

export const DELETE = withRoute("user.connected_apps.revoke", handleDelete);
