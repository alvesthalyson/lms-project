import { Activity, ArrowDownLeft, ArrowUpRight, Bookmark, Coins, type LucideIcon } from "lucide-react";

import { formatDate } from "@/lib/format";

import type { ActivityEntry } from "../types";

/** The icon and colour of what happened, from the action code the API sends (LOAN_RETURNED, FINE_ISSUED...). */
function look(action: string): { icon: LucideIcon; chip: string } {
  if (action.includes("RETURN")) return { icon: ArrowDownLeft, chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" };
  if (action.includes("FINE")) return { icon: Coins, chip: "bg-destructive/10 text-destructive" };
  if (action.includes("RESERV")) return { icon: Bookmark, chip: "bg-sky-500/10 text-sky-600 dark:text-sky-400" };
  if (action.includes("LOAN")) return { icon: ArrowUpRight, chip: "bg-primary/10 text-primary" };
  return { icon: Activity, chip: "bg-muted text-muted-foreground" };
}

/** A timeline: a line down the left, one icon per event. */
export function ActivityFeed({ entries }: { entries: readonly ActivityEntry[] }) {
  return (
    <ul className="relative space-y-5">
      <span aria-hidden className="absolute bottom-2 left-[17px] top-2 w-px bg-border" />
      {entries.map((entry) => {
        const { icon: Icon, chip } = look(entry.action);
        return (
          <li key={entry.id} className="relative flex gap-3">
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
  );
}
