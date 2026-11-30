import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Paginated } from "@/api/types";
import { listBooks } from "@/features/books/api";
import type { Book, BookListParams } from "@/features/books/types";

import { TimeSphereDialog } from "./TimeSphereDialog";

vi.mock("@/features/books/api");

/** How many books each era has, keyed by its `year_from` (the oldest era has none). */
const BY_START: Record<string, number> = { none: 3, "1800": 4, "1900": 0, "1950": 9, "2000": 2 };

function answer(params: BookListParams): Paginated<Book> {
  const key = params.year_from === undefined ? "none" : String(params.year_from);
  return { count: BY_START[key] ?? 0, page: 1, page_size: 1, total_pages: 1, next: null, previous: null, results: [] };
}

function renderDialog(props: { onClose?: () => void; onPick?: (era: { id: string }, range: string) => void } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onClose = props.onClose ?? vi.fn();
  const onPick = props.onPick ?? vi.fn();
  render(
    <QueryClientProvider client={client}>
      <TimeSphereDialog onClose={onClose} onPick={onPick} spinMs={0} />
    </QueryClientProvider>,
  );
  return { onClose, onPick };
}

beforeEach(() => {
  vi.mocked(listBooks).mockImplementation((params) => Promise.resolve(answer(params)));
});

describe("TimeSphereDialog", () => {
  it("counts the books of each era, and lists the eras as buttons (an era without books is disabled)", async () => {
    renderDialog();
    const eras = await screen.findByRole("list", { name: "Épocas" });
    await waitFor(() => expect(within(eras).getByRole("button", { name: /1950–1999/ })).toHaveTextContent("9 livros"));
    expect(within(eras).getByRole("button", { name: /até 1799/ })).toHaveTextContent("3 livros");
    expect(within(eras).getByRole("button", { name: /desde 2000/ })).toHaveTextContent("2 livros");
    expect(within(eras).getByRole("button", { name: /1900–1949/ })).toBeDisabled();
  });

  it("spins by itself once it knows the counts, and lands on an era that has books", async () => {
    renderDialog();
    expect(await screen.findByRole("button", { name: "Ver os livros desta época" })).toBeInTheDocument();
    const era = document.querySelector(".ts-era")!.textContent!;
    expect(["até 1799", "1800–1899", "1950–1999", "desde 2000"]).toContain(era); // never 1900–1949, which is empty
  });

  it("opens the shelf of the era it chose, or of the era the reader picks", async () => {
    const user = userEvent.setup();
    const { onPick } = renderDialog();
    await user.click(await screen.findByRole("button", { name: "Ver os livros desta época" }));
    expect(onPick).toHaveBeenCalledTimes(1);
    const [era, range] = vi.mocked(onPick).mock.calls[0]!;
    expect(range).toBe(document.querySelector(".ts-era")!.textContent);
    expect(["old", "1800s", "late1900s", "now"]).toContain(era.id);

    await user.click(within(screen.getByRole("list", { name: "Épocas" })).getByRole("button", { name: /1950–1999/ }));
    expect(onPick).toHaveBeenLastCalledWith(expect.objectContaining({ id: "late1900s", from: 1950, to: 1999 }), "1950–1999");
  });

  it("spins again to another era", async () => {
    const user = userEvent.setup();
    renderDialog();
    await screen.findByRole("button", { name: "Girar de novo" });
    const first = document.querySelector(".ts-era")!.textContent;
    await user.click(screen.getByRole("button", { name: "Girar de novo" }));
    expect(document.querySelector(".ts-era")!.textContent).not.toBe(first);
  });

  it("says so when no book has a year, and closes with Esc and with the X button", async () => {
    vi.mocked(listBooks).mockResolvedValue({ count: 0, page: 1, page_size: 1, total_pages: 1, next: null, previous: null, results: [] });
    const user = userEvent.setup();
    const { onClose } = renderDialog();
    expect(await screen.findByText("Ainda não há livros com ano de publicação.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Girar a esfera" })).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Fechar a esfera" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("offers a retry when the counts cannot be loaded", async () => {
    vi.mocked(listBooks).mockRejectedValue(new Error("offline"));
    renderDialog();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível abrir a esfera.");
  });
});
