import type { Station } from "@/content/events";
import { dateText } from "../useSchedule";
import { dice, font, navy, paper, write, type Ctx, type Draw } from "./draw";
import { drawSticker, picture, stickerSource } from "./sticker";

// The cards a fan can share. Each style takes the same facts and pictures.
export type CardInfo = {
  name: string;
  year: string;
  // The stamps. A single trip has just its own.
  events: Station[];
  // Set for a single trip.
  trip?: Station;
  note?: string;
  total: number;
  facts: [string, string][];
  // The fan's own photos, by event.
  own?: Record<string, string>;
};
// `face` is how far down the picture the face is, from 0 to 1.
export type Picture = { src: string; face?: number };
type Shot = HTMLImageElement & { face: number };
export type Style = "photocard" | "ticket" | "booth" | "book" | "spread";
type Painter = (
  ctx: Ctx,
  w: number,
  h: number,
  info: CardInfo,
  pictures: Shot[],
) => void;

const foil = ["#ffc9da", "#ffeebd", "#c9f3e2", "#c3deff", "#e0cffc", "#ffc9da"];
const rose = "#c9446f",
  muted = "#6a8299";
const tall = (h: number) => h > 1500;

export async function load({ src, face = 0.4 }: Picture) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return Object.assign(image, { face });
}
// Fills a box the way object-fit: cover does, with the face kept in it.
export function cover(
  ctx: Ctx,
  image: Shot,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale,
    sh = h / scale;
  ctx.drawImage(
    image,
    (image.width - sw) / 2,
    Math.min(
      image.height - sh,
      Math.max(0, image.height * image.face - sh * 0.4),
    ),
    sw,
    sh,
    x,
    y,
    w,
    h,
  );
}
export function box(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
export function lift(ctx: Ctx, color = "#1b2f5552", blur = 60, down = 24) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = down;
}
function sparkle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      k = i % 2 ? r * 0.2 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
  ctx.fill();
}
function foilPaper(ctx: Ctx, w: number, h: number) {
  const around = ctx.createConicGradient(0.6, w * 0.5, h * 0.42);
  foil.forEach((c, i) => around.addColorStop(i / (foil.length - 1), c));
  ctx.fillStyle = around;
  ctx.fillRect(0, 0, w, h);
  const light = ctx.createLinearGradient(0, 0, w, h);
  for (const [at, c] of [
    [0, "#ffffffb0"],
    [0.3, "#ffffff20"],
    [0.5, "#ffffff90"],
    [0.7, "#ffffff10"],
    [1, "#ffffffa0"],
  ] as const)
    light.addColorStop(at, c);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  const roll = dice("foil");
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 46; i++) {
    ctx.globalAlpha = 0.5 + roll() * 0.5;
    sparkle(ctx, roll() * w, roll() * h, 5 + roll() * 17);
  }
  ctx.globalAlpha = 1;
}
// A soft copy of the picture. Safari has no canvas filter, so it is shrunk and stretched instead.
function blurred(ctx: Ctx, image: HTMLImageElement, w: number, h: number) {
  let from: CanvasImageSource = image,
    fw = image.width,
    fh = image.height;
  for (const size of [270, 68, 17]) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = Math.round((size * h) / w);
    const x = c.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    const scale = Math.max(c.width / fw, c.height / fh);
    x.drawImage(
      from,
      (c.width - fw * scale) / 2,
      (c.height - fh * scale) / 2,
      fw * scale,
      fh * scale,
    );
    from = c;
    fw = c.width;
    fh = c.height;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(from, -40, -40, w + 80, h + 80);
}
// Where a stamp lies: its middle, its size and its turn, on a card 1080 wide.
export type Spot = { x: number; y: number; size: number; turn: number };
const cardEnd = (h: number) => h - (tall(h) ? 330 : 200),
  ticketEnd = (h: number) => h - (tall(h) ? 330 : 142);
