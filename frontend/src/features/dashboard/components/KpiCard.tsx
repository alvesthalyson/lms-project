import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/useT";

import { useCountUp } from "../motion";

export type Tone = "neutral" | "good" | "warn" | "info";

/** The tinted square behind each icon: the tone tells at a glance what kind of number it is. */
const TONES: Record<Tone, { chip: string; accent: string }> = {
  neutral: { chip: "bg-primary/10 text-primary", accent: "bg-primary/60" },
  good: { chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", accent: "bg-emerald-500/70" },
  info: { chip: "bg-sky-500/10 text-sky-600 dark:text-sky-400", accent: "bg-sky-500/70" },
  warn: { chip: "bg-destructive/10 text-destructive", accent: "bg-destructive/70" },
};

interface KpiCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: Tone;
  /** For the numbers that are bad when above zero (overdue loans, unpaid fines): the card turns red only then. */
  warnWhenPositive?: boolean;
  /** Where the card leads when clicked (the list behind the number). */
  to?: string;
  /** Position in the grid, so the cards rise one after the other. */
  index?: number;
}

/** The first number of the value ("146 / 148" is 146, "6.50" is 6.5), to tell when it went up or down. */
const leadingNumber = (value: string | number): number => parseFloat(String(value));

/** How long the ▲/▼ stays after a number changes. */
const DELTA_MS = 10_000;

export function KpiCard({ label, value, hint, icon: Icon, tone = "neutral", warnWhenPositive = false, to, index = 0 }: KpiCardProps) {
  const effective: Tone = warnWhenPositive ? (Number(value) > 0 ? "warn" : "good") : tone;
  const style = TONES[effective];
  const { t } = useT();
  const shown = useCountUp(String(value));

  // When the number changes by itself (the dashboard refreshes), flag it: a flash and how much it moved.
  const number = leadingNumber(value);
  const previous = useRef(number);
  const [change, setChange] = useState<{ amount: number; id: number } | null>(null);
  useEffect(() => {
    if (Number.isNaN(number) || number === previous.current) return undefined;
    const amount = Math.round((number - previous.current) * 100) / 100;
    previous.current = number;
    setChange((old) => ({ amount, id: (old?.id ?? 0) + 1 }));
    const id = window.setTimeout(() => setChange(null), DELTA_MS);
    return () => window.clearTimeout(id);
  }, [number]);

  const card = (
    <div
      className={cn("dash-rise group relative h-full overflow-hidden rounded-xl border bg-card p-5 shadow-sm transition-all", to && "hover:-translate-y-0.5 hover:shadow-md")}
      style={{ "--i": index } as React.CSSProperties}
    >
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", style.accent)} />
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span aria-hidden className={cn("flex h-9 w-9 items-center justify-center rounded-lg", style.chip)}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <p key={change?.id ?? 0} className={cn("text-3xl font-semibold tracking-tight tabular-nums", effective === "warn" && "text-destructive", change && "dash-flash px-1 -mx-1")}>
          {shown}
        </p>
        {change && (
          <span
            role="status"
            aria-label={t(change.amount > 0 ? "dash.up" : "dash.down", { n: Math.abs(change.amount) })}
            className={cn("text-xs font-medium", change.amount > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}
          >
            {change.amount > 0 ? "▲" : "▼"} {Math.abs(change.amount)}
          </span>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {to && <ArrowUpRight aria-hidden className="absolute bottom-4 right-4 h-4 w-4 -translate-x-1 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />}
    </div>
  );

  return to ? (
    <Link to={to} aria-label={t("dash.cardLink", { label, value })} title={t("dash.cardTitle", { label })} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {card}
    </Link>
  ) : (
    card
  );
}
