import { describe, expect, it } from "vitest";
import {
  classifyIdentifier,
  identifierError,
  maskIdentifier,
  normalizeIdentifier,
} from "./identifiers";

describe("normalizeIdentifier", () => {
  it("trims, uppercases and maps en dash to hyphen", () => {
    expect(normalizeIdentifier(" nze161–7012345\n")).toBe("NZE161-7012345");
  });
  it("removes inner whitespace", () => {
    expect(normalizeIdentifier("zzz dem 12345678901")).toBe("ZZZDEM12345678901");
  });
  it.each(["‐", "‑", "‒", "–", "—", "−", "ー"])("maps hyphen variant U+%s", (dash) => {
    expect(normalizeIdentifier(`nze161${dash}7012345`)).toBe("NZE161-7012345");
  });
  it("folds full-width characters via NFKC", () => {
    expect(normalizeIdentifier("ＮＺＥ１６１－７０１２３４５")).toBe("NZE161-7012345");
  });
  it("removes tabs and trailing newlines", () => {
    expect(normalizeIdentifier("nze161-\t7012345\r\n")).toBe("NZE161-7012345");
  });
});

describe("classifyIdentifier", () => {
  it("classifies VINs", () => {
    expect(classifyIdentifier("ZZZDEM12345678901")).toBe("vin");
  });
  it("classifies chassis numbers", () => {
    expect(classifyIdentifier("NZE161-7012345")).toBe("chassis");
  });
  it("returns null for anything else", () => {
    expect(classifyIdentifier("ABC")).toBeNull();
    expect(classifyIdentifier("")).toBeNull();
  });
});

describe("identifierError", () => {
  it("flags I, O and Q in a 17-character value", () => {
    expect(identifierError("1HGCM82633A00435O")).toMatch(/letters I, O and Q/);
  });
  it("flags empty and whitespace-only input", () => {
    expect(identifierError("")).toBe("Enter a chassis number or VIN.");
    expect(identifierError("  \n")).toBe("Enter a chassis number or VIN.");
  });
  it("gives the generic format message otherwise", () => {
    expect(identifierError("hello")).toMatch(
      /17-character VIN.*chassis number such as NZE161-7012345/,
    );
    expect(identifierError("1HGCM82633A00435")).toMatch(/17-character VIN/);
  });
  it("accepts valid identifiers", () => {
    expect(identifierError("nze161-7012345")).toBeNull();
    expect(identifierError("zzz dem 12345678901")).toBeNull();
  });
});

describe("maskIdentifier", () => {
  it("keeps first 3 and last 3 characters and hyphens", () => {
    expect(maskIdentifier("NZE161-7012345")).toBe("NZE•••-••••345");
  });
  it("handles short values without throwing", () => {
    expect(maskIdentifier("AB")).toBe("AB");
  });
});
