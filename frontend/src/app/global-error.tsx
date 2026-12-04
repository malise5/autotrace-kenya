"use client";

import { useEffect } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import "./globals.css";

/**
 * Last-resort boundary for errors in the root layout. It replaces the whole document, so it keeps
 * to plain markup that cannot itself depend on anything that may have failed.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-canvas px-4 text-ink-900">
        <title>Something went wrong · AutoTrace</title>
        <main className="flex max-w-xl flex-col items-center gap-4 text-center">
          <h1 className="text-3xl font-semibold text-navy-900">Something went wrong</h1>
          <p role="alert" className="text-base text-ink-600">
            AutoTrace could not load. Try again in a moment.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className={cn(buttonVariants(), "h-10 px-4 text-sm")}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
