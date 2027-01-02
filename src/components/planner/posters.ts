import {
  barcode,
  box,
  dice,
  foilPaper,
  font,
  lift,
  navy,
  shrinkTo,
  sparkle,
  tape,
  turned,
  type Ctx,
} from "../passport/draw";
import { dayTone } from "./days";
import { drawPlan, gather, type Pictures, type PlanPicture } from "./picture";

// A plan as a picture to share, in several looks. Each is as tall as a story and grows with the plan.
type Day = PlanPicture["days"][number];
type Row = Day["bands"][number]["rows"][number];
// One round with its time, for the looks that show each on its own.
type Item = Row & { start: string; end?: string; closes: string };
type Painter = (ctx: Ctx, h: number, plan: PlanPicture, its: Pictures) => void;
type Look = {
  // How much room the plan takes.
  tall: (plan: PlanPicture) => number;
  paint: Painter;
};

const W = 1080,
  story = 1920;
const rose = "#c63d6b",
  late = "#b3261e",
  muted = "#5b7189";

const mix = (a: string, b: string, part: number) =>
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
const itemsOf = (day: Day): Item[] =>
  day.bands.flatMap(({ start, end, closes, rows }) =>
    rows.map((r) => ({ ...r, start, end, closes })),
  );
const inRows = <T>(list: T[], most = 3) =>
  Array.from({ length: Math.ceil(list.length / most) }, (_, i) =>
    list.slice(i * most, (i + 1) * most),
  );
const sum = <T>(list: T[], of: (one: T) => number) =>
  list.reduce((all, one) => all + of(one), 0);

