import { box, font, type Ctx } from "../passport/draw";
import type { Pictures } from "./picture";

// What the pictures to share are drawn with, those of a plan and those of a party.
export const rose = "#c63d6b",
  late = "#b3261e",
  muted = "#5b7189";

export const mix = (a: string, b: string, part: number) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.round(
        parseInt(a.slice(i, i + 2), 16) * (1 - part) +
          parseInt(b.slice(i, i + 2), 16) * part,
      )
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

export function disc(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
}
export function heart(ctx: Ctx, x: number, y: number, size: number) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(
    x - s * 1.5,
    y - s * 0.1,
    x - s * 0.8,
    y - s * 1.2,
    x,
    y - s * 0.4,
  );
  ctx.bezierCurveTo(
    x + s * 0.8,
    y - s * 1.2,
    x + s * 1.5,
    y - s * 0.1,
    x,
    y + s * 0.9,
  );
  ctx.closePath();
}
export function flower(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  leaf: string,
) {
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - 0.3;
    disc(
      ctx,
      x + Math.cos(a) * size * 0.3,
      y + Math.sin(a) * size * 0.3,
      size * 0.25,
      leaf,
    );
  }
  disc(ctx, x, y, size * 0.17, "#ffd766");
}

// The portrait, or the sign of the activity for a guest without one.
export function portrait(
  ctx: Ctx,
  r: { face?: string; sign?: string; color: string },
  x: number,
  y: number,
  w: number,
  h: number,
  round: number,
  its: Pictures,
) {
  const face = its.get(r.face ?? ""),
    sign = its.get(r.sign ?? "");
  ctx.save();
  box(ctx, x, y, w, h, round);
  ctx.clip();
  ctx.fillStyle = face ? "#f3ece4" : r.color;
  ctx.fillRect(x, y, w, h);
  ctx.imageSmoothingQuality = "high";
  const size = Math.max(w, h);
  if (face) {
    const scale = Math.max(w / face.width, h / face.height),
      wide = face.width * scale;
    ctx.drawImage(face, x + (w - wide) / 2, y, wide, face.height * scale);
  } else if (sign)
    ctx.drawImage(
      sign,
      x + w / 2 - size / 4,
      y + h / 2 - size / 4,
      size / 2,
      size / 2,
    );
  ctx.restore();
}

// The time people look for is large, its end small beside it.
export function clock(
  ctx: Ctx,
  { start, end }: { start: string; end?: string },
  x: number,
  y: number,
  size: number,
  color: string,
  middle = true,
) {
  const small = size * 0.5,
    rest = end ? "–" + end : "";
  font(ctx, small, "round", 700);
  const more = rest ? ctx.measureText(rest).width + 6 : 0;
  font(ctx, size, "round", 700);
  const wide = ctx.measureText(start).width;
  const from = middle ? x - (wide + more) / 2 : x;
  ctx.textAlign = "left";
  ctx.fillStyle = color;
  ctx.fillText(start, from, y);
  font(ctx, small, "round", 700);
  ctx.fillText(rest, from + wide + 6, y);
  return wide + more;
}

export function cloud(ctx: Ctx, x: number, y: number, s: number) {
  // In one piece, so a see-through one has no seams.
  ctx.beginPath();
  for (const [dx, dy, r] of [
    [-92, 8, 44],
    [-42, -24, 60],
    [26, -36, 70],
    [86, 2, 48],
    [0, 14, 56],
  ]) {
    ctx.moveTo(x + (dx + r) * s, y + dy * s);
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, 7);
  }
  ctx.fillStyle = "#fff";
  ctx.fill();
}

export const dot = 6;

export function bits(
  ctx: Ctx,
  rows: string[],
  x: number,
  y: number,
  s: number,
) {
  rows.forEach((row, n) =>
    [...row].forEach((c, m) => {
      if (c !== ".") ctx.fillRect(x + m * s, y + n * s, s, s);
    }),
  );
}
export const love = [
  ".##.##.",
  "#######",
  "#######",
  "#######",
  ".#####.",
  "..###..",
  "...#...",
];

export const puff = [
  ".....####.......",
  "...########.##..",
  ".##############.",
  "################",
  ".##############.",
];
// A window of the game: steps for corners and a double edge.
export function frame(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  edge: string,
  fill: string,
) {
  const steps = (by: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + by + dot * 2, y + by, w - by * 2 - dot * 4, h - by * 2);
    ctx.fillRect(x + by, y + by + dot * 2, w - by * 2, h - by * 2 - dot * 4);
    ctx.fillRect(
      x + by + dot,
      y + by + dot,
      w - by * 2 - dot * 2,
      h - by * 2 - dot * 2,
    );
  };
  steps(0, "#2b2f5b");
  steps(dot, edge);
  steps(dot * 2, "#2b2f5b");
  steps(dot * 3, fill);
}
