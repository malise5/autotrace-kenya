"use client";

import { Printer } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Opens the browser's print dialog, where the reader can choose "Save as PDF". */
export function PrintButton() {
  return (
    <Button type="button" onClick={() => window.print()} className="h-10 gap-2 px-4 text-sm">
      <Printer aria-hidden="true" />
      Print / Save as PDF
    </Button>
  );
}

/**
 * Prints once the web fonts are ready, so the PDF never falls back to a system font. The
 * `autoprint` flag is dropped from the address first, so a reload does not print again.
 */
export function AutoPrint() {
  useEffect(() => {
    let cancelled = false;
    const url = new URL(window.location.href);
    url.searchParams.delete("autoprint");
    window.history.replaceState(window.history.state, "", url);
    void document.fonts.ready.then(() => {
      if (!cancelled) window.print();
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
