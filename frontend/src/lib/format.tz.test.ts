import { expect, it } from "vitest";

it("does not shift date-only strings when the machine zone is not Nairobi", async () => {
  process.env.TZ = "America/Los_Angeles";
  const { formatDate } = await import("./format");
  expect(formatDate("2023-03-14")).toBe("14 Mar 2023");
  expect(formatDate("2023-01-01")).toBe("1 Jan 2023");
});
