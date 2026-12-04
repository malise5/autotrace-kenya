// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiErrorBodySchema } from "@/lib/api/schemas";
import { demoGuard } from "./guard";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("demoGuard", () => {
  it("allows requests when DEMO_MODE is true", () => {
    vi.stubEnv("DEMO_MODE", "true");
    expect(demoGuard()).toBeNull();
  });

  it.each([undefined, "", "false", "TRUE", "1"])(
    "returns a 404 error body when DEMO_MODE is %j",
    async (value) => {
      vi.stubEnv("DEMO_MODE", value);
      const res = demoGuard();
      expect(res).not.toBeNull();
      expect(res!.status).toBe(404);
      const body = ApiErrorBodySchema.parse(await res!.json());
      expect(body.error.code).toBe("not_found");
    },
  );
});
