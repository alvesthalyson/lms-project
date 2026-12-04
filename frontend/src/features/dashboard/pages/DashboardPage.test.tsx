import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/api/errors";
import { translate, usePrefs } from "@/lib/i18n/store";

import { getActivity, getMostBorrowed, getSummary, getTrend } from "../api";
import { kindOf } from "../components/ActivityFeed";
import { dashboardKeys } from "../hooks";
import { ago } from "../LiveBadge";
import { DashboardPage } from "./DashboardPage";

vi.mock("../api");

/** `days` days ending on 3 December 2026, one loan a day and a return every other day. */
function trendOf(days: number, previousLoans = 20) {
  const series = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.UTC(2026, 11, 3 - (days - 1 - i)));
    return { date: date.toISOString().slice(0, 10), loans: 1, returns: i % 2 };
  });
  return { days, series, totals: { loans: days, returns: Math.floor(days / 2) }, previous: { loans: previousLoans, returns: 3 } };
}

const book = { id: 12, title: "Clean Architecture", isbn: "9780134494166", cover_image: null };

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { ...view, client };
}

afterEach(() => {
  usePrefs.setState({ lang: "pt" });
});

beforeEach(() => {
  usePrefs.setState({ lang: "en" }); // the strings below are the English ones; the other languages have their own tests
  vi.mocked(getSummary).mockResolvedValue({
    books: { titles: 40, copies_total: 100, copies_available: 87 },
    members: { total: 60, blocked: 3 },
    loans: { active: 13, overdue: 4 },
    reservations: { pending: 5, ready: 2 },
    fines: { unpaid_count: 6, unpaid_total: "63.50" },
  });
  vi.mocked(getTrend).mockImplementation(async ({ days = 30 }) => trendOf(days));
  vi.mocked(getMostBorrowed).mockResolvedValue([{ book, loan_count: 18 }]);
  vi.mocked(getActivity).mockResolvedValue({
    count: 1,
    page: 1,
    page_size: 10,
    total_pages: 1,
    next: null,
    previous: null,
    results: [
      {
        id: 1,
        action: "LOAN_RETURNED",
        action_label: "Loan returned",
        actor: null,
        member: { id: 7, email: "ana@example.com", full_name: "Ana Silva", member_number: "M-000007" },
        book,
        metadata: {},
        created_at: "2026-11-21T02:30:00Z",
      },
    ],
  });
});

