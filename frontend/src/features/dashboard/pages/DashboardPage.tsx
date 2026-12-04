import { BookOpen, Bookmark, Clock, Coins, Repeat, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { toApiError } from "@/api/errors";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/lib/i18n/useT";

import { ActivityFeed } from "../components/ActivityFeed";
import { CollectionPanels } from "../components/CollectionPanel";
import { KpiCard } from "../components/KpiCard";
import { MostBorrowedList } from "../components/MostBorrowed";
import { TrendChart } from "../components/TrendChart";
import { LOCALES } from "../locale";
import { LiveBadge } from "../LiveBadge";
import { dashboardKeys, useActivity, useDashboardSummary, useMostBorrowed, useTrend } from "../hooks";
import "../dashboard.css";

function ErrorBox({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useT();
  return (
    <Alert variant="destructive" className="flex items-center justify-between gap-3">
      <span>{toApiError(error).detail}</span>
      <Button size="sm" variant="outline" onClick={onRetry}>
        {t("dash.retry")}
      </Button>
    </Alert>
  );
}

/** Staff only (the route is wrapped in <ProtectedRoute roles={STAFF_ROLES} />). */
export function DashboardPage() {
  const { t, lang } = useT();
  const [days, setDays] = useState(30);
  const [activityPage, setActivityPage] = useState(1);
  const [trendDays, setTrendDays] = useState(30);

  const queryClient = useQueryClient();
  const summary = useDashboardSummary();
  const trend = useTrend(trendDays);
  const popular = useMostBorrowed(days, 5);
  const activity = useActivity(activityPage, 10);

  const today = new Intl.DateTimeFormat(LOCALES[lang], { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  return (
    <section className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{t("dash.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("dash.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LiveBadge
            updatedAt={summary.dataUpdatedAt}
            fetching={summary.isFetching}
            onRefresh={() => void queryClient.invalidateQueries({ queryKey: dashboardKeys.all })}
          />
          <p className="rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">{today}</p>
        </div>
      </header>

      {summary.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : summary.isError ? (
        <ErrorBox error={summary.error} onRetry={() => void summary.refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label={t("dash.copies")}
              value={`${summary.data.books.copies_available} / ${summary.data.books.copies_total}`}
              hint={t(summary.data.books.titles === 1 ? "dash.titlesOne" : "dash.titlesMany", { n: summary.data.books.titles })}
              icon={BookOpen}
              tone="good"
              to="/books"
              index={0}
            />
            <KpiCard label={t("dash.active")} value={summary.data.loans.active} icon={Repeat} tone="info" to="/loans?status=active" index={1} />
            <KpiCard label={t("dash.overdue")} value={summary.data.loans.overdue} icon={Clock} warnWhenPositive to="/loans?status=overdue" index={2} />
            <KpiCard
              label={t("dash.reservations")}
              value={summary.data.reservations.pending + summary.data.reservations.ready}
              hint={t("dash.ready", { n: summary.data.reservations.ready })}
              icon={Bookmark}
              tone="info"
              to="/reservations"
              index={3}
            />
            <KpiCard label={t("dash.members")} value={summary.data.members.total} hint={t("dash.blocked", { n: summary.data.members.blocked })} icon={Users} index={4} />
            <KpiCard
              label={t("dash.fines")}
              value={summary.data.fines.unpaid_total}
              hint={t("dash.finesOpen", { n: summary.data.fines.unpaid_count })}
              icon={Coins}
              warnWhenPositive
              to="/fines"
              index={5}
            />
          </div>
          <CollectionPanels summary={summary.data} />
        </>
      )}

      {trend.isPending ? (
        <Skeleton className="h-80 rounded-xl" />
      ) : trend.isError ? (
        <ErrorBox error={trend.error} onRetry={() => void trend.refetch()} />
      ) : (
        <TrendChart trend={trend.data} days={trendDays} onDaysChange={setTrendDays} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{t("dash.mostBorrowed")}</h2>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              {t("dash.period")}
              <Select aria-label={t("dash.period")} className="h-9 w-32" value={days} onChange={(event) => setDays(Number(event.target.value))}>
                <option value={7}>{t("dash.period7")}</option>
                <option value={30}>{t("dash.period30")}</option>
                <option value={90}>{t("dash.period90")}</option>
                <option value={365}>{t("dash.period365")}</option>
              </Select>
            </label>
          </div>
          {popular.isPending ? (
            <Skeleton className="h-40" />
          ) : popular.isError ? (
            <ErrorBox error={popular.error} onRetry={() => void popular.refetch()} />
          ) : popular.data.length === 0 ? (
            <p className="rounded-md border border-dashed py-8 text-center text-muted-foreground">{t("dash.noLoans")}</p>
          ) : (
            <MostBorrowedList rows={popular.data} />
          )}
        </div>

        <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold">{t("dash.activity")}</h2>
          {activity.isPending ? (
            <Skeleton className="h-40" />
          ) : activity.isError ? (
            <ErrorBox error={activity.error} onRetry={() => void activity.refetch()} />
          ) : activity.data.results.length === 0 ? (
            <p className="rounded-md border border-dashed py-8 text-center text-muted-foreground">{t("dash.nothingYet")}</p>
          ) : (
            <>
              <ActivityFeed entries={activity.data.results} resetKey={activityPage} />
              <div className="flex items-center justify-between border-t pt-4 text-sm">
                <Button size="sm" variant="outline" disabled={!activity.data.previous} onClick={() => setActivityPage((page) => page - 1)}>
                  {t("dash.newer")}
                </Button>
                <span className="text-muted-foreground">
                  {t("dash.page", { page: activity.data.page, total: activity.data.total_pages })}
                </span>
                <Button size="sm" variant="outline" disabled={!activity.data.next} onClick={() => setActivityPage((page) => page + 1)}>
                  {t("dash.older")}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
