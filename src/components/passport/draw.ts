import type { Station } from "@/content/events";
import { dateText } from "../useSchedule";

// Stamps and share cards, drawn on a canvas so that the page and the shared picture look the same.
export type Draw = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) => void | Promise<void>;
type Ctx = CanvasRenderingContext2D;
const paper = "#fffaf0",
  navy = "#24476b",
  soft = "#5f7d99",
  pink = "#e8839b";

let families = { round: "sans-serif", script: "cursive", body: "sans-serif" };
let loaded: Promise<unknown> | undefined;
export function loadFonts() {
  return (loaded ??= (async () => {
    const css = getComputedStyle(document.documentElement);
    const get = (name: string) => css.getPropertyValue(name).trim();
    const thai = get("--thai");
    families = {
      round: get("--display") + "," + thai,
      script: get("--script") + "," + thai,
      body: get("--body") + "," + thai,
    };
    // A font that does not arrive leaves the browser's own in its place.
    await Promise.allSettled(
      Object.values(families).flatMap((family) =>
        ["600", "700"].map((weight) =>
          document.fonts.load(weight + " 40px " + family, "Aก"),
        ),
      ),
    );
  })());
}
function font(
  ctx: Ctx,
  size: number,
  family: keyof typeof families = "round",
  weight = 600,
) {
  ctx.font = `${weight} ${size}px ${families[family]}`;
}
// Thai has no spaces between words, so lines break where the browser finds words.
function lines(ctx: Ctx, text: string, width: number, max: number) {
  const words = [
    ...new Intl.Segmenter("th", { granularity: "word" }).segment(text),
  ].map((s) => s.segment);
  const out = [""];
  for (const word of words) {
    const line = out[out.length - 1];
    if (line && ctx.measureText(line + word).width > width)
      out.push(word.trimStart());
    else out[out.length - 1] += word;
  }
  if (out.length <= max) return out;
  const kept = out.slice(0, max);
  let last = kept[max - 1];
  while (last && ctx.measureText(last + "…").width > width)
    last = last.slice(0, -1);
  kept[max - 1] = last + "…";
  return kept;
}
function write(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  width: number,
  step: number,
  max = 2,
) {
  const rows = lines(ctx, text, width, max);
  rows.forEach((row, i) => ctx.fillText(row, x, y + i * step));
  return y + rows.length * step;
}
// The same stamp gets the same tilt and the same worn spots every time.
function dice(seed: string) {
  let n = 7;
  for (const c of seed) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
const inks: Record<string, string> = {
  Roadshow: "#2f6fa8",
  Fanmeet: "#cf4d74",
  Concert: "#6a55ad",
  Festival: "#c26a24",
  Handshake: "#b8486b",
  Election: "#a8443c",
  Signing: "#2f7d74",
  Screening: "#a0489b",
  Stage: "#3d6fb5",
  Special: "#4f7a3a",
  Charity: "#2f8062",
  Press: "#56657a",
};
const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
function outline(ctx: Ctx, shape: number, r: number) {
  ctx.beginPath();
  if (shape === 0) ctx.arc(0, 0, r, 0, 7);
  else if (shape === 1)
    // A scalloped seal.
    for (let i = 0; i <= 144; i++) {
      const a = (i / 144) * Math.PI * 2,
        k = r * (0.965 + 0.035 * Math.cos(a * 18));
      ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    }
  else if (shape === 2) ctx.roundRect(-r, -r * 0.74, r * 2, r * 1.48, r * 0.16);
  else
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03);
    }
  ctx.closePath();
}
function arcText(ctx: Ctx, text: string, r: number, bottom = false) {
  const gap = r * 0.035;
  const widths = [...text].map((c) => ctx.measureText(c).width + gap);
  const total = widths.reduce((a, b) => a + b, 0) / r;
  let a = -total / 2;
  [...text].forEach((c, i) => {
    const half = widths[i] / r / 2;
    a += half;
    ctx.save();
    ctx.rotate(bottom ? -a : a);
    ctx.fillText(c, 0, bottom ? r : -r);
    ctx.restore();
    a += half;
  });
}
export function drawStamp(
  ctx: Ctx,
  event: Station,
  x: number,
  y: number,
  size: number,
) {
  const roll = dice(String(event.id) + event.date);
  const ink = inks[event.category] ?? navy;
  const shape = Math.floor(roll() * 4);
  const side = Math.ceil(size * 1.12);
  // Drawn apart first: the worn spots are holes in the ink, not in the page.
  const layer = document.createElement("canvas");
  layer.width = layer.height = side;
  const s = layer.getContext("2d")!;
  s.translate(side / 2, side / 2);
  s.rotate((roll() - 0.5) * 0.3);
  s.strokeStyle = s.fillStyle = ink;
  s.textAlign = "center";
  s.textBaseline = "middle";
  const r = size / 2;
  s.lineWidth = r * 0.045;
  outline(s, shape, r * 0.95);
  s.stroke();
  s.globalAlpha = 0.09;
  s.fill();
  s.globalAlpha = 1;
  s.lineWidth = r * 0.018;
  outline(s, shape, r * (shape === 2 ? 0.88 : 0.86));
  s.stroke();
  const [year, month, day] = event.date.split("-");
  const name = event.category.toUpperCase();
  const flat = shape === 2;
  if (flat) {
    font(s, r * 0.17, "round", 700);
    s.fillText("★ " + name + " ★", 0, -r * 0.44, r * 1.6);
    s.fillText("BESIDE PRAEW", 0, r * 0.47, r * 1.6);
  } else {
    font(s, r * 0.165, "round", 700);
    arcText(s, "★ " + name + " ★", r * 0.7);
    arcText(s, "BESIDE PRAEW", r * 0.7, true);
  }
  font(s, r * (flat ? 0.58 : 0.62), "round", 700);
  s.fillText(String(Number(day)), 0, -r * 0.08);
  font(s, r * 0.18, "round", 700);
  s.fillText(months[Number(month) - 1] + " " + year, 0, r * 0.29);
  // Postmark bars on both sides of the day.
  s.lineWidth = r * 0.028;
  for (const side of [-1, 1])
    for (const row of [-0.17, -0.08, 0.01]) {
      s.beginPath();
      s.moveTo(side * r * 0.4, r * row);
      s.lineTo(side * r * (flat ? 0.78 : 0.6), r * row);
      s.stroke();
    }
  s.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 90; i++) {
    s.globalAlpha = 0.25 + roll() * 0.5;
    s.beginPath();
    s.arc(
      (roll() - 0.5) * size,
      (roll() - 0.5) * size,
      roll() * r * 0.022,
      0,
      7,
    );
    s.fill();
  }
  ctx.drawImage(layer, x - side / 2, y - side / 2);
}

