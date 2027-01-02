import {
  font,
  lines,
  loadFonts,
  navy,
  paper,
  write,
  type Ctx,
} from "../passport/draw";
import { dayTone } from "./days";

export type PlanPicture = {
  // Two short lines.
  title: [string, string];
  event: string;
  when: string;
  place: string;
  days: {
    // FRI 8 JAN
    name: string;
    label?: string;
    // A time is written once, with all its rows beside it.
    bands: {
      start: string;
      end?: string;
      closes: string;
      rows: {
        name: string;
        note: string;
        // The activity shown under the member.
        activity: string;
        // A portrait, or a sign on the colour of the activity.
        face?: string;
        sign?: string;
        color: string;
      }[];
    }[];
  }[];
  total: string;
  // Tickets used by the selected rounds.
  ticketLabel?: string;
};
export type Pictures = Map<string, HTMLImageElement | undefined>;
type Band = PlanPicture["days"][number]["bands"][number];
type Row = Band["rows"][number];

const width = 1080,
  edge = 44,
  stub = 172,
  row = 92,
  above = 22,
  gap = 24;
// Where the writing on a ticket begins and ends, and where the rows beside a time do.
const left = edge + stub + 34,
  right = width - edge - 34,
  beside = left + 254;
const ground = "#1f3d7a",
  muted = "#5b7189",
  rose = "#c63d6b";
// Praew down to her waist, with the title on the wall beside her and the tickets below. The part
// of the photo from `left` and `up` on is shown, without the studio lamp above her.
const photo = {
  src: "/images/praew/own-sailor.webp",
  left: 82,
  up: 408,
  wide: 1229,
  top: 74,
  under: 1000,
};
const wall = "#d6c5b9";

async function picture(
  src: string,
): Promise<[string, HTMLImageElement | undefined]> {
  const image = new Image();
  image.src = src;
  // The plan is worth keeping without its pictures as well.
  return image.decode().then(
    () => [src, image],
    () => [src, undefined],
  );
}

// Everything a poster shows, loaded before it is drawn. What does not arrive is left out.
export async function gather(sources: (string | undefined)[]) {
  const wanted = [...new Set(sources.filter((s) => s !== undefined))];
  const [loaded] = await Promise.all([
    Promise.all(wanted.map(picture)),
    loadFonts(),
  ]);
  return new Map(loaded) as Pictures;
}
// A photo is many times smaller this way than as a PNG.
export const asFile = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((done, fail) =>
    canvas.toBlob((blob) => (blob ? done(blob) : fail()), "image/jpeg", 0.94),
  );

// Beside her there is room for short lines only, so they are made about equally long.
function aside(ctx: Ctx, text: string, y: number, step: number, max: number) {
  const most = 345;
  const count = lines(ctx, text, most, max).length;
  let room = most / 2;
  while (room < most && lines(ctx, text, room, 9).length > count) room += 5;
  return write(ctx, text, edge + 8, y, Math.min(room, most), step, max);
}

// A ticket with a notch on both ends of the line it tears along.
function ticket(ctx: Ctx, y: number, height: number) {
  const right = width - edge,
    tear = edge + stub,
    bottom = y + height,
    round = 30,
    notch = 15;
  ctx.beginPath();
  ctx.moveTo(edge + round, y);
  ctx.arc(tear, y, notch, Math.PI, 0, true);
  ctx.arcTo(right, y, right, bottom, round);
  ctx.arcTo(right, bottom, edge, bottom, round);
  ctx.arc(tear, bottom, notch, 0, Math.PI, true);
  ctx.arcTo(edge, bottom, edge, y, round);
  ctx.arcTo(edge, y, right, y, round);
  ctx.closePath();
}

function drawStub(ctx: Ctx, name: string, y: number, height: number) {
  const [weekday, day, month] = name.split(" ");
  const x = edge + stub / 2,
    middle = y + height / 2;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  font(ctx, 34, "round", 700);
  ctx.fillText(weekday, x, middle - 42);
  ctx.fillText(month, x, middle + 68);
  font(ctx, 84, "round", 700);
  ctx.fillText(day, x, middle + 31);
  ctx.textAlign = "left";
}

// When: on the left the time, on the right when it closes. Returns where the room for it begins.
function drawTime(ctx: Ctx, band: Band, middle: number, tone: string) {
  // The time is what people look for, so it is the largest and the only one in the day's colour.
  ctx.fillStyle = tone;
  font(ctx, 54, "round", 700);
  ctx.fillText(band.start, left, middle + 18);
  const after = left + ctx.measureText(band.start).width + 9;
  font(ctx, 28, "round", 700);
  if (band.end) ctx.fillText("– " + band.end, after, middle + 17);

  if (!band.closes) return right;
  ctx.textAlign = "right";
  ctx.fillStyle = muted;
  font(ctx, 23, "body", 700);
  ctx.fillText("ปิดรอบ", right, middle - 12);
  ctx.fillStyle = navy;
  font(ctx, 36, "round", 700);
  ctx.fillText(band.closes, right, middle + 27);
  ctx.textAlign = "left";
  return right - ctx.measureText(band.closes).width - 20;
}

function drawRow(
  ctx: Ctx,
  r: Row,
  middle: number,
  end: number,
  tone: string,
  pictures: Pictures,
) {
  const size = 34,
    x = beside + size;
  const image = pictures.get(r.face ?? r.sign ?? "");
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, middle, size, 0, Math.PI * 2);
  ctx.fillStyle = r.color;
  ctx.fill();
  if (image && r.face) {
    ctx.clip();
    ctx.drawImage(image, x - size, middle - size, size * 2, size * 2);
  } else if (image) ctx.drawImage(image, x - 19, middle - 19, 38, 38);
  ctx.restore();

  const from = x + size + 22;
  const room = end - from;
  ctx.fillStyle = navy;
  font(ctx, 36, "round", 700);
  const wide = ctx.measureText(r.name).width;
  font(ctx, Math.max(28, Math.min(36, (36 * room) / wide)), "round", 700);
  write(ctx, r.name, from, middle + (r.note ? -3 : 13), room, 40, 1);
  ctx.fillStyle = r.face ? r.color : muted;
  font(ctx, 26, "body", 700);
  if (r.note) write(ctx, r.note, from, middle + 32, room, 30, 1);
}

