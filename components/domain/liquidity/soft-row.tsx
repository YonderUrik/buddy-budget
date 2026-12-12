"use client";
import { useLocalization } from "@/lib/localization/provider";
/** Lightweight row for figures and list items, with an optional whole-row action. */

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SoftRowProps {
  title: React.ReactNode;
  hint?: React.ReactNode;
  /** Parte a destra (importo, bottone). */
  end?: React.ReactNode;
  /** Parte a sinistra (icona o avatar). */
  start?: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

/** Renders a static summary row or an actionable row with native keyboard support. */
export function SoftRow({ title, hint, end, start, className, onClick }: SoftRowProps) {
  const { t: tr } = useLocalization();
  const content = (
    <>
      {start}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{tr(title)}</span>
        {hint && <span className="block text-sm text-text-2">{tr(hint)}</span>}
      </span>
      {end}
    </>
  );
  const rowClassName = cn("flex min-h-14 items-center gap-3.5 rounded-2xl bg-foreground/[0.04] px-4 py-3", className);
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(rowClassName, "w-full cursor-pointer text-start hover:bg-foreground/[0.08] focus-visible:outline-2 focus-visible:outline-ring")}>
        {content}
      </button>
    );
  }
  return (
    <div className={rowClassName}>{content}</div>
  );
}
