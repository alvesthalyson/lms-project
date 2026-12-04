import { useT } from "@/lib/i18n/useT";

import { useGrow } from "../motion";
import type { MostBorrowedRow } from "../types";

const MEDALS = ["bg-amber-400/20 text-amber-700 dark:text-amber-300", "bg-slate-400/20 text-slate-700 dark:text-slate-300", "bg-orange-400/20 text-orange-700 dark:text-orange-300"];

function Row({ row, index, top }: { row: MostBorrowedRow; index: number; top: number }) {
  const { t } = useT();
  const width = useGrow((row.loan_count / top) * 100);
  return (
        <li className="dash-rise" style={{ "--i": index } as React.CSSProperties}>
          <div className="flex items-center gap-3 text-sm">
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${MEDALS[index] ?? "bg-muted text-muted-foreground"}`}>
              {index + 1}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">{row.book.title}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {t(row.loan_count === 1 ? "dash.loanOne" : "dash.loanMany", { n: row.loan_count })}
            </span>
          </div>
          <div className="ml-9 mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="dash-grow h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-[width] duration-1000 ease-out" style={{ width: `${width}%` }} />
          </div>
        </li>
  );
}

/** The titles people borrow most, each with a bar as long as its share of the first place's loans. */
export function MostBorrowedList({ rows }: { rows: readonly MostBorrowedRow[] }) {
  const top = Math.max(1, ...rows.map((row) => row.loan_count));
  return (
    <ol className="space-y-4">
      {rows.map((row, index) => (
        <Row key={row.book.id} row={row} index={index} top={top} />
      ))}
    </ol>
  );
}
