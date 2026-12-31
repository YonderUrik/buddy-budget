"use client";

import { BOTTOM_NAV_DEFAULT, BOTTOM_NAV_KEY } from "@/lib/sidebar/modules";
import { usePersistedFlag } from "./use-persisted-flag";

/** Whether the phone uses the bottom bar instead of the hamburger menu. Kept on this device. */
export function useBottomNav(): [boolean, (value: boolean) => void] {
  return usePersistedFlag(BOTTOM_NAV_KEY, BOTTOM_NAV_DEFAULT);
}
