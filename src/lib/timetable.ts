// Finds who is where and when in the picture of a timetable. The words come from the text reader in
// app/admin/readTimetable.ts. Nothing here needs a browser, so the tests can run it.
export type Word = {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  confidence: number;
};
type Box = Pick<Word, "x0" | "y0" | "x1" | "y1">;
type Point = { x: number; y: number };
// One name on the sheet. It is empty where a name should be but could not be read.
export type FoundName = {
  name: string;
  // Not letter for letter the name of a member. Worth a look.
  unsure: boolean;
  day?: string;
  start?: string;
  end?: string;
  // The booth, on sheets that have several.
  activity?: string;
  box: Box;
};

// Letters come out dark on white whatever their colours were, and most of the drawing goes.
// `size` is the length the letters are measured against, the side of a square as large as the
// picture.
export function onlyLetters(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
) {
  const count = width * height;
  const size = Math.sqrt(count);
  const grey = new Float32Array(count);
  for (let i = 0; i < count; i++)
    grey[i] =
      0.3 * rgba[i * 4] + 0.59 * rgba[i * 4 + 1] + 0.11 * rgba[i * 4 + 2];
  // The ground behind a letter: the mean around it, then once more without what is far from that.
  const radius = Math.max(4, Math.round(size * 0.0078));
  const around = mean(grey, width, height, radius);
  const near = new Float32Array(count);
  const ground = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    near[i] = Math.abs(grey[i] - around[i]) < 40 ? 1 : 0;
    ground[i] = grey[i] * near[i];
  }
  const share = mean(near, width, height, radius);
  const level = mean(ground, width, height, radius);
  const ink = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const behind = share[i] > 0.001 ? level[i] / share[i] : grey[i];
    ink[i] = Math.min(255, Math.abs(grey[i] - behind) * 2.2);
  }

  // Joined pieces the size of a letter stay. Frames, shadows and specks do not.
  const out = new Uint8Array(count).fill(255);
  const seen = new Uint8Array(count);
  const queue = new Int32Array(count);
  const tall = size * 0.04;
  const dark = 105;
  for (let first = 0; first < count; first++) {
    if (seen[first] || ink[first] <= dark) continue;
    let end = 0;
    queue[end++] = first;
    seen[first] = 1;
    let left = width,
      right = 0,
      top = height,
      bottom = 0;
    for (let at = 0; at < end; at++) {
      const x = queue[at] % width,
        y = (queue[at] - x) / width;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      for (let v = Math.max(0, y - 1); v <= Math.min(height - 1, y + 1); v++)
        for (let u = Math.max(0, x - 1); u <= Math.min(width - 1, x + 1); u++) {
          const i = v * width + u;
          if (seen[i] || ink[i] <= dark) continue;
          seen[i] = 1;
          queue[end++] = i;
        }
    }
    if (end < 4 || bottom - top >= tall || right - left >= tall * 2.2) continue;
    for (let at = 0; at < end; at++) out[queue[at]] = 255 - ink[queue[at]];
  }
  return out;
}
// The mean of the square around every point, one direction after the other.
function mean(from: Float32Array, width: number, height: number, r: number) {
  const rows = new Float32Array(from.length);
  const out = new Float32Array(from.length);
  const slide = (
    a: Float32Array,
    b: Float32Array,
    start: number,
    step: number,
    length: number,
  ) => {
    let sum = 0,
      n = 0;
    for (let i = 0; i < length + r; i++) {
      if (i < length) {
        sum += a[start + i * step];
        n++;
      }
      if (i > 2 * r) {
        sum -= a[start + (i - 2 * r - 1) * step];
        n--;
      }
      if (i >= r) b[start + (i - r) * step] = sum / n;
    }
  };
  for (let y = 0; y < height; y++) slide(from, rows, y * width, 1, width);
  for (let x = 0; x < width; x++) slide(rows, out, x, width, height);
  return out;
}

