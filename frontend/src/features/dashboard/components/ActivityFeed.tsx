import { Activity, ArrowDownLeft, ArrowUpRight, Bookmark, Coins, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";

import type { ActivityEntry } from "../types";

type Kind = "loan" | "return" | "fine" | "reservation" | "other";

/** What kind of event an action code from the API is (LOAN_RETURNED, FINE_ISSUED...). */
export function kindOf(action: string): Kind {
  if (action.includes("RETURN")) return "return";
  if (action.includes("FINE")) return "fine";
  if (action.includes("RESERV")) return "reservation";
  if (action.includes("LOAN")) return "loan";
  return "other";
}

const LOOK: Record<Kind, { icon: LucideIcon; chip: string }> = {
  return: { icon: ArrowDownLeft, chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  fine: { icon: Coins, chip: "bg-destructive/10 text-destructive" },
  reservation: { icon: Bookmark, chip: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  loan: { icon: ArrowUpRight, chip: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
  other: { icon: Activity, chip: "bg-muted text-muted-foreground" },
};

const FILTERS: { value: Kind | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "loan", label: "Loans" },
  { value: "return", label: "Returns" },
  { value: "fine", label: "Fines" },
  { value: "reservation", label: "Reservations" },
];

/**
 * A timeline: a line down the left, one icon per event, chips to show one kind of event, and the events that arrive
 * while the page is open slide in at the top with a highlight. `resetKey` (the page number) tells a new page from new events.
 */
export function ActivityFeed({ entries, resetKey = 1 }: { entries: readonly ActivityEntry[]; resetKey?: number }) {
  const [filter, setFilter] = useState<Kind | "all">("all");

  const seen = useRef<{ key: number; ids: Set<number> } | null>(null);
  const isNew = (id: number): boolean => seen.current !== null && seen.current.key === resetKey && !seen.current.ids.has(id);
  const fresh = new Set(entries.filter((entry) => isNew(entry.id)).map((entry) => entry.id));
  useEffect(() => {
    seen.current = { key: resetKey, ids: new Set(entries.map((entry) => entry.id)) };
  }, [entries, resetKey]);

  const count = (value: Kind | "all"): number => (value === "all" ? entries.length : entries.filter((entry) => kindOf(entry.action) === value).length);
  const visible = filter === "all" ? entries : entries.filter((entry) => kindOf(entry.action) === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter the activity">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              filter === value ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            {label} <span className="tabular-nums opacity-70">{count(value)}</span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-md border border-dashed py-6 text-center text-sm text-muted-foreground">Nothing of this kind on this page.</p>
      ) : (
        <ul className="relative space-y-5">
          <span aria-hidden className="absolute bottom-2 left-[17px] top-2 w-px bg-border" />
          {visible.map((entry) => {
            const { icon: Icon, chip } = LOOK[kindOf(entry.action)];
            return (
              <li key={entry.id} data-fresh={fresh.has(entry.id) || undefined} className={cn("relative flex gap-3", fresh.has(entry.id) && "dash-new")}>
                <span aria-hidden className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-4 ring-card ${chip}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium">{entry.action_label}</p>
                    <p className="shrink-0 text-xs text-muted-foreground">{formatDate(entry.created_at)}</p>
                  </div>
                  <p className="truncate text-muted-foreground">{[entry.member?.full_name, entry.book?.title].filter(Boolean).join(" · ") || "—"}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
