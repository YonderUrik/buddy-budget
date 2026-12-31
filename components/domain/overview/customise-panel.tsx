"use client";

/**
 * «Personalizza» of the Panoramica. From 1024 px a panel on the right that narrows the page beside it, so every change
 * is seen while it is made; below, a sheet. Rendered in <body>: the page's own transitions would trap a fixed panel.
 */

import * as React from "react";
import { createPortal } from "react-dom";
import { SECTION_TITLE } from "@/components/domain/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { useLocalization } from "@/lib/localization/provider";
import { cn } from "@/lib/utils";
import { CustomiseList, type CustomiseListProps } from "./customise-list";

/** Width taken from the page; the app shell reads `--page-panel` and narrows the scrolling content. */
const PANEL_WIDTH = "380px";
const SIDE_PANEL_QUERY = "(min-width: 1024px)";

export interface CustomisePanelProps extends Omit<CustomiseListProps, "className"> {
  onClose: () => void;
  /** Back to the default page; absent while it is already the default. */
  onReset?: () => void;
  /** The last change was not saved and the page went back. */
  saveFailed?: boolean;
}

function PanelFooter({ onReset, saveFailed }: Pick<CustomisePanelProps, "onReset" | "saveFailed">) {
  const { t: tr } = useLocalization();
  return (
    <div className="flex min-h-11 flex-col items-start justify-center">
      <p role="status" className={cn("text-sm text-neg", !saveFailed && "sr-only")}>{saveFailed ? tr("Non sono riuscito a salvare la modifica. Riprova.") : ""}</p>
      {onReset ? <Button type="button" variant="link" className="-ml-2.5 h-11" onClick={onReset}>{tr("Torna alla pagina di base")}</Button> : null}
    </div>
  );
}

function SidePanel({ onClose, onReset, saveFailed, ...list }: CustomisePanelProps) {
  const { t: tr } = useLocalization();
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--page-panel", PANEL_WIDTH);
    root.dataset.pagePanel = "";
    titleRef.current?.focus();
    return () => {
      root.style.removeProperty("--page-panel");
      delete root.dataset.pagePanel;
    };
  }, []);
  return createPortal(
    <aside
      aria-labelledby="customise-title"
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      style={{ width: PANEL_WIDTH }}
      className="fixed inset-y-0 right-0 z-40 flex flex-col border-l border-border bg-card text-foreground motion-safe:animate-in motion-safe:slide-in-from-right motion-safe:duration-300"
    >
      <header className="flex items-center justify-between gap-3 px-6 pt-6 pb-3">
        <h2 id="customise-title" ref={titleRef} tabIndex={-1} className={cn(SECTION_TITLE, "outline-none")}>{tr("Personalizza")}</h2>
        <Button type="button" variant="sun" className="h-10 px-5" onClick={onClose}>{tr("Fatto")}</Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-6"><CustomiseList {...list} /></div>
      <footer className="px-6 py-3"><PanelFooter onReset={onReset} saveFailed={saveFailed} /></footer>
    </aside>,
    document.body
  );
}

export function CustomisePanel(props: CustomisePanelProps) {
  const { t: tr } = useLocalization();
  const beside = useMediaQuery(SIDE_PANEL_QUERY);
  if (beside) return <SidePanel {...props} />;
  const { onClose, onReset, saveFailed, ...list } = props;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)] gap-2 max-sm:overflow-hidden">
        <DialogHeader className="flex-row items-center justify-between gap-3">
          <DialogTitle className={SECTION_TITLE}>{tr("Personalizza")}</DialogTitle>
          <Button type="button" variant="sun" className="h-11 px-5" onClick={onClose}>{tr("Fatto")}</Button>
        </DialogHeader>
        <div className="overflow-y-auto overscroll-contain">
          <CustomiseList {...list} />
          <PanelFooter onReset={onReset} saveFailed={saveFailed} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
