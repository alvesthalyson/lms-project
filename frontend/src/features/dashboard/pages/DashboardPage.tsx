import { BookOpen, Bookmark, Clock, Coins, Repeat, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { toApiError } from "@/api/errors";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";

import { ActivityFeed } from "../components/ActivityFeed";
import { CollectionPanels } from "../components/CollectionPanel";
import { KpiCard } from "../components/KpiCard";
import { MostBorrowedList } from "../components/MostBorrowed";
import { TrendChart } from "../components/TrendChart";
import { LiveBadge } from "../LiveBadge";
import { dashboardKeys, useActivity, useDashboardSummary, useMostBorrowed, useTrend } from "../hooks";
import "../dashboard.css";

function ErrorBox({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Alert variant="destructive" className="flex items-center justify-between gap-3">
      <span>{toApiError(error).detail}</span>
      <Button size="sm" variant="outline" onClick={onRetry}>
        Retry
      </Button>
    </Alert>
  );
}

/** Staff only (the route is wrapped in <ProtectedRoute roles={STAFF_ROLES} />). */
export function DashboardPage() {
  const [days, setDays] = useState(30);
  const [activityPage, setActivityPage] = useState(1);
  const [trendDays, setTrendDays] = useState(30);

  const queryClient = useQueryClient();
  const summary = useDashboardSummary();
  const trend = useTrend(trendDays);
  const popular = useMostBorrowed(days, 5);
  const activity = useActivity(activityPage, 10);

  const today = new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  return (
    <section className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">How the library is doing right now.</p>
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
              label="Copies available"
              value={`${summary.data.books.copies_available} / ${summary.data.books.copies_total}`}
              hint={`${summary.data.books.titles} titles`}
              icon={BookOpen}
              tone="good"
              to="/books"
              index={0}
            />
            <KpiCard label="Active loans" value={summary.data.loans.active} icon={Repeat} tone="info" to="/loans?status=active" index={1} />
            <KpiCard label="Overdue loans" value={summary.data.loans.overdue} icon={Clock} warnWhenPositive to="/loans?status=overdue" index={2} />
            <KpiCard
              label="Reservations"
              value={summary.data.reservations.pending + summary.data.reservations.ready}
              hint={`${summary.data.reservations.ready} ready for pick-up`}
              icon={Bookmark}
              tone="info"
              to="/reservations"
              index={3}
            />
            <KpiCard label="Members" value={summary.data.members.total} hint={`${summary.data.members.blocked} blocked`} icon={Users} index={4} />
            <KpiCard
              label="Unpaid fines"
              value={summary.data.fines.unpaid_total}
              hint={`${summary.data.fines.unpaid_count} open`}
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
            <h2 className="text-lg font-semibold">Most borrowed</h2>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Period
              <Select aria-label="Period" className="h-9 w-32" value={days} onChange={(event) => setDays(Number(event.target.value))}>
                <option value={7}>7 days</option>
                <option value={30}>30 days</option>
                <option value={90}>90 days</option>
                <option value={365}>1 year</option>
              </Select>
            </label>
          </div>
          {popular.isPending ? (
            <Skeleton className="h-40" />
          ) : popular.isError ? (
            <ErrorBox error={popular.error} onRetry={() => void popular.refetch()} />
          ) : popular.data.length === 0 ? (
            <p className="rounded-md border border-dashed py-8 text-center text-muted-foreground">No loans in this period.</p>
          ) : (
            <MostBorrowedList rows={popular.data} />
          )}
        </div>

        <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="text-lg font-semibold">Recent activity</h2>
          {activity.isPending ? (
            <Skeleton className="h-40" />
          ) : activity.isError ? (
            <ErrorBox error={activity.error} onRetry={() => void activity.refetch()} />
          ) : activity.data.results.length === 0 ? (
            <p className="rounded-md border border-dashed py-8 text-center text-muted-foreground">Nothing has happened yet.</p>
          ) : (
            <>
              <ActivityFeed entries={activity.data.results} resetKey={activityPage} />
              <div className="flex items-center justify-between border-t pt-4 text-sm">
                <Button size="sm" variant="outline" disabled={!activity.data.previous} onClick={() => setActivityPage((page) => page - 1)}>
                  Newer
                </Button>
                <span className="text-muted-foreground">
                  Page {activity.data.page} of {activity.data.total_pages}
                </span>
                <Button size="sm" variant="outline" disabled={!activity.data.next} onClick={() => setActivityPage((page) => page + 1)}>
                  Older
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
