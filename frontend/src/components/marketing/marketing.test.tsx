import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AboutPage from "@/app/(marketing)/about/page";
import ContactPage from "@/app/(marketing)/contact/page";
import FaqPage from "@/app/(marketing)/faq/page";
import HowItWorksPage from "@/app/(marketing)/how-it-works/page";
import HomePage from "@/app/(marketing)/page";
import PricingPage from "@/app/(marketing)/pricing/page";
import LoginPage from "@/app/(auth)/login/page";
import RegisterPage from "@/app/(auth)/register/page";
import { SAMPLE_REPORT_ID } from "@/lib/sample-report";
import highJson from "@/lib/demo/fixtures/high-risk.json";
import { SCENARIOS, scenarioForIdentifier } from "@/lib/demo/scenarios";
import { FAQ_ITEMS } from "@/lib/faq";
import { PRICING_PLANS } from "@/lib/pricing";
import { AuthForm } from "./AuthForm";
import { ContactForm } from "./ContactForm";
import { DEMO_IDENTIFIERS } from "./Hero";
import { PricingPlans } from "./PricingPlans";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));

// Radix Checkbox measures itself; jsdom has no ResizeObserver.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

function withProviders(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const sampleReport = () => json({ ...highJson, report_id: SAMPLE_REPORT_ID, price: null });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  push.mockReset();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("Home page", () => {
  it("renders the exact headline, supporting text and CTA", async () => {
    fetchMock.mockResolvedValue(sampleReport());
    withProviders(await HomePage());
    expect(
      screen.getByRole("heading", { level: 1, name: "Before You Buy That Car, Know Its History." }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Discover a vehicle's hidden history. Check mileage records, accident history, ownership events, and import information using its chassis number.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check Vehicle History" })).toBeInTheDocument();
    expect(document.getElementById("search")).not.toBeNull();
  });

  it("fills the identifier input when a demo chip is clicked", async () => {
    fetchMock.mockResolvedValue(sampleReport());
    withProviders(await HomePage());
    await userEvent.click(screen.getByRole("button", { name: /NZE161-7012345/ }));
    expect(screen.getByLabelText("Chassis number or VIN")).toHaveValue("NZE161-7012345");
  });

  it("shows a static sample report preview linking to the full sample report", async () => {
    fetchMock.mockResolvedValue(sampleReport());
    withProviders(await HomePage());
    const sample = screen.getByRole("region", { name: /sample report/i });
    expect(within(sample).getByText("Sample report — fictional demo vehicle")).toBeInTheDocument();
    expect(within(sample).getByText("High risk")).toBeInTheDocument();
    expect(
      within(sample).getAllByText(
        /Potential odometer inconsistency detected\. A historical reading is higher than a later reading\./,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      within(sample).getByRole("link", { name: "Open the full sample report" }),
    ).toHaveAttribute("href", `/reports/${SAMPLE_REPORT_ID}`);
    // Static: nothing in the preview is a form control.
    expect(within(sample).queryAllByRole("button")).toHaveLength(0);
    expect(within(sample).queryAllByRole("checkbox")).toHaveLength(0);
  });

  it("hides the sample report when it cannot be loaded", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    withProviders(await HomePage());
    expect(screen.queryByRole("region", { name: /sample report/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("hides the sample report when it does not load within the timeout", async () => {
    // Never resolves on its own: only the abort signal can end it.
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );
    const started = Date.now();
    withProviders(await HomePage());
    expect(Date.now() - started).toBeGreaterThanOrEqual(1900);
    expect(Date.now() - started).toBeLessThan(4000);
    expect((fetchMock.mock.calls[0] as [string, RequestInit])[1].signal).toBeInstanceOf(
      AbortSignal,
    );
    expect(screen.queryByRole("region", { name: /sample report/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  }, 8000);

  it("describes the sample from the fetched report, not hardcoded facts", async () => {
    fetchMock.mockResolvedValue(
      json({
        ...highJson,
        report_id: SAMPLE_REPORT_ID,
        price: null,
        vehicle: { ...highJson.vehicle, model: "Probox", year: 2015 },
      }),
    );
    withProviders(await HomePage());
    const sample = screen.getByRole("region", { name: /sample report/i });
    expect(sample).toHaveTextContent(
      "An excerpt from the report on a fictional Toyota Probox 2015.",
    );
    expect(sample).not.toHaveTextContent(/Fielder/);
  });

  it("shows the first five FAQ items and links to all questions", async () => {
    fetchMock.mockResolvedValue(sampleReport());
    withProviders(await HomePage());
    for (const item of FAQ_ITEMS.slice(0, 5)) {
      expect(screen.getByRole("button", { name: item.q })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: FAQ_ITEMS[5]!.q })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See all questions" })).toHaveAttribute("href", "/faq");
  });
});

describe("Hero demo identifiers", () => {
  it("are the high, low and medium demo scenarios, in that order", () => {
    // The chips are hard-coded because app code may not import demo modules; this keeps them in step.
    expect(DEMO_IDENTIFIERS).toEqual([
      SCENARIOS.high.identifier,
      SCENARIOS.low.identifier,
      SCENARIOS.medium.identifier,
    ]);
    expect(DEMO_IDENTIFIERS.map(scenarioForIdentifier)).toEqual(["high", "low", "medium"]);
  });
});

describe("Module boundaries", () => {
  it("marketing and auth code never imports demo modules", () => {
    const roots = ["src/app/(marketing)", "src/app/(auth)", "src/components/marketing"];
    const files = roots.flatMap((root) =>
      readdirSync(root, { recursive: true, encoding: "utf8" })
        .filter((file) => /\.tsx?$/.test(file) && !file.endsWith(".test.tsx"))
        .map((file) => join(root, file)),
    );
    expect(files.length).toBeGreaterThan(10);
    for (const file of files)
      expect(readFileSync(file, "utf8"), file).not.toMatch(/@\/lib\/demo\//);
  });
});

describe("PricingPlans", () => {
  it("shows KES prices and the placeholder label", () => {
    render(<PricingPlans />);
    expect(screen.getByText("KES 1,500")).toBeInTheDocument();
    expect(screen.getByText("KES 6,000")).toBeInTheDocument();
    expect(screen.getAllByText("Placeholder pricing").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /contact us/i })).toHaveAttribute(
      "href",
      "/contact?topic=dealer",
    );
  });

  it("states on every plan that previews are free and nobody is charged without records", () => {
    render(<PricingPlans />);
    const plans = screen.getAllByRole("listitem", { name: /plan$/ });
    expect(plans).toHaveLength(PRICING_PLANS.length);
    for (const plan of plans) {
      expect(plan).toHaveTextContent(/free preview/i);
      expect(plan).toHaveTextContent(/never charged when no records are found/i);
    }
  });
});

describe("FAQ_ITEMS", () => {
  it("covers every required topic", () => {
    const text = FAQ_ITEMS.map((item) => `${item.q} ${item.a}`)
      .join("\n")
      .toLowerCase();
    for (const topic of [
      "chassis number",
      "vin",
      "no records",
      "risk",
      "only when",
      "data protection",
      "correct",
      "qr code",
      "fictional",
    ]) {
      expect(text).toContain(topic);
    }
  });
});

describe("ContactForm", () => {
  const fill = async (message: string) => {
    await userEvent.type(screen.getByLabelText("Name"), "Jane Wanjiku");
    await userEvent.type(screen.getByLabelText("Email"), "jane@example.com");
    await userEvent.type(screen.getByLabelText(/^Message/), message);
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
  };

  it("rejects a 5-character message without calling the API", async () => {
    withProviders(<ContactForm />);
    await fill("Hello");
    expect(
      await screen.findByText("Your message must be at least 20 characters."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Message/)).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submits to the demo endpoint and says the message was not sent", async () => {
    fetchMock.mockResolvedValue(json({ ok: true, is_demo: true }));
    withProviders(<ContactForm />);
    await userEvent.selectOptions(screen.getByLabelText("Topic"), "data_correction");
    await fill("The mileage on my report looks wrong to me.");
    expect(await screen.findByText("Demo — your message was not sent.")).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/contact$/);
    expect(JSON.parse(init.body as string)).toEqual({
      name: "Jane Wanjiku",
      email: "jane@example.com",
      topic: "data_correction",
      message: "The mileage on my report looks wrong to me.",
    });
  });

  it("says the message was sent, with no demo wording, when the API is not the demo", async () => {
    fetchMock.mockResolvedValue(json({ ok: true, is_demo: false }));
    withProviders(<ContactForm />);
    await fill("The mileage on my report looks wrong to me.");
    expect(await screen.findByRole("status")).toHaveTextContent("Your message was sent.");
    expect(screen.queryByText(/demo/i)).toBeNull();
  });

  it("shows an error alert when sending fails", async () => {
    fetchMock.mockResolvedValue(json({ error: { code: "server_error", message: "Boom" } }, 500));
    withProviders(<ContactForm />);
    await fill("The mileage on my report looks wrong to me.");
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not send your message/i);
  });
});

describe("AuthForm", () => {
  it("register rejects mismatched passwords", async () => {
    render(<AuthForm mode="register" />);
    await userEvent.type(screen.getByLabelText("Name"), "Jane Wanjiku");
    await userEvent.type(screen.getByLabelText("Email"), "jane@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "correct horse battery");
    await userEvent.type(screen.getByLabelText("Confirm password"), "correct horse battery!");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(
      screen.queryByText("Accounts are not available in the demo yet."),
    ).not.toBeInTheDocument();
  });

  it("register requires a 12-character password and consent", async () => {
    render(<AuthForm mode="register" />);
    await userEvent.type(screen.getByLabelText("Password"), "short");
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Use at least 12 characters.")).toBeInTheDocument();
    expect(screen.getByText("Agree to the privacy note to continue.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy note/i })).toHaveAttribute(
      "href",
      "/about#privacy",
    );
  });

  it("login shows the demo message on a valid submit", async () => {
    render(<AuthForm mode="login" />);
    await userEvent.type(screen.getByLabelText("Email"), "jane@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "anything");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Accounts are not available in the demo yet.",
      ),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("Public pages copy", () => {
  const pages: [string, () => Promise<ReactElement> | ReactElement][] = [
    ["home", () => HomePage()],
    ["how it works", () => HowItWorksPage()],
    ["pricing", () => PricingPage()],
    ["about", () => AboutPage()],
    ["contact", () => ContactPage()],
    ["faq", () => FaqPage()],
    ["login", () => LoginPage()],
    ["register", () => RegisterPage()],
  ];

  it.each(pages)("%s page avoids accusatory or fabricated claims", async (_name, page) => {
    fetchMock.mockResolvedValue(sampleReport());
    withProviders(await page());
    const text = (document.body.textContent ?? "").toLowerCase();
    for (const banned of ["fraud", "fake", "clocked", "reports run", "trusted by"]) {
      expect(text).not.toContain(banned);
    }
  });

  it("How it works shows the progress steps verbatim and the limitations panel", () => {
    render(HowItWorksPage());
    for (const label of [
      "Validating vehicle identifier",
      "Identifying vehicle",
      "Checking available country records",
      "Retrieving historical mileage",
      "Checking accident records",
      "Preparing vehicle report",
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(
      screen.getByRole("heading", { name: "What we can and cannot tell you" }),
    ).toBeInTheDocument();
  });

  it("Pricing explains the free preview and payment methods", () => {
    render(PricingPage());
    expect(
      screen.getByRole("heading", { name: "Free preview, pay only when records are found" }),
    ).toBeInTheDocument();
    expect(screen.getByText("M-Pesa and card (coming soon)")).toBeInTheDocument();
  });

  it("Contact preselects a valid topic from the query string and ignores unknown ones", async () => {
    withProviders(await ContactPage({ searchParams: Promise.resolve({ topic: "dealer" }) }));
    expect(screen.getByLabelText("Topic")).toHaveValue("dealer");
    document.body.innerHTML = "";
    withProviders(await ContactPage({ searchParams: Promise.resolve({ topic: "<script>" }) }));
    expect(screen.getByLabelText("Topic")).toHaveValue("general");
  });

  it("About has a privacy anchor for the register consent link", () => {
    render(AboutPage());
    expect(document.getElementById("privacy")).not.toBeNull();
  });
});
