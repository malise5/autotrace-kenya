import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import RouteError from "./error";
import ReportError from "./reports/[reportId]/error";

vi.mock("next/navigation", () => ({
  usePathname: () => "/reports/ATK-7Q4M-2X9D",
  useParams: () => ({ reportId: "ATK-7Q4M-2X9D" }),
}));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("route error boundary", () => {
  it("explains the failure inside the site shell and retries on request", async () => {
    const retry = vi.fn();
    const error = new Error("boom");
    render(<RouteError error={error} retry={retry} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/problem on our side/);
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(console.error).toHaveBeenCalledWith(error);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("report error boundary", () => {
  it("keeps the report ID in view and retries on request", async () => {
    const retry = vi.fn();
    render(<ReportError error={new Error("boom")} retry={retry} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "We couldn't load this report" }),
    ).toBeInTheDocument();
    expect(screen.getByText("ATK-7Q4M-2X9D")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start a new search" })).toHaveAttribute(
      "href",
      "/#search",
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
