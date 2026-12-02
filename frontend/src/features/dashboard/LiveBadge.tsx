import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";

/** "just now", "12 s ago", "3 min ago": how long ago the numbers were fetched. */
export function ago(seconds: number): string {
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${Math.floor(seconds)} s ago`;
  return `${Math.floor(seconds / 60)} min ago`;
}

/** The pulse of the dashboard: it says the numbers refresh by themselves, when they last did, and lets you refresh them now. */
export function LiveBadge({ updatedAt, fetching, onRefresh }: { updatedAt: number; fetching: boolean; onRefresh: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const seconds = updatedAt > 0 ? Math.max(0, (now - updatedAt) / 1000) : 0;
  return (
    <div className="flex items-center gap-2 rounded-full border bg-card py-1 pl-3 pr-1 text-xs text-muted-foreground shadow-sm">
      <span aria-hidden className="relative flex h-2 w-2">
        <span className="dash-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span>Live · updated {ago(seconds)}</span>
      <button
        type="button"
        onClick={onRefresh}
        aria-label="Refresh now"
        className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", fetching && "animate-spin")} />
      </button>
    </div>
  );
}
