import Link from "next/link";
import { TAGLINE } from "@/lib/site";
import { Logo } from "./Logo";
import { NAV_LINKS } from "./nav";

export function SiteFooter() {
  return (
    <footer className="bg-navy-900 text-white">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-3">
            <Logo inverted />
            <p className="text-sm text-slate-300">{TAGLINE}</p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="rounded-lg text-sm text-slate-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-8 space-y-2 border-t border-white/15 pt-6 text-sm text-slate-300">
          <p>
            We handle personal data under Kenya&apos;s Data Protection Act, 2019. Previous
            owners&apos; personal details are never shown.
          </p>
          <p>
            AutoTrace reports only what connected sources hold. Absence of a record does not prove
            an event never occurred.
          </p>
          <p className="pt-2 text-slate-400">
            &copy; {new Date().getFullYear()} AutoTrace. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
