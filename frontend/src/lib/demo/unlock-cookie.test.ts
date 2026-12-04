// @vitest-environment node
import { describe, expect, it } from "vitest";
import { UNLOCK_COOKIE, readUnlocked, withUnlocked } from "./unlock-cookie";

function cookiePair(setCookie: string): string {
  return setCookie.split(";")[0]!;
}

describe("unlock cookie", () => {
  it("round-trips an unlocked report id", () => {
    const setCookie = withUnlocked(new Set(), "ATK-7Q4M-2X9D");
    expect(readUnlocked(cookiePair(setCookie))).toEqual(new Set(["ATK-7Q4M-2X9D"]));
  });

  it("sets the cookie attributes", () => {
    const setCookie = withUnlocked(new Set(), "ATK-7Q4M-2X9D");
    expect(setCookie.startsWith(`${UNLOCK_COOKIE}=`)).toBe(true);
    expect(setCookie).toContain("; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400");
  });

  it("accumulates ids without duplicates", () => {
    const first = readUnlocked(cookiePair(withUnlocked(new Set(), "ATK-7Q4M-2X9D")));
    const second = readUnlocked(cookiePair(withUnlocked(first, "ATK-3LWD-8K2P")));
    const again = readUnlocked(cookiePair(withUnlocked(second, "ATK-7Q4M-2X9D")));
    expect(again).toEqual(new Set(["ATK-7Q4M-2X9D", "ATK-3LWD-8K2P"]));
  });

  it("finds the cookie among others", () => {
    const header = `theme=dark; ${cookiePair(withUnlocked(new Set(), "ATK-9VHN-4T6R"))}; other=1`;
    expect(readUnlocked(header)).toEqual(new Set(["ATK-9VHN-4T6R"]));
  });

  it.each([
    null,
    "",
    "theme=dark",
    `${UNLOCK_COOKIE}=`,
    `${UNLOCK_COOKIE}=%E0%A4%A`,
    `${UNLOCK_COOKIE}=<script>.ATK-1`,
  ])("ignores missing or malformed cookies: %j", (header) => {
    expect(readUnlocked(header)).toEqual(new Set());
  });

  it("drops entries that are not report ids", () => {
    expect(readUnlocked(`${UNLOCK_COOKIE}=ATK-7Q4M-2X9D.bogus.ATK-3LWD-8K2P`)).toEqual(
      new Set(["ATK-7Q4M-2X9D", "ATK-3LWD-8K2P"]),
    );
  });

  it("caps the number of remembered ids", () => {
    let set = new Set<string>();
    for (let i = 0; i < 60; i++) {
      set = readUnlocked(cookiePair(withUnlocked(set, `ATK-${String(i).padStart(4, "0")}-AAAA`)));
    }
    expect(set.size).toBe(50);
    expect(set.has("ATK-0059-AAAA")).toBe(true);
    expect(set.has("ATK-0000-AAAA")).toBe(false);
  });
});
