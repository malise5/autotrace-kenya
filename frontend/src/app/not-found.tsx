import Link from "next/link";
import { SiteShell } from "@/components/layout/SiteShell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
        <p className="font-mono text-sm font-medium text-ink-600">404</p>
        <h1 className="text-3xl font-semibold text-navy-900">Page not found</h1>
        <p className="text-base text-ink-600">
          The page you are looking for does not exist or has moved. Check the address, or head back
          to the start.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline" className="h-10 px-4 text-sm">
            <Link href="/">Back to home</Link>
          </Button>
          <Button asChild className="h-10 px-4 text-sm">
            <Link href="/#search">Check a vehicle</Link>
          </Button>
        </div>
      </div>
    </SiteShell>
  );
}
