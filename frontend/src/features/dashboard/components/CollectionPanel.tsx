import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/useT";

import { useCountUp, useGrow } from "../motion";

import type { DashboardSummary } from "../types";

const percent = (part: number, whole: number): number => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Bar({ value, className }: { value: number; className: string }) {
  const width = useGrow(value);
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
      <div className={cn("dash-grow h-full rounded-full transition-[width] duration-1000 ease-out", className)} style={{ width: `${width}%` }} />
    </div>
  );
}

/** How much of the collection is on the shelf, as a bar. */
function Availability({ books }: { books: DashboardSummary["books"] }) {
  const { t } = useT();
  const shelf = percent(books.copies_available, books.copies_total);
  return (
    <Panel title={t("dash.collection")}>
      <div className="flex items-end justify-between">
        <p className="text-3xl font-semibold tabular-nums">{useCountUp(`${shelf}%`)}</p>
        <p className="text-xs text-muted-foreground">{t("dash.onShelf")}</p>
      </div>
      <div className="mt-3" role="img" aria-label={t("dash.shelfAria", { n: shelf })}>
        <Bar value={shelf} className="bg-emerald-500" />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">{t("dash.outOnLoan")}</dt>
          <dd className="font-medium tabular-nums">{books.copies_total - books.copies_available}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("dash.perTitle")}</dt>
          <dd className="font-medium tabular-nums">{books.titles > 0 ? (books.copies_total / books.titles).toFixed(1) : "—"}</dd>
        </div>
      </dl>
    </Panel>
  );
}

/** Active loans as a ring: the red arc is what is overdue. */
function LoanHealth({ loans }: { loans: DashboardSummary["loans"] }) {
  const { t } = useT();
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const late = loans.active > 0 ? Math.min(1, loans.overdue / loans.active) : 0;
  const arc = useGrow(late);
  const latePercent = useCountUp(`${Math.round(late * 100)}%`);
  const onTime = loans.active - loans.overdue;
  return (
    <Panel title={t("dash.loanHealth")}>
      <div className="flex items-center gap-5">
        <div className="relative h-24 w-24 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={t("dash.loanHealthAria", { overdue: loans.overdue, active: loans.active })}>
          <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="10" className="stroke-emerald-500/80" />
          {arc > 0 && (
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              strokeWidth="10"
              strokeLinecap="butt"
              className="dash-grow stroke-destructive transition-[stroke-dasharray] duration-1000 ease-out"
              strokeDasharray={`${arc * circumference} ${circumference}`}
            />
          )}
        </svg>
        <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-semibold leading-none tabular-nums">{latePercent}</span>
          <span className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">{t("dash.late")}</span>
        </div>
        </div>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
            <span className="text-muted-foreground">{t("dash.onTime")}</span>
            <span className="ml-auto font-medium tabular-nums">{Math.max(0, onTime)}</span>
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-destructive" />
            <span className="text-muted-foreground">{t("dash.overdueShort")}</span>
            <span className="ml-auto font-medium tabular-nums">{loans.overdue}</span>
          </li>
        </ul>
      </div>
    </Panel>
  );
}

/** Reservations waiting in the queue and the ones already on the pick-up shelf. */
function ReservationFlow({ reservations }: { reservations: DashboardSummary["reservations"] }) {
  const { t } = useT();
  const total = reservations.pending + reservations.ready;
  const ready = percent(reservations.ready, total);
  return (
    <Panel title={t("dash.reservations")}>
      <div className="flex items-end justify-between">
        <p className="text-3xl font-semibold tabular-nums">{useCountUp(String(total))}</p>
        <p className="text-xs text-muted-foreground">{t("dash.inQueue")}</p>
      </div>
      <div className="mt-3" role="img" aria-label={t("dash.reservationsAria", { ready: reservations.ready, total })}>
        <Bar value={ready} className="bg-sky-500" />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">{t("dash.waiting")}</dt>
          <dd className="font-medium tabular-nums">{reservations.pending}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{t("dash.readyShort")}</dt>
          <dd className="font-medium tabular-nums">{reservations.ready}</dd>
        </div>
      </dl>
    </Panel>
  );
}

export function CollectionPanels({ summary }: { summary: DashboardSummary }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Availability books={summary.books} />
      <LoanHealth loans={summary.loans} />
      <ReservationFlow reservations={summary.reservations} />
    </div>
  );
}
