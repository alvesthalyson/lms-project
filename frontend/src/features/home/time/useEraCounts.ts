import { useQueries } from "@tanstack/react-query";

import { listBooks } from "@/features/books/api";

import { ERAS, eraQuery } from "./eras";

/** How many books each era has: one tiny request per era (only the total is read). */
export function useEraCounts(): { counts: Record<string, number>; loading: boolean; failed: boolean; retry: () => void } {
  const results = useQueries({
    queries: ERAS.map((era) => ({
      queryKey: ["books", "era", era.id],
      queryFn: ({ signal }: { signal?: AbortSignal }) => listBooks({ ...eraQuery(era), page_size: 1 }, signal),
      staleTime: 60_000,
    })),
  });
  const counts = Object.fromEntries(ERAS.map((era, i) => [era.id, results[i]?.data?.count ?? 0]));
  return {
    counts,
    loading: results.some((r) => r.isLoading),
    failed: results.some((r) => r.isError),
    retry: () => results.forEach((r) => void r.refetch()),
  };
}
