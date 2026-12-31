"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { OverviewSectionId } from "@/lib/overview/sections";

interface OverviewSectionsValue {
  /** The user's choice in order, or null while the default page is in use. */
  chosen: OverviewSectionId[] | null;
  /** The last change could not be saved: the page went back to what the account has. */
  saveFailed: boolean;
  /** Shows the new sections at once and saves them on the account (null = back to the default page). */
  save: (sections: OverviewSectionId[] | null) => void;
}

const OverviewSectionsContext = React.createContext<OverviewSectionsValue>({ chosen: null, saveFailed: false, save: () => {} });

/** Panoramica sections chosen by the user and how to change them. */
export function useOverviewSections(): OverviewSectionsValue {
  return React.useContext(OverviewSectionsContext);
}

export interface OverviewSectionsProviderProps {
  /** Saved choice, read on the server so the first render already has the right sections. */
  initial: OverviewSectionId[] | null;
  /** False for the shared public demo: changes last until the page is reloaded. */
  persist?: boolean;
  children: React.ReactNode;
}

/**
 * Holds the Panoramica sections above the pages, so they survive navigation. Changes show immediately; writes go out one
 * at a time and only the latest choice matters, so quick taps cannot be saved in the wrong order.
 */
export function OverviewSectionsProvider({ initial, persist = true, children }: OverviewSectionsProviderProps) {
  const [chosen, setChosen] = React.useState(initial);
  const [saveFailed, setSaveFailed] = React.useState(false);
  const queryClient = useQueryClient();
  const saved = React.useRef(initial);
  const pending = React.useRef<{ sections: OverviewSectionId[] | null } | null>(null);
  const sending = React.useRef(false);

  const flush = React.useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    while (pending.current) {
      const { sections } = pending.current;
      pending.current = null;
      try {
        const response = await fetch("/api/user/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ overviewSections: sections }),
          keepalive: true,
        });
        if (!response.ok) throw new Error("save failed");
        saved.current = sections;
      } catch {
        // A newer choice is still to be sent: it decides. Otherwise the page goes back to what the account has.
        if (!pending.current) {
          setChosen(saved.current);
          setSaveFailed(true);
        }
      }
    }
    sending.current = false;
    void queryClient.invalidateQueries({ queryKey: ["user-settings"] });
  }, [queryClient]);

  const save = React.useCallback(
    (sections: OverviewSectionId[] | null) => {
      setChosen(sections);
      setSaveFailed(false);
      if (!persist) return;
      pending.current = { sections };
      void flush();
    },
    [flush, persist]
  );

  const value = React.useMemo(() => ({ chosen, saveFailed, save }), [chosen, saveFailed, save]);
  return <OverviewSectionsContext.Provider value={value}>{children}</OverviewSectionsContext.Provider>;
}
