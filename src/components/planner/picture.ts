import { font, loadFonts, navy, paper, write } from "../passport/draw";

export type PlanPicture = {
  title: string;
  event: string;
  place: string;
  days: {
    name: string;
    rows: {
      start: string;
      end?: string;
      name: string;
      face?: string;
      note: string;
      times: number;
    }[];
  }[];
  total: string;
};
const pad = 76,
  width = 1080,
  row = 118,
  rose = "#c9446f";

async function picture(
  src: string,
): Promise<[string, HTMLImageElement | undefined]> {
  const image = new Image();
  image.src = src;
  // The plan is worth keeping without a portrait as well.
  return image.decode().then(
    () => [src, image],
    () => [src, undefined],
  );
}

// The plan as one picture to keep on a phone. It grows with the number of rounds.
export async function drawPlan({
  title,
  event,
  place,
  days,
  total,
}: PlanPicture) {
  const wanted = days.flatMap((d) => d.rows.flatMap((r) => r.face ?? []));
  const [faces] = await Promise.all([
    Promise.all([...new Set(wanted)].map(picture)),
    loadFonts(),
  ]);
  const portraits = new Map(faces);
  const canvas = document.createElement("canvas");
  const count = days.reduce((sum, d) => sum + d.rows.length, 0);
  canvas.width = width;
  canvas.height = Math.max(1080, 560 + days.length * 104 + count * row);
  const ctx = canvas.getContext("2d")!;
  const inside = width - pad * 2;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, canvas.height);
  const sky = ctx.createLinearGradient(0, 0, width, 330);
  sky.addColorStop(0, "#a7cfe9");
  sky.addColorStop(1, "#ffd3df");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, 330);
  ctx.fillStyle = rose;
  font(ctx, 38, "round", 700);
  ctx.fillText(title, pad, 96);
  ctx.fillStyle = navy;
  font(ctx, 62, "round", 700);
  const below = write(ctx, event, pad, 174, inside, 72, 2);
  font(ctx, 32, "body");
  write(ctx, place, pad, below - 14, inside, 40, 1);

  let y = 330;
  for (const day of days) {
    y += 78;
    ctx.fillStyle = navy;
    font(ctx, 40, "round", 700);
    ctx.fillText(day.name, pad, y);
    y += 26;
    for (const r of day.rows) {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(pad, y, inside, row - 14, 26);
      ctx.fill();
      ctx.fillStyle = rose;
      font(ctx, 42, "round", 700);
      ctx.fillText(r.start, pad + 30, y + 50);
      ctx.fillStyle = "#6a8299";
      font(ctx, 26, "body");
      if (r.end) ctx.fillText("ถึง " + r.end, pad + 30, y + 84);
      const face = r.face && portraits.get(r.face);
      const left = pad + (face ? 294 : 200);
      if (face) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(pad + 236, y + 52, 40, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(face, pad + 196, y + 12, 80, 80);
        ctx.restore();
      }
      ctx.fillStyle = navy;
      font(ctx, 36, "round");
      const times = r.times > 1 ? "×" + r.times : "";
      const room = width - pad - left - (times ? 140 : 30);
      write(ctx, r.name, left, y + (r.note ? 48 : 64), room, 40, 1);
      ctx.fillStyle = "#6a8299";
      font(ctx, 26, "body");
      if (r.note) write(ctx, r.note, left, y + 84, room, 30, 1);
      if (times) {
        ctx.fillStyle = rose;
        font(ctx, 42, "round", 700);
        ctx.textAlign = "right";
        ctx.fillText(times, width - pad - 30, y + 66);
        ctx.textAlign = "left";
      }
      y += row;
    }
  }
  ctx.fillStyle = navy;
  font(ctx, 38, "round", 700);
  ctx.fillText(total, pad, canvas.height - 108);
  ctx.fillStyle = "#6a8299";
  font(ctx, 26, "body");
  ctx.fillText("#PraewBNK48 · " + location.host, pad, canvas.height - 60);
  return new Promise<Blob>((done, fail) =>
    canvas.toBlob((blob) => (blob ? done(blob) : fail()), "image/png"),
  );
}