describe("DashboardPage", () => {
  it("shows the headline numbers, the most borrowed titles and the activity feed", async () => {
    renderPage();

    expect(await screen.findByText("87 / 100")).toBeInTheDocument();
    expect(await screen.findByText("63.50")).toBeInTheDocument(); // the numbers count up when they appear
    expect(screen.getByText("6 open")).toBeInTheDocument();
    expect(screen.getByText("2 ready for pick-up")).toBeInTheDocument();
    expect(await screen.findByText("18 loans")).toBeInTheDocument();
    expect(await screen.findByText("Loan returned")).toBeInTheDocument();
    expect(screen.getByText("Ana Silva · Clean Architecture")).toBeInTheDocument();
  });

  it("shows the API's error and a retry button when the summary fails", async () => {
    vi.mocked(getSummary).mockRejectedValueOnce(
      new ApiError({ status: 403, code: "permission_denied", detail: "Only librarians can do this." }),
    );
    renderPage();

    expect(await screen.findByText("Only librarians can do this.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("says so when nothing has been borrowed yet", async () => {
    vi.mocked(getMostBorrowed).mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText("No loans in this period.")).toBeInTheDocument();
  });

  it("shows how the collection is doing: shelf share, overdue ring, reservation queue", async () => {
    renderPage();

    expect(await screen.findByText("87%")).toBeInTheDocument(); // 87 of 100 copies are on the shelf
    expect(screen.getByRole("img", { name: "87% of the copies are on the shelf" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "4 of 13 active loans are overdue" })).toBeInTheDocument();
    expect(screen.getByText("Out on loan").nextElementSibling).toHaveTextContent("13");
    expect(screen.getByRole("img", { name: "2 of 7 reservations are ready" })).toBeInTheDocument();
  });

  it("turns the overdue and fine cards red only when there is something to worry about", async () => {
    vi.mocked(getSummary).mockResolvedValue({
      books: { titles: 40, copies_total: 100, copies_available: 100 },
      members: { total: 60, blocked: 0 },
      loans: { active: 3, overdue: 0 },
      reservations: { pending: 0, ready: 0 },
      fines: { unpaid_count: 0, unpaid_total: "0.00" },
    });
    renderPage();
    await screen.findByText("100 / 100");
    expect(screen.getByText("Overdue loans").closest("div")!.parentElement!.querySelector(".text-destructive")).toBeNull();
  });

  it("flags a number that changes by itself, with how much it moved", async () => {
    const { client } = renderPage();
    await screen.findByText("87 / 100");

    act(() => {
      client.setQueryData(dashboardKeys.summary(), {
        books: { titles: 40, copies_total: 100, copies_available: 87 },
        members: { total: 60, blocked: 3 },
        loans: { active: 16, overdue: 4 }, // three more loans than a moment ago
        reservations: { pending: 5, ready: 2 },
        fines: { unpaid_count: 6, unpaid_total: "63.50" },
      });
    });

    expect(await screen.findByRole("status", { name: "up by 3" })).toHaveTextContent("▲ 3");
  });

  it("leads each card to the list behind its number", async () => {
    renderPage();
    await screen.findByText("87 / 100");
    expect(screen.getByRole("link", { name: /^Overdue loans/ })).toHaveAttribute("href", "/loans?status=overdue");
    expect(screen.getByRole("link", { name: /^Active loans/ })).toHaveAttribute("href", "/loans?status=active");
    expect(screen.getByRole("link", { name: /^Unpaid fines/ })).toHaveAttribute("href", "/fines");
    expect(screen.getByRole("link", { name: /^Reservations: / })).toHaveAttribute("href", "/reservations");
  });

  it("says the numbers are live, and refreshes them on request", async () => {
    renderPage();
    expect(await screen.findByText(/Live · updated/)).toBeInTheDocument();
    await screen.findByText("87 / 100");
    vi.mocked(getSummary).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Refresh now" }));
    await waitFor(() => expect(getSummary).toHaveBeenCalledTimes(1));
  });

  it("filters the activity by kind, and says so when a kind has no events", async () => {
    renderPage();
    await screen.findByText("Loan returned");
    fireEvent.click(screen.getByRole("button", { name: /^Fines/ }));
    expect(screen.queryByText("Loan returned")).not.toBeInTheDocument();
    expect(screen.getByText("Nothing of this kind on this page.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Returns/ }));
    expect(screen.getByText("Loan returned")).toBeInTheDocument();
  });

  it("slides in the events that arrive while the page is open, but not the ones it opened with", async () => {
    const { client } = renderPage();
    await screen.findByText("Loan returned");
    expect(document.querySelector("[data-fresh]")).toBeNull();

    act(() => {
      client.setQueryData(dashboardKeys.activity(1, 10), {
        count: 2,
        page: 1,
        page_size: 10,
        total_pages: 1,
        next: null,
        previous: null,
        results: [
          { id: 2, action: "LOAN_CREATED", action_label: "Loan created", actor: null, member: null, book, metadata: {}, created_at: "2026-11-22T02:30:00Z" },
          { id: 1, action: "LOAN_RETURNED", action_label: "Loan returned", actor: null, member: null, book, metadata: {}, created_at: "2026-11-21T02:30:00Z" },
        ],
      });
    });

    const fresh = await waitFor(() => {
      const el = document.querySelector("[data-fresh]");
      expect(el).not.toBeNull();
      return el!;
    });
    expect(fresh).toHaveTextContent("Loan created");
  });
});

describe("DashboardPage: the trend chart", () => {
  it("draws loans and returns per day, with the change against the period before", async () => {
    renderPage();
    const chart = await screen.findByRole("group", { name: /Loans and returns per day, last 30 days: 30 loans and 15 returns/ });
    expect(chart).toBeInTheDocument();
    expect(screen.getByText(/▲ 50%/)).toBeInTheDocument(); // 30 loans against 20 in the 30 days before
    expect(screen.getByText(/▲ 400%/)).toBeInTheDocument(); // 15 returns against 3
  });

  it("changes the period of the chart", async () => {
    renderPage();
    await screen.findByRole("group", { name: /last 30 days/ });
    fireEvent.click(screen.getByRole("button", { name: "90 days" }));
    expect(await screen.findByRole("group", { name: /last 90 days: 90 loans/ })).toBeInTheDocument();
    expect(getTrend).toHaveBeenLastCalledWith({ days: 90 }, expect.anything());
    expect(screen.getByRole("button", { name: "90 days" })).toHaveAttribute("aria-pressed", "true");
  });

  it("reads a day out loud with the arrow keys", async () => {
    renderPage();
    const chart = await screen.findByRole("group", { name: /last 30 days/ });
    chart.focus();
    fireEvent.keyDown(chart, { key: "ArrowLeft" }); // starts from the last day
    const tip = await screen.findByRole("status");
    expect(tip).toHaveTextContent("Dec 3");
    fireEvent.keyDown(chart, { key: "ArrowLeft" });
    expect(screen.getByRole("status")).toHaveTextContent("Dec 2");
    fireEvent.keyDown(chart, { key: "Escape" });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("says when there is nothing before to compare with", async () => {
    vi.mocked(getTrend).mockImplementation(async ({ days = 30 }) => trendOf(days, 0));
    renderPage();
    expect((await screen.findAllByText(/nothing to compare with/)).length).toBeGreaterThanOrEqual(1);
  });
});

describe("dashboard helpers", () => {
  it("tells how long ago the numbers were fetched", () => {
    const t = (key: Parameters<typeof translate>[1], vars?: Parameters<typeof translate>[2]) => translate("en", key, vars);
    expect(ago(2, t)).toBe("just now");
    expect(ago(12, t)).toBe("12 s ago");
    expect(ago(185, t)).toBe("3 min ago");
  });

  it("sorts the API's action codes into kinds", () => {
    expect(kindOf("LOAN_CREATED")).toBe("loan");
    expect(kindOf("LOAN_RETURNED")).toBe("return");
    expect(kindOf("FINE_ISSUED")).toBe("fine");
    expect(kindOf("RESERVATION_CREATED")).toBe("reservation");
    expect(kindOf("MEMBER_BLOCKED")).toBe("other");
  });
});

describe("DashboardPage: languages", () => {
  it("speaks Portuguese, with the action names of the feed translated", async () => {
    usePrefs.setState({ lang: "pt" });
    renderPage();
    expect(await screen.findByRole("heading", { level: 1, name: "Painel" })).toBeInTheDocument();
    expect(await screen.findByText("Empréstimos atrasados")).toBeInTheDocument();
    expect(screen.getByText("40 títulos")).toBeInTheDocument();
    expect(screen.getByText("2 pronta(s) para retirada")).toBeInTheDocument();
    expect(await screen.findByText("Livro devolvido")).toBeInTheDocument(); // the API says "Loan returned"
    expect(screen.getByRole("group", { name: /Empréstimos e devoluções por dia, últimos 30 dias/ })).toBeInTheDocument();
    expect(screen.getByText("Mais emprestados")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
  });

  it("speaks Japanese", async () => {
    usePrefs.setState({ lang: "ja" });
    renderPage();
    expect(await screen.findByRole("heading", { level: 1, name: "管理画面" })).toBeInTheDocument();
    expect(await screen.findByText("延滞中")).toBeInTheDocument();
    expect(screen.getByText("返却", { selector: "p" })).toBeInTheDocument(); // the feed: "Loan returned"
    expect(screen.getByRole("button", { name: "今すぐ更新" })).toBeInTheDocument();
  });

  it("gives every language the same dashboard keys", async () => {
    const { DICTIONARIES } = await import("@/lib/i18n/dictionaries");
    const keys = (lang: "pt" | "en" | "ja") => Object.keys(DICTIONARIES[lang]).filter((k) => k.startsWith("dash.") || k.startsWith("nav.")).sort();
    expect(keys("en")).toEqual(keys("pt"));
    expect(keys("ja")).toEqual(keys("pt"));
    expect(keys("pt").length).toBeGreaterThan(80);
  });
});

describe("DashboardPage: accessibility", () => {
  it("has one h1 and every section under it is a heading, so a screen reader can jump around", async () => {
    renderPage();
    await screen.findByText("87 / 100");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const names = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(names).toEqual(expect.arrayContaining(["Collection", "Loan health", "Reservations", "Loans and returns", "Most borrowed", "Recent activity"]));
    expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0); // no level skipped
  });

  it("gives the chart a table with the same numbers, for readers who cannot see lines", async () => {
    renderPage();
    const table = await screen.findByRole("table", { name: "Chart data, day by day" });
    expect(table.querySelectorAll("tbody tr")).toHaveLength(30);
    expect(table.querySelector("tbody tr:last-child")).toHaveTextContent("Dec 3");
  });

  it("names every control, and the chart can be reached with the keyboard", async () => {
    renderPage();
    await screen.findByText("87 / 100");
    for (const button of screen.getAllByRole("button")) {
      expect(button, button.outerHTML).toHaveAccessibleName();
    }
    expect(screen.getByRole("group", { name: /last 30 days/ })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("combobox", { name: "Period" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Filter the activity" })).toBeInTheDocument();
  });

  it("tells which filter and which period are chosen, not only by colour", async () => {
    renderPage();
    await screen.findByText("Loan returned");
    expect(screen.getByRole("button", { name: /^All/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /^Fines/ })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "30 days" })).toHaveAttribute("aria-pressed", "true");
  });
});
