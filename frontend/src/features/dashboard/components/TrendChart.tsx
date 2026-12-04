import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";

import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n/useT";

import { LOCALES } from "../locale";
import { FRAME, areaPath, changePercent, dayLabel, linePath, nearestIndex, niceMax, pointsOf, xAt, yAt } from "../trend";
import type { Trend } from "../types";

export const RANGES = [7, 30, 90] as const;

function Change({ current, previous, days }: { current: number; previous: number; days: number }) {
  const { t } = useT();
  const change = changePercent(current, previous);
  if (change === null) return <span className="text-xs text-muted-foreground">{t("dash.nothingBefore", { days })}</span>;
  const up = change >= 0;
  return (
    <span className={cn("text-xs font-medium", up ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>
      {up ? "▲" : "▼"} {Math.abs(change)}% <span className="font-normal text-muted-foreground">{t("dash.vsBefore", { days })}</span>
    </span>
  );
}

/** Loans and returns per day as two smooth lines, with a tooltip that follows the pointer (or the arrow keys) and the change against the period before. */
export function TrendChart({ trend, days, onDaysChange }: { trend: Trend; days: number; onDaysChange: (days: number) => void }) {
  const { t, lang } = useT();
  const locale = LOCALES[lang];
  const gradient = useId();
  const [active, setActive] = useState<number | null>(null);

  const { series } = trend;
  const max = niceMax(Math.max(0, ...series.flatMap((point) => [point.loans, point.returns])));
  const loans = pointsOf(series, "loans", max);
  const returns = pointsOf(series, "returns", max);
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const labels = [0, Math.floor((series.length - 1) / 2), series.length - 1];

  function move(event: PointerEvent<SVGSVGElement>): void {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    setActive(nearestIndex(((event.clientX - box.left) / box.width) * FRAME.width, series.length));
  }

  function key(event: KeyboardEvent<SVGSVGElement>): void {
    if (event.key === "ArrowRight") setActive((i) => Math.min(series.length - 1, (i ?? -1) + 1));
    else if (event.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? series.length) - 1));
    else if (event.key === "Escape") setActive(null);
    else return;
    event.preventDefault();
  }

  const point = active === null ? null : series[active]!;
  const tipLeft = active === null ? 0 : (xAt(active, series.length) / FRAME.width) * 100;

  return (
    <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t("dash.trendTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("dash.trendSub", { days })}</p>
        </div>
        <div role="group" aria-label={t("dash.periodAria")} className="flex rounded-lg border bg-muted/40 p-0.5 text-xs font-medium">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={days === range}
              onClick={() => onDaysChange(range)}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                days === range ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t("dash.range", { n: range })}
            </button>
          ))}
        </div>
      </div>

      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        <div>
          <dt className="flex items-center gap-2 text-xs text-muted-foreground">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-sky-500" /> {t("dash.loansShort")}
          </dt>
          <dd className="flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{trend.totals.loans}</span>
            <Change current={trend.totals.loans} previous={trend.previous.loans} days={days} />
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-2 text-xs text-muted-foreground">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> {t("dash.returnsShort")}
          </dt>
          <dd className="flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{trend.totals.returns}</span>
            <Change current={trend.totals.returns} previous={trend.previous.returns} days={days} />
          </dd>
        </div>
      </dl>

      <div className="relative">
        <svg
          viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
          className="h-auto w-full touch-none select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          role="group"
          tabIndex={0}
          aria-label={t("dash.trendAria", { days, loans: trend.totals.loans, returns: trend.totals.returns })}
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setActive(null)}
          onKeyDown={key}
          onBlur={() => setActive(null)}
        >
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="rgb(14 165 233)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="rgb(14 165 233)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={FRAME.pad.left} x2={FRAME.width - FRAME.pad.right} y1={yAt(tick, max)} y2={yAt(tick, max)} className="stroke-border" strokeDasharray={tick === 0 ? undefined : "3 4"} />
              <text x={FRAME.pad.left - 6} y={yAt(tick, max) + 3.5} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                {Number.isInteger(tick) ? tick : tick.toFixed(1)}
              </text>
            </g>
          ))}

          {labels.map((index, i) => (
            <text key={index} x={xAt(index, series.length)} y={FRAME.height - 8} textAnchor={i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"} className="fill-muted-foreground text-[11px]">
              {dayLabel(series[index]!.date, locale)}
            </text>
          ))}

          <path d={areaPath(loans)} fill={`url(#${gradient})`} className="dash-fade" />
          <path d={linePath(returns)} fill="none" strokeWidth="2.25" strokeLinecap="round" className="dash-draw stroke-emerald-500" pathLength={1} />
          <path d={linePath(loans)} fill="none" strokeWidth="2.5" strokeLinecap="round" className="dash-draw stroke-sky-500" pathLength={1} />

          {active !== null && point && (
            <g pointerEvents="none">
              <line x1={xAt(active, series.length)} x2={xAt(active, series.length)} y1={FRAME.pad.top} y2={FRAME.height - FRAME.pad.bottom} className="stroke-muted-foreground/50" strokeDasharray="3 3" />
              <circle cx={loans[active]!.x} cy={loans[active]!.y} r="4.5" className="fill-card stroke-sky-500" strokeWidth="2.5" />
              <circle cx={returns[active]!.x} cy={returns[active]!.y} r="4" className="fill-card stroke-emerald-500" strokeWidth="2.5" />
            </g>
          )}
        </svg>

        <table className="sr-only">
          <caption>{t("dash.trendTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("dash.date")}</th>
              <th scope="col">{t("dash.loansShort")}</th>
              <th scope="col">{t("dash.returnsShort")}</th>
            </tr>
          </thead>
          <tbody>
            {series.map((day) => (
              <tr key={day.date}>
                <th scope="row">{dayLabel(day.date, locale)}</th>
                <td>{day.loans}</td>
                <td>{day.returns}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {point && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 w-36 -translate-x-1/2 rounded-lg border bg-card px-3 py-2 text-xs text-card-foreground shadow-lg"
            style={{ left: `${Math.min(88, Math.max(12, tipLeft))}%` }}
          >
            <p className="font-medium">{dayLabel(point.date, locale)}</p>
            <p className="mt-1 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-sky-500" /> {t("dash.loansShort")}
              </span>
              <span className="font-medium tabular-nums">{point.loans}</span>
            </p>
            <p className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="h-2 w-2 rounded-full bg-emerald-500" /> {t("dash.returnsShort")}
              </span>
              <span className="font-medium tabular-nums">{point.returns}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