type Area = [x: number, y: number, w: number, h: number];
export function spotsOf(
  style: Style,
  h: number,
  trip: boolean,
  n: number,
): Spot[] {
  const t = tall(h);
  if (!n) return [];
  if (trip)
    return [
      style === "ticket"
        ? { x: 790, y: h - (t ? 562 : 306), size: t ? 370 : 290, turn: 5 }
        : style === "booth"
          ? {
              x: t ? 925 : 890,
              y: t ? 200 : 116,
              size: t ? 250 : 200,
              turn: 6,
            }
          : { x: 850, y: h - (t ? 440 : 290), size: t ? 300 : 260, turn: 7 },
    ];
  if (style === "book")
    return pressed(n, t ? [84, 770, 912, 620] : [84, 596, 912, 440]);
  if (style === "spread")
    return pressed(n, t ? [60, 1120, 960, 510] : [40, 838, 1000, 368]);
  if (style === "ticket")
    return pressed(n, t ? [96, 1068, 888, 420] : [92, 868, 896, 246]);
  if (style === "booth") {
    const { x, cw, top, bottom, m } = cutsOf(h);
    const area: Area = [x, top, cw, bottom - top];
    // Eight bunches of three. With more, some would lie under others.
    return n > 24 ? around(n, area, m, true) : bunched(n, area, m);
  }
  const { x, cw, top, bottom, m } = caseOf(h);
  return around(n, [x, top, cw, bottom - top], m);
}
// A page of a passport: all of one size, a little askew, now and then one over another.
function pressed(n: number, [x, y, w, h]: Area): Spot[] {
  const roll = dice("ink" + n + w);
  let cols = 1,
    size = 0;
  for (let c = 1; c <= n; c++) {
    const s = Math.min(w / (c + 0.1), h / Math.ceil(n / c), 300);
    if (s > size) [cols, size] = [c, s];
  }
  const lines = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, i) => {
    const line = Math.floor(i / cols),
      many = line === lines - 1 ? n - line * cols : cols;
    // Every other row starts half a stamp later.
    const shift = many === cols && lines > 1 ? ((line % 2) - 0.5) * 0.24 : 0;
    const step = Math.min(w / (cols + 0.24), size * 1.3);
    return {
      x:
        x +
        w / 2 +
        ((i % cols) - (many - 1) / 2 + shift + (roll() - 0.5) * 0.14) * step,
      y: y + ((line + 0.5 + (roll() - 0.5) * 0.16) * h) / lines,
      size: size * (0.98 + roll() * 0.12),
      turn: Math.round((roll() - 0.5) * 30),
    };
  });
}
// Little stickers on the white frame around a photo, as fans dress up a photocard: they
// gather at two opposite corners first and meet along the sides when there are many.
// In a `full` frame they stand side by side.
function around(
  n: number,
  [x, y, w, h]: Area,
  m: number,
  full = false,
): Spot[] {
  const roll = dice("deco" + n + h);
  const places = n <= 7 ? 16 : n <= 13 ? 20 : Math.max(n, 20);
  const wide = w - m,
    high = h - m,
    length = (wide + high) * 2,
    step = length / places;
  const size = Math.min(step * (full ? 0.98 : 0.66), m * 1.95);
  // Along the frame, clockwise from the upper right corner.
  const put = (at: number, i: number): Spot => {
    let a = (at + length) % length;
    let px = x + w - m / 2,
      py = y + m / 2;
    if (a < high) py += a;
    else if ((a -= high) < wide) [px, py] = [px - a, y + h - m / 2];
    else if ((a -= wide) < high) [px, py] = [x + m / 2, y + h - m / 2 - a];
    else [px, py] = [x + m / 2 + a - high, y + m / 2];
    return {
      x: Math.min(
        1076 - size / 2,
        Math.max(size / 2 + 4, px + (roll() - 0.5) * m * 0.3),
      ),
      y: py + (roll() - 0.5) * m * 0.3,
      size: size * (i % 3 === 1 ? 0.84 : 1 + roll() * 0.14),
      turn: Math.round((roll() - 0.5) * 34),
    };
  };
  return Array.from({ length: n }, (_, i) => {
    // 0, 1, -1, 2, -2 … steps from a corner, one corner and then the other.
    const k = i >> 1,
      away = k % 2 ? (k + 1) / 2 : -k / 2;
    return put(
      (i % 2 ? wide + high : 0) + (away + (roll() - 0.5) * 0.24) * step,
      i,
    );
  });
}
// Bunches of three, a large, a middling and a small one, with bare paper between them.
function bunched(n: number, [x, y, w, h]: Area, m: number): Spot[] {
  const roll = dice("bunch" + n + h);
  const right = x + w - m * 0.46,
    left = x + m * 0.46,
    top = y + m * 0.5,
    foot = y + h - m * 0.46;
  const unit = m * (n <= 6 ? 1.8 : 1.52);
  // Where each bunch is, and the way its second and third go from there.
  const places: [number, number, [number, number], [number, number]][] = [
    [right, top, [-0.1, 0.92], [-0.88, -0.08]],
    [left, foot, [0.94, 0.08], [0.02, -0.86]],
    [left, y + h * 0.3, [0.12, 0.9], [-0.08, -0.82]],
    [right, y + h * 0.56, [0.1, -0.88], [-0.1, 0.84]],
    [right, foot, [-0.92, 0.1], [0.06, -0.82]],
    [left, top, [0.9, -0.1], [-0.04, 0.84]],
    [x + w * 0.47, foot + m * 0.06, [0.86, 0.04], [-0.8, 0.06]],
    [left, y + h * 0.58, [-0.06, -0.86], [0.1, 0.8]],
  ];
  return Array.from({ length: n }, (_, i) => {
    const [px, py, second, third] = places[Math.floor(i / 3) % places.length],
      k = i % 3;
    const [dx, dy] = k === 0 ? [0, 0] : k === 1 ? second : third;
    const size = unit * [1.06, 0.86, 0.7][k];
    return {
      x: Math.min(1076 - size / 2, Math.max(size / 2 + 4, px + dx * unit)),
      y: py + dy * unit,
      size,
      turn: Math.round((roll() - 0.5) * 36),
    };
  });
}
// Around a photo they are the drawing alone; a trip of its own keeps the date.
export const isBare = (style: Style, trip: boolean) =>
  !trip && (style === "photocard" || style === "booth");
