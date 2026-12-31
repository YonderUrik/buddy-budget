import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken } from "@/lib/db/schema/oauth";
import { MCP_WRITE_SCOPE } from "./config";

/** An application the user connected, as Settings shows it. */
export interface ConnectedApp {
  clientId: string;
  name: string;
  connectedAt: string;
  /** The user also allowed it to change data. */
  canWrite: boolean;
}

/** Applications with a consent of this user, most recent first. */
export async function listConnectedApps(userId: string): Promise<ConnectedApp[]> {
  const rows = await db
    .select({ clientId: oauthConsent.clientId, name: oauthClient.name, connectedAt: oauthConsent.updatedAt, scopes: oauthConsent.scopes })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(eq(oauthConsent.userId, userId))
    .orderBy(desc(oauthConsent.updatedAt));
  return rows.map((row) => ({ clientId: row.clientId, name: row.name ?? row.clientId, connectedAt: row.connectedAt.toISOString(), canWrite: row.scopes.includes(MCP_WRITE_SCOPE) }));
}

/** Permissions the user's standing consent gives this application; empty once it is revoked. */
export async function consentedScopes(userId: string, clientId: string): Promise<string[]> {
  const [row] = await db
    .select({ scopes: oauthConsent.scopes })
    .from(oauthConsent)
    .where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.clientId, clientId)))
    .orderBy(desc(oauthConsent.updatedAt))
    .limit(1);
  return row?.scopes ?? [];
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