// The rounds as a poster to keep on a phone, a ticket for each day. It grows with them.
export async function drawPlan(
  plan: PlanPicture,
  outputHeight = 0,
  compact?: (
    ctx: Ctx,
    plan: PlanPicture,
    pictures: Pictures,
    top: number,
    bottom: number,
    width: number,
  ) => void,
) {
  const pictures = await gather([
    photo.src,
    ...plan.days.flatMap((d) =>
      d.bands.flatMap((b) => b.rows.map((r) => r.face ?? r.sign)),
    ),
  ]);
  const her = pictures.get(photo.src);
  const tall = (bands: Band[]) =>
    bands.reduce((sum, b) => sum + b.rows.length * row, 0);
  const heights = plan.days.map((d) =>
    Math.max(190, tall(d.bands) + above * 2),
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  const tickets = heights.reduce((sum, h) => sum + h + gap, 0) - gap;
  const footer = plan.ticketLabel ? 168 : 112;
  const available = outputHeight - tickets - footer;
  const useGrid = compact && available < 640;
  const top = outputHeight
    ? useGrid
      ? 560
      : available
    : her
      ? photo.under
      : 560;
  canvas.height = outputHeight || top + tickets + footer;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, canvas.height);
  let end = top;
  if (her) {
    const { up, wide } = photo;
    const high = her.height - up;
    const under = (high * width) / wide;
    ctx.drawImage(her, photo.left, up, wide, high, 0, photo.top, width, under);
    end = Math.min(photo.top + under, canvas.height - 100);
    const above = ctx.createLinearGradient(0, photo.top, 0, photo.top + 150);
    above.addColorStop(0, wall);
    above.addColorStop(1, wall + "00");
    ctx.fillStyle = above;
    ctx.fillRect(0, photo.top - 1, width, 151);
  }
  // Her dress goes over into the blue that the tickets lie on.
  const start = her ? Math.min(top + 170, end - 40) : top - 60;
  const fade = ctx.createLinearGradient(0, start, 0, end);
  fade.addColorStop(0, ground + "00");
  fade.addColorStop(1, ground);
  ctx.fillStyle = fade;
  ctx.fillRect(0, start, width, end - start);
  ctx.fillStyle = ground;
  ctx.fillRect(0, end - 1, width, canvas.height - end + 1);

  ctx.fillStyle = navy;
  font(ctx, 100, "round", 700);
  plan.title.forEach((line, i) => ctx.fillText(line, edge + 8, 138 + i * 106));
  ctx.fillStyle = rose;
  font(ctx, 42, "round", 700);
  const long = lines(ctx, plan.event, 345, 9).length > 2;
  if (long) font(ctx, 34, "round", 700);
  const when = aside(ctx, plan.event, 312, long ? 38 : 46, 3);
  ctx.fillStyle = navy;
  font(ctx, 28, "body", 700);
  aside(ctx, plan.place, aside(ctx, plan.when, when, 38, 2), 34, 3);

  if (useGrid) {
    compact(ctx, plan, pictures, top, canvas.height - 94, width - 72);
  } else {
    let y = top;
    plan.days.forEach((day, i) => {
      const height = heights[i],
        tone = dayTone(day.name);
      ctx.save();
      ctx.shadowColor = "#0d1f4759";
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = paper;
      ticket(ctx, y, height);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ticket(ctx, y, height);
      ctx.clip();
      ctx.fillStyle = tone;
      ctx.fillRect(edge, y, stub, height);
      ctx.restore();
      drawStub(ctx, day.label ?? day.name, y, height);
      let at = y + (height - tall(day.bands)) / 2;
      day.bands.forEach((band, n) => {
        const high = band.rows.length * row;
        ctx.fillStyle = "#24476b1f";
        if (n) ctx.fillRect(left, at - 1, right - left, 2);
        const end = drawTime(ctx, band, at + high / 2, tone);
        band.rows.forEach((r, m) => {
          ctx.fillStyle = "#24476b1f";
          if (m) ctx.fillRect(beside, at + m * row - 1, end - beside, 2);
          drawRow(ctx, r, at + (m + 0.5) * row, end, tone, pictures);
        });
        at += high;
      });
      y += height + gap;
    });
  }

  const foot = canvas.height - 40;
  ctx.fillStyle = "#fff";
  font(ctx, 38, "round", 700);
  if (useGrid) {
    ctx.fillText(plan.total, edge, foot);
    ctx.textAlign = "right";
    font(ctx, 46, "round", 700);
    if (plan.ticketLabel) ctx.fillText(plan.ticketLabel, width - edge, foot, 620);
  } else if (plan.ticketLabel) {
    font(ctx, 50, "round", 700);
    ctx.fillText(plan.ticketLabel, edge + 8, foot);
    font(ctx, 32, "round", 700);
    write(ctx, plan.total, edge + 8, foot - 78, width - edge * 2 - 16, 40, 1);
  } else ctx.fillText(plan.total, edge + 8, foot);
  ctx.textAlign = "right";
  font(ctx, 28, "body", 700);
  if (!outputHeight) ctx.fillText(location.host, width - edge - 8, foot - 2);
  return canvas;
}
