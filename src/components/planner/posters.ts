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
import {
  bits,
  clock,
  cloud,
  disc,
  dot,
  flower,
  frame,
  heart,
  love,
  mix,
  muted,
  portrait,
  puff,
  rose,
} from "./shapes";

// Each look lays out its own content before fitting the shared 4:5 frame.
type Day = PlanPicture["days"][number];
type Row = Day["bands"][number]["rows"][number];
// One round with its time, for the looks that show each on its own.
type Item = Row & { start: string; end?: string };
type Painter = (ctx: Ctx, h: number, plan: PlanPicture, its: Pictures) => void;
type Look = {
  // How much room the plan takes.
  tall: (plan: PlanPicture) => number;
  paint: Painter;
};

const W = 1080,
  H = 1350;
const itemsOf = (day: Day): Item[] =>
  day.bands.flatMap(({ start, end, rows }) =>
    rows.map((r) => ({ ...r, start, end })),
  );
const inRows = <T>(list: T[], most = list.length === 4 ? 2 : 3) =>
  Array.from({ length: Math.ceil(list.length / most) }, (_, i) =>
    list.slice(i * most, (i + 1) * most),
  );
const sum = <T>(list: T[], of: (one: T) => number) =>
  list.reduce((all, one) => all + of(one), 0);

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
  shrinkTo(ctx, plan.title.join(" "), W / 2, y, 740, 86, family);
  ctx.fillStyle = accent;
  shrinkTo(ctx, plan.event, W / 2, y + 72, 740, 46);
  ctx.fillStyle = ink;
  shrinkTo(ctx, plan.place, W / 2, y + 124, 740, 32, "body");
  if (plan.when) shrinkTo(ctx, plan.when, W / 2, y + 168, 740, 28, "body");
  return y + 200;
}
function footing(ctx: Ctx, plan: PlanPicture, y: number, ink: string, gap = 80) {
  ctx.textAlign = "center";
  ctx.fillStyle = ink;
  shrinkTo(ctx, plan.total, W / 2, y, 860, 34);
  if (!plan.ticketLabel) return;
  const side = ctx.measureText(plan.total).width / 2 + 26;
  ctx.fillStyle = mix(ink, "#ffffff", 0.65);
  for (const direction of [-1, 1]) {
    ctx.fillRect(W / 2 + direction * side, y - 14, direction * 72, 3);
    disc(ctx, W / 2 + direction * (side + 78), y - 13, 5, ctx.fillStyle);
  }
  ctx.fillStyle = ink;
  shrinkTo(ctx, plan.ticketLabel, W / 2, y + gap, 690, 56);
}
function signature(ctx: Ctx, y: number, ink: string, right?: number) {
  ctx.save();
  ctx.textAlign = right === undefined ? "center" : "right";
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.74;
  font(ctx, 21, "body", 600);
  ctx.fillText("Beside Praew", right ?? W / 2, y, 180);
  ctx.restore();
}

// Long plans use the same cover and footer, with a compact schedule between them.
const denseHeight = (day: Day) => 78 + Math.ceil(itemsOf(day).length / 3) * 174;
const isDense = (plan: PlanPicture) =>
  plan.days.length > 1 || sum(plan.days, (day) => itemsOf(day).length) > 4;
