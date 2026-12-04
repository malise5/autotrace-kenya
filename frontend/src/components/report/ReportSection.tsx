"use client";

import type { MouseEvent, ReactNode } from "react";
import type { SectionKey } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import type { SectionStatus } from "./section-status";

/** Offsets anchored sections below the sticky site header (and the pill nav below `lg`). */
export const SECTION_SCROLL_MARGIN = "scroll-mt-36 lg:scroll-mt-24";

export const sectionHeadingId = (key: SectionKey) => `${key}-heading`;

/**
 * Scrolls to a report section and moves keyboard focus to its heading, so screen-reader and
 * keyboard users land where sighted users do. Returns false when the section is not on the page.
 */
export function focusSection(key: SectionKey): boolean {
  const section = document.getElementById(key);
  if (!section) return false;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  const heading = document.getElementById(sectionHeadingId(key));
  heading?.focus({ preventScroll: true });
  window.history.replaceState(null, "", `#${key}`);
  return true;
}

/** Click handler for `href="#section"` links: falls back to the browser's default jump. */
export function onSectionLinkClick(key: SectionKey) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (focusSection(key)) event.preventDefault();
  };
}

export interface ReportSectionProps {
  id: SectionKey;
  title: string;
  description: string;
  status: SectionStatus;
  children: ReactNode;
  className?: string;
}

export function ReportSection({
  id,
  title,
  description,
  status,
  children,
  className,
}: ReportSectionProps) {
  const headingId = sectionHeadingId(id);
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      data-status={status}
      className={cn("flex flex-col gap-4", SECTION_SCROLL_MARGIN, className)}
    >
      <header className="flex flex-col gap-1">
        <h2
          id={headingId}
          tabIndex={-1}
          className="text-[22px] leading-tight font-semibold text-navy-900 focus:outline-none"
        >
          {title}
        </h2>
        <p className="text-sm text-ink-600">{description}</p>
      </header>
      {children}
    </section>
  );
}
