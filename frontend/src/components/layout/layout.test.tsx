import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DemoBanner } from "./DemoBanner";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

const pathname = vi.hoisted(() => ({ value: "/pricing" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

describe("DemoBanner", () => {
  it("renders the exact copy as a note", () => {
    render(<DemoBanner />);
    expect(screen.getByRole("note")).toHaveTextContent(
      "DEMO DATA — this report uses fictional vehicles, providers and records for demonstration.",
    );
  });
});

describe("SiteHeader", () => {
  it("lists links, marks the current page and offers the CTA", () => {
    render(<SiteHeader />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Pricing" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "FAQ" })).not.toHaveAttribute("aria-current");
    expect(within(nav).getByRole("link", { name: "Check a vehicle" })).toHaveAttribute(
      "href",
      "/#search",
    );
  });

  it("opens the mobile menu with the same links", async () => {
    render(<SiteHeader />);
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const nav = await screen.findByRole("navigation", { name: "Mobile" });
    expect(within(nav).getAllByRole("link")).toHaveLength(6);
  });
});

describe("SiteFooter", () => {
  it("shows tagline, notices and the current year", () => {
    render(<SiteFooter />);
    expect(screen.getByText("Know the real history before you buy.")).toBeInTheDocument();
    expect(screen.getByText(/Data Protection Act, 2019/)).toBeInTheDocument();
    expect(screen.getByText(/Absence of a record does not prove/)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(String(new Date().getFullYear())))).toBeInTheDocument();
  });
});
