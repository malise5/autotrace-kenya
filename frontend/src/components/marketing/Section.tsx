import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Page-width container shared with the site header and footer. */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4", className)}>{children}</div>;
}

export interface SectionProps {
  id: string;
  title: string;
  intro?: ReactNode;
  /** Extra content beside the heading on wide screens (e.g. a link to the full page). */
  aside?: ReactNode;
  tone?: "canvas" | "surface";
  className?: string;
  children?: ReactNode;
}

/** A homepage or inner-page section: left-aligned heading, optional intro, then content. */
export function Section({
  id,
  title,
  intro,
  aside,
  tone = "canvas",
  className,
  children,
}: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        "scroll-mt-16 py-14 md:py-20",
        tone === "surface" && "border-y border-border bg-surface",
        className,
      )}
    >
      <Container className="flex flex-col gap-8 md:gap-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-10">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2
              id={headingId}
              className="text-[28px] leading-tight font-semibold tracking-tight text-navy-900 md:text-[36px]"
            >
              {title}
            </h2>
            {intro && (
              <div className="text-base leading-relaxed text-ink-600 md:text-lg">{intro}</div>
            )}
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
        {children}
      </Container>
    </section>
  );
}

/** Title block at the top of an inner page. */
export function PageHeader({
  title,
  intro,
  children,
}: {
  title: string;
  intro: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-border bg-surface">
      <Container className="flex flex-col gap-4 py-12 md:py-16">
        <h1 className="max-w-3xl text-[36px] leading-[1.1] font-semibold tracking-tight text-navy-900 md:text-[48px]">
          {title}
        </h1>
        <div className="max-w-2xl text-base leading-relaxed text-ink-600 md:text-lg">{intro}</div>
        {children}
      </Container>
    </header>
  );
}