const middle = (b: Box): Point => ({
  x: (b.x0 + b.x1) / 2,
  y: (b.y0 + b.y1) / 2,
});
const around = (boxes: Box[]): Box => ({
  x0: Math.min(...boxes.map((b) => b.x0)),
  y0: Math.min(...boxes.map((b) => b.y0)),
  x1: Math.max(...boxes.map((b) => b.x1)),
  y1: Math.max(...boxes.map((b) => b.y1)),
});
const median = (list: number[]) =>
  [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0;

type Line = { text: string; words: Word[]; y: number; height: number };
function linesOf(words: Word[]) {
  const rows: Word[][] = [];
  for (const word of [...words].sort((a, b) => middle(a).y - middle(b).y)) {
    const row = rows.at(-1);
    // A dash is flat, and would never join the times it stands between by its own height.
    const like = /[\p{L}\d]/u.test(word.text) || !row ? [word] : row;
    const height = Math.max(...like.map((w) => w.y1 - w.y0));
    if (
      row &&
      middle(word).y - middle(row.at(-1)!).y < height * 0.35 &&
      middle(word).y - middle(row[0]).y < height * 0.7
    )
      row.push(word);
    else rows.push([word]);
  }
  return rows.map((row): Line => {
    row.sort((a, b) => a.x0 - b.x0);
    return {
      words: row,
      text: row.map((w) => w.text).join(" "),
      y: median(row.map((w) => middle(w).y)),
      height: median(row.map((w) => w.y1 - w.y0)),
    };
  });
}
// The part of the picture a match in the text of a line came from.
function boxOf(line: Line, from: number, length: number) {
  let at = 0;
  const hit = line.words.filter((word) => {
    const start = at;
    at += word.text.length + 1;
    return start < from + length && start + word.text.length > from;
  });
  return around(hit);
}

type Mark<T> = { value: T; box: Box; row: number };
type Time = { start: string; end?: string };
const clock = (h: string, m: string) => h.padStart(2, "0") + ":" + m;
const oneTime = String.raw`(?<!\d)([01]?\d|2[0-3]) ?[:.] ?([0-5]\d)(?!\d)`;
function timesOf(lines: Line[]) {
  const find = (pattern: RegExp) =>
    lines.flatMap((line, row) =>
      [...line.text.matchAll(pattern)].flatMap((m): Mark<Time>[] => {
        const start = clock(m[1], m[2]);
        const end = m[3] && clock(m[3], m[4]);
        if (end && end <= start) return [];
        return [
          {
            value: { start, end: end || undefined },
            box: boxOf(line, m.index, m[0].length),
            row,
          },
        ];
      }),
    );
  const spans = find(new RegExp(oneTime + " ?[-–—~] ?" + oneTime, "g"));
  return spans.length ? spans : find(new RegExp(oneTime, "g"));
}

const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC";
const month = `(${months.replaceAll(" ", "|")})[A-Z]*`;
const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const dayPatterns = [
  // 8 JANUARY, but not the 10 of 8 - 10 JANUARY, which is the whole event.
  new RegExp(String.raw`(?<!\d|\d ?[-–—&,] ?)(\d{1,2}) ?${month}`, "g"),
  new RegExp(String.raw`${month}\.? ?(\d{1,2})(?!\d| ?[-–—&,] ?\d)`, "g"),
  /(?<![\d/])(\d{1,2})\/(\d{1,2})(?!\d)/g,
  /(?<![A-Z])(SUN|MON|TUES?|WED(?:NES)?|THU(?:RS)?|FRI|SAT(?:UR)?)(?:DAY)?(?![A-Z])/g,
  /(?<![A-Z])DAY ?([1-9])(?!\d)/g,
  // Thai months come out as nonsense, but the numbers on both sides are right.
  /(?<!\d|\d ?[-–—&,] ?)(\d{1,2}) [^\d\s]\S* (?:20|25)\d\d(?!\d)/g,
];
function daysOf(lines: Line[], days: string[]) {
  const on = (date: number, inMonth?: number) =>
    days.find(
      (d) =>
        Number(d.slice(8)) === date &&
        (!inMonth || Number(d.slice(5, 7)) === inMonth),
    );
  const monthOf = (name: string) =>
    months.split(" ").indexOf(name.slice(0, 3)) + 1;
  const read: ((m: RegExpMatchArray) => string | undefined)[] = [
    (m) => on(Number(m[1]), monthOf(m[2])),
    (m) => on(Number(m[2]), monthOf(m[1])),
    (m) => on(Number(m[1]), Number(m[2])),
    (m) => {
      const day = weekdays.indexOf(m[1].slice(0, 3));
      const same = days.filter((d) => new Date(d).getUTCDay() === day);
      return same.length === 1 ? same[0] : undefined;
    },
    (m) => days[Number(m[1]) - 1],
    (m) => on(Number(m[1])),
  ];
  return lines.flatMap((line, row) => {
    const text = line.text.toUpperCase();
    // The first way that works for a line is enough. FRIDAY 8 JANUARY is one day, not two.
    for (const [i, pattern] of dayPatterns.entries()) {
      const marks = [...text.matchAll(pattern)].flatMap((m): Mark<string>[] => {
        const value = read[i](m);
        return value
          ? [{ value, box: boxOf(line, m.index, m[0].length), row }]
          : [];
      });
      if (marks.length) return marks;
    }
    return [];
  });
}

const closest = <T>(marks: Mark<T>[], far: (at: Point) => number) =>
  marks.reduce<Mark<T> | undefined>(
    (best, mark) =>
      !best || far(middle(mark.box)) < far(middle(best.box)) ? mark : best,
    undefined,
  );
// The smallest step between marks that follow one another.
function stepOf(places: number[]) {
  const sorted = [...places].sort((a, b) => a - b);
  const steps = sorted.slice(1).map((p, i) => p - sorted[i]);
  return Math.min(...steps.filter((s) => s > 4), Infinity);
}

// Rounds that start over begin another day, even where its date could not be read. It is the one
// after the day above, or before the day below. Left without a value, somebody has to say.
function missedDays(
  times: Mark<Time>[],
  headings: Mark<string>[],
  days: string[],
): Mark<string | undefined>[] {
  const rows = [...new Set(times.map((t) => t.row))]
    .sort((a, b) => a - b)
    .map((row) => times.filter((t) => t.row === row));
  const read = rows.map((row, i) => {
    const from = i ? rows[i - 1][0].row : -1;
    return headings.filter((h) => h.row > from && h.row < row[0].row).at(-1);
  });
  // Days beside the rounds, or none at all, say nothing about what is missing.
  if (!read.some(Boolean) || rows.some((row) => row.length < 2)) return [];
  const starts = (row: Mark<Time>[]) => row.map((t) => t.value.start).sort();
  const found = read.map((h) => h?.value);
  const free = (day?: string) =>
    day && !read.some((h) => h?.value === day) ? day : undefined;
  const missed: Mark<string | undefined>[] = [];
  const add = (i: number, value?: string) => {
    found[i] = value;
    const { x0, x1, y0, y1 } = around(rows[i].map((t) => t.box));
    missed.push({
      value,
      row: rows[i][0].row - 0.5,
      box: { x0, x1, y0: y0 - (y1 - y0) * 2, y1: y0 - (y1 - y0) },
    });
  };
  rows.forEach((row, i) => {
    if (read[i] || !i) return;
    if (starts(row)[0] > starts(rows[i - 1]).at(-1)!) found[i] = found[i - 1];
    else add(i, free(found[i - 1] && days[days.indexOf(found[i - 1]!) + 1]));
  });
  if (!read[0] && found[1])
    if (starts(rows[1])[0] <= starts(rows[0]).at(-1)!)
      add(0, free(days[days.indexOf(found[1]) - 1]));
  return missed;
}

// One picture, ready to answer which day and time a spot on it belongs to. `known` is what the
// event is called and where it is, which stands on every sheet and names no activity.
export function timetable(words: Word[], days: string[], known = "") {
  const clear = words.filter(
    (w) => /[\p{L}\d&–—-]/u.test(w.text) && w.y1 > w.y0 && w.confidence > 20,
  );
  const lines = linesOf(clear);
  const times = timesOf(lines);
  const dates = daysOf(lines, days);
  const headings: Mark<string | undefined>[] = [
    ...dates,
    ...missedDays(times, dates, days),
  ];
  // Rounds side by side with the names below them, or one under another with the names beside.
  const inRow = (row: number) => times.filter((t) => t.row === row);
  const across = times.some((t) => inRow(t.row).length > 1);
  const firstTime = Math.min(...times.map((t) => t.box.y0));

  function dayAt(at: Point) {
    if (days.length === 1) return { value: days[0] };
    const beside = headings.filter((h) => h.box.x1 < at.x);
    // Days down the left side, under one row of times.
    if (
      across &&
      beside.length > 1 &&
      beside.every((h) => h.box.y0 > firstTime) &&
      new Set(times.map((t) => t.row)).size === 1
    )
      return closest(beside, (m) => Math.abs(m.y - at.y));
    const above = headings.filter((h) => middle(h.box).y < at.y);
    const last = Math.max(...above.map((h) => h.row));
    return closest(
      above.filter((h) => h.row === last),
      (m) => Math.abs(m.x - at.x),
    );
  }
  // The times of one row. One that was not read comes from another day, if the rest of that day
  // has the same rounds.
  function columnsOf(row: number) {
    const own = inRow(row);
    const step = stepOf(own.map((t) => middle(t.box).x));
    const off = (a: Mark<Time>, b: Mark<Time>) =>
      Math.abs(middle(a.box).x - middle(b.box).x) / step;
    const all = [...own];
    for (const other of new Set(times.map((t) => t.row))) {
      const theirs = inRow(other);
      const pairs = own.flatMap((a) =>
        theirs
          .filter((b) => off(a, b) < 0.3)
          .map((b) => a.value.start === b.value.start),
      );
      if (pairs.length > 1 && pairs.every(Boolean))
        all.push(...theirs.filter((t) => all.every((a) => off(a, t) > 0.6)));
    }
    return { step, columns: all };
  }
  function timeAt(at: Point, heading?: { value?: string; box?: Box }) {
    const top = heading?.box ? middle(heading.box).y : 0;
    if (across) {
      // Below its own day. Days down the side share the row above them all.
      let above = times.filter((t) => middle(t.box).y < at.y);
      const own = above.filter((t) => middle(t.box).y > top);
      if (own.length) above = own;
      if (!above.length) return undefined;
      const { step, columns } = columnsOf(Math.max(...above.map((t) => t.row)));
      const best = closest(columns, (m) => Math.abs(m.x - at.x));
      return best && Math.abs(middle(best.box).x - at.x) < step * 0.75
        ? best
        : undefined;
    }
    const beside = times.filter((t) => t.box.x1 < at.x);
    const step = stepOf(beside.map((t) => middle(t.box).y));
    const best = closest(beside, (m) => Math.abs(m.y - at.y));
    if (best && Math.abs(middle(best.box).y - at.y) < step * 0.75) return best;
    // A list: the time, then the names of that round.
    return closest(
      times.filter((t) => middle(t.box).y < at.y && t.box.x1 >= at.x),
      (m) => at.y - m.y,
    );
  }
  // With the times down the side, each column can be a booth with its name on top.
  function boothAt(at: Point) {
    if (across || !times.length || times.every((t) => t.box.x1 >= at.x))
      return undefined;
    const head = lines
      .map((line) => ({ ...line, words: line.words.filter(spans(at.x)) }))
      .filter(
        (line) =>
          line.y < firstTime &&
          firstTime - line.y < line.height * 5 &&
          !headings.some((h) => middle(h.box).y === line.y) &&
          line.words.some((w) => /\p{L}{3}/u.test(w.text)),
      )
      .at(-1);
    return head?.words.map((w) => w.text).join(" ");
  }
  function spotAt(x: number, y: number) {
    const day = dayAt({ x, y });
    const time = timeAt({ x, y }, day);
    return {
      day: day?.value,
      ...time?.value,
      activity: boothAt({ x, y }),
    };
  }

  const at = (box: Box) => {
    const { x, y } = middle(box);
    return { ...spotAt(x, y), box };
  };
  function names(roster: string[]) {
    const found = across ? grid(roster) : [];
    // Without a grid to go by, only what looks like a name counts.
    if (!found.length)
      for (const word of clear) {
        const hit = memberIn(word.text, roster, 1);
        if (hit && hit.name.length > 1 && (hit.sure || word.confidence > 60))
          found.push({ name: hit.name, unsure: !hit.sure, ...at(boxed(word)) });
      }
    return found.filter(
      (a, i) =>
        !a.name ||
        !a.start ||
        !found.some(
          (b, j) =>
            j < i &&
            a.name === b.name &&
            a.day === b.day &&
            a.start === b.start &&
            a.activity === b.activity,
        ),
    );
  }
  // Rounds side by side: every column has a name on every line of its day.
  function grid(roster: string[]) {
    const found: FoundName[] = [];
    const rows = [...new Set(times.map((t) => t.row))].sort((a, b) => a - b);
    const known = new Set(roster.map(letters));
    for (const [i, row] of rows.entries()) {
      const top = Math.max(...inRow(row).map((t) => t.box.y1));
      const below = [...times, ...headings]
        .filter((m) => m.row > row && (i + 1 < rows.length || m.box.y0 > top))
        .map((m) => m.box.y0);
      const bottom = Math.min(Infinity, ...below);
      const { step, columns } = columnsOf(row);
      const inside = words.filter(
        (w) => letters(w.text) && middle(w).y > top && middle(w).y < bottom,
      );
      const inColumn = (w: Word) =>
        columns.some((t) => Math.abs(middle(t.box).x - middle(w).x) < step / 2);
      const names = inside.filter((w) => known.has(letters(w.text)));
      const sure = names.some(inColumn) ? names.filter(inColumn) : names;
      const height = median(sure.map((w) => w.y1 - w.y0));
      const levels: number[][] = [];
      for (const y of sure.map((w) => middle(w).y).sort((a, b) => a - b))
        if (levels.length && y - levels.at(-1)!.at(-1)! < height * 0.6)
          levels.at(-1)!.push(y);
        else levels.push([y]);
      for (const level of levels) {
        // A single name on a wide sheet is more likely part of the drawing.
        if (level.length < Math.min(2, columns.length / 4)) continue;
        const y = median(level);
        // A column whose time was not read. The day is all there is to say.
        for (const word of names)
          if (
            !inColumn(word) &&
            letters(word.text).length > 1 &&
            Math.abs(middle(word).y - y) < height * 0.75
          )
            found.push({
              ...nameFrom([word], roster),
              day: spotAt(middle(word).x, y).day,
              box: boxed(word),
            });
        for (const column of columns) {
          const x = middle(column.box).x;
          const here = inside
            .filter(
              (w) =>
                Math.abs(middle(w).x - x) < step / 2 &&
                Math.abs(middle(w).y - y) < height * 0.75,
            )
            .sort((a, b) => a.x0 - b.x0);
          found.push({
            ...nameFrom(here, roster),
            ...at(
              here.length
                ? around(here)
                : {
                    x0: x - step * 0.3,
                    x1: x + step * 0.3,
                    y0: y - height / 2,
                    y1: y + height / 2,
                  },
            ),
            ...column.value,
          });
        }
      }
    }
    return found;
  }
  return {
    names,
    spotAt,
    title: () => titleOf(lines, dates, firstTime, known),
  };
}
const boxed = ({ x0, y0, x1, y1 }: Word): Box => ({ x0, y0, x1, y1 });
// The name in one cell. It may have been read in pieces, or be somebody new.
function nameFrom(words: Word[], roster: string[]) {
  const hits = [
    ...words.map((w) => memberIn(w.text, roster)),
    memberIn(words.map((w) => w.text).join(""), roster),
  ].filter((hit) => hit !== undefined);
  // A lone L is a member, but beside another name it is a piece of something else.
  const best =
    hits.find((hit) => hit.sure && hit.name.length > 1) ??
    hits.find((hit) => hit.name.length > 1) ??
    hits[0];
  if (best)
    return {
      name: best.name,
      unsure: !best.sure || (best.name.length === 1 && words.length > 1),
    };
  const clear = words.find(
    (w) => w.confidence > 80 && letters(w.text).length > 2,
  );
  const text = clear ? letters(clear.text) : "";
  return { name: text && text[0] + text.slice(1).toLowerCase(), unsure: true };
}
const spans = (x: number) => (word: Word) => {
  const slack = (word.y1 - word.y0) * 1.5;
  return word.x0 - slack < x && word.x1 + slack > x;
};

const letters = (text: string) =>
  text
    .toUpperCase()
    .replaceAll("VV", "W")
    .replace(/[^A-Z]/g, "");
// Who a word stands for. A letter or two may be wrong as long as only one member comes close.
export function memberIn(text: string, roster: string[], wrong = 2) {
  const word = letters(text);
  if (!word) return undefined;
  const exact = roster.find((name) => letters(name) === word);
  if (exact) return { name: exact, sure: true };
  if (word.length < 3) return undefined;
  const near = roster
    .filter((name) => letters(name).length > 2)
    .map((name) => ({ name, off: distance(word, letters(name)) }))
    .sort((a, b) => a.off - b.off);
  const [first, second] = near;
  const most = Math.min(word.length, letters(first?.name ?? "").length);
  return first &&
    first.off <= Math.min(wrong, most - 3, 2) &&
    (!second || second.off > first.off)
    ? { name: first.name, sure: false }
    : undefined;
}
// The same activity on a new sheet, give or take a misread letter or two.
export function sameActivity(a: string, b: string) {
  const [x, y] = [letters(a), letters(b)];
  return x.length > 3 && y.length > 3 && distance(x, y) <= 2;
}
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        row[j] + 1,
        next[j - 1] + 1,
        row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length];
}

