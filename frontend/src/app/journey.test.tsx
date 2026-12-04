import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { AuthContext } from "@/features/auth/AuthContext";
import type { User } from "@/features/auth/types";
import { getActivity, getMostBorrowed, getSummary, getTrend } from "@/features/dashboard/api";
import { listLoans } from "@/features/loans/api";
import { usePrefs } from "@/lib/i18n/store";

import { router } from "./router";

vi.mock("@/features/dashboard/api");
vi.mock("@/features/loans/api");

// React Router's data router builds a `Request` with an AbortSignal; Node's `Request` refuses the one jsdom makes. The signal is of no use to these tests, so it is dropped.
const NativeRequest = globalThis.Request;
beforeAll(() => {
  globalThis.Request = class extends NativeRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(input, init ? { ...init, signal: undefined } : init);
    }
  } as typeof Request;
});
afterAll(() => {
  globalThis.Request = NativeRequest;
});

const admin: User = {
  id: 1,
  email: "thalyson@example.com",
  first_name: "Thalyson",
  last_name: "",
  role: "ADMIN",
  member_number: null,
  phone: "",
  address: "",
  is_active: true,
  is_blocked: false,
  blocked_reason: "",
  blocked_at: null,
  date_joined: "2026-01-01T00:00:00Z",
};

const empty = { count: 0, page: 1, page_size: 10, total_pages: 1, next: null, previous: null, results: [] };

beforeEach(() => {
  usePrefs.setState({ lang: "pt" });
  vi.mocked(getSummary).mockResolvedValue({
    books: { titles: 40, copies_total: 100, copies_available: 87 },
    members: { total: 60, blocked: 3 },
    loans: { active: 13, overdue: 4 },
    reservations: { pending: 5, ready: 2 },
    fines: { unpaid_count: 6, unpaid_total: "63.50" },
  });
  vi.mocked(getTrend).mockResolvedValue({ days: 30, series: [{ date: "2026-12-03", loans: 1, returns: 0 }], totals: { loans: 1, returns: 0 }, previous: { loans: 0, returns: 0 } });
  vi.mocked(getMostBorrowed).mockResolvedValue([]);
  vi.mocked(getActivity).mockResolvedValue(empty);
  vi.mocked(listLoans).mockResolvedValue(empty);
});

afterEach(() => {
  usePrefs.setState({ lang: "pt" });
});

/** The real route table and the real layout, with the network replaced by the mocks above: a staff member at `path`. */
function renderApp(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const memory = createMemoryRouter(router.routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={{ status: "authenticated", user: admin, login: vi.fn(), register: vi.fn(), logout: vi.fn() }}>
        <RouterProvider router={memory} />
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
  return memory;
}

describe("journey: a librarian opens the dashboard and follows a number", () => {
  it("lands on the dashboard in Portuguese, with the shell translated and a way to skip the menu", async () => {
    renderApp("/dashboard");

    expect(await screen.findByRole("heading", { level: 1, name: "Painel" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Principal" });
    for (const name of ["Estantes", "Livros", "Empréstimos", "Reservas", "Multas", "Painel"]) {
      expect(within(nav).getByRole("link", { name })).toBeInTheDocument();
    }
    expect(within(nav).getByRole("link", { name: "Painel" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Ir para o conteúdo" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
  });

  it("follows the overdue card to the loans list, already filtered, and comes back by the menu", async () => {
    renderApp("/dashboard");

    fireEvent.click(await screen.findByRole("link", { name: /^Empréstimos atrasados/ }));

    expect(await screen.findByRole("heading", { name: "Loans" })).toBeInTheDocument();
    expect(listLoans).toHaveBeenLastCalledWith(expect.objectContaining({ status: "overdue" }), expect.anything());

    fireEvent.click(within(screen.getByRole("navigation", { name: "Principal" })).getByRole("link", { name: "Painel" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Painel" })).toBeInTheDocument();
  });

  it("shows the same shell in Japanese", async () => {
    usePrefs.setState({ lang: "ja" });
    renderApp("/dashboard");

    expect(await screen.findByRole("heading", { level: 1, name: "管理画面" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "メイン" });
    expect(within(nav).getByRole("link", { name: "本棚" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "本文へ移動" })).toBeInTheDocument();
  });
});
