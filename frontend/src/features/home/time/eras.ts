/**
 * The "sphere of time": the books grouped by the era in which they were published, so a reader can let the sphere
 * choose a time to travel to. The boundaries are inclusive years, as the API's `year_from` / `year_to` filters.
 */
export interface Era {
  id: "old" | "1800s" | "early1900s" | "late1900s" | "now";
  /** First year of the era; none for the first one ("until 1799"). */
  from?: number;
  /** Last year of the era; none for the last one ("since 2000"). */
  to?: number;
}

export const ERAS: readonly Era[] = [
  { id: "old", to: 1799 },
  { id: "1800s", from: 1800, to: 1899 },
  { id: "early1900s", from: 1900, to: 1949 },
  { id: "late1900s", from: 1950, to: 1999 },
  { id: "now", from: 2000 },
];

/** The filter that lists the books of an era. */
export function eraQuery(era: Era): { year_from?: number; year_to?: number } {
  return { ...(era.from !== undefined ? { year_from: era.from } : {}), ...(era.to !== undefined ? { year_to: era.to } : {}) };
}

/** Whether `year` belongs to `era`. */
export function inEra(era: Era, year: number): boolean {
  return (era.from === undefined || year >= era.from) && (era.to === undefined || year <= era.to);
}

/**
 * Let the sphere choose: a random era among those that have books (`counts` is by era id). Eras with more books are
 * not favoured, so the reader gets to see the quiet corners of the library too. Null when no era has books.
 */
export function pickEra(counts: Readonly<Record<string, number>>, rng: () => number = Math.random, avoid?: Era["id"]): Era | null {
  const withBooks = ERAS.filter((era) => (counts[era.id] ?? 0) > 0);
  // spinning again should land somewhere else, when there is somewhere else
  const pool = withBooks.length > 1 && avoid ? withBooks.filter((era) => era.id !== avoid) : withBooks;
  if (pool.length === 0) return null;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]!;
}
