import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";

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
}

export function KpiCard({ label, value, hint, icon: Icon, tone = "neutral", warnWhenPositive = false }: KpiCardProps) {
  const effective: Tone = warnWhenPositive ? (Number(value) > 0 ? "warn" : "good") : tone;
  const style = TONES[effective];
  return (
    <div className="group relative overflow-hidden rounded-xl border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", style.accent)} />
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span aria-hidden className={cn("flex h-9 w-9 items-center justify-center rounded-lg", style.chip)}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className={cn("mt-3 text-3xl font-semibold tracking-tight tabular-nums", effective === "warn" && "text-destructive")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
