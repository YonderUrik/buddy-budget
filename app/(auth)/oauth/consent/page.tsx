import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { OAuthConsentPanel } from "@/components/domain/auth";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { oauthClient } from "@/lib/db/schema/oauth";
import { isMcpEnabled } from "@/lib/mcp/config";
import { isPublicDemoUserId } from "@/lib/public-demo/config";

/** Host an application asks to be sent back to, or null if the address is malformed. */
function hostOf(address: string): string | null {
  try {
    return new URL(address).host || null;
  } catch {
    return null;
  }
}

/** An AI application asks to read, or also change, the user's data. The answer is checked against the signed address by better-auth. */
export default async function OAuthConsentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { client_id: clientId, redirect_uri: redirectUri, scope } = await searchParams;
  if (!isMcpEnabled() || typeof clientId !== "string" || typeof redirectUri !== "string") notFound();
  const session = await auth.api.getSession({ headers: await headers() });
  const [client] = await db.select({ name: oauthClient.name }).from(oauthClient).where(eq(oauthClient.clientId, clientId)).limit(1);
  const returnHost = hostOf(redirectUri);
  if (!session || !client || !returnHost) notFound();
  return <OAuthConsentPanel appName={client.name ?? returnHost} returnHost={returnHost} email={session.user.email} scopes={typeof scope === "string" ? scope.split(" ") : []} demo={isPublicDemoUserId(session.user.id)} />;
}