function backdrop(ctx: Ctx, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#cfe8f8");
  sky.addColorStop(0.45, "#fdf3ea");
  sky.addColorStop(1, "#ffdfe3");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // The coast line of the site along the bottom.
  ctx.fillStyle = "#ffffff80";
  for (const [y, k] of [
    [h - 215, 34],
    [h - 170, -26],
  ]) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, y);
    ctx.bezierCurveTo(w * 0.3, y - k * 2, w * 0.6, y + k * 2, w, y - k);
    ctx.lineTo(w, h);
    ctx.fill();
  }
}
function sheet(ctx: Ctx, x: number, y: number, w: number, h: number, r = 40) {
  ctx.save();
  ctx.shadowColor = "#1d456933";
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}
function footer(ctx: Ctx, w: number, h: number) {
  ctx.textAlign = "center";
  ctx.fillStyle = navy;
  font(ctx, 40, "round");
  ctx.fillText("All the way Beside Praew.", w / 2, h - 88);
  ctx.fillStyle = soft;
  font(ctx, 27, "body");
  ctx.fillText(location.host + " · Praew BNK48 Fansite", w / 2, h - 46);
}
function heading(ctx: Ctx, over: string, title: string, w: number, y: number) {
  ctx.textAlign = "center";
  ctx.fillStyle = pink;
  font(ctx, 34, "round", 700);
  ctx.fillText(over, w / 2, y);
  ctx.fillStyle = navy;
  font(ctx, 96, "round");
  ctx.fillText(title, w / 2, y + 96, w - 120);
}
// Stories hide their top and bottom under the app's own buttons.
const edge = (h: number) => (h > 1500 ? 215 : 92);
const foot = (h: number) => (h > 1500 ? 150 : 0);