export async function stick(
  ctx: Ctx,
  placed: { event: Station; spot: Spot }[],
  own?: Record<string, string>,
  bare = false,
) {
  const images = await Promise.all(
    placed.map(({ event }) =>
      picture(stickerSource(event, own?.[String(event.id)])),
    ),
  );
  placed.forEach(({ event, spot: { x, y, size, turn } }, i) =>
    drawSticker(ctx, event, images[i], x, y, size, turn, undefined, bare),
  );
}
// Writes on one line, smaller when it would not fit.
function shrinkTo(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  width: number,
  size: number,
  family: "round" | "script",
) {
  let px = size;
  font(ctx, px, family, 700);
  const wide = ctx.measureText(text).width;
  if (wide > width) {
    px = Math.max(size * 0.5, (size * width) / wide);
    font(ctx, px, family, 700);
  }
  write(ctx, text, x, y, width, px, 1);
}
function barcode(
  ctx: Ctx,
  seed: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const roll = dice(seed);
  ctx.fillStyle = navy;
  for (let at = 0; at < w;) {
    const bar = 2 + Math.floor(roll() * 4) * 2;
    ctx.fillRect(x + at, y, Math.min(bar, w - at), h);
    at += bar + 3 + Math.floor(roll() * 3) * 2;
  }
}
// The site's name at the foot. A post has less room there, so it takes one line.
function sign(ctx: Ctx, w: number, h: number, up: number, color: string) {
  const words = "All the way Beside Praew.",
    site = location.host;
  ctx.fillStyle = color;
  if (tall(h)) {
    ctx.textAlign = "center";
    font(ctx, 38);
    ctx.fillText(words, w / 2, h - up);
    font(ctx, 25, "body");
    ctx.globalAlpha = 0.85;
    ctx.fillText(site, w / 2, h - up + 40);
  } else {
    ctx.textAlign = "left";
    font(ctx, 25, "body");
    const beside = ctx.measureText(site).width + 20;
    font(ctx, 33);
    const wide = ctx.measureText(words).width,
      x = (w - wide - beside) / 2;
    ctx.fillText(words, x, h - 46);
    font(ctx, 25, "body");
    ctx.globalAlpha = 0.85;
    ctx.fillText(site, x + wide + 20, h - 46);
  }
  ctx.globalAlpha = 1;
}
const holder = (info: CardInfo) => info.name || "แฟนคลับแพรว";