// The largest line above the table that is not the name of the event, a date or a place.
const notTitle =
  /SCHEDULE|MEMBER|TIME ?TABLE|BNK|CGM|HALL|MALL|PLAZA|PARK|TICKET|ROUND|FLOOR|EVENT/i;
const dateWords = new RegExp(
  String.raw`\b(?:${month}|(?:SUN|MON|TUE|WED|THU|FRI|SAT)[A-Z]*DAY)\b`,
  "gi",
);
function titleOf(
  lines: Line[],
  headings: Mark<string>[],
  firstTime: number,
  known: string,
) {
  const common = known.split(/\s+/).map(letters).filter(Boolean);
  const dates = new Set(headings.map((h) => h.row));
  const top = Number.isFinite(firstTime)
    ? firstTime
    : Math.min(...headings.map((h) => h.box.y0));
  const parts = lines
    .filter((line, row) => line.y < top && !dates.has(row))
    .flatMap((line) => {
      // Words far apart are not one title.
      const groups: Word[][] = [];
      for (const word of line.words) {
        const last = groups.at(-1);
        if (last && word.x0 - last.at(-1)!.x1 < (word.y1 - word.y0) * 1.8)
          last.push(word);
        else groups.push([word]);
      }
      return groups;
    })
    .map((group) => {
      // Bits of drawing at either end read as a letter or two.
      const real = (w: Word) => w.confidence > 45 && /\p{L}{2}/u.test(w.text);
      return group.slice(group.findIndex(real), group.findLastIndex(real) + 1);
    })
    .filter((group) => group.length)
    .map((group) => {
      const text = group.map((w) => w.text).join(" ");
      const sure = Math.min(...group.map((w) => w.confidence)) / 100;
      const height = median(group.map((w) => w.y1 - w.y0));
      return { text, weight: height * Math.min(text.length, 12) * sure };
    })
    .filter(
      ({ text }) =>
        /[A-Z]{3}/i.test(text.replace(dateWords, "")) &&
        !notTitle.test(text) &&
        !text.split(" ").every((w) => common.includes(letters(w))) &&
        !new RegExp(String.raw`\d ?${month}`, "i").test(text),
    );
  return parts.sort((a, b) => b.weight - a.weight)[0]?.text ?? "";
}
