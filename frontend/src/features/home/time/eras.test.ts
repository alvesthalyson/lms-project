import { describe, expect, it } from "vitest";

import { ERAS, eraQuery, inEra, pickEra } from "./eras";

describe("ERAS", () => {
  it("cover every year exactly once, from the oldest book to today", () => {
    for (const year of [1, 1799, 1800, 1899, 1900, 1949, 1950, 1999, 2000, 2026]) {
      expect(ERAS.filter((era) => inEra(era, year))).toHaveLength(1);
    }
  });

  it("turn into the API's year filters, leaving out the open ends", () => {
    expect(eraQuery(ERAS[0]!)).toEqual({ year_to: 1799 });
    expect(eraQuery(ERAS[2]!)).toEqual({ year_from: 1900, year_to: 1949 });
    expect(eraQuery(ERAS[4]!)).toEqual({ year_from: 2000 });
  });
});

describe("pickEra", () => {
  const counts = { old: 0, "1800s": 4, early1900s: 0, late1900s: 9, now: 2 };

  it("only lands on an era that has books, all alike whatever the number of books", () => {
    const seen = new Set<string>();
    for (const r of [0, 0.2, 0.34, 0.5, 0.67, 0.99]) seen.add(pickEra(counts, () => r)!.id);
    expect([...seen].sort()).toEqual(["1800s", "late1900s", "now"]);
  });

  it("gives null when the library has no book with a year", () => {
    expect(pickEra({ old: 0, "1800s": 0, early1900s: 0, late1900s: 0, now: 0 })).toBeNull();
    expect(pickEra({})).toBeNull();
  });

  it("lands somewhere else when it is spun again, unless there is nowhere else", () => {
    for (const r of [0, 0.4, 0.8]) expect(pickEra(counts, () => r, "late1900s")!.id).not.toBe("late1900s");
    expect(pickEra({ ...counts, "1800s": 0, now: 0 }, () => 0, "late1900s")!.id).toBe("late1900s");
  });
});
