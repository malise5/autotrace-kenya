import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VehicleSearchForm } from "./VehicleSearchForm";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

function renderForm(props: React.ComponentProps<typeof VehicleSearchForm> = {}) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <VehicleSearchForm {...props} />
    </QueryClientProvider>,
  );
}

const ok = () =>
  new Response(JSON.stringify({ search_id: "srch_abc123", status: "queued", is_demo: true }), {
    status: 201,
  });
const errorResponse = (status: number, body: unknown, headers?: HeadersInit) =>
  new Response(JSON.stringify(body), { status, headers });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  push.mockReset();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const submit = () => userEvent.click(screen.getByRole("button", { name: "Check Vehicle History" }));
const input = () => screen.getByLabelText("Chassis number or VIN");

describe("VehicleSearchForm", () => {
  it("shows the empty error and does not call fetch", async () => {
    renderForm();
    await submit();
    expect(await screen.findByText("Enter a chassis number or VIN.")).toBeInTheDocument();
    expect(input()).toHaveAttribute("aria-invalid", "true");
    expect(input().getAttribute("aria-describedby")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("normalizes the identifier, posts it and navigates", async () => {
    fetchMock.mockResolvedValue(ok());
    renderForm();
    await userEvent.type(input(), "nze161–7012345");
    expect(
      screen.getByText("NZE161-7012345", { selector: "span.font-mono" }).parentElement,
    ).toHaveTextContent("We'll search for NZE161-7012345");
    await submit();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/search/srch_abc123"));
    const body = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(body).toEqual({ identifier: "NZE161-7012345" });
  });

  it("hides optional fields until the disclosure opens and omits blanks", async () => {
    fetchMock.mockResolvedValue(ok());
    renderForm();
    expect(screen.getByLabelText("Engine number", { selector: "input" })).not.toBeVisible();
    const toggle = screen.getByRole("button", { name: /Add more details/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.type(input(), "NZE161-7012345");
    await userEvent.type(screen.getByLabelText("Engine number"), "  1NZ-123  ");
    await submit();
    await waitFor(() => expect(push).toHaveBeenCalled());
    const body = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(body).toEqual({ identifier: "NZE161-7012345", engine_number: "1NZ-123" });
  });

  it("sends only one request when submitted twice back-to-back", async () => {
    fetchMock.mockResolvedValue(ok());
    renderForm();
    await userEvent.type(input(), "NZE161-7012345");
    const form = input().closest("form") as HTMLFormElement;
    fireEvent.submit(form);
    fireEvent.submit(form);
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps optional values when the disclosure is collapsed", async () => {
    fetchMock.mockResolvedValue(ok());
    renderForm();
    const toggle = screen.getByRole("button", { name: /Add more details/ });
    await userEvent.click(toggle);
    await userEvent.type(screen.getByLabelText("Engine number"), "1NZ-123");
    await userEvent.click(toggle);
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    await waitFor(() => expect(push).toHaveBeenCalled());
    const body = JSON.parse(String((fetchMock.mock.calls[0]?.[1] as RequestInit).body));
    expect(body.engine_number).toBe("1NZ-123");
  });

  it("reopens the details panel when a hidden optional field is invalid", async () => {
    renderForm();
    const toggle = screen.getByRole("button", { name: /Add more details/ });
    await userEvent.click(toggle);
    await userEvent.type(screen.getByLabelText("Engine number"), "E".repeat(31));
    await userEvent.click(toggle);
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    expect(await screen.findByText("Engine number must be 30 characters or fewer.")).toBeVisible();
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("moves focus to a hidden optional field when it is the only invalid one", async () => {
    renderForm();
    await userEvent.click(screen.getByRole("button", { name: /Add more details/ }));
    await userEvent.type(screen.getByLabelText("Engine number"), "E".repeat(31));
    await userEvent.click(screen.getByRole("button", { name: /Add more details/ }));
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    await waitFor(() => expect(screen.getByLabelText("Engine number")).toHaveFocus());
  });

  it("keeps focus on the identifier when it and an optional field are both invalid", async () => {
    renderForm();
    const toggle = screen.getByRole("button", { name: /Add more details/ });
    await userEvent.click(toggle);
    await userEvent.type(screen.getByLabelText("Engine number"), "E".repeat(31));
    await userEvent.type(input(), "hello");
    await submit();
    expect(await screen.findByText("Engine number must be 30 characters or fewer.")).toBeVisible();
    // Let any deferred focus (animation frame, React Hook Form's timeout) run before asserting.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(input()).toHaveFocus();
  });

  it("prefills the input from defaultIdentifier", () => {
    renderForm({ defaultIdentifier: "NZE161-7012345" });
    expect(input()).toHaveValue("NZE161-7012345");
  });

  it("shows server field errors under the input", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(400, {
        error: {
          code: "validation_error",
          message: "Invalid",
          fields: { identifier: ["Server says no."] },
        },
      }),
    );
    renderForm();
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    expect(await screen.findByText("Server says no.")).toBeInTheDocument();
    expect(input()).toHaveAttribute("aria-invalid", "true");
  });

  it("focuses the first field the server rejected", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(400, {
        error: {
          code: "validation_error",
          message: "Invalid",
          fields: { registration_number: ["Unknown plate."], engine_number: ["Unknown engine."] },
        },
      }),
    );
    renderForm();
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    expect(await screen.findByText("Unknown engine.")).toBeVisible();
    expect(screen.getByText("Unknown plate.")).toBeVisible();
    await waitFor(() => expect(screen.getByLabelText("Engine number")).toHaveFocus());
  });

  it("focuses the identifier when the server rejects it", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(400, {
        error: {
          code: "invalid_identifier",
          message: "Invalid",
          fields: { identifier: ["Server says no."] },
        },
      }),
    );
    renderForm();
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    expect(await screen.findByText("Server says no.")).toBeInTheDocument();
    expect(input()).toHaveFocus();
  });

  it("shows the rate limit message with seconds", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(429, {
        error: { code: "rate_limited", message: "x", retry_after_seconds: 12 },
      }),
    );
    renderForm();
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many searches. Try again in 12 seconds.",
    );
  });

  it("shows a friendly network error", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    renderForm();
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "We couldn't reach AutoTrace. Check your connection and try again.",
    );
  });

  it("shows a busy, disabled button while pending", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    renderForm();
    await userEvent.type(input(), "NZE161-7012345");
    await submit();
    const button = await screen.findByRole("button", { name: "Check Vehicle History" });
    await waitFor(() => expect(button).toBeDisabled());
    expect(button).toHaveAttribute("aria-busy", "true");
  });
});
