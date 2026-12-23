import type { Station } from "@/content/events";
import { box, cover, lift, load } from "./cards";
import { font, loadFonts, write, type Ctx } from "./draw";
import { drawSticker, picture, stickerSource } from "./sticker";

// The ticket the recap ends on. The page and the shared file are the same drawing.
export const wine = "#5a1a2c",
  rose = "#ff6b92",
  cream = "#f8edd8";
export const ticketSize = [936, 1452] as const;
export type RecapTicket = {
  title: string;
  year: string;
  events: Station[];
  own?: Record<string, string>;
  facts: [label: string, value: string, unit: string][];
};
function fit(ctx: Ctx, text: string, width: number, size: number) {
  font(ctx, size, "round", 700);
  const wide = ctx.measureText(text).width;
  if (wide > width) font(ctx, (size * width) / wide, "round", 700);
}
// The largest square that lets every stamp of the year into the space.
function grid(count: number, w: number, h: number) {
  for (let size = Math.min(h, 138); size > 12; size--) {
    const rows = Math.ceil(count / Math.floor(w / size));
    // Even rows, so that none is left with a few.
    if (rows * size <= h) return { size, cols: Math.ceil(count / rows) };
  }
  return { size: 12, cols: Math.floor(w / 12) };
}
async function ticket(ctx: Ctx, info: RecapTicket) {
  const [w, h] = ticketSize;
  const tear = 1048,
    notch = 46;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(60, 0);
  ctx.arcTo(w, 0, w, h, 60);
  ctx.lineTo(w, tear - notch);
  ctx.arc(w, tear, notch, -Math.PI / 2, Math.PI / 2, true);
  ctx.arcTo(w, h, 0, h, 60);
  ctx.arcTo(0, h, 0, 0, 60);
  ctx.lineTo(0, tear + notch);
  ctx.arc(0, tear, notch, Math.PI / 2, -Math.PI / 2, true);
  ctx.arcTo(0, 0, w, 0, 60);
  ctx.closePath();
  ctx.save();
  lift(ctx, "#7a1f3a59", 64, 30);
  ctx.fillStyle = "#fffaf0";
  ctx.fill();
  ctx.restore();
  ctx.save();
  box(ctx, 44, 44, w - 88, 590, 40);
  ctx.clip();
  cover(
    ctx,
    await load({ src: "/images/praew/own-beret.webp", face: 0.44 }),
    44,
    44,
    w - 88,
    590,
  );
  ctx.restore();

  ctx.fillStyle = wine;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  fit(ctx, info.title, w - 108, 84);
  ctx.fillText(info.title, 54, 742);
  ctx.globalAlpha = 0.72;
  font(ctx, 42);
  ctx.fillText("All the way Beside Praew · " + info.year, 56, 808);
  ctx.globalAlpha = 1;

  const area = { x: 50, y: 838, w: w - 100, h: 152 };
  const { size, cols } = grid(info.events.length, area.w, area.h);
  const rows = Math.ceil(info.events.length / cols);
  const gap = Math.min(size * 1.3, area.w / cols);
  const pictures = await Promise.all(
    info.events.map((e) => picture(stickerSource(e, info.own?.[String(e.id)]))),
  );
  info.events.forEach((e, i) =>
    drawSticker(
      ctx,
      e,
      pictures[i],
      area.x + gap * ((i % cols) + 0.5),
      area.y + area.h / 2 + (Math.floor(i / cols) - (rows - 1) / 2) * size,
      size * 0.94,
      0,
      true,
      true,
    ),
  );

  ctx.strokeStyle = wine;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.setLineDash([8, 22]);
  ctx.beginPath();
  ctx.moveTo(78, tear);
  ctx.lineTo(w - 78, tear);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // The numbers share the width, with what is left over between them.
  const widths = info.facts.map(([label, value, unit]) => {
    font(ctx, 38);
    const top = ctx.measureText(label).width;
    const tail = unit ? ctx.measureText(unit).width + 16 : 0;
    font(ctx, 88, "round", 700);
    return Math.max(top, ctx.measureText(value).width + tail);
  });
  const total = widths.reduce((a, b) => a + b, 0);
  const squeeze = Math.min(1, (w - 108 - 40 * (widths.length - 1)) / total);
  const between =
    widths.length > 1 ? (w - 108 - total * squeeze) / (widths.length - 1) : 0;
  let x = 54;
  info.facts.forEach(([label, value, unit], i) => {
    ctx.globalAlpha = 0.72;
    font(ctx, 38 * squeeze);
    ctx.fillText(label, x, 1146);
    ctx.globalAlpha = 1;
    font(ctx, 88 * squeeze, "round", 700);
    ctx.fillText(value, x, 1246);
    const after = ctx.measureText(value).width + 16;
    font(ctx, 42 * squeeze);
    if (unit) ctx.fillText(unit, x + after, 1246);
    x += widths[i] * squeeze + between;
  });
  for (let at = 54, i = 0; at < w - 60; i++) {
    const bar = [6, 10, 4, 13, 6, 4, 9][(i * 5) % 7];
    ctx.fillRect(at, 1306, Math.min(bar, w - 54 - at), 88);
    at += bar + [6, 4, 9, 5][i % 4];
  }
  ctx.restore();
}
function sheet(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
// The ticket alone, with room around it for its shadow, and the story to share.
export const margin = 104;
export async function drawRecap(info: RecapTicket) {
  await loadFonts();
  const alone = sheet(ticketSize[0] + margin * 2, ticketSize[1] + margin * 2);
  const one = alone.getContext("2d")!;
  one.translate(margin, margin);
  await ticket(one, info);

  const story = sheet(1080, 1920);
  const ctx = story.getContext("2d")!;
  ctx.fillStyle = rose;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.textAlign = "center";
  ctx.fillStyle = cream;
  font(ctx, 118, "round", 700);
  const word = "Recap ",
    year = info.year;
  ctx.fillText(word + year, 540, 190);
  ctx.drawImage(alone, 72 - margin, 246 - margin);
  ctx.fillStyle = wine;
  font(ctx, 50);
  write(ctx, "แล้วเจอกันที่สถานีต่อไป", 540, 1812, 940, 60, 1);
  const blob = await new Promise<Blob | null>((done) =>
    story.toBlob(done, "image/jpeg", 0.94),
  );
  if (!blob) throw Error();
  return { alone, blob };
}
