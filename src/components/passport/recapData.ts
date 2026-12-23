import type { Station } from "@/content/events";
import type { Stamp } from "./store";

const dayOf = (date: string) => Date.parse(date) / 864e5;
const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
    day: "numeric",
    timeZone: "UTC",
    ...options,
  });
const long = formatter({ month: "long" }),
  short = formatter({ month: "short" });
export const longDate = (e: Station) =>
  e.endDate && e.endDate !== e.date
    ? long.formatRange(new Date(e.date), new Date(e.endDate))
    : long.format(new Date(e.date));
export const shortDate = (e: Station) => short.format(new Date(e.date));
export const shortDay = (day: number) => short.format(new Date(day * 864e5));
export const daysTo = (e: Station, today: string) =>
  Math.round(dayOf(e.date) - dayOf(today));

// The seven days that held the most events. A day without one is a stop the train passes.
function busiest(trips: Station[]) {
  let best: Station[] = [];
  for (const from of trips) {
    const start = dayOf(from.date);
    const inside = trips.filter((e) => {
      const d = dayOf(e.date) - start;
      return d >= 0 && d < 7;
    });
    if (inside.length > best.length) best = inside;
  }
  if (best.length < 3) return undefined;
  const start = dayOf(best[0].date);
  const days = dayOf(best.at(-1)!.date) - start + 1;
  const stops = Array.from({ length: days }, (_, i) => {
    const day = start + i;
    const here = best.filter((e) => dayOf(e.date) === day);
    return here.length ? here.map((event) => ({ day, event })) : [{ day }];
  }).flat() as { day: number; event?: Station }[];
  return { count: best.length, days, stops };
}
// Everything the recap tells, worked out from the fan's own stamps, oldest first.
export function recapOf(trips: Station[], stamps: Record<string, Stamp>) {
  const byMonth = new Map<string, Station[]>();
  for (const e of trips) {
    const key = e.date.slice(0, 7);
    byMonth.set(key, [...(byMonth.get(key) ?? []), e]);
  }
  const [monthKey, inMonth] = [...byMonth].reduce(
    (a, b) => (b[1].length > a[1].length ? b : a),
    ["", []] as [string, Station[]],
  );
  const span =
    trips.length > 1 ? dayOf(trips.at(-1)!.date) - dayOf(trips[0].date) : 0;
  // The note with the most to say.
  const noted = trips
    .map((event) => ({
      event,
      note: stamps[String(event.id)]?.note?.trim() ?? "",
    }))
    .reduce((a, b) => (b.note.length > a.note.length ? b : a), {
      event: trips[0],
      note: "",
    });
  return {
    span,
    every: trips.length > 2 ? Math.round(span / (trips.length - 1)) : 0,
    month: { key: monthKey, events: inMonth },
    week: busiest(trips),
    noted: noted.note ? noted : undefined,
  };
}
export type RecapFacts = ReturnType<typeof recapOf>;

// Where the stations of the whole year lie, back and forth like a line on a map.
// All numbers are parts of a picture 540 wide.
export function lineOf(count: number, tall = 716) {
  const [cols, size] =
    count <= 6
      ? [2, 124]
      : count <= 12
        ? [3, 96]
        : count <= 20
          ? [4, 86]
          : count <= 35
            ? [5, 68]
            : [6, 54];
  const rows = Math.ceil(count / cols);
  const step = Math.min(
    count <= 6 ? 230 : 180,
    (tall - size - 40) / Math.max(1, rows - 1),
  );
  const edge = size / 2 + 41,
    out = size / 2 + 19,
    bend = Math.min(40, step / 2);
  const wide = (540 - edge * 2) / (cols - 1);
  const spots = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols),
      col = row % 2 ? cols - 1 - (i % cols) : i % cols;
    return { x: edge + col * wide, y: size / 2 + 8 + row * step };
  });
  let path = `M-20 ${spots[0].y}H${spots[0].x}`;
  spots.slice(1).forEach(({ x, y }, i) => {
    const from = spots[i];
    if (y === from.y) path += "H" + x;
    else {
      const side = from.x > 270 ? 1 : -1;
      const far = from.x + side * out,
        near = far - side * bend;
      path += `H${near}Q${far} ${from.y} ${far} ${from.y + bend}V${y - bend}Q${far} ${y} ${near} ${y}H${x}`;
    }
  });
  path += rows % 2 ? "H560" : "H-20";
  return {
    size,
    spots,
    path,
    height: (rows - 1) * step + size + 40,
    // Closer than this the dates would run into the next row.
    dated: step >= size + 30,
  };
}