// A holographic photocard, the thing fans collect anyway.
// The case of the photocard and its white frame.
function caseOf(h: number) {
  const t = tall(h),
    cw = t ? 940 : 850;
  return {
    x: (1080 - cw) / 2,
    cw,
    top: t ? 130 : 44,
    bottom: cardEnd(h) + (t ? 20 : 40),
    m: t ? 76 : 62,
  };
}
const photocard: Painter = (ctx, w, h, info, [photo]) => {
  foilPaper(ctx, w, h);
  const { x, cw, top, bottom, m } = caseOf(h);
  const ch = bottom - top;
  ctx.save();
  lift(ctx, "#4b3a7a70", 80, 30);
  ctx.fillStyle = "#fff";
  box(ctx, x, top, cw, ch, 62);
  ctx.fill();
  ctx.restore();
  const end = bottom - m,
    ph = end - top - m;
  ctx.save();
  box(ctx, x + m, top + m, cw - m * 2, ph, 30);
  ctx.clip();
  cover(ctx, photo, x + m, top + m, cw - m * 2, ph);
  // The light on the foil.
  ctx.globalCompositeOperation = "soft-light";
  const shine = ctx.createLinearGradient(x, top, x + cw, top + ch);
  for (const [at, c] of [
    [0, "#ff9ecb80"],
    [0.22, "#fff3b000"],
    [0.36, "#ffffffb0"],
    [0.44, "#b8f2ff60"],
    [0.6, "#ffffff00"],
    [0.78, "#d6b8ff90"],
    [1, "#8fd8ff90"],
  ] as const)
    shine.addColorStop(at, c);
  ctx.fillStyle = shine;
  ctx.fillRect(x, top, cw, ch);
  ctx.globalCompositeOperation = "source-over";
  const dark = ctx.createLinearGradient(0, end - 520, 0, end);
  dark.addColorStop(0, "#1a103d00");
  dark.addColorStop(0.5, "#1a103d99");
  dark.addColorStop(1, "#1a103df2");
  ctx.fillStyle = dark;
  ctx.fillRect(x, end - 520, cw, 520);
  ctx.restore();

  const left = x + m + 48,
    wide = cw - m * 2 - 96,
    low = end - (info.trip ? (tall(h) ? 86 : 70) : 42);
  ctx.textAlign = "left";
  // The label on top, on its own strip.
  ctx.fillStyle = "#ffffffe0";
  box(ctx, x + m + 28, top + m + 28, 336, 56, 28);
  ctx.fill();
  ctx.fillStyle = rose;
  font(ctx, 25, "round", 700);
  ctx.fillText("★ BESIDE PRAEW " + info.year, x + m + 52, top + m + 65, 292);
  const gold = (from: number, to: number) => {
    const g = ctx.createLinearGradient(0, from, 0, to);
    g.addColorStop(0, "#fff6d8");
    g.addColorStop(1, "#ffb3ca");
    return g;
  };
  ctx.fillStyle = "#fff";
  if (info.trip) {
    const e = info.trip;
    const beside = wide - 250;
    font(ctx, 29, "body");
    write(ctx, dateText(e) + "  ·  " + e.venue, left, low + 40, beside, 34, 1);
    ctx.fillStyle = gold(low - 90, low);
    shrinkTo(ctx, holder(info), left, low - 22, beside, 92, "script");
    ctx.fillStyle = "#fff";
    font(ctx, 62);
    const two = ctx.measureText(e.title).width > wide;
    write(ctx, e.title, left, low - (two ? 214 : 144), wide, 68, 2);
    if (info.note) {
      ctx.fillStyle = "#ffd9e4";
      font(ctx, 48, "script", 700);
      write(
        ctx,
        "“" + info.note + "”",
        left,
        low - (two ? 296 : 226),
        wide,
        52,
        1,
      );
    }
  } else {
    // The name first, as on a real photocard.
    const trips = String(info.events.length);
    ctx.fillStyle = gold(low - 330, low - 180);
    shrinkTo(ctx, holder(info), left, low - 190, wide, 150, "script");
    ctx.fillStyle = "#ffffff80";
    ctx.fillRect(left, low - 148, wide, 3);
    ctx.fillStyle = "#fff";
    font(ctx, 124, "round", 700);
    const nw = ctx.measureText(trips).width;
    ctx.fillText(trips, left - 3, low - 22);
    font(ctx, 42);
    ctx.fillText("งานที่ไปหาแพรว", left + nw + 22, low - 72);
    font(ctx, 28, "body");
    ctx.fillStyle = "#ffe3ec";
    ctx.fillText(
      "จาก " + info.total + " งานในปี " + info.year,
      left + nw + 23,
      low - 28,
    );
  }
  sign(ctx, w, h, 178, "#4a3f7c");
};

