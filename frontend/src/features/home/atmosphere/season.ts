/**
 * The calendar of the library: which season or festivity the date is in. The Home dresses itself for it (lights at
 * Christmas, cherry petals in spring, falling leaves in autumn) and the forest of the tale follows.
 */
export type Event = "christmas" | "winter" | "sakura" | "autumn" | "none";

/** Month (1-12) and day of a date, as one comparable number: 1224 is the 24th of December. */
function md(date: Date): number {
  return (date.getMonth() + 1) * 100 + date.getDate();
}

export function eventOn(date: Date): Event {
  const d = md(date);
  if (d >= 1201 || d <= 106) return "christmas"; // 1 Dec - 6 Jan
  if (d <= 228) return "winter";
  if (d >= 320 && d <= 425) return "sakura";
  if (d >= 1001) return "autumn"; // 1 Oct - 30 Nov
  return "none";
}

/** A date typed in the panel (`YYYY-MM-DD`) as a local date at noon; null when it is not a date. */
export function parseDay(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(y, m - 1, d, 12);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

export function formatDay(date: Date): string {
  const p = (n: number): string => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** Days that show each look, for the quick buttons of the presenter (month, day). */
export const PRESET_DAYS: Readonly<Record<Exclude<Event, "none"> | "summer", readonly [number, number]>> = {
  christmas: [12, 24],
  winter: [1, 20],
  sakura: [4, 5],
  autumn: [10, 20],
  summer: [7, 15],
};

export function presetDay(kind: keyof typeof PRESET_DAYS, year: number): string {
  const [m, d] = PRESET_DAYS[kind];
  return formatDay(new Date(year, m - 1, d, 12));
}
