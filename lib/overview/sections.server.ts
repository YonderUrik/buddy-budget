import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { authUser } from "@/lib/db/schema/auth";
import { parseOverviewSections, type OverviewSectionId } from "./sections";

/** The user's Panoramica sections, or null for the default page. Read by the app layout, so the first render is already right. */
export async function loadOverviewSections(userId: string): Promise<OverviewSectionId[] | null> {
  const [row] = await db.select({ sections: authUser.overviewSections }).from(authUser).where(eq(authUser.id, userId));
  return parseOverviewSections(row?.sections);
}
