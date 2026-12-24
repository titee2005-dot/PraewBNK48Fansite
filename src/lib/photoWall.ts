type Size = {
  src: string;
  name: string;
  credit: string;
  width: number;
  height: number;
};
export type Place = { column: number; row: number; rows: number };
/** One column is this many rows wide. */
export const steps = 20;
// The caption, the frame and the space under a print, for a column of about 325px.
const frame = 0.29,
  photoWidth = 0.94;

// The same photo always gets the same number, so the server and the browser agree on the wall.
function chance(text: string) {
  let n = 2166136261;
  for (let i = 0; i < text.length; i++)
    n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822507);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

// Photos of one day, or from one photographer, look better apart.
const alike = (a: Size, b: Size) =>
  (a.name === b.name ? 1.5 : 0) + (a.credit === b.credit ? 1 : 0);

/**
 * Hangs the photos so that no two rows look alike. Each time it takes the lowest column and picks,
 * from the next few photos, the one that differs most from the prints around that spot.
 */
export function hang(photos: Size[], columns: number): Place[] {
  type Print = Place & { photo: Size; flat: boolean };
  const places: Place[] = [];
  const last: (Print | undefined)[] = Array(columns).fill(undefined);
  const end = (c: number) => (last[c] ? last[c].row + last[c].rows : 0);
  const left = photos.map((photo, i) => ({ photo, i }));
  while (left.length) {
    let column = 0;
    for (let c = 1; c < columns; c++) if (end(c) < end(column)) column = c;
    const row = end(column),
      above = last[column],
      sides = [last[column - 1], last[column + 1]].filter((p) => !!p);
    let best = Infinity,
      pick = 0,
      print: Print | undefined;
    left.slice(0, 16).forEach(({ photo, i }, k) => {
      const shape = photo.width / photo.height,
        flat = shape > 1.1;
      for (const trim of flat ? [shape] : [shape, 0.75, 0.8, 0.9, 1]) {
        if (trim < shape) continue;
        const rows = Math.round((photoWidth / trim + frame) * steps);
        let cost =
          // Photos keep close to their order, and most stay untrimmed.
          k * 0.12 +
          (photos.length - left.length - i > 12 ? -4 : 0) +
          (trim - shape) * 2.2 +
          chance(photo.src + trim + columns);
        for (const near of sides) {
          const gap = Math.abs(near.row + near.rows - row - rows) / steps;
          cost += Math.max(0, 0.32 - gap) * 16;
          if (Math.abs(near.rows - rows) < 5) cost += 1.4;
          if (near.flat && flat) cost += 2;
          cost += alike(near.photo, photo);
        }
        for (const other of last)
          if (
            other &&
            other !== above &&
            Math.abs(other.row + other.rows - row - rows) < 3
          )
            cost += 2;
        if (above) {
          if (Math.abs(above.rows - rows) < 5) cost += 1.4;
          if (above.flat && flat) cost += 2;
          cost += alike(above.photo, photo);
        }
        if (cost < best) {
          best = cost;
          pick = k;
          print = { column, row, rows, photo, flat };
        }
      }
    });
    const [{ i }] = left.splice(pick, 1);
    last[column] = print;
    places[i] = { column, row, rows: print!.rows };
  }
  return places;
}