function stampGrid(
  ctx: Ctx,
  events: Station[],
  box: { x: number; y: number; w: number; h: number },
  named: boolean,
) {
  // The number of columns that gives the largest stamps.
  let best = { cols: 1, size: 0, cell: 0, row: 0 };
  for (let cols = 1; cols <= 8; cols++) {
    const rows = Math.ceil(events.length / cols);
    const cell = box.w / cols,
      row = box.h / rows;
    const size = Math.min(cell * 0.94, named ? row - 84 : row * 0.94, 330);
    if (size > best.size) best = { cols, size, cell, row };
  }
  const { cols, size } = best;
  const cell = named ? best.cell : Math.min(best.cell, size * 1.22);
  const rows = Math.ceil(events.length / cols);
  const row = Math.min(best.row, size + (named ? 100 : 26));
  const top = box.y + (box.h - row * rows) / 2;
  events.forEach((event, i) => {
    const line = Math.floor(i / cols);
    const inLine = Math.min(cols, events.length - line * cols);
    const x = box.x + box.w / 2 + ((i % cols) - (inLine - 1) / 2) * cell;
    const y = top + line * row + size / 2;
    drawStamp(ctx, event, x, y, size);
    if (named && size > 120) {
      ctx.textAlign = "center";
      ctx.fillStyle = navy;
      font(ctx, Math.min(25, size / 7), "round");
      write(ctx, event.title, x, y + size / 2 + 30, cell - 16, 28, 2);
    }
  });
}
export const bookCard =
  (name: string, year: string, mine: Station[], total: number): Draw =>
  (ctx, w, h) => {
    backdrop(ctx, w, h);
    const top = edge(h),
      end = h - foot(h) - 140;
    heading(ctx, "★ BESIDE PRAEW EXPRESS ★", "My Passport", w, top);
    const y = top + 150;
    sheet(ctx, 64, y, w - 128, end - y);
    ctx.textAlign = "left";
    ctx.fillStyle = soft;
    font(ctx, 25, "round", 700);
    ctx.fillText("PASSENGER", 116, y + 66);
    ctx.fillStyle = navy;
    font(ctx, 50, "round");
    write(ctx, name || "แฟนคลับแพรว", 116, y + 124, w - 520, 54, 1);
    ctx.textAlign = "right";
    ctx.fillStyle = soft;
    font(ctx, 25, "round", 700);
    ctx.fillText("TRIPS " + year, w - 116, y + 66);
    ctx.fillStyle = pink;
    font(ctx, 78, "round", 700);
    ctx.fillText(mine.length + " / " + total, w - 116, y + 136);
    ctx.strokeStyle = "#c9d8e4";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 11]);
    ctx.beginPath();
    ctx.moveTo(96, y + 172);
    ctx.lineTo(w - 96, y + 172);
    ctx.stroke();
    ctx.setLineDash([]);
    stampGrid(
      ctx,
      mine,
      { x: 92, y: y + 192, w: w - 184, h: end - y - 214 },
      mine.length <= 12,
    );
    ctx.save();
    ctx.translate(0, -foot(h));
    footer(ctx, w, h);
    ctx.restore();
  };
