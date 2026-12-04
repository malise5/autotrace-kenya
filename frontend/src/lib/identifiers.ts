export type IdentifierKind = "vin" | "chassis";

const VIN_PATTERN = /^[A-HJ-NPR-Z0-9]{17}$/;
const CHASSIS_PATTERN = /^[A-Z0-9]{2,8}-\d{4,8}$/;
const VIN_LENGTH_PATTERN = /^[A-Z0-9]{17}$/;
const HYPHEN_VARIANTS = /[‐‑‒–—−ー]/g;

export const EMPTY_IDENTIFIER_MESSAGE = "Enter a chassis number or VIN.";
export const VIN_LETTERS_MESSAGE = "VINs never contain the letters I, O and Q. Check for a 1 or 0.";
export const INVALID_IDENTIFIER_MESSAGE =
  "Enter a 17-character VIN or a chassis number such as NZE161-7012345.";

export function normalizeIdentifier(raw: string): string {
  return raw
    .normalize("NFKC")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(HYPHEN_VARIANTS, "-");
}

export function classifyIdentifier(normalized: string): IdentifierKind | null {
  if (VIN_PATTERN.test(normalized)) return "vin";
  if (CHASSIS_PATTERN.test(normalized)) return "chassis";
  return null;
}

export function identifierError(raw: string): string | null {
  const normalized = normalizeIdentifier(raw);
  if (normalized === "") return EMPTY_IDENTIFIER_MESSAGE;
  if (classifyIdentifier(normalized) !== null) return null;
  if (VIN_LENGTH_PATTERN.test(normalized)) return VIN_LETTERS_MESSAGE;
  return INVALID_IDENTIFIER_MESSAGE;
}

/** Keeps the first and last 3 characters; masks other alphanumerics. */
export function maskIdentifier(id: string): string {
  return Array.from(id)
    .map((ch, i, all) => (i < 3 || i >= all.length - 3 || ch === "-" ? ch : "•"))
    .join("");
}
