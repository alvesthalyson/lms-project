import type { MostBorrowedRow } from "../types";

const MEDALS = ["bg-amber-400/20 text-amber-700 dark:text-amber-300", "bg-slate-400/20 text-slate-700 dark:text-slate-300", "bg-orange-400/20 text-orange-700 dark:text-orange-300"];

/** The titles people borrow most, each with a bar as long as its share of the first place's loans. */
export function MostBorrowedList({ rows }: { rows: readonly MostBorrowedRow[] }) {
  const top = Math.max(1, ...rows.map((row) => row.loan_count));
  return (
    <ol className="space-y-4">
      {rows.map((row, index) => (
        <li key={row.book.id}>
          <div className="flex items-center gap-3 text-sm">
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${MEDALS[index] ?? "bg-muted text-muted-foreground"}`}>
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">{row.book.title}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">{row.loan_count} loans</span>
          </div>
          <div className="ml-9 mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary/70 transition-[width] duration-700" style={{ width: `${(row.loan_count / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
