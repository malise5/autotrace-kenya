import type { ReactNode } from "react";

export function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby="auth-heading"
      className="flex flex-col gap-6 rounded-xl border border-border bg-surface p-5 shadow-card sm:p-8"
    >
      <div className="flex flex-col gap-2">
        <h1 id="auth-heading" className="text-[28px] leading-tight font-semibold text-navy-900">
          {title}
        </h1>
        <p className="text-base text-ink-600">{intro}</p>
      </div>
      {children}
    </section>
  );
}
