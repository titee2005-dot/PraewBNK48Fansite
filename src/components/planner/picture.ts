import {
  font,
  lines,
  loadFonts,
  navy,
  paper,
  write,
  type Ctx,
} from "../passport/draw";

export type PlanPicture = {
  // Two short lines.
  title: [string, string];
  event: string;
  when: string;
  place: string;
  days: {
    // FRI 8 JAN
    name: string;
    rows: {
      start: string;
      end?: string;
      closes?: string;
      name: string;
      note: string;
      times: number;
      // A portrait, or a sign on the colour of the activity.
      face?: string;
      sign?: string;
      color: string;
    }[];
  }[];
  total: string;
};
type Row = PlanPicture["days"][number]["rows"][number];

const width = 1080,
  edge = 44,
  stub = 172,
  row = 92,
  above = 22,
  gap = 24;
const ground = "#1f3d7a",
  muted = "#5b7189",
  rose = "#c63d6b";
// The colours that the days of the week have in Thailand, dark enough for white letters.
const dayTones: Record<string, string> = {
  MON: "#946a00",
  TUE: "#c63d6b",
  WED: "#2a7c52",
  THU: "#b8500f",
  FRI: "#1a74b8",
  SAT: "#7a4491",
  SUN: "#c8324a",
};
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

function drawRow(
  ctx: Ctx,
  r: Row,
  y: number,
  tone: string,
  pictures: Map<string, HTMLImageElement | undefined>,
) {
  const middle = y + row / 2,
    left = edge + stub + 34,
    right = width - edge - 34;
  // The time is what people look for, so it is the largest and the only one in the day's colour.
  ctx.fillStyle = tone;
  font(ctx, 54, "round", 700);
  ctx.fillText(r.start, left, middle + 18);
  const after = left + ctx.measureText(r.start).width + 9;
  font(ctx, 28, "round", 700);
  if (r.end) ctx.fillText("– " + r.end, after, middle + 17);

  const x = left + 288,
    size = 34;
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

  const from = x + size + 22,
    times = r.times > 1 ? " ×" + r.times : "";
  font(ctx, 36, "round", 700);
  const more = times ? ctx.measureText(times).width : 0;
  const room = right - (r.closes ? 112 : 0) - from;
  ctx.fillStyle = navy;
  const line = middle + (r.note ? -3 : 13);
  // A long name gets smaller letters before it loses any.
  const wide = ctx.measureText(r.name).width + more;
  font(ctx, Math.max(28, Math.min(36, (36 * room) / wide)), "round", 700);
  write(ctx, r.name, from, line, room - more, 40, 1);
  if (times) {
    const end = Math.min(ctx.measureText(r.name).width, room - more);
    ctx.fillStyle = tone;
    ctx.fillText(times, from + end, line);
  }
  ctx.fillStyle = r.face ? r.color : muted;
  font(ctx, 26, "body", 700);
  if (r.note) write(ctx, r.note, from, middle + 32, room, 30, 1);

  if (!r.closes) return;
  ctx.textAlign = "right";
  ctx.fillStyle = muted;
  font(ctx, 23, "body", 700);
  ctx.fillText("ปิดรอบ", right, middle - 12);
  ctx.fillStyle = navy;
  font(ctx, 36, "round", 700);
  ctx.fillText(r.closes, right, middle + 27);
  ctx.textAlign = "left";
}

// The rounds as a poster to keep on a phone, a ticket for each day. It grows with them.
export async function drawPlan(plan: PlanPicture) {
  const wanted = plan.days.flatMap((d) =>
    d.rows.flatMap((r) => r.face ?? r.sign ?? []),
  );
  const [loaded] = await Promise.all([
    Promise.all([...new Set([photo.src, ...wanted])].map(picture)),
    loadFonts(),
  ]);
  const pictures = new Map(loaded);
  const her = pictures.get(photo.src);
  const top = her ? photo.under : 560;
  const heights = plan.days.map((d) =>
    Math.max(190, d.rows.length * row + above * 2),
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height =
    top + heights.reduce((sum, h) => sum + h + gap, 0) - gap + 112;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, canvas.height);
  let end = top;
  if (her) {
    const { left, up, wide } = photo;
    const high = her.height - up;
    const tall = (high * width) / wide;
    ctx.drawImage(her, left, up, wide, high, 0, photo.top, width, tall);
    end = Math.min(photo.top + tall, canvas.height - 100);
    const above = ctx.createLinearGradient(0, photo.top, 0, photo.top + 150);
    above.addColorStop(0, wall);
    above.addColorStop(1, wall + "00");
    ctx.fillStyle = above;
    ctx.fillRect(0, photo.top - 1, width, 151);
  }
  // Her dress goes over into the blue that the tickets lie on.
  const start = her ? top + 170 : top - 60;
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

  let y = top;
  plan.days.forEach((day, i) => {
    const height = heights[i],
      tone = dayTones[day.name.slice(0, 3)] ?? rose;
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
    drawStub(ctx, day.name, y, height);
    const first = y + (height - day.rows.length * row) / 2;
    day.rows.forEach((r, n) => {
      if (n) {
        ctx.fillStyle = "#24476b1f";
        ctx.fillRect(
          edge + stub + 34,
          first + n * row - 1,
          width - edge * 2 - stub - 68,
          2,
        );
      }
      drawRow(ctx, r, first + n * row, tone, pictures);
    });
    y += height + gap;
  });

  const foot = canvas.height - 40;
  ctx.fillStyle = "#fff";
  font(ctx, 38, "round", 700);
  ctx.fillText(plan.total, edge + 8, foot);
  ctx.textAlign = "right";
  font(ctx, 28, "body", 700);
  ctx.fillText(location.host, width - edge - 8, foot - 2);
  return new Promise<Blob>((done, fail) =>
    // A photo is many times smaller this way than as a PNG.
    canvas.toBlob((blob) => (blob ? done(blob) : fail()), "image/jpeg", 0.94),
  );
}