function disc(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fill();
}
function heart(ctx: Ctx, x: number, y: number, size: number) {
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
function flower(ctx: Ctx, x: number, y: number, size: number, leaf: string) {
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
function portrait(
  ctx: Ctx,
  r: Row,
  x: number,
  y: number,
  w: number,
  h: number,
  round: number,
  its: Pictures,
) {
  const face = its.get(r.face ?? ""),
    sign = its.get(r.sign ?? "");
  const size = Math.max(w, h);
  ctx.save();
  box(ctx, x, y, w, h, round);
  ctx.clip();
  ctx.fillStyle = face ? "#f3ece4" : r.color;
  ctx.fillRect(x, y, w, h);
  ctx.imageSmoothingQuality = "high";
  if (face) ctx.drawImage(face, x + (w - size) / 2, y, size, size);
  else if (sign)
    ctx.drawImage(
      sign,
      x + w / 2 - size / 4,
      y + h / 2 - size / 4,
      size / 2,
      size / 2,
    );
  ctx.restore();
}
// The sign on its colour with the word beside it, around `x` or from there on.
function activity(
  ctx: Ctx,
  r: Row,
  x: number,
  y: number,
  size: number,
  most: number,
  its: Pictures,
  middle = true,
) {
  const sign = its.get(r.sign ?? "");
  const mark = size * 1.3,
    room = most - mark - 8;
  font(ctx, size, "body", 700);
  const wide = Math.min(room, ctx.measureText(r.activity).width);
  const from = middle ? x - (wide + mark + 8) / 2 : x;
  disc(ctx, from + mark / 2, y - size * 0.34, mark / 2, r.color);
  if (sign)
    ctx.drawImage(
      sign,
      from + mark * 0.2,
      y - size * 0.34 - mark * 0.3,
      mark * 0.6,
      mark * 0.6,
    );
  ctx.fillStyle = r.color;
  ctx.textAlign = "left";
  shrinkTo(ctx, r.activity, from + mark + 8, y, room, size, "body");
}
// The time people look for is large, its end small beside it.
function clock(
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
function times(ctx: Ctx, r: Row, x: number, y: number, size: number) {
  if (r.times < 2) return;
  disc(ctx, x, y, size, "#fff");
  disc(ctx, x, y, size - 5, rose);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  font(ctx, size * 0.9, "round", 700);
  ctx.fillText("×" + r.times, x, y + size * 0.32);
}
// What the picture is, in the middle. Returns where the next line would go.
function heading(
  ctx: Ctx,
  plan: PlanPicture,
  y: number,
  ink = navy,
  accent = rose,
  family: "round" | "script" = "round",
) {
  ctx.textAlign = "center";
  ctx.fillStyle = ink;
  shrinkTo(ctx, plan.title.join(""), W / 2, y, 800, 112, family);
  ctx.fillStyle = accent;
  shrinkTo(ctx, plan.event, W / 2, y + 74, 860, 48);
  ctx.fillStyle = ink;
  shrinkTo(ctx, plan.when, W / 2, y + 124, 860, 34);
  shrinkTo(ctx, plan.place, W / 2, y + 166, 860, 27, "body");
  return y + 200;
}
function footing(ctx: Ctx, plan: PlanPicture, y: number, ink: string) {
  ctx.textAlign = "center";
  ctx.fillStyle = ink;
  shrinkTo(ctx, plan.total, W / 2, y, 860, 34);
  if (plan.cost) shrinkTo(ctx, plan.cost, W / 2, y + 62, 860, 58);
}
function host(ctx: Ctx, y: number, ink: string) {
  ctx.textAlign = "center";
  ctx.fillStyle = ink;
  font(ctx, 26, "body", 700);
  ctx.fillText(location.host, W / 2, y);
}
const closing = (r: Item) => (r.closes ? "ปิดรอบ " + r.closes : "");

// A train above the clouds: a carriage for each day, and everybody looks out of a window.
const cell = 402;
const carriage = (day: Day) =>
  88 + Math.ceil(itemsOf(day).length / 3) * cell + 46;
function cloud(ctx: Ctx, x: number, y: number, s: number) {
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
const train: Look = {
  tall: (plan) => 424 + sum(plan.days, (d) => carriage(d) + 128) + 214,
  paint(ctx, h, plan, its) {
    const spare = h - this.tall(plan);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#a9dcfb");
    sky.addColorStop(0.45, "#dcefff");
    sky.addColorStop(0.8, "#ffe6ef");
    sky.addColorStop(1, "#ffd3e2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, h);
    // A rainbow behind the title.
    ctx.lineWidth = 26;
    ["#ffb3c6", "#ffd6a5", "#fff3b0", "#b9f0cf", "#b5dcff", "#d9c6ff"].forEach(
      (c, i) => {
        ctx.strokeStyle = c;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(W / 2, 700, 640 - i * 26, Math.PI, 0);
        ctx.stroke();
      },
    );
    ctx.globalAlpha = 1;
    const roll = dice(plan.event);
    for (let y = 90; y < h; y += 270) {
      ctx.globalAlpha = 0.75;
      cloud(ctx, roll() * 130, y + roll() * 90, 0.8 + roll() * 0.5);
      cloud(ctx, W - roll() * 130, y + 130 + roll() * 90, 0.8 + roll() * 0.5);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#ffffffd9";
    for (let i = 0; i < 26; i++)
      sparkle(ctx, roll() * W, roll() * h, 6 + roll() * 12);
    heading(ctx, plan, 168);
    let y = 424 + spare * 0.4;
    plan.days.forEach((day, i) => {
      const tone = dayTone(day.name),
        high = carriage(day),
        x = 40,
        w = W - x * 2,
        rows = inRows(itemsOf(day));
      // The rail lies on clouds.
      const rail = y + high + 62;
      for (let cx = -20; cx < W + 60; cx += 148)
        cloud(ctx, cx, rail + 46 + ((cx * 7) % 13), 0.9);
      ctx.fillStyle = "#b98a5e";
      for (let sx = 12; sx < W; sx += 62) {
        box(ctx, sx, rail - 2, 36, 20, 6);
        ctx.fill();
      }
      ctx.fillStyle = "#7c8ba1";
      ctx.fillRect(0, rail - 8, W, 9);
      if (!i) {
        // The first one has the chimney, with hearts for steam, and the lamp.
        ctx.fillStyle = mix(tone, "#000000", 0.18);
        box(ctx, 128, y - 62, 62, 76, 8);
        ctx.fill();
        ctx.fillStyle = tone;
        box(ctx, 112, y - 80, 94, 30, 14);
        ctx.fill();
        [
          [164, -116, 54, "#ff6f96"],
          [108, -172, 42, "#ff8fab"],
          [170, -222, 32, "#ff8fab"],
        ].forEach(([hx, hy, size, c]) => {
          ctx.fillStyle = c as string;
          heart(ctx, hx as number, y + (hy as number), size as number);
          ctx.fill();
        });
      } else {
        ctx.fillStyle = mix(tone, "#000000", 0.1);
        box(ctx, W / 2 - 90, y - 24, 180, 40, 14);
        ctx.fill();
      }
      for (const wx of [170, 300, W - 300, W - 170]) {
        disc(ctx, wx, y + high + 14, 44, "#4b5b73");
        disc(ctx, wx, y + high + 14, 28, "#e8eef5");
        ctx.fillStyle = tone;
        heart(ctx, wx, y + high + 14, 28);
        ctx.fill();
      }
      ctx.save();
      lift(ctx, "#33507a40", 34, 14);
      ctx.fillStyle = mix(tone, "#ffffff", 0.72);
      box(ctx, x, y, w, high, 58);
      ctx.fill();
      ctx.restore();
      ctx.save();
      box(ctx, x, y, w, high, 58);
      ctx.clip();
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, w, 88);
      ctx.fillRect(x, y + high - 34, w, 34);
      ctx.fillStyle = mix(tone, "#ffffff", 0.72);
      for (let sx = x; sx < x + w + 40; sx += 40)
        disc(ctx, sx, y + high - 36, 20, ctx.fillStyle as string);
      ctx.restore();
      if (!i) {
        disc(ctx, x + 6, y + high - 92, 34, tone);
        disc(ctx, x + 6, y + high - 92, 23, "#fff3b0");
      }
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      font(ctx, 54, "round", 700);
      ctx.fillText(day.name, x + 44, y + 63);
      ctx.textAlign = "right";
      font(ctx, 34, "round", 700);
      ctx.fillText(itemsOf(day).length + " รอบ", x + w - 44, y + 58);
      rows.forEach((row, n) => {
        const step = (w - 44) / 3;
        row.forEach((r, m) => {
          const cx = W / 2 + (m - (row.length - 1) / 2) * step,
            at = y + 112 + n * cell;
          ctx.save();
          lift(ctx, "#33507a33", 16, 6);
          ctx.fillStyle = "#fff";
          box(ctx, cx - 112, at, 224, 212, 44);
          ctx.fill();
          ctx.restore();
          portrait(ctx, r, cx - 100, at + 12, 200, 188, 34, its);
          ctx.fillStyle = "#fff";
          box(ctx, cx - 124, at + 200, 248, 18, 9);
          ctx.fill();
          times(ctx, r, cx + 104, at + 18, 32);
          clock(ctx, r, cx, at + 274, 56, navy);
          ctx.fillStyle = navy;
          ctx.textAlign = "center";
          shrinkTo(ctx, r.name, cx, at + 314, step - 24, 36);
          activity(ctx, r, cx, at + 348, 25, step - 20, its);
          ctx.fillStyle = late;
          ctx.textAlign = "center";
          shrinkTo(ctx, closing(r), cx, at + 381, step - 20, 25, "body");
        });
      });
      y += high + 128;
    });
    footing(ctx, plan, h - 132, navy);
    host(ctx, h - 28, navy);
  },
};

// A page of a diary, written by hand.
const line = 138;
const page = (day: Day) =>
  112 + sum(day.bands, (b) => b.rows.length * line) + 34;
const diary: Look = {
  tall: (plan) => 476 + sum(plan.days, page) + 330,
  paint(ctx, h, plan, its) {
    ctx.fillStyle = "#cfe3f7";
    ctx.fillRect(0, 0, W, h);
    ctx.fillStyle = "#ffffff8c";
    for (let y = 30, n = 0; y < h; y += 52, n++)
      for (let x = n % 2 ? 56 : 30; x < W; x += 52) {
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, 7);
        ctx.fill();
      }
    const x = 48,
      top = 74,
      w = W - x * 2,
      high = h - top - 82;
    for (const [dx, c] of [
      [16, "#f6b8c8"],
      [8, "#fff"],
    ] as const) {
      ctx.fillStyle = c;
      box(ctx, x + dx, top + dx, w, high, 38);
      ctx.fill();
    }
    ctx.save();
    lift(ctx, "#2b4a6e40", 36, 12);
    ctx.fillStyle = "#fffdf6";
    box(ctx, x, top, w, high, 38);
    ctx.fill();
    ctx.restore();
    ctx.save();
    box(ctx, x, top, w, high, 38);
    ctx.clip();
    ctx.fillStyle = "#dfeaf4";
    for (let gy = top + 46; gy < top + high; gy += 46)
      ctx.fillRect(x, gy, w, 1.5);
    for (let gx = x + 46; gx < x + w; gx += 46)
      ctx.fillRect(gx, top, 1.5, high);
    ctx.restore();
    // The rings it hangs on.
    for (let rx = x + 78; rx < x + w - 50; rx += 88) {
      disc(ctx, rx, top + 34, 13, "#b9cde0");
      ctx.strokeStyle = "#8fa5bd";
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(rx, top + 32);
      ctx.bezierCurveTo(rx - 22, top + 6, rx - 16, top - 40, rx + 2, top - 30);
      ctx.stroke();
    }
    turned(ctx, W / 2, top + 168, -1.4, 1, () => {
      ctx.fillStyle = "#fff0a3";
      box(ctx, -300, -32, 600, 58, 20);
      ctx.fill();
    });
    heading(ctx, plan, top + 186, navy, rose, "script");
    flower(ctx, 156, top + 156, 92, "#ffb3c6");
    flower(ctx, 214, top + 222, 54, "#c9b6f2");
    ctx.fillStyle = "#ff8fab";
    turned(ctx, W - 166, top + 150, 14, 1, () => {
      heart(ctx, 0, 0, 76);
      ctx.fill();
    });
    ctx.fillStyle = "#ffcf5c";
    sparkle(ctx, W - 226, top + 214, 26);
    let y = 476 + (h - this.tall(plan)) * 0.3;
    plan.days.forEach((day, d) => {
      const tone = dayTone(day.name),
        soft = mix(tone, "#ffffff", 0.78);
      turned(ctx, x + 226, y + 44, d % 2 ? 1 : -1.6, 1, () => {
        ctx.fillStyle = mix(tone, "#ffffff", 0.3);
        ctx.beginPath();
        // Torn at both ends.
        for (let i = 0; i <= 8; i++)
          ctx.lineTo(-186 + (i % 2 ? 9 : 0), -36 + i * 9);
        for (let i = 8; i >= 0; i--)
          ctx.lineTo(186 - (i % 2 ? 9 : 0), -36 + i * 9);
        ctx.fill();
        ctx.fillStyle = "#ffffff38";
        for (let sx = -160; sx < 170; sx += 44) ctx.fillRect(sx, -36, 20, 72);
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.save();
        lift(ctx, mix(tone, "#000000", 0.2), 5, 2);
        font(ctx, 48, "round", 700);
        ctx.fillText(day.name, 0, 17);
        ctx.restore();
      });
      if (d % 2) flower(ctx, W - 130, y + 44, 74, mix(tone, "#ffffff", 0.55));
      else {
        ctx.fillStyle = mix(tone, "#ffffff", 0.5);
        heart(ctx, W - 130, y + 44, 56);
        ctx.fill();
        heart(ctx, W - 182, y + 62, 32);
        ctx.fill();
      }
      let at = y + 112;
      day.bands.forEach((band) => {
        const high = band.rows.length * line,
          middle = at + high / 2;
        ctx.strokeStyle = tone;
        ctx.lineWidth = 5;
        heart(ctx, x + 56, middle - 2, 46);
        ctx.stroke();
        ctx.fillStyle = soft;
        turned(ctx, x + 212, middle + 2, -1, 1, () => {
          box(ctx, -118, -22, 250, 36, 14);
          ctx.fill();
        });
        clock(
          ctx,
          band,
          x + 102,
          middle + 10,
          64,
          mix(tone, "#1b2f55", 0.35),
          false,
        );
        ctx.fillStyle = late;
        font(ctx, 29, "body", 700);
        if (band.closes)
          ctx.fillText("ปิดรอบ " + band.closes, x + 104, middle + 52);
        band.rows.forEach((r, n) => {
          const ry = at + n * line + line / 2,
            px = x + 436;
          turned(ctx, px, ry, n % 2 ? 3.5 : -3.5, 1, () => {
            ctx.save();
            lift(ctx, "#24314a38", 14, 5);
            ctx.fillStyle = "#fff";
            ctx.fillRect(-52, -58, 104, 116);
            ctx.restore();
            portrait(ctx, r, -45, -51, 90, 90, 4, its);
          });
          turned(ctx, px, ry - 58, -6, 0.42, () =>
            tape(ctx, 0, 0, 0, mix(tone, "#ffffff", 0.5)),
          );
          times(ctx, r, px + 52, ry + 42, 25);
          ctx.fillStyle = navy;
          ctx.textAlign = "left";
          shrinkTo(ctx, r.name, px + 80, ry + 4, 380, 60, "script");
          activity(ctx, r, px + 80, ry + 47, 28, 210, its, false);
          ctx.fillStyle = muted;
          ctx.textAlign = "right";
          shrinkTo(ctx, r.amount, x + w - 40, ry + 47, 220, 28, "body");
        });
        at += high;
      });
      y += page(day);
    });
    // What it comes to, on a note.
    turned(ctx, W / 2, h - 236, -1, 1, () => {
      ctx.save();
      lift(ctx, "#24314a33", 22, 9);
      ctx.fillStyle = "#fff3b8";
      ctx.fillRect(-400, -74, 800, plan.cost ? 166 : 110);
      ctx.restore();
      tape(ctx, 0, -76, -2, "#f8b4c6");
      ctx.translate(-W / 2, 0);
      footing(ctx, plan, -2, navy);
    });
    host(ctx, h - 104, muted);
  },
};

// Photocards on foil, in three columns.
const card = 452;
const shelf = (day: Day) =>
  102 + Math.ceil(itemsOf(day).length / 3) * card + 22;
const cards: Look = {
  tall: (plan) => 430 + sum(plan.days, shelf) + 216,
  paint(ctx, h, plan, its) {
    foilPaper(ctx, W, h);
    const roll = dice(plan.when);
    for (let i = 0; i < h / 90; i++) {
      ctx.fillStyle = ["#ff9dbb66", "#a8c8ff66", "#c8b0ff66"][i % 3];
      heart(ctx, roll() * W, roll() * h, 26 + roll() * 46);
      ctx.fill();
    }
    heading(ctx, plan, 178, "#4a3a78");
    let y = 430 + (h - this.tall(plan)) * 0.4;
    plan.days.forEach((day) => {
      const tone = dayTone(day.name),
        step = 336;
      ctx.fillStyle = tone;
      box(ctx, W / 2 - 180, y, 360, 74, 37);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      font(ctx, 46, "round", 700);
      ctx.fillText(day.name, W / 2, y + 54);
      for (const side of [-1, 1]) {
        ctx.fillStyle = tone;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(W / 2 + side * 340 - 130, y + 35, 260, 4);
        ctx.globalAlpha = 1;
        heart(ctx, W / 2 + side * 210, y + 37, 30);
        ctx.fill();
      }
      inRows(itemsOf(day)).forEach((row, n) =>
        row.forEach((r, m) => {
          const cx = W / 2 + (m - (row.length - 1) / 2) * step,
            cy = y + 102 + n * card + 212;
          turned(ctx, cx, cy, ((m + n) % 2 ? 1 : -1) * 1.1, 1, () => {
            ctx.save();
            lift(ctx, "#4a3a7845", 26, 10);
            ctx.fillStyle = "#fff";
            box(ctx, -156, -212, 312, 426, 30);
            ctx.fill();
            ctx.restore();
            portrait(ctx, r, -142, -198, 284, 250, 20, its);
            // The light on the film.
            ctx.save();
            box(ctx, -142, -198, 284, 250, 20);
            ctx.clip();
            const shine = ctx.createLinearGradient(-142, -198, 142, 52);
            shine.addColorStop(0.18, "#ffffff00");
            shine.addColorStop(0.3, "#ffffff5c");
            shine.addColorStop(0.36, "#ffd9f052");
            shine.addColorStop(0.46, "#ffffff00");
            ctx.fillStyle = shine;
            ctx.fillRect(-142, -198, 284, 250);
            ctx.restore();
            times(ctx, r, 134, -192, 32);
            ctx.fillStyle = tone;
            box(ctx, -128, 20, 256, 66, 33);
            ctx.fill();
            clock(ctx, r, 0, 69, 50, "#fff");
            ctx.fillStyle = navy;
            ctx.textAlign = "center";
            shrinkTo(ctx, r.name, 0, 128, 270, 40);
            activity(ctx, r, 0, 163, 25, 270, its);
            ctx.fillStyle = late;
            ctx.textAlign = "center";
            shrinkTo(ctx, closing(r), 0, 195, 270, 25, "body");
          });
        }),
      );
      y += shelf(day);
    });
    footing(ctx, plan, h - 138, "#4a3a78");
    host(ctx, h - 30, "#4a3a78");
  },
};

// A receipt coming out of a smiling till.
const entry = 96;
const bill = (day: Day) =>
  74 + sum(day.bands, (b) => 74 + b.rows.length * entry) + 26;
const receipt: Look = {
  tall: (plan) =>
    738 +
    sum(plan.days, bill) +
    (plan.sums?.length ?? 0) * 52 +
    (plan.cost ? 104 : 0) +
    380,
  paint(ctx, h, plan, its) {
    ctx.fillStyle = "#ffeef2";
    ctx.fillRect(0, 0, W, h);
    ctx.fillStyle = "#ffb9cb5c";
    for (let gx = 0; gx < W; gx += 120) ctx.fillRect(gx, 0, 60, h);
    for (let gy = 0; gy < h; gy += 120) ctx.fillRect(0, gy, W, 60);
    const x = 108,
      w = W - x * 2,
      top = 300,
      end = h - 96,
      left = x + 54,
      right = x + w - 54;
    // The till.
    ctx.save();
    lift(ctx, "#8e2f5250", 36, 14);
    ctx.fillStyle = "#ff9db5";
    box(ctx, 54, 84, W - 108, 262, 70);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffc4d2";
    box(ctx, 84, 108, W - 168, 150, 50);
    ctx.fill();
    ctx.fillStyle = "#a63a5c";
    box(ctx, 84, 284, W - 168, 34, 17);
    ctx.fill();
    for (const side of [-1, 1]) {
      disc(ctx, W / 2 + side * 92, 166, 17, "#5a2338");
      disc(ctx, W / 2 + side * 92 - 5, 160, 6, "#fff");
      disc(ctx, W / 2 + side * 150, 200, 26, "#ff8fab");
      ctx.fillStyle = "#fff";
      heart(ctx, W / 2 + side * 356, 184, 62);
      ctx.fill();
    }
    ctx.strokeStyle = "#5a2338";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(W / 2 - 21, 182, 21, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2 + 21, 182, 21, 0.15, Math.PI - 0.15);
    ctx.stroke();
    // The paper, cut in points at the foot.
    ctx.save();
    lift(ctx, "#8e2f5240", 30, 12);
    ctx.fillStyle = "#fffdf9";
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + w, top);
    ctx.lineTo(x + w, end);
    for (let i = 23; i >= 0; i--)
      ctx.lineTo(x + (i * w) / 24, end + (i % 2 ? 22 : 0));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const shade = ctx.createLinearGradient(0, top, 0, top + 44);
    shade.addColorStop(0, "#7a2b453d");
    shade.addColorStop(1, "#7a2b4500");
    ctx.fillStyle = shade;
    ctx.fillRect(x, top, w, 44);
    const tear = (y: number) => {
      ctx.strokeStyle = "#e3a3b5";
      ctx.lineWidth = 4;
      ctx.setLineDash([4, 14]);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const pair = (a: string, b: string, y: number, size: number) => {
      ctx.textAlign = "right";
      font(ctx, size, "round", 700);
      ctx.fillText(b, right, y);
      const room = right - left - ctx.measureText(b).width - 30;
      ctx.textAlign = "left";
      shrinkTo(ctx, a, left, y, room, size);
    };
    const spare = h - this.tall(plan);
    let y = heading(ctx, plan, top + 178 + spare * 0.12) + 24;
    tear(y);
    y += 20 + spare * 0.1;
    plan.days.forEach((day) => {
      const tone = dayTone(day.name);
      ctx.fillStyle = tone;
      ctx.textAlign = "center";
      font(ctx, 44, "round", 700);
      ctx.fillText("♥ " + day.name + " ♥", W / 2, y + 54);
      let at = y + 74;
      day.bands.forEach((band) => {
        clock(ctx, band, left, at + 54, 54, tone, false);
        ctx.fillStyle = late;
        ctx.textAlign = "right";
        font(ctx, 29, "body", 700);
        if (band.closes) ctx.fillText("ปิดรอบ " + band.closes, right, at + 50);
        at += 74;
        band.rows.forEach((r) => {
          portrait(ctx, r, left, at + 4, 78, 78, 39, its);
          ctx.textAlign = "right";
          ctx.fillStyle = muted;
          font(ctx, 29, "body", 700);
          ctx.fillText(r.amount, right, at + 56);
          const room = right - left - 98 - ctx.measureText(r.amount).width - 24;
          const name = r.name + (r.times > 1 ? " ×" + r.times : "");
          ctx.fillStyle = navy;
          ctx.textAlign = "left";
          shrinkTo(ctx, name, left + 98, at + 38, room, 38);
          activity(ctx, r, left + 98, at + 74, 26, room, its, false);
          at += entry;
        });
      });
      y += bill(day);
      tear(y - 8);
    });
    ctx.fillStyle = navy;
    plan.sums?.forEach(([a, b]) => pair(a, b, (y += 52), 32));
    if (plan.cost) {
      ctx.fillStyle = rose;
      pair("รวม", plan.cost, (y += 92), 62);
      y += 12;
    }
    const foot = end - 226;
    tear(foot);
    barcode(ctx, plan.event + plan.total, left, foot + 36, 420, 92);
    ctx.fillStyle = muted;
    ctx.textAlign = "left";
    font(ctx, 26, "body", 700);
    ctx.fillText(location.host, left, foot + 170);
    turned(ctx, right - 118, foot + 92, -9, 1, () => {
      ctx.strokeStyle = rose;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, 92, 0, 7);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 80, 0, 7);
      ctx.stroke();
      ctx.fillStyle = rose;
      heart(ctx, 0, -32, 46);
      ctx.fill();
      ctx.textAlign = "center";
      shrinkTo(ctx, "แล้วเจอกัน", 0, 28, 138, 38, "script");
    });
  },
};

// A game from long ago.
const dot = 6;
const quest = 126;
const menu = (day: Day) =>
  92 + sum(day.bands, (b) => 66 + b.rows.length * quest) + 30;
function bits(ctx: Ctx, rows: string[], x: number, y: number, s: number) {
  rows.forEach((row, n) =>
    [...row].forEach((c, m) => {
      if (c !== ".") ctx.fillRect(x + m * s, y + n * s, s, s);
    }),
  );
}
const love = [
  ".##.##.",
  "#######",
  "#######",
  "#######",
  ".#####.",
  "..###..",
  "...#...",
];
const next = ["#...", "##..", "###.", "####", "###.", "##..", "#..."];
const puff = [
  ".....####.......",
  "...########.##..",
  ".##############.",
  "################",
  ".##############.",
];
// A window of the game: steps for corners and a double edge.
function frame(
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
const pixel: Look = {
  tall: (plan) => 476 + sum(plan.days, (d) => menu(d) + 34) + 290,
  paint(ctx, h, plan, its) {
    const sky = [
      "#8fc7ff",
      "#a3d3ff",
      "#b8deff",
      "#cfe8ff",
      "#e6e6ff",
      "#ffe3f1",
    ];
    sky.forEach((c, i) => {
      ctx.fillStyle = c;
      const from = Math.round((h * i) / sky.length / dot) * dot;
      ctx.fillRect(0, from, W, h);
    });
    const roll = dice(plan.place);
    ctx.fillStyle = "#ffffffd9";
    for (let y = 40; y < h; y += 250)
      for (const x of [-60 + roll() * 120, W - 130 - roll() * 90])
        bits(
          ctx,
          puff,
          Math.round(x / 10) * 10,
          y + Math.round(roll() * 9) * 10,
          11,
        );
    frame(ctx, 70, 64, W - 140, 348, "#ffd0e0", "#fff8ec");
    heading(ctx, plan, 196, "#2b2f5b");
    ctx.fillStyle = "#ff6f96";
    bits(ctx, love, 118, 112, 11);
    bits(ctx, love, W - 118 - 77, 112, 11);
    let y = 476 + (h - this.tall(plan)) * 0.4;
    plan.days.forEach((day) => {
      const tone = dayTone(day.name),
        high = menu(day),
        x = 44,
        w = W - x * 2;
      frame(ctx, x, y, w, high, mix(tone, "#ffffff", 0.55), "#fffdf6");
      ctx.fillStyle = tone;
      ctx.fillRect(x + dot * 4, y + dot * 4, w - dot * 8, 72);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      font(ctx, 48, "round", 700);
      ctx.fillText(day.name, x + 52, y + 77);
      // A heart for each round.
      const count = Math.min(8, itemsOf(day).length);
      for (let i = 0; i < count; i++)
        bits(ctx, love, x + w - 50 - (i + 1) * 48, y + 42, 5);
      let at = y + 92;
      day.bands.forEach((band, b) => {
        if (b) {
          ctx.fillStyle = "#2b2f5b33";
          for (let dx = x + 48; dx < x + w - 48; dx += 24)
            ctx.fillRect(dx, at + 6, 12, 6);
        }
        ctx.fillStyle = tone;
        bits(ctx, next, x + 48, at + 25, 6);
        clock(ctx, band, x + 88, at + 66, 56, tone, false);
        ctx.fillStyle = late;
        ctx.textAlign = "right";
        font(ctx, 32, "body", 700);
        if (band.closes)
          ctx.fillText("ปิดรอบ " + band.closes, x + w - 50, at + 62);
        at += 66;
        band.rows.forEach((r) => {
          const px = x + 88,
            py = at + 20;
          ctx.fillStyle = "#2b2f5b";
          ctx.fillRect(px, py + dot, 96, 96 - dot * 2);
          ctx.fillRect(px + dot, py, 96 - dot * 2, 96);
          portrait(ctx, r, px + dot, py + dot, 84, 84, 0, its);
          const name = r.name + (r.times > 1 ? " ×" + r.times : "");
          ctx.fillStyle = "#2b2f5b";
          ctx.textAlign = "left";
          shrinkTo(ctx, name, px + 118, py + 46, 560, 46);
          activity(ctx, r, px + 118, py + 84, 29, 400, its, false);
          ctx.fillStyle = muted;
          ctx.textAlign = "right";
          shrinkTo(ctx, r.amount, x + w - 50, py + 84, 260, 30, "body");
          at += quest;
        });
      });
      y += high + 34;
    });
    frame(
      ctx,
      150,
      h - 268,
      W - 300,
      plan.cost ? 172 : 112,
      "#ffe08a",
      "#fff8ec",
    );
    footing(ctx, plan, h - 198, "#2b2f5b");
    host(ctx, h - 40, "#2b2f5b");
  },
};

export const looks = {
  train: ["รถไฟ", train],
  diary: ["สมุด", diary],
  cards: ["การ์ด", cards],
  receipt: ["ใบเสร็จ", receipt],
  pixel: ["พิกเซล", pixel],
  praew: ["แพรว", undefined],
} satisfies Record<string, [string, Look | undefined]>;
export type LookName = keyof typeof looks;

export async function drawPoster(name: LookName, plan: PlanPicture) {
  const look: Look | undefined = looks[name][1];
  if (!look) return drawPlan(plan);
  const its = await gather([
    ...plan.days.flatMap((d) =>
      d.bands.flatMap((b) => b.rows.flatMap((r) => [r.face, r.sign])),
    ),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = Math.max(story, Math.ceil(look.tall(plan)));
  look.paint(canvas.getContext("2d")!, canvas.height, plan, its);
  return canvas;
}
