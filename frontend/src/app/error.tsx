"use client";

import Link from "next/link";
import { useEffect } from "react";
import { SiteShell } from "@/components/layout/SiteShell";
import { Button } from "@/components/ui/button";

const ERROR_TITLE = "Something went wrong";
const ERROR_TEXT =
  "This page could not be shown because of a problem on our side or a dropped connection. Try again, or head back to the start.";

/** Route error boundary: keeps the site header and footer, explains plainly and offers a retry. */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <SiteShell>
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
        <p className="font-mono text-sm font-medium text-ink-600">Error</p>
        <h1 className="text-3xl font-semibold text-navy-900">{ERROR_TITLE}</h1>
        <p role="alert" className="text-base text-ink-600">
          {ERROR_TEXT}
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline" className="h-10 px-4 text-sm">
            <Link href="/">Back to home</Link>
          </Button>
          <Button type="button" onClick={() => retry()} className="h-10 px-4 text-sm">
            Try again
          </Button>
        </div>
      </div>
    </SiteShell>
  );
}
