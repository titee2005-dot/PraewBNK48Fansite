import { eventPhotos, stampPhotos, type Station } from "@/content/events";
import { dice, font, months, type Ctx } from "./draw";
import { drawArt } from "./stampArt";

// A photo for every event. One without a photo of its own borrows one.
const praew = (name: string) => "/images/praew/" + name + ".webp";
const others = [
  "train-smile",
  "sunlight",
  "own-beret",
  "own-studio",
  "own-sailor",
];
const byKind: Record<string, string> = {
  Press: "train-window",
  Roadshow: "train-smile",
  Election: "election-stage",
  Concert: "own-stage",
  Fanmeet: "own-bouquet",
  Stage: "roadshow-white",
  Screening: "sunlight",
  Theater: "own-studio",
  Special: "own-sailor",
};
export const photoSource = (e: Station) =>
  eventPhotos[e.id] ??
  praew(
    byKind[e.category] ??
      others[Math.floor(dice(String(e.id) + e.date)() * others.length)],
  );
// The one inside its stamp.
export const stickerSource = (e: Station, own?: string) =>
  own ?? stampPhotos[e.id] ?? photoSource(e);

// Smaller than this on a card 1080 wide, a name could not be read on a phone.
export const nameFrom = 225;
// One stamp, cut out along its own outline, centred on x and y.
// `size` is the side of the square it fits in. A `brief` one has no name.
// The middle and the longer side of a drawing without its words.
const extents = new Map<string, [x: number, y: number, side: number]>();
function extent(event: Station) {
  const key = event.id + event.date;
  const known = extents.get(key);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 180;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(90, 90);
  ctx.scale(0.5, 0.5);
  drawArt(ctx, event, undefined, true, true);
  const { data } = ctx.getImageData(0, 0, 180, 180);
  let left = 180,
    right = 0,
    top = 180,
    bottom = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 20) continue;
    const x = (i >> 2) % 180,
      y = Math.floor((i >> 2) / 180);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const found: [number, number, number] = [
    left + right - 180,
    top + bottom - 180,
    Math.max(right - left, bottom - top) * 2,
  ];
  extents.set(key, found);
  return found;
}
export function drawSticker(
  ctx: Ctx,
  event: Station,
  image: HTMLImageElement | undefined,
  x: number,
  y: number,
  size: number,
  turn = 0,
  brief = size < nameFrom,
  bare = false,
) {
  const side = Math.ceil(size * 1.06),
    k = size / 330;
  const sheet = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    return canvas;
  };
  const art = sheet(),
    edge = sheet();
  const a = art.getContext("2d")!,
    e = edge.getContext("2d")!;
  a.translate(side / 2, side / 2);
  a.scale(k, k);
  // Without its name a drawing is shorter, so it moves to the middle.
  if (brief && !bare) a.translate(0, 18);
  if (bare) {
    // What is left of it fills the square, whatever its shape.
    const [cx, cy, wide] = extent(event);
    a.scale(280 / wide, 280 / wide);
    a.translate(-cx, -cy);
  }
  drawArt(a, event, image, brief, bare);
  // The white edge: the drawing's own outline, a little larger all around.
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2;
    e.drawImage(art, Math.cos(angle) * 9 * k, Math.sin(angle) * 9 * k);
  }
  e.globalCompositeOperation = "source-in";
  e.fillStyle = "#fff";
  e.fillRect(0, 0, side, side);
  e.globalCompositeOperation = "source-over";
  e.drawImage(art, 0, 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.shadowColor = "#12263f59";
  ctx.shadowBlur = 11 * k;
  ctx.shadowOffsetY = 4 * k;
  ctx.drawImage(edge, -side / 2, -side / 2);
  ctx.restore();
}

