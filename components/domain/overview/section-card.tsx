"use client";

/** Shared frame of the Panoramica sections: a filled card with its title and the link to its area, plus the one-line text shown without data. */

import Link from "next/link";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./section-heading";

export interface SectionCardProps {
  /** Id of the heading, which names the section for screen readers. */
  id: string;
  title: string;
  href?: string;
  linkLabel?: string;
  onLinkClick?: () => void;
  children: React.ReactNode;
  className?: string;
}

export function SectionCard({ id, title, href, linkLabel, onLinkClick, children, className }: SectionCardProps) {
  return (
    <section aria-labelledby={id} className={cn("flex h-full min-w-0 flex-col gap-3 rounded-3xl bg-card p-5 sm:p-6", className)}>
      <SectionHeading id={id} title={title} href={href} linkLabel={linkLabel} onLinkClick={onLinkClick} />
      {children}
    </section>
  );
}

export interface SectionEmptyProps {
  text: string;
  href: string;
  linkLabel: string;
  onLinkClick?: () => void;
}

/** What a section says when the user added it but there is nothing to show yet. */
export function SectionEmpty({ text, href, linkLabel, onLinkClick }: SectionEmptyProps) {
  return (
    <div className="flex flex-col items-start gap-1">
      <p className="text-text-2">{text}</p>
      <Link href={href} onClick={onLinkClick} className="-ml-2 flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">
        {linkLabel}
      </Link>
    </div>
  );
}