export const tripCard =
  (event: Station, photo?: Blob, note = ""): Draw =>
  async (ctx, w, h) => {
    const image = photo && (await createImageBitmap(photo));
    backdrop(ctx, w, h);
    const top = edge(h) - 40,
      end = h - foot(h) - 140;
    ctx.save();
    // A print on the page, a little crooked.
    ctx.translate(w / 2, (top + end) / 2);
    ctx.rotate(-0.018);
    const cw = w - 150,
      ch = end - top - 26;
    sheet(ctx, -cw / 2, -ch / 2, cw, ch, 26);
    const text = note ? 330 : 262;
    const pw = cw - 64,
      ph = ch - text - 32,
      px = -cw / 2 + 32,
      py = -ch / 2 + 32;
    if (image) {
      const scale = Math.max(pw / image.width, ph / image.height);
      const sw = pw / scale,
        sh = ph / scale;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 12);
      ctx.clip();
      ctx.drawImage(
        image,
        (image.width - sw) / 2,
        (image.height - sh) * 0.35,
        sw,
        sh,
        px,
        py,
        pw,
        ph,
      );
      ctx.restore();
      image.close();
      // Paper under the stamp keeps it readable on any photo.
      const x = cw / 2 - 178,
        y = py + ph - 40;
      ctx.fillStyle = "#fffaf0ee";
      ctx.beginPath();
      ctx.arc(x, y, 148, 0, 7);
      ctx.fill();
      drawStamp(ctx, event, x, y, 262);
    } else drawStamp(ctx, event, 0, py + ph / 2, Math.min(pw, ph) * 0.86);
    ctx.textAlign = "left";
    ctx.fillStyle = navy;
    font(ctx, 54, "round");
    const y = write(
      ctx,
      event.title,
      px + 14,
      py + ph + 74,
      image ? pw - 340 : pw - 28,
      60,
      image ? 2 : 1,
    );
    ctx.fillStyle = soft;
    font(ctx, 31, "body");
    ctx.fillText(dateText(event), px + 14, y + 2);
    write(ctx, event.venue, px + 14, y + 44, pw - 28, 40, 1);
    if (note) {
      ctx.fillStyle = "#c9587a";
      font(ctx, 44, "script", 700);
      write(
        ctx,
        "“" + note + "”",
        px + 14,
        py + ph + text - 26,
        pw - 28,
        46,
        1,
      );
    }
    ctx.restore();
    ctx.save();
    ctx.translate(0, -foot(h));
    footer(ctx, w, h);
    ctx.restore();
  };
