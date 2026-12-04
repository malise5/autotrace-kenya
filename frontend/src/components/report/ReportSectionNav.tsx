"use client";

import { OctagonAlert, TriangleAlert } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import type { SectionKey } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";
import { onSectionLinkClick } from "./ReportSection";
import { sectionStatusLabel, type SectionStatus } from "./section-status";

export interface ReportNavItem {
  key: SectionKey;
  title: string;
  status: SectionStatus;
}

export interface ReportSectionNavProps {
  items: readonly ReportNavItem[];
  activeKey: SectionKey | null;
  /** `rail`: vertical list for the desktop sidebar. `pills`: sticky horizontal tabs below `lg`. */
  variant: "rail" | "pills";
  /** Rendered under the rail (e.g. the download button). */
  footer?: ReactNode;
  className?: string;
}

/** Shape and colour together, so the status never depends on colour alone. */
function StatusMark({ status }: { status: SectionStatus }) {
  if (status === "critical")
    return <OctagonAlert aria-hidden="true" className="size-3.5 shrink-0 text-critical" />;
  if (status === "warning")
    return <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0 text-warning" />;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "mx-[3px] size-2 shrink-0 rounded-full",
        status === "ok" ? "bg-verified" : "border-[1.5px] border-ink-400",
      )}
    />
  );
}

export function ReportSectionNav({
  items,
  activeKey,
  variant,
  footer,
  className,
}: ReportSectionNavProps) {
  const listRef = useRef<HTMLUListElement>(null);

  // Keep the active pill in view as the reader scrolls (horizontal scroll only).
  useEffect(() => {
    if (variant !== "pills" || !activeKey) return;
    const list = listRef.current;
    const pill = list?.querySelector<HTMLElement>(`[data-key="${activeKey}"]`);
    if (!list || !pill) return;
    const left = pill.offsetLeft - list.offsetLeft;
    if (left < list.scrollLeft || left + pill.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left: Math.max(0, left - 16), behavior: "smooth" });
    }
  }, [activeKey, variant]);

  if (variant === "pills") {
    return (
      <nav
        aria-label="Report sections"
        className={cn(
          "sticky top-16 z-30 -mx-4 border-b border-border bg-canvas/95 px-4 py-2 backdrop-blur",
          className,
        )}
      >
        <ul
          ref={listRef}
          className="-mx-1 flex [scrollbar-width:none] gap-2 overflow-x-auto px-1 py-1"
        >
          {items.map((item) => (
            // `relative` keeps the absolutely positioned sr-only label inside the scroller, so it cannot widen the page.
            <li key={item.key} data-key={item.key} className="relative shrink-0">
              <a
                href={`#${item.key}`}
                onClick={onSectionLinkClick(item.key)}
                aria-current={item.key === activeKey ? "true" : undefined}
                className="flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-sm font-medium whitespace-nowrap text-ink-600 transition-colors hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-[current=true]:border-navy-900 aria-[current=true]:bg-navy-900 aria-[current=true]:text-white"
              >
                <StatusMark status={item.status} />
                {item.title}
                <span className="sr-only">, {sectionStatusLabel(item.key, item.status)}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <nav aria-label="Report sections" className="flex flex-col gap-2">
        <p className="px-3 text-xs font-semibold tracking-wide text-ink-600 uppercase">Sections</p>
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => (
            <li key={item.key}>
              <a
                href={`#${item.key}`}
                onClick={onSectionLinkClick(item.key)}
                aria-current={item.key === activeKey ? "true" : undefined}
                className="relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink-600 transition-colors hover:bg-surface hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-[current=true]:bg-surface aria-[current=true]:text-navy-900 aria-[current=true]:shadow-card aria-[current=true]:before:absolute aria-[current=true]:before:inset-y-2 aria-[current=true]:before:left-0 aria-[current=true]:before:w-0.5 aria-[current=true]:before:rounded-full aria-[current=true]:before:bg-navy-900"
              >
                <StatusMark status={item.status} />
                <span className="flex-1">{item.title}</span>
                <span className="sr-only">, {sectionStatusLabel(item.key, item.status)}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {footer}
    </div>
  );
}