// The colours of the date bars, in turn, so neighbours differ. An event added on the
// admin page has letters in its id and draws lots.
const bars = ["#cf4d74", "#2f78b5", "#c9761f", "#6a55ad", "#2f8a6c"];
// A postmark to lie on a photo without hiding it: a ring, the drawing in white lines and
// thin colour, and the date on a bar of its own colour.
export function drawMark(ctx: Ctx, event: Station, side: number) {
  const sheet = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = side;
    return canvas;
  };
  const art = sheet(),
    a = art.getContext("2d", { willReadFrequently: true })!;
  const [cx, cy, wide] = extent(event),
    k = (side * 0.54) / wide;
  a.translate(side / 2, side * 0.36);
  a.scale(k, k);
  a.translate(-cx, -cy);
  drawArt(a, event, undefined, true, true);
  const from = a.getImageData(0, 0, side, side).data,
    lines = a.createImageData(side, side);
  // A line wherever one colour meets another.
  const step = Math.max(2, Math.round(side / 150));
  for (let y = 0; y < side - step; y++)
    for (let x = 0; x < side - step; x++) {
      const i = (y * side + x) * 4;
      for (const j of [i + step * 4, i + step * side * 4]) {
        const p = from[i + 3] / 255,
          q = from[j + 3] / 255;
        let far = Math.abs(p - q) * 510;
        for (let c = 0; c < 3; c++)
          far += Math.abs(from[i + c] * p - from[j + c] * q);
        if (far > 150) lines.data.fill(255, i, i + 4);
      }
    }
  const mark = sheet(),
    m = mark.getContext("2d")!;
  m.fillStyle = "#2a102233";
  m.beginPath();
  m.arc(side / 2, side / 2, side * 0.46, 0, 7);
  m.fill();
  m.globalAlpha = 0.66;
  m.drawImage(art, 0, 0);
  m.globalAlpha = 1;
  a.putImageData(lines, 0, 0);
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2,
      r = side / 190;
    m.drawImage(art, Math.cos(angle) * r, Math.sin(angle) * r);
  }
  m.strokeStyle = "#fff";
  m.lineWidth = side * 0.028;
  m.beginPath();
  m.arc(side / 2, side / 2, side * 0.46, 0, 7);
  m.stroke();
  // The bar cuts through the ring.
  const top = side * 0.63,
    high = side * 0.225;
  m.clearRect(0, top - side * 0.02, side, high + side * 0.04);
  m.beginPath();
  m.roundRect(side * 0.02, top, side * 0.96, high, side * 0.05);
  const turn = Number(event.id);
  m.fillStyle =
    bars[
      Number.isInteger(turn)
        ? turn % bars.length
        : Math.floor(dice(String(event.id))() * bars.length)
    ];
  m.fill();
  m.lineWidth = side * 0.018;
  m.stroke();
  m.fillStyle = "#fff";
  m.textAlign = "center";
  m.textBaseline = "middle";
  font(m, side * 0.19, "round", 700);
  const [, month, day] = event.date.split("-");
  m.fillText(
    Number(day) + " " + months[Number(month) - 1],
    side / 2,
    top + high * 0.54,
    side * 0.88,
  );
  m.globalCompositeOperation = "destination-out";
  // Where the ink did not take.
  const roll = dice("mark" + event.id + event.date);
  for (let i = 0; i < 60; i++) {
    m.globalAlpha = 0.3 + roll() * 0.6;
    m.beginPath();
    m.arc(roll() * side, roll() * side, side * (0.002 + roll() * 0.007), 0, 7);
    m.fill();
  }
  const angle = roll() * 7;
  const dry = m.createRadialGradient(
    side * (0.5 + Math.cos(angle) * 0.5),
    side * (0.5 + Math.sin(angle) * 0.5),
    0,
    side * (0.5 + Math.cos(angle) * 0.5),
    side * (0.5 + Math.sin(angle) * 0.5),
    side * 0.4,
  );
  dry.addColorStop(0, "#0005");
  dry.addColorStop(1, "#0000");
  m.globalAlpha = 1;
  m.fillStyle = dry;
  m.fillRect(0, 0, side, side);
  ctx.shadowColor = "#2a102299";
  ctx.shadowBlur = side / 36;
  ctx.drawImage(mark, 0, 0);
}

const loading = new Map<string, Promise<HTMLImageElement | undefined>>();
export function picture(src: string | undefined) {
  if (!src) return Promise.resolve(undefined);
  let image = loading.get(src);
  if (!image) {
    image = (async () => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    })().catch(() => {
      loading.delete(src);
      return undefined;
    });
    loading.set(src, image);
  }
  return image;
}
