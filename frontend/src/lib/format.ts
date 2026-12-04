const TIME_ZONE = "Africa/Nairobi";
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TIME_ZONE,
});

const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const kesFormat = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

function parse(iso: string): Date {
  const match = DATE_ONLY.exec(iso);
  if (match) {
    // Calendar date: anchor at midday UTC so Nairobi (UTC+3) never shifts the day.
    return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
  }
  return new Date(iso);
}

/**
 * Joins formatted parts with every month as its three-letter abbreviation: recent ICU versions
 * abbreviate September as "Sept" in en-GB, which breaks the column rhythm of every date list.
 */
function formatParts(format: Intl.DateTimeFormat, date: Date): string {
  return format
    .formatToParts(date)
    .map((part) => (part.type === "month" ? part.value.slice(0, 3) : part.value))
    .join("");
}

export function formatDate(iso: string): string {
  const date = parse(iso);
  return Number.isNaN(date.getTime()) ? iso : formatParts(dateFormat, date);
}

export function formatDateTime(iso: string): string {
  const date = parse(iso);
  if (Number.isNaN(date.getTime())) return iso;
  // en-GB renders "14 Mar 2023, 10:42"; normalise separator defensively.
  return `${formatParts(dateTimeFormat, date).replace(/\s+at\s+/, ", ")} EAT`;
}

export function formatKm(n: number): string {
  return `${numberFormat.format(n)} km`;
}

export function formatMileage(value: number, unit: "km" | "mi"): string {
  return `${numberFormat.format(value)} ${unit}`;
}

/** Whole Kenyan shillings, e.g. "KES 1,500". */
export function formatKes(amount: number): string {
  return `KES ${kesFormat.format(amount)}`;
}

export function countryName(code: string): string {
  const upper = code.trim().toUpperCase();
  try {
    return regionNames.of(upper) ?? upper;
  } catch {
    // Codes come from untrusted API data; Intl throws RangeError on malformed ones.
    return upper;
  }
}
