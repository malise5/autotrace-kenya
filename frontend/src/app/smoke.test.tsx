import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SITE_NAME, TAGLINE, siteUrl } from "@/lib/site";

describe("smoke", () => {
  it("renders a component using a design token class", () => {
    render(<div className="bg-navy-900">{SITE_NAME}</div>);
    const el = screen.getByText("AutoTrace");
    expect(el).toBeInTheDocument();
    expect(el).toHaveClass("bg-navy-900");
  });

  it("exposes site constants", () => {
    expect(TAGLINE).toBe("Know the real history before you buy.");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});
