"use client";

/** Sections of the Panoramica and their «Personalizza» panel: what is on the page, whether the panel is open, what each change saves. */

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontalIcon } from "lucide-react";
import type { CustomiseChange } from "@/components/domain/overview/customise-list";
import { Button } from "@/components/ui/button";
import { useOverviewSections } from "@/components/overview-sections-provider";
import { track } from "@/lib/analytics";
import { isCountryPathAvailable } from "@/lib/localization/config";
import { useLocalization } from "@/lib/localization/provider";
import { OVERVIEW_CUSTOMISE_PARAM, OVERVIEW_SECTION_IDS, resolveOverviewSections, type OverviewSectionId } from "@/lib/overview/sections";
import { cn } from "@/lib/utils";

const CustomisePanel = dynamic(() => import("@/components/domain/overview/customise-panel").then((m) => m.CustomisePanel));

/** Element of a section on the page, to bring it into view when it is added or moved. */
export const sectionElementId = (id: OverviewSectionId) => `overview-section-${id}`;

function scrollToSection(id: OverviewSectionId) {
  // Two frames: the first draws the new page, the second measures it.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(sectionElementId(id))?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    })
  );
}

export function useCustomisablePage(hasInvestments: boolean) {
  const { productCountry, features } = useLocalization();
  const { chosen, saveFailed, save } = useOverviewSections();
  const router = useRouter();
  const linked = useSearchParams().has(OVERVIEW_CUSTOMISE_PARAM);
  const [openedHere, setOpenedHere] = React.useState(false);
  const available = React.useMemo(() => {
    const goals = isCountryPathAvailable(productCountry, "/analitiche/obiettivi");
    return OVERVIEW_SECTION_IDS.filter((id) => (id !== "fire" || features.retirement) && (id !== "goals" || goals));
  }, [productCountry, features.retirement]);
  const sections = resolveOverviewSections(chosen, { hasInvestments, available: new Set(available) });

  React.useEffect(() => {
    if (linked) track("overview_customise_opened", { from: "link" });
  }, [linked]);

  const open = () => {
    setOpenedHere(true);
    track("overview_customise_opened", { from: "pagina" });
  };
  const close = () => {
    setOpenedHere(false);
    if (linked) router.replace("/panoramica", { scroll: false });
  };
  const change = ({ sections: next, section, action }: CustomiseChange) => {
    // Sections the country does not offer stay in the saved choice, after the others: they come back if it changes.
    save([...next, ...(chosen ?? []).filter((id) => !available.includes(id))]);
    track("overview_section_changed", { section, action, count: next.length });
    if (action !== "tolta") scrollToSection(section);
  };
  const reset = () => {
    save(null);
    track("overview_sections_reset");
  };

  const isOpen = openedHere || linked;
  const panel = isOpen ? <CustomisePanel active={sections} available={available} onChange={change} onClose={close} onReset={chosen ? reset : undefined} saveFailed={saveFailed} /> : null;
  return { sections, isOpen, open, panel };
}

export interface CustomiseButtonProps {
  isOpen: boolean;
  onOpen: () => void;
  className?: string;
}

/** Opens «Personalizza»; it steps aside while the panel is open and takes the focus back when it closes. */
export function CustomiseButton({ isOpen, onOpen, className }: CustomiseButtonProps) {
  const { t: tr } = useLocalization();
  const ref = React.useRef<HTMLButtonElement>(null);
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    if (wasOpen.current && !isOpen) ref.current?.focus({ preventScroll: true });
    wasOpen.current = isOpen;
  }, [isOpen]);
  return (
    <Button ref={ref} type="button" variant="outline" onClick={onOpen} aria-haspopup="dialog" className={cn("h-10 gap-2 px-4 max-md:h-11", isOpen && "lg:invisible", className)}>
      <SlidersHorizontalIcon aria-hidden="true" />
      <span>{tr("Personalizza")}</span>
    </Button>
  );
}
