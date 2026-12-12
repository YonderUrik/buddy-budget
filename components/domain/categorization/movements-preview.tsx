"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import { cn } from "@/lib/utils";

// Opened only on a tap: its code loads then, not with Categorizza.
const MovementDetailDialog = dynamic(() => import("@/components/domain/liquidity/light").then((m) => m.MovementDetailDialog), { ssr: false });

const MOVEMENTS_PREVIEW_LIMIT = 3;
const MOBILE_PREVIEW_LIMIT = 2;

export interface MovementsPreviewProps {
  /** Group label; matching descriptions are not repeated. */
  label: string;
  dates: readonly string[];
  amounts: readonly number[];
  descriptions: readonly string[];
  /** Ids of the transactions, in the same order: each line then opens its detail. */
  ids?: readonly string[];
  currency: string;
  limit?: number;
  /** Compact card presentation, with a direct detail button for a single movement. */
  compact?: boolean;
  className?: string;
}

/** Shows recent movements and opens their full details on demand when ids are provided. */
export function MovementsPreview({ label, dates, amounts, descriptions, ids, currency, limit = MOVEMENTS_PREVIEW_LIMIT, compact = false, className }: MovementsPreviewProps) {
  const [detail, setDetail] = React.useState<{ id: string; open: boolean } | null>(null);
  const [expanded, setExpanded] = React.useState(false);
  const { t: tr, locale } = useLocalization();
  const { formatCurrency, formatShortDate } = localizedFormats(locale);
  const listId = React.useId();
  const order = dates.map((_, index) => index).sort((a, b) => dates[b].localeCompare(dates[a]));
  const mobileLimit = compact ? Math.min(limit, MOBILE_PREVIEW_LIMIT) : limit;
  const singleId = compact && order.length === 1 ? ids?.[order[0]] : undefined;
  const canExpand = order.length > mobileLimit;
  const shown = expanded ? order : order.slice(0, limit);

  return (
    <>
      {/* Touching or scrolling the preview must not start a swipe on the parent card. */}
      <div className={cn("text-xs text-muted-foreground", className)} onPointerDownCapture={(event) => compact && event.stopPropagation()}>
        {singleId ? (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setDetail({ id: singleId, open: true })}
            className="mx-auto flex min-h-11 items-center gap-1 rounded-full px-3 font-medium hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            {tr("Dettaglio del movimento")}
            <ChevronRightIcon className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <>
            <ul
              id={listId}
              className={cn("flex flex-col gap-1", compact && expanded && "max-h-40 touch-pan-y overflow-y-auto overscroll-contain px-1")}
              aria-label={tr("Movimenti")}
            >
              {shown.map((index, position) => {
                const line = (
                  <>
                    <span className="w-12 shrink-0 tabular-nums">{formatShortDate(dates[index])}</span>
                    <span className="min-w-0 flex-1 truncate" title={descriptions[index]}>
                      {descriptions[index] !== label ? descriptions[index] : null}
                    </span>
                    <span className={cn("shrink-0 tabular-nums", amounts[index] > 0 ? "text-pos" : "text-foreground")}>
                      {formatCurrency(amounts[index], currency)}
                    </span>
                  </>
                );
                const id = ids?.[index];
                return (
                  <li key={id ?? index} className={cn(!expanded && position >= mobileLimit && "max-md:hidden")}>
                    {id ? (
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => setDetail({ id, open: true })}
                        className="flex min-h-8 w-full items-center gap-2 rounded-lg px-1 py-1 text-left hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-ring max-md:min-h-11"
                      >
                        <span className="sr-only">{tr("Dettaglio del movimento")}: </span>
                        {line}
                        <ChevronRightIcon className="size-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    ) : (
                      <div className="flex items-baseline gap-2">{line}</div>
                    )}
                  </li>
                );
              })}
            </ul>
            {canExpand ? (
              <button
                type="button"
                aria-controls={listId}
                aria-expanded={expanded}
                onClick={() => setExpanded((value) => !value)}
                className={cn(
                  "flex min-h-8 items-center gap-1 rounded-lg px-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring max-md:min-h-11",
                  !expanded && order.length <= limit && "md:hidden",
                )}
              >
                {expanded ? tr("Mostra meno") : tr("Mostra altri movimenti")}
                <ChevronDownIcon className={cn("size-3.5", expanded && "rotate-180")} aria-hidden="true" />
              </button>
            ) : null}
          </>
        )}
      </div>
      {detail ? (
        <MovementDetailDialog
          transactionId={detail.open ? detail.id : null}
          onOpenChange={(open) => setDetail((current) => current && { ...current, open })}
          from="categorizza"
        />
      ) : null}
    </>
  );
}
