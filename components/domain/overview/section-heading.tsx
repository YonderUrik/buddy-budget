"use client";

/** Heading of a Panoramica section: title and link to its area. */

import Link from "next/link";
import { ArrowRightIcon, type LucideIcon } from "lucide-react";
import { SECTION_TITLE } from "@/components/domain/shared";
import { useLocalization } from "@/lib/localization/provider";

export interface SectionHeadingProps {
  /** Not drawn (headings have no icon): kept for the callers that still name the colour and icon of their area. */
  icon?: LucideIcon;
  color?: string;
  title: string;
  id?: string;
  href?: string;
  linkLabel?: string;
  onLinkClick?: () => void;
}

export function SectionHeading({ title, id, href, linkLabel, onLinkClick }: SectionHeadingProps) {
  const { t: tr } = useLocalization();
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className={SECTION_TITLE}>{tr(title)}</h2>
      {href && linkLabel ? (
        <Link
          href={href}
          onClick={onLinkClick}
          className="-mr-2 flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {tr(linkLabel)}
          <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
