import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("size-6", className)}>
      <rect width="24" height="24" rx="6" fill="currentColor" />
      <path
        d="M5.5 16.5 9.5 11l3 3.5 6-8"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18.5" cy="6.5" r="1.5" fill="#fff" />
    </svg>
  );
}

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link
      href="/"
      aria-label={`${SITE_NAME} home`}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg text-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2",
        inverted
          ? "text-white focus-visible:outline-white"
          : "text-navy-900 focus-visible:outline-blue-600",
        className,
      )}
    >
      <LogoMark className={inverted ? "text-blue-600" : "text-navy-900"} />
      <span>{SITE_NAME}</span>
    </Link>
  );
}
