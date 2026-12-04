import AE from "country-flag-icons/react/3x2/AE";
import DE from "country-flag-icons/react/3x2/DE";
import GB from "country-flag-icons/react/3x2/GB";
import JP from "country-flag-icons/react/3x2/JP";
import KE from "country-flag-icons/react/3x2/KE";
import SG from "country-flag-icons/react/3x2/SG";
import TH from "country-flag-icons/react/3x2/TH";
import US from "country-flag-icons/react/3x2/US";
import ZA from "country-flag-icons/react/3x2/ZA";
import { countryName } from "@/lib/format";
import { cn } from "@/lib/utils";

type FlagComponent = typeof KE;

// Per-flag imports keep the other ~260 flags out of the client bundle.
export const FLAGS: Readonly<Record<string, FlagComponent>> = {
  KE,
  JP,
  GB,
  AE,
  ZA,
  US,
  DE,
  SG,
  TH,
};

export function CountryFlag({ code, className }: { code: string; className?: string }) {
  const upper = code.trim().toUpperCase();
  const Flag = FLAGS[upper];
  const label = countryName(upper);
  if (!Flag) {
    return (
      <span
        role="img"
        aria-label={label}
        className={cn(
          "inline-flex h-4 w-6 shrink-0 items-center justify-center rounded-[2px] bg-neutral-bg text-[9px] leading-none font-semibold text-neutral ring-1 ring-border",
          className,
        )}
      >
        {upper.slice(0, 2)}
      </span>
    );
  }
  return (
    <Flag
      role="img"
      aria-label={label}
      className={cn("inline-block h-4 w-6 shrink-0 rounded-[2px] ring-1 ring-border", className)}
    />
  );
}