// An evening sky, hills and the rails: the last scene of the recap.
function nightRide(ctx: Ctx, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#0d0d36");
  sky.addColorStop(0.42, "#40286f");
  sky.addColorStop(0.75, "#a84a80");
  sky.addColorStop(1, "#ffb08d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const roll = dice("stars");
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 150; i++) {
    ctx.globalAlpha = 0.2 + roll() * 0.75;
    ctx.beginPath();
    ctx.arc(roll() * w, roll() * h * 0.62, 0.8 + roll() * 2.6, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(w - 170, 210, 40, w - 170, 210, 420);
  glow.addColorStop(0, "#ffe3b0b0");
  glow.addColorStop(1, "#ffe3b000");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  for (const [color, base, rise] of [
    ["#6b3a7c", 270, 90],
    ["#3a2560", 190, 60],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 12)
      ctx.lineTo(
        x,
        h -
          base -
          Math.sin(x / 130 + base) * rise * 0.6 -
          Math.sin(x / 57 + base) * rise * 0.25,
      );
    ctx.lineTo(w, h);
    ctx.fill();
  }
  ctx.fillStyle = "#1b143f";
  ctx.fillRect(0, h - 150, w, 150);
}
async function fetchImage(src: string) {
  const response = await fetch(src);
  if (!response.ok) throw Error(src);
  return createImageBitmap(await response.blob());
}
export const recapCard =
  (
    year: string,
    name: string,
    mine: Station[],
    total: number,
    facts: [string, string][],
  ): Draw =>
  async (ctx, w, h) => {
    const photo = await fetchImage("/images/praew/birthday-star.webp");
    nightRide(ctx, w, h);
    const tall = h > 1500;
    const gold = ctx.createLinearGradient(0, 0, 0, h * 0.6);
    gold.addColorStop(0, "#fff6d8");
    gold.addColorStop(1, "#ffc98a");
    const top = tall ? 200 : 78;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffdf9e";
    font(ctx, 32, "round", 700);
    ctx.fillText("★  JOURNEY RECAP  ★", w / 2, top);
    ctx.save();
    ctx.shadowColor = "#ffcf9a99";
    ctx.shadowBlur = 40;
    ctx.fillStyle = "#fff";
    font(ctx, tall ? 112 : 92, "round", 700);
    ctx.fillText("Praew & Me " + year, w / 2, top + (tall ? 118 : 98), w - 120);
    ctx.restore();

    // Praew in the arched window.
    const y = top + (tall ? 172 : 136),
      ph = tall ? 640 : 480,
      pw = ph * 0.74,
      px = 84;
    const arch = (grow: number) => {
      const r = pw / 2 + grow;
      ctx.beginPath();
      ctx.moveTo(px - grow, y + ph + grow);
      ctx.lineTo(px - grow, y + pw / 2);
      ctx.arc(px + pw / 2, y + pw / 2, r, Math.PI, 0);
      ctx.lineTo(px + pw + grow, y + ph + grow);
      ctx.closePath();
    };
    ctx.save();
    ctx.shadowColor = "#ffcf9acc";
    ctx.shadowBlur = 60;
    ctx.fillStyle = gold;
    arch(9);
    ctx.fill();
    ctx.restore();
    ctx.save();
    arch(0);
    ctx.clip();
    const scale = Math.max(pw / photo.width, ph / photo.height) * 1.12;
    const sw = pw / scale,
      sh = ph / scale;
    ctx.drawImage(
      photo,
      (photo.width - sw) / 2,
      (photo.height - sh) * 0.32,
      sw,
      sh,
      px,
      y,
      pw,
      ph,
    );
    ctx.restore();
    photo.close();

    // The number beside it.
    const left = px + pw + 34,
      wide = w - 60 - left,
      mid = left + wide / 2;
    ctx.fillStyle = "#fff";
    font(ctx, 42, "round");
    write(ctx, name || "แฟนคลับแพรว", mid, y + 64, wide, 46, 1);
    font(ctx, 30, "body");
    ctx.fillText("เดินทางไปหาแพรว", mid, y + 112);
    ctx.save();
    ctx.shadowColor = "#ffcf9ab3";
    ctx.shadowBlur = 50;
    ctx.fillStyle = gold;
    font(ctx, tall ? 270 : 200, "round", 700);
    ctx.fillText(String(mine.length), mid, y + (tall ? 350 : 280), wide);
    ctx.restore();
    ctx.fillStyle = "#fff";
    font(ctx, 34, "round");
    ctx.fillText("จาก " + total + " งาน", mid, y + (tall ? 412 : 332));
    const fh = tall ? 92 : 64;
    facts.forEach(([label, value], i) => {
      const fy = y + ph + 9 - (facts.length - i) * (fh + 12) + 12;
      ctx.fillStyle = "#ffffff26";
      ctx.beginPath();
      ctx.roundRect(left, fy, wide, fh, 22);
      ctx.fill();
      ctx.fillStyle = "#ffe9c2";
      font(ctx, tall ? 25 : 21, "body");
      ctx.fillText(label, mid, fy + (tall ? 34 : 25));
      ctx.fillStyle = "#fff";
      font(ctx, tall ? 36 : 29, "round");
      write(ctx, value, mid, fy + (tall ? 74 : 54), wide - 24, 38, 1);
    });

    // The stamps, on a ticket with punched ends.
    const ty = y + ph + 48,
      end = h - foot(h) - 142;
    ctx.save();
    ctx.shadowColor = "#0d0d3699";
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.roundRect(60, ty, w - 120, end - ty, 38);
    const cy = (ty + end) / 2;
    for (const [x, turn] of [
      [60, -Math.PI / 2],
      [w - 60, Math.PI / 2],
    ]) {
      ctx.moveTo(x, cy + (turn < 0 ? -24 : 24));
      ctx.arc(x, cy, 24, turn, turn + Math.PI);
      ctx.closePath();
    }
    ctx.fill("evenodd");
    ctx.restore();
    stampGrid(
      ctx,
      mine,
      { x: 100, y: ty + 20, w: w - 200, h: end - ty - 40 },
      false,
    );
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    font(ctx, 40, "round");
    const bottom = h - foot(h);
    ctx.fillText("All the way Beside Praew.", w / 2, bottom - 78);
    ctx.fillStyle = "#ffe9c2";
    font(ctx, 26, "body");
    ctx.fillText(location.host + " · ภาพ © Beside Praew", w / 2, bottom - 36);
  };
