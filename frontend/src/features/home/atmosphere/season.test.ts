import { describe, expect, it } from "vitest";

import { eventOn, formatDay, parseDay, presetDay } from "./season";

const on = (m: number, d: number) => eventOn(new Date(2026, m - 1, d, 12));

describe("eventOn", () => {
  it("knows Christmas (1 Dec - 6 Jan), winter, cherry blossom, summer, hanabi (August), Halloween (October) and autumn", () => {
    expect([on(12, 1), on(12, 25), on(1, 6)]).toEqual(["christmas", "christmas", "christmas"]);
    expect([on(1, 7), on(2, 28)]).toEqual(["winter", "winter"]);
    expect([on(3, 19), on(3, 20), on(4, 25), on(4, 26)]).toEqual(["none", "sakura", "sakura", "none"]);
    expect([on(6, 15), on(9, 30)]).toEqual(["none", "none"]);
    expect([on(7, 31), on(8, 1), on(8, 31), on(9, 1)]).toEqual(["none", "hanabi", "hanabi", "none"]);
    expect([on(9, 30), on(10, 1), on(10, 31), on(11, 1), on(11, 30)]).toEqual(["none", "halloween", "halloween", "autumn", "autumn"]);
  });

  it("has a date for every look of the presenter's quick buttons", () => {
    const year = 2026;
    expect(eventOn(parseDay(presetDay("christmas", year))!)).toBe("christmas");
    expect(eventOn(parseDay(presetDay("winter", year))!)).toBe("winter");
    expect(eventOn(parseDay(presetDay("sakura", year))!)).toBe("sakura");
    expect(eventOn(parseDay(presetDay("autumn", year))!)).toBe("autumn");
    expect(eventOn(parseDay(presetDay("hanabi", year))!)).toBe("hanabi");
    expect(eventOn(parseDay(presetDay("halloween", year))!)).toBe("halloween");
    expect(eventOn(parseDay(presetDay("summer", year))!)).toBe("none");
  });
});

describe("parseDay / formatDay", () => {
  it("reads a typed date and writes it back", () => {
    const d = parseDay("2026-04-05")!;
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 3, 5]);
    expect(formatDay(d)).toBe("2026-04-05");
  });

  it("refuses what is not a real date", () => {
    expect(parseDay("")).toBeNull();
    expect(parseDay("2026-13-01")).toBeNull();
    expect(parseDay("2026-02-30")).toBeNull();
    expect(parseDay("05/04/2026")).toBeNull();
  });
});
