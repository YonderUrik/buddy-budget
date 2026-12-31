"use client";

/** A short list of securities, for «Titoli principali» (value of the position) and «Watchlist» (last price). */

import Link from "next/link";
import { TitleSparkline } from "@/components/domain/investments/light";
import { localizedFormats } from "@/lib/localization/format";
import { useLocalization } from "@/lib/localization/provider";
import { cn } from "@/lib/utils";
import { SectionCard, SectionEmpty, type SectionEmptyProps } from "./section-card";

/** Securities listed before the link to all of them. */
export const OVERVIEW_TITLES_LIMIT = 5;

export interface OverviewTitle {
  instrumentId: string;
  /** Short name (ticker). */
  label: string;
  name: string;
  /** Figure on the right, already formatted. */
  figure: string;
  /** Last close against the one before (0.01 = 1%). */
  dayChangePct: number | null;
  spark: number[];
  /** A price alert went off on this security. */
  alert: boolean;
}

export interface TitlesSectionProps {
  id: string;
  title: string;
  titles: OverviewTitle[];
  href: string;
  /** Page of one security: the id is appended. */
  titleHref?: string;
  linkLabel: string;
  empty: Pick<SectionEmptyProps, "text" | "linkLabel">;
  onLinkClick?: () => void;
}

export function TitlesSection({ id, title, titles, href, titleHref = "/investimenti/titoli", linkLabel, empty, onLinkClick }: TitlesSectionProps) {
  const { t: tr, locale } = useLocalization();
  const { formatSignedPct } = localizedFormats(locale);
  if (titles.length === 0) {
    return (
      <SectionCard id={id} title={title}>
        <SectionEmpty {...empty} href={href} onLinkClick={onLinkClick} />
      </SectionCard>
    );
  }
  return (
    <SectionCard id={id} title={title} href={href} linkLabel={linkLabel} onLinkClick={onLinkClick}>
      <ul className="-mx-2">
        {titles.slice(0, OVERVIEW_TITLES_LIMIT).map((t) => (
          <li key={t.instrumentId}>
            <Link href={`${titleHref}/${t.instrumentId}`} onClick={onLinkClick} className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="truncate">{t.label}</span>
                  {t.alert ? <span className="size-2 shrink-0 rounded-full bg-primary" role="img" aria-label={tr("Avviso di prezzo scattato")} /> : null}
                </span>
                {t.name !== t.label ? <span className="block truncate text-sm text-text-2">{t.name}</span> : null}
              </span>
              <TitleSparkline values={t.spark} width={56} className="shrink-0" />
              <span className="min-w-20 shrink-0 text-right tabular-nums">
                <span className="block font-heading font-medium">{t.figure}</span>
                <span className={cn("block text-sm", !t.dayChangePct ? "text-text-2" : t.dayChangePct < 0 ? "text-neg" : "text-pos")}>{t.dayChangePct === null ? "—" : formatSignedPct(t.dayChangePct)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
