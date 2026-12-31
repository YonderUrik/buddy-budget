"use client";

/** «Navigazione» settings: the bottom bar on the phone (this device only) and the way to the sections of the Panoramica (on the account). */

import Link from "next/link";
import { PanelLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { track } from "@/lib/analytics";
import { useBottomNav } from "@/lib/hooks/use-sidebar-preferences";
import { useLocalization } from "@/lib/localization/provider";
import { OVERVIEW_CUSTOMISE_PARAM } from "@/lib/overview/sections";
import { cn } from "@/lib/utils";
import { BottomNavPreview } from "./settings-preview";
import { SettingsRow, SettingsSection } from "./settings-section";

export function SidebarSection() {
  const { t: tr } = useLocalization();
  const [bottomNav, setBottomNav] = useBottomNav();
  return (
    <SettingsSection id="impostazioni-barra-laterale" title={tr("Panoramica e menu")} icon={PanelLeft} preview={<BottomNavPreview />} description={tr("Cosa vedi nella pagina iniziale e come ti muovi sul telefono.")}>
      <SettingsRow label={tr("Sezioni della Panoramica")} hint={tr("Scegli cosa vedere sotto il grafico e in che ordine. Vale su tutti i tuoi dispositivi.")}>
        <Link href={`/panoramica?${OVERVIEW_CUSTOMISE_PARAM}=1`} className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4 sm:h-9")}>{tr("Personalizza")}</Link>
      </SettingsRow>
      <SettingsRow
        label={tr("Barra in basso su mobile")}
        hint={tr("Le sezioni principali in basso, con «Altro» per il resto. Spenta, torna il menu a scomparsa.")}
        htmlFor="sidebar-bottom-nav"
      >
        <Switch
          id="sidebar-bottom-nav"
          checked={bottomNav}
          onCheckedChange={(checked) => {
            setBottomNav(checked);
            track("bottom_nav_toggled", { enabled: checked });
          }}
          aria-label={tr("Barra in basso su mobile")}
        />
      </SettingsRow>
    </SettingsSection>
  );
}
