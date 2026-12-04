import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";
import type { Key } from "@/lib/i18n/dictionaries";
import { useT } from "@/lib/i18n/useT";

/** "just now", "12 s ago", "3 min ago": how long ago the numbers were fetched. */
export function ago(seconds: number, t: (key: Key, vars?: Record<string, string | number>) => string): string {
  if (seconds < 5) return t("dash.agoNow");
  if (seconds < 60) return t("dash.agoSec", { n: Math.floor(seconds) });
  return t("dash.agoMin", { n: Math.floor(seconds / 60) });
}

/** The pulse of the dashboard: it says the numbers refresh by themselves, when they last did, and lets you refresh them now. */
export function LiveBadge({ updatedAt, fetching, onRefresh }: { updatedAt: number; fetching: boolean; onRefresh: () => void }) {
  const { t } = useT();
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
      <span>{t("dash.live", { ago: ago(seconds, t) })}</span>
      <button
        type="button"
        onClick={onRefresh}
        aria-label={t("dash.refresh")}
        className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", fetching && "animate-spin")} />
      </button>
    </div>
  );
}
