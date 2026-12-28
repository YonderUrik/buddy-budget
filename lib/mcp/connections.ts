import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken } from "@/lib/db/schema/oauth";
import { MCP_READ_SCOPE } from "./config";

/** An application the user connected, as Settings shows it. */
export interface ConnectedApp {
  clientId: string;
  name: string;
  connectedAt: string;
}

/** Applications with a consent of this user, most recent first. */
export async function listConnectedApps(userId: string): Promise<ConnectedApp[]> {
  const rows = await db
    .select({ clientId: oauthConsent.clientId, name: oauthClient.name, connectedAt: oauthConsent.updatedAt })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(eq(oauthConsent.userId, userId))
    .orderBy(desc(oauthConsent.updatedAt));
  return rows.map((row) => ({ clientId: row.clientId, name: row.name ?? row.clientId, connectedAt: row.connectedAt.toISOString() }));
}

/** True while the user's consent to this application stands. */
export async function hasReadConsent(userId: string, clientId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: oauthConsent.id })
    .from(oauthConsent)
    .where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId), sql`${MCP_READ_SCOPE} = any(${oauthConsent.scopes})`))
    .limit(1);
  return row !== undefined;
}

/** Disconnects an application: consent and tokens go together, and the next call is refused. True if it was connected. */
export async function revokeConnectedApp(userId: string, clientId: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.delete(oauthAccessToken).where(and(eq(oauthAccessToken.userId, userId), eq(oauthAccessToken.clientId, clientId)));
    await tx.delete(oauthRefreshToken).where(and(eq(oauthRefreshToken.userId, userId), eq(oauthRefreshToken.clientId, clientId)));
    const removed = await tx
      .delete(oauthConsent)
      .where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId)))
      .returning({ id: oauthConsent.id });
    return removed.length > 0;
  });
}