// A train ticket to Praew, punched and stamped.
const ticket: Painter = (ctx, w, h, info, [photo]) => {
  blurred(ctx, photo, w, h);
  const veil = ctx.createLinearGradient(0, 0, 0, h);
  veil.addColorStop(0, "#1f4a75b0");
  veil.addColorStop(1, "#c8587fb0");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, w, h);
  const x = 80,
    cw = w - 160,
    top = tall(h) ? 190 : 52,
    bottom = ticketEnd(h);
  const tear = bottom - (tall(h) ? 540 : 356);
  // The outline with a punched hole on both ends of the tear line.
  ctx.save();
  lift(ctx, "#10264680", 70, 26);
  ctx.fillStyle = paper;
  ctx.beginPath();
  const r = 40,
    n = 30;
  ctx.moveTo(x + r, top);
  ctx.arcTo(x + cw, top, x + cw, tear, r);
  ctx.lineTo(x + cw, tear - n);
  ctx.arc(x + cw, tear, n, -Math.PI / 2, Math.PI / 2, true);
  ctx.arcTo(x + cw, bottom, x, bottom, r);
  ctx.arcTo(x, bottom, x, tear, r);
  ctx.lineTo(x, tear + n);
  ctx.arc(x, tear, n, Math.PI / 2, -Math.PI / 2, true);
  ctx.arcTo(x, top, x + cw, top, r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // The head of the ticket.
  ctx.save();
  box(ctx, x, top, cw, 104, [40, 40, 0, 0] as unknown as number);
  ctx.clip();
  ctx.fillStyle = "#2f6698";
  ctx.fillRect(x, top, cw, 104);
  ctx.fillStyle = "#ffafbf";
  ctx.fillRect(x, top + 94, cw, 10);
  ctx.restore();
  ctx.fillStyle = paper;
  ctx.textAlign = "left";
  font(ctx, 36, "round", 700);
  ctx.fillText("BESIDE PRAEW EXPRESS", x + 46, top + 61, cw - 280);
  ctx.textAlign = "right";
  font(ctx, 28);
  ctx.fillText(
    info.trip ? "ONE TRIP" : "YEAR PASS " + info.year,
    x + cw - 46,
    top + 59,
  );

  const inX = x + 46,
    inW = cw - 92;
  const fields = tall(h) ? 372 : 306;
  const photoTop = top + 134,
    photoH = tear - fields - photoTop;
  ctx.save();
  box(ctx, inX, photoTop, inW, photoH, 26);
  ctx.clip();
  cover(ctx, photo, inX, photoTop, inW, photoH);
  ctx.restore();

  // From one's own station to hers.
  const line = photoTop + photoH + (tall(h) ? 92 : 78);
  ctx.fillStyle = navy;
  ctx.textAlign = "left";
  font(ctx, 66, "round", 700);
  ctx.fillText("ME", inX, line);
  ctx.textAlign = "right";
  ctx.fillText("PRAEW", inX + inW, line);
  ctx.strokeStyle = "#8fb4d2";
  ctx.lineWidth = 5;
  ctx.setLineDash([3, 14]);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(inX + 128, line - 22);
  ctx.lineTo(inX + inW - 262, line - 22);
  ctx.stroke();
  ctx.setLineDash([]);
  train(ctx, inX + (inW - 134) / 2 - 70, line - 56, 140);

  ctx.textAlign = "left";
  const cell = (
    label: string,
    value: string,
    cx: number,
    cy: number,
    cwide: number,
  ) => {
    ctx.fillStyle = muted;
    font(ctx, 22, "round", 700);
    ctx.fillText(label, cx, cy);
    ctx.fillStyle = navy;
    font(ctx, 36);
    write(ctx, value, cx, cy + 44, cwide - 16, 40, 1);
  };
  const row = line + (tall(h) ? 66 : 54),
    gap = tall(h) ? 108 : 92,
    half = inW / 2;
  if (info.trip) {
    cell("EVENT", info.trip.title, inX, row, inW);
    cell("DATE", dateText(info.trip), inX, row + gap, half);
    cell("PLATFORM", info.trip.venue, inX + half, row + gap, half);
  } else {
    cell("PASSENGER", holder(info), inX, row, half);
    cell(
      "TRIPS",
      info.events.length + " จาก " + info.total + " งาน",
      inX + half,
      row,
      half,
    );
    const [busy] = info.facts;
    if (busy) cell("PEAK MONTH", busy[1], inX, row + gap, half);
    cell("SEAT", "BNK48", inX + (busy ? half : 0), row + gap, half);
  }
  ctx.strokeStyle = "#b9ccdb";
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 13]);
  ctx.beginPath();
  ctx.moveTo(x + 50, tear);
  ctx.lineTo(x + cw - 50, tear);
  ctx.stroke();
  ctx.setLineDash([]);
  // The stub.
  const sy = tear + 26;
  if (info.trip) {
    // The stamp lies on the right.
    const tw = inW - (tall(h) ? 390 : 320);
    ctx.fillStyle = muted;
    font(ctx, 22, "round", 700);
    ctx.fillText("PASSENGER", inX, sy + 40);
    ctx.fillStyle = navy;
    font(ctx, 44);
    write(ctx, holder(info), inX, sy + 90, tw, 48, 1);
    if (info.note) {
      ctx.fillStyle = rose;
      font(ctx, 42, "script", 700);
      write(ctx, "“" + info.note + "”", inX, sy + 146, tw, 44, 2);
    }
    barcode(ctx, info.trip.title, inX, bottom - 92, tw, 58);
  } else {
    barcode(ctx, info.name + info.year, inX, bottom - 76, inW, 44);
  }
  sign(ctx, w, h, 206, "#fff");
};
function train(ctx: Ctx, x: number, y: number, w: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 156, w / 156);
  // Room in the dotted line.
  ctx.fillStyle = paper;
  ctx.fillRect(-14, 0, 184, 64);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "#315f84";
  const part = (d: string, fill: string) => {
    const p = new Path2D(d);
    ctx.fillStyle = fill;
    ctx.fill(p);
    ctx.stroke(p);
  };
  part("M7 17Q9 9 22 9h108q13 0 16 12l7 23q3 13-10 13H10q-7 0-7-7Z", "#fff8e6");
  part("M4 39h147l2 9q2 9-13 9H10q-7 0-7-7Z", "#5d9fd2");
  for (const wx of [13, 36, 59, 82, 105]) {
    ctx.fillStyle = "#bce7ff";
    box(ctx, wx, 19, 16, 14, 4);
    ctx.fill();
    ctx.stroke();
  }
  part("M130 18h15l5 16h-20Z", "#8fc1df");
  for (const wx of [21, 38, 112, 129]) {
    ctx.fillStyle = "#355574";
    ctx.beginPath();
    ctx.arc(wx, 59, 5, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

// The four cuts, for the painter and for the buttons that lie over them.
// The columns are staggered: the title goes over the first and the count under the second.
export function cutsOf(h: number) {
  const t = tall(h);
  const x = t ? 60 : 108,
    cw = 1080 - x * 2,
    top = t ? 120 : 44,
    bottom = h - (t ? 300 : 118);
  const m = t ? 84 : 70,
    gap = 18;
  const w = (cw - m * 2 - gap) / 2,
    high = (bottom - top - m - gap - (t ? 344 : 272)) / 2;
  return {
    x,
    cw,
    top,
    bottom,
    m,
    cuts: [0, 1, 2, 3].map((i) => ({
      x: x + m + (i % 2) * (w + gap),
      y: top + m + (i >> 1) * (high + gap),
      w,
      h: high,
    })),
  };
}
// One print from a photo booth: four photos, two names, and room to breathe.
const booth: Painter = (ctx, w, h, info, photos) => {
  const t = tall(h);
  const { x, cw, top, bottom, m, cuts } = cutsOf(h);
  ctx.fillStyle = "#f7cdd9";
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  lift(ctx, "#8a35554d", 60, 20);
  ctx.fillStyle = "#fffdf8";
  box(ctx, x, top, cw, bottom - top, 20);
  ctx.fill();
  ctx.restore();
  cuts.forEach((c, i) => {
    ctx.save();
    box(ctx, c.x, c.y, c.w, c.h, 12);
    ctx.clip();
    cover(ctx, photos[i], c.x, c.y, c.w, c.h);
    ctx.restore();
  });
  const wide = cw - m * 2 - 120,
    low = bottom - (t ? 136 : 118);
  ctx.textAlign = "center";
  ctx.fillStyle = rose;
  shrinkTo(
    ctx,
    info.trip && info.note
      ? "“" + info.note + "”"
      : "Praew & " + (info.name || "Me"),
    w / 2,
    low - (t ? 70 : 52),
    wide,
    t ? 118 : 96,
    "script",
  );
  ctx.fillStyle = navy;
  font(ctx, t ? 34 : 29);
  if (info.trip)
    write(
      ctx,
      info.trip.title + "  ·  " + dateText(info.trip),
      w / 2,
      low,
      wide,
      40,
      1,
    );
  else
    ctx.fillText(
      "ไปหากันมา " + info.events.length + " งาน  ·  " + info.year,
      w / 2,
      low,
      wide,
    );
  sign(ctx, w, h, 158, "#7c2648");
};

// The pieces of the scrapbook. Each is drawn around its own middle.
function turned(
  ctx: Ctx,
  x: number,
  y: number,
  turn: number,
  scale: number,
  paint: () => void,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.scale(scale, scale);
  paint();
  ctx.restore();
}
function tape(ctx: Ctx, x: number, y: number, turn: number, color: string) {
  turned(ctx, x, y, turn, 1, () => {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = color;
    ctx.fillRect(-82, -24, 164, 48);
    ctx.beginPath();
    ctx.rect(-82, -24, 164, 48);
    ctx.clip();
    ctx.strokeStyle = "#ffffff80";
    ctx.lineWidth = 9;
    for (let i = -120; i < 120; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 30);
      ctx.lineTo(i + 60, -30);
      ctx.stroke();
    }
  });
}
function sheet(ctx: Ctx, w: number, h: number, color: string) {
  ctx.save();
  lift(ctx, "#24314a4d", 34, 14);
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}
function polaroid(ctx: Ctx, photo: Shot) {
  sheet(ctx, 450, 560, "#fff");
  ctx.save();
  ctx.beginPath();
  ctx.rect(-205, -260, 410, 440);
  ctx.clip();
  cover(ctx, photo, -205, -260, 410, 440);
  ctx.restore();
  ctx.fillStyle = rose;
  ctx.textAlign = "center";
  font(ctx, 78, "script", 700);
  ctx.fillText("Praew", 0, 254);
  tape(ctx, -205, -262, -38, "#ffb7c9");
  tape(ctx, 205, -262, 38, "#a9d5f3");
}
function countNote(ctx: Ctx, info: CardInfo) {
  sheet(ctx, 370, 430, "#fff0bd");
  tape(ctx, 0, -218, -3, "#f59ab3");
  ctx.textAlign = "center";
  ctx.fillStyle = navy;
  font(ctx, 34);
  ctx.fillText("ปี " + info.year + " ไปหาแพรวมา", 0, -128, 330);
  ctx.fillStyle = rose;
  font(ctx, 230, "round", 700);
  ctx.fillText(String(info.events.length), 0, 82, 330);
  ctx.fillStyle = navy;
  font(ctx, 38);
  ctx.fillText("จาก " + info.total + " งาน", 0, 164);
}
function nameLabel(ctx: Ctx, info: CardInfo) {
  const w = 800;
  ctx.save();
  lift(ctx, "#24314a33", 24, 9);
  ctx.fillStyle = "#fff";
  box(ctx, -w / 2, -76, w, 152, 30);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#ef8fab";
  ctx.lineWidth = 6;
  box(ctx, -w / 2 + 3, -73, w - 6, 146, 28);
  ctx.stroke();
  ctx.strokeStyle = "#f6bccb";
  ctx.lineWidth = 2.5;
  box(ctx, -w / 2 + 14, -62, w - 28, 124, 18);
  ctx.stroke();
  ctx.fillStyle = "#cf4d74";
  ctx.beginPath();
  for (const [px, py] of [
    [-190, -100],
    [190, -100],
    [168, -75],
    [190, -50],
    [-190, -50],
    [-168, -75],
  ])
    ctx.lineTo(px, py);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  font(ctx, 29, "round", 700);
  ctx.fillText("MY PASSPORT", 0, -65);
  ctx.fillStyle = "#cf4d74";
  shrinkTo(ctx, holder(info), 0, 38, w - 130, 84, "script");
}
// Pink cloth in checks.
function gingham(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  check: number,
) {
  ctx.fillStyle = "#f3a3b8";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#ffffff3d";
  for (let i = 0; i < w; i += check * 2)
    ctx.fillRect(x + i, y, Math.min(check, w - i), h);
  for (let i = 0; i < h; i += check * 2)
    ctx.fillRect(x, y + i, w, Math.min(check, h - i));
}
function dots(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
) {
  ctx.fillStyle = "#bcd5e8";
  for (let dy = step * 0.8; dy < h - step / 2; dy += step)
    for (let dx = step * 0.8; dx < w - step / 2; dx += step) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, step * 0.068, 0, 7);
      ctx.fill();
    }
}
function stitches(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 5;
  ctx.setLineDash([20, 14]);
  box(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.setLineDash([]);
}

// The first page of the scrapbook: a print, a note with the count, the stickers and the name.
const book: Painter = (ctx, w, h, info, [photo]) => {
  gingham(ctx, 0, 0, w, h, 54);
  const top = tall(h) ? 160 : 56,
    bottom = h - (tall(h) ? 290 : 122),
    x = 62,
    pw = w - x * 2;
  ctx.save();
  lift(ctx, "#8e2f5270", 50, 18);
  ctx.fillStyle = "#fffcf4";
  box(ctx, x, top, pw, bottom - top, 36);
  ctx.fill();
  ctx.restore();
  stitches(ctx, x - 24, top - 24, pw + 48, bottom - top + 48, 54);
  dots(ctx, x, top, pw, bottom - top, 34);
  const s = tall(h) ? 1 : 0.86,
    inset = tall(h) ? 0 : 40;
  turned(ctx, x + 285 * s + inset, top + 330 * s, -4, s, () =>
    polaroid(ctx, photo),
  );
  turned(ctx, x + pw - 225 * s - inset, top + 350 * s, 4, s, () =>
    countNote(ctx, info),
  );
  // Whose book it is, at the foot of the page.
  turned(ctx, w / 2, bottom - 112 * s, -1.2, s, () => nameLabel(ctx, info));
  sign(ctx, w, h, 170, "#7c2648");
};

// The open book, both pages of it, with the stamps laid out in front.
const spread: Painter = (ctx, w, h, info, [photo]) => {
  const t = tall(h);
  const back = ctx.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, "#fff3f6");
  back.addColorStop(1, "#dcecfa");
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffffffb0";
  for (let j = 0; j * 54 < h + 54; j++)
    for (let i = 0; i * 108 < w + 108; i++) {
      ctx.beginPath();
      ctx.arc(i * 108 + (j % 2) * 54, j * 54, 9, 0, 7);
      ctx.fill();
    }
  ctx.textAlign = "center";
  ctx.fillStyle = rose;
  font(ctx, t ? 124 : 82, "script", 700);
  ctx.fillText("My Passport", w / 2, t ? 262 : 98);
  ctx.fillStyle = navy;
  font(ctx, 38);
  if (t) ctx.fillText("ปี " + info.year + " ของฉันกับแพรว", w / 2, 326);
  // The cover, then the two pages in it.
  const x = 30,
    y = t ? 384 : 134,
    bw = w - x * 2,
    bh = t ? 700 : 690;
  ctx.save();
  lift(ctx, "#8e2f5270", 54, 24);
  ctx.fillStyle = "#f3a3b8";
  box(ctx, x, y, bw, bh, 38);
  ctx.fill();
  ctx.restore();
  ctx.save();
  box(ctx, x, y, bw, bh, 38);
  ctx.clip();
  gingham(ctx, x, y, bw, bh, 34);
  ctx.restore();
  stitches(ctx, x + 11, y + 11, bw - 22, bh - 22, 29);
  const px = x + 26,
    py = y + 26,
    pw = bw - 52,
    ph = bh - 52;
  ctx.fillStyle = "#fffcf4";
  box(ctx, px, py, pw, ph, 18);
  ctx.fill();
  ctx.save();
  box(ctx, px, py, pw, ph, 18);
  ctx.clip();
  dots(ctx, px, py, pw, ph, 26);
  const fold = ctx.createLinearGradient(w / 2 - 60, 0, w / 2 + 60, 0);
  fold.addColorStop(0, "#7a5a3a00");
  fold.addColorStop(0.5, "#7a5a3a5c");
  fold.addColorStop(1, "#7a5a3a00");
  ctx.fillStyle = fold;
  ctx.fillRect(w / 2 - 60, py, 120, ph);
  ctx.restore();
  const left = px + pw / 4,
    right = px + (pw * 3) / 4;
  turned(ctx, left, py + 238, -4, 0.72, () => polaroid(ctx, photo));
  turned(ctx, left, py + 552, -1.2, 0.53, () => nameLabel(ctx, info));
  turned(ctx, right, py + 214, 3, 0.86, () => countNote(ctx, info));
  // A heart for every event of the year, filled for those the fan was at.
  const total = Math.max(info.total, info.events.length),
    cols = total > 24 ? 12 : 10,
    lines = Math.ceil(total / cols);
  const cw = 420,
    step = Math.min(38, (cw - 36) / cols),
    ch = 62 + lines * step + 16;
  turned(ctx, right, py + ph - 26 - ch / 2, -1, 1, () => {
    ctx.fillStyle = "#fff";
    box(ctx, -cw / 2, -ch / 2, cw, ch, 20);
    ctx.fill();
    ctx.strokeStyle = "#9cc3e2";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = navy;
    ctx.textAlign = "center";
    font(ctx, 26);
    const less = info.total - info.events.length;
    ctx.fillText(
      less > 0 ? "อีก " + less + " งาน ครบทั้งปี" : "ครบทุกงานของปี",
      0,
      -ch / 2 + 40,
    );
    for (let i = 0; i < total; i++) {
      const line = Math.floor(i / cols),
        many = line === lines - 1 ? total - line * cols : cols;
      const hx = ((i % cols) - (many - 1) / 2) * step,
        hy = -ch / 2 + 62 + (line + 0.5) * step,
        r = step * 0.4;
      ctx.beginPath();
      ctx.arc(hx, hy, r, 0, 7);
      if (i >= info.events.length) {
        ctx.strokeStyle = "#a9c6de";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        continue;
      }
      ctx.fillStyle = "#ef7f9f";
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(hx, hy + r * 0.55);
      ctx.bezierCurveTo(
        hx - r * 1.1,
        hy - r * 0.15,
        hx - r * 0.5,
        hy - r * 0.8,
        hx,
        hy - r * 0.25,
      );
      ctx.bezierCurveTo(
        hx + r * 0.5,
        hy - r * 0.8,
        hx + r * 1.1,
        hy - r * 0.15,
        hx,
        hy + r * 0.55,
      );
      ctx.fill();
    }
  });
  sign(ctx, w, h, 200, navy);
};

const painters: Record<Style, Painter> = {
  photocard,
  ticket,
  booth,
  book,
  spread,
};
export const cardOf =
  (style: Style, info: CardInfo, pictures: Picture[]): Draw =>
  async (ctx, w, h) => {
    const used = pictures.slice(0, style === "booth" ? 4 : 1);
    const images = await Promise.all(used.map((p) => load(p)));
    painters[style](ctx, w, h, info, images);
  };