function schedule(
  ctx: Ctx,
  plan: PlanPicture,
  its: Pictures,
  top: number,
  bottom: number,
  width: number,
  rails = false,
) {
  const heightNeeded = sum(plan.days, denseHeight);
  const scale = Math.min(1, (bottom - top) / heightNeeded);
  ctx.save();
  ctx.translate(W / 2, top + (bottom - top - heightNeeded * scale) / 2);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, 0);
  width /= scale;
  let y = 0;
  for (const day of plan.days) {
    const tone = dayTone(day.name);
    const left = (W - width) / 2;
    const height = denseHeight(day);
    if (rails) {
      const track = y + height - 5;
      ctx.fillStyle = "#7c8ba1";
      ctx.fillRect(left, track, width, 4);
      for (const wheel of [48, 96, width - 96, width - 48]) {
        disc(ctx, left + wheel, track - 15, 16, navy);
        disc(ctx, left + wheel, track - 15, 8, "#fff");
      }
      if (day === plan.days[0]) {
        ctx.fillStyle = tone;
        box(ctx, left + 64, y - 34, 42, 44, 6);
        ctx.fill();
        box(ctx, left + 55, y - 42, 60, 14, 6);
        ctx.fill();
        ctx.fillStyle = rose;
        heart(ctx, left + 86, y - 66, 30);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#ffffffed";
    box(ctx, left, y, width, height - 16, 24);
    ctx.fill();
    ctx.fillStyle = tone;
    box(ctx, left, y, width, 54, 24);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    font(ctx, 32, "body", 700);
    ctx.fillText(day.label ?? day.name, W / 2, y + 38);
    inRows(itemsOf(day)).forEach((row, i) => {
      const step = width / row.length;
      const at = y + 64 + i * 174;
      row.forEach((r, j) => {
        const x = left + (j + 0.5) * step;
        if (j) {
          ctx.fillStyle = "#24476b23";
          ctx.fillRect(left + j * step, at + 6, 2, 146);
        }
        ctx.fillStyle = navy;
        ctx.textAlign = "center";
        shrinkTo(
          ctx,
          [r.start, r.end].filter(Boolean).join(" – "),
          x,
          at + 33,
          step - 18,
          35,
        );
        const name = r.name;
        font(ctx, 30, "body", 700);
        const room = Math.min(ctx.measureText(name).width, step - 76);
        portrait(ctx, r, x - room / 2 - 26, at + 54, 44, 44, 22, its);
        ctx.textAlign = "center";
        ctx.fillStyle = navy;
        shrinkTo(ctx, name, x + 26, at + 87, step - 76, 30, "body");
        activity(ctx, r, x, at + 137, 29, step - 20, its);
      });
    });
    y += height;
  }
  ctx.restore();
}

// A train above the clouds: a carriage for each day, and everybody looks out of a window.
const cell = 402;
const carriage = (day: Day) =>
  88 + Math.ceil(itemsOf(day).length / 3) * cell + 46;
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
      ctx.fillText(day.label ?? day.name, x + 44, y + 63);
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
          clock(ctx, r, cx, at + 274, 56, navy);
          ctx.fillStyle = navy;
          ctx.textAlign = "center";
          shrinkTo(ctx, r.name, cx, at + 320, step - 24, 38);
          activity(ctx, r, cx, at + 365, 28, step - 20, its);
        });
      });
      y += high + 128;
    });
    footing(ctx, plan, h - 160, navy);
    signature(ctx, h - 34, navy);
  },
};

// A page of a diary, written by hand.
const line = 138;
const page = (day: Day) =>
  112 + sum(day.bands, (b) => b.rows.length * line) + 34;
const diary: Look = {
  tall: (plan) => 476 + sum(plan.days, page) + 364,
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
    ctx.save();
    if (!plan.days.length) ctx.translate(0, -26);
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
    ctx.restore();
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
        ctx.fillText(day.label ?? day.name, 0, 17, 330);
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
          ctx.fillStyle = navy;
          ctx.textAlign = "left";
          shrinkTo(ctx, r.name, px + 80, ry + 4, 380, 60, "script");
          activity(ctx, r, px + 80, ry + 47, 28, 345, its, false);
        });
        at += high;
      });
      y += page(day);
    });
    // What it comes to, on a note.
    turned(ctx, W / 2, h - 252, -1, 1, () => {
      ctx.save();
      lift(ctx, "#24314a33", 22, 9);
      ctx.fillStyle = "#fff3b8";
      ctx.fillRect(-400, -74, 800, plan.ticketLabel ? 184 : 110);
      ctx.restore();
      tape(ctx, 0, -76, -2, "#f8b4c6");
      ctx.translate(-W / 2, 0);
      footing(ctx, plan, -4, navy);
    });
    signature(ctx, h - 105, navy);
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
      const x = roll() * W,
        y = roll() * h,
        size = 26 + roll() * 46;
      if (y > h - 235 && Math.abs(x - W / 2) < 300) continue;
      heart(ctx, x, y, size);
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
      ctx.fillText(day.label ?? day.name, W / 2, y + 54, 300);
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
            ctx.fillStyle = tone;
            box(ctx, -128, 20, 256, 66, 33);
            ctx.fill();
            clock(ctx, r, 0, 69, 50, "#fff");
            ctx.fillStyle = navy;
            ctx.textAlign = "center";
            shrinkTo(ctx, r.name, 0, 134, 270, 40);
            activity(ctx, r, 0, 163, 25, 270, its);
          });
        }),
      );
      y += shelf(day);
    });
    footing(ctx, plan, h - 160, "#4a3a78");
    signature(ctx, h - 34, "#4a3a78");
  },
};

