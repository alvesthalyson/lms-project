import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getActivity, getMostBorrowed, getSummary, getTrend } from "./api";

/** How often the numbers refresh by themselves (only while the tab is visible; coming back to the tab refreshes at once). */
export const LIVE_MS = 30_000;

/** Every key starts with "dashboard" so a loan/fine change can invalidate the lot (see loans/hooks.ts). */
export const dashboardKeys = {
  all: ["dashboard"] as const,
  summary: () => [...dashboardKeys.all, "summary"] as const,
  mostBorrowed: (days: number, limit: number) => [...dashboardKeys.all, "most-borrowed", days, limit] as const,
  trend: (days: number) => [...dashboardKeys.all, "trend", days] as const,
  activity: (page: number, pageSize: number) => [...dashboardKeys.all, "activity", page, pageSize] as const,
};

export function useDashboardSummary() {
  return useQuery({ queryKey: dashboardKeys.summary(), queryFn: ({ signal }) => getSummary(signal), refetchInterval: LIVE_MS });
}

export function useMostBorrowed(days = 30, limit = 5) {
  return useQuery({
    queryKey: dashboardKeys.mostBorrowed(days, limit),
    queryFn: ({ signal }) => getMostBorrowed({ days, limit }, signal),
    refetchInterval: LIVE_MS * 2,
  });
}

export function useActivity(page = 1, pageSize = 10) {
  return useQuery({
    queryKey: dashboardKeys.activity(page, pageSize),
    queryFn: ({ signal }) => getActivity({ page, page_size: pageSize }, signal),
    placeholderData: keepPreviousData,
    refetchInterval: page === 1 ? LIVE_MS : false, // the newest page follows the library; an older page stays where it is
  });
}

export function useTrend(days = 30) {
  return useQuery({
    queryKey: dashboardKeys.trend(days),
    queryFn: ({ signal }) => getTrend({ days }, signal),
    refetchInterval: LIVE_MS * 2,
    placeholderData: keepPreviousData, // changing the range keeps the old line until the new one arrives
  });
}
