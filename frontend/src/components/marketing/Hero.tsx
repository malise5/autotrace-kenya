"use client";

import { useEffect, useRef, useState } from "react";
import { VehicleSearchForm } from "@/components/search/VehicleSearchForm";
import { Container } from "./Section";

export const HERO_HEADLINE = "Before You Buy That Car, Know Its History.";
export const HERO_SUPPORTING_TEXT =
  "Discover a vehicle's hidden history. Check mileage records, accident history, ownership events, and import information using its chassis number.";

/** Fictional identifiers from the demo scenarios (spec section 15). */
export const DEMO_IDENTIFIERS = ["NZE161-7012345", "ZRE142-1234567", "ZZZDEM12345678901"] as const;

export function Hero() {
  // The form reads its identifier only on mount, so a chip remounts it with a new key.
  const [demo, setDemo] = useState<{ value: string; key: number } | null>(null);
  const formSlot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (demo) formSlot.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [demo]);

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden bg-navy-900 text-white"
    >
      {/* Very subtle navy lift (spec 12): the only gradient on the site. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_85%_0%,#1e3a5f_0%,transparent_70%)]"
      />
      <Container className="flex flex-col gap-8 pt-12 pb-14 md:gap-10 md:pt-20 md:pb-20">
        <div className="flex max-w-3xl flex-col gap-5">
          <h1
            id="hero-heading"
            className="text-[36px] leading-[1.08] font-semibold tracking-tight text-balance md:text-[48px] lg:text-[56px]"
          >
            {HERO_HEADLINE}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-pretty text-slate-300 md:text-lg">
            {HERO_SUPPORTING_TEXT}
          </p>
        </div>

        <div id="search" ref={formSlot} className="max-w-4xl scroll-mt-20 text-ink-900">
          <VehicleSearchForm
            key={demo?.key ?? 0}
            variant="hero"
            defaultIdentifier={demo?.value ?? ""}
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <p className="text-sm text-slate-300">Try a demo:</p>
          <ul className="flex flex-wrap gap-2">
            {DEMO_IDENTIFIERS.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setDemo((prev) => ({ value: id, key: (prev?.key ?? 0) + 1 }))}
                  className="inline-flex min-h-11 items-center rounded-lg border border-white/20 bg-white/5 px-3 font-mono text-sm text-white transition-colors hover:border-white/40 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span className="sr-only">Fill in demo identifier </span>
                  {id}
                </button>
              </li>
            ))}
          </ul>
          <p className="text-sm text-slate-400 sm:ml-1">Fictional vehicles for trying the demo.</p>
        </div>
      </Container>
    </section>
  );
}