// A receipt coming out of a smiling till.
const receipt: Look = {
  tall: () => H,
  paint(ctx, h, plan, its) {
    ctx.fillStyle = "#ffeef2";
    ctx.fillRect(0, 0, W, h);
    ctx.fillStyle = "#ffb9cb5c";
    for (let gx = 0; gx < W; gx += 120) ctx.fillRect(gx, 0, 60, h);
    for (let gy = 0; gy < h; gy += 120) ctx.fillRect(0, gy, W, 60);
    const x = 66,
      w = W - x * 2,
      top = 162,
      end = h - 48,
      left = x + 54,
      right = x + w - 54;
    // The till.
    ctx.save();
    ctx.translate(0, -18);
    ctx.scale(1, 0.6);
    ctx.save();
    lift(ctx, "#8e2f5250", 36, 14);
    ctx.fillStyle = "#ff9db5";
    box(ctx, 24, 84, W - 48, 262, 70);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffc4d2";
    box(ctx, 84, 108, W - 168, 150, 50);
    ctx.fill();
    ctx.fillStyle = "#a63a5c";
    box(ctx, 46, 284, W - 92, 34, 17);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(W / 2, 88);
    ctx.scale(0.78, 0.78);
    ctx.translate(-W / 2, -178);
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
    ctx.restore();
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
    ctx.textAlign = "center";
    ctx.fillStyle = navy;
    shrinkTo(ctx, plan.title.join(" "), W / 2, top + 78, w - 80, 62);
    ctx.fillStyle = rose;
    shrinkTo(ctx, plan.event, W / 2, top + 130, w - 80, 39);
    ctx.fillStyle = muted;
    shrinkTo(ctx, plan.place, W / 2, top + 171, w - 80, 29, "body");
    const foot = end - 174;
    tear(top + 192);
    schedule(ctx, plan, its, top + 206, foot, w - 46);
    tear(foot);
    ctx.fillStyle = navy;
    ctx.textAlign = "left";
    shrinkTo(ctx, plan.total, left, foot + 59, 360, 38);
    barcode(ctx, plan.event + plan.total, left, foot + 88, 330, 58);
    ctx.fillStyle = rose;
    ctx.textAlign = "right";
    if (plan.ticketLabel)
      shrinkTo(ctx, plan.ticketLabel, right, foot + 59, 360, 44);
    signature(ctx, foot + 128, navy, right);
    turned(ctx, W / 2 + 6, foot + 99, -9, 0.68, () => {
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
const quest = 126;
const menu = (day: Day) =>
  92 + sum(day.bands, (b) => 66 + b.rows.length * quest) + 30;
const next = ["#...", "##..", "###.", "####", "###.", "##..", "#..."];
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
    ctx.save();
    if (!plan.days.length) ctx.translate(0, -24);
    frame(ctx, 70, 64, W - 140, 294, "#ffd0e0", "#fff8ec");
    heading(ctx, plan, 196, "#2b2f5b");
    ctx.fillStyle = "#ff6f96";
    bits(ctx, love, 118, 112, 11);
    bits(ctx, love, W - 118 - 77, 112, 11);
    ctx.restore();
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
      ctx.fillText(day.label ?? day.name, x + 52, y + 77);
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
        at += 66;
        band.rows.forEach((r) => {
          const px = x + 88,
            py = at + 20;
          ctx.fillStyle = "#2b2f5b";
          ctx.fillRect(px, py + dot, 96, 96 - dot * 2);
          ctx.fillRect(px + dot, py, 96 - dot * 2, 96);
          portrait(ctx, r, px + dot, py + dot, 84, 84, 0, its);
          const name = r.name;
          ctx.fillStyle = "#2b2f5b";
          ctx.textAlign = "left";
          shrinkTo(ctx, name, px + 118, py + 46, 560, 46);
          activity(ctx, r, px + 118, py + 84, 29, 400, its, false);
          at += quest;
        });
      });
      y += high + 34;
    });
    frame(
      ctx,
      150,
      h - 288,
      W - 300,
      plan.ticketLabel ? 218 : 112,
      "#ffe08a",
      "#fff8ec",
    );
    footing(ctx, plan, h - 210, "#2b2f5b", 68);
    signature(ctx, h - 34, "#2b2f5b");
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
  if (!look) return drawPlan(plan, H, schedule);
  const its = await gather([
    ...plan.days.flatMap((d) =>
      d.bands.flatMap((b) => b.rows.flatMap((r) => [r.face, r.sign])),
    ),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  if (look !== receipt && (isDense(plan) || look.tall(plan) > H)) {
    const [top, foot, width] =
      look === diary
        ? [385, 364, 900]
        : look === pixel
          ? [360, 304, 980]
          : [350, 204, 980];
    look.paint(ctx, H, { ...plan, days: [] }, its);
    schedule(ctx, plan, its, top, H - foot, width, look === train);
  } else {
    look.paint(ctx, H, plan, its);
  }
  return canvas;
}
