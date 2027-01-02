// Stamps, drawn on a canvas so that the page and the shared picture look the same.
export type Draw = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
) => void | Promise<void>;
export type Ctx = CanvasRenderingContext2D;
export const paper = "#fffaf0",
  navy = "#24476b";

let families = { round: "sans-serif", script: "cursive", body: "sans-serif" };
let loaded: Promise<unknown> | undefined;
export function loadFonts() {
  return (loaded ??= (async () => {
    const css = getComputedStyle(document.documentElement);
    const get = (name: string) => css.getPropertyValue(name).trim();
    // One name left empty would make the whole list unusable.
    const list = (...names: string[]) =>
      names.map(get).filter(Boolean).join(",") || "sans-serif";
    families = {
      round: list("--display", "--thai"),
      script: list("--script", "--hand", "--thai"),
      body: list("--body", "--thai"),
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
export function font(
  ctx: Ctx,
  size: number,
  family: keyof typeof families = "round",
  weight = 600,
) {
  ctx.font = `${weight} ${size}px ${families[family]}`;
}
// Thai has no spaces between words, so lines break where the browser finds words.
export function lines(ctx: Ctx, text: string, width: number, max: number) {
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
export function write(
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
export function dice(seed: string) {
  let n = 7;
  for (const c of seed) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    n = (n * 1664525 + 1013904223) >>> 0;
    return n / 4294967296;
  };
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
export function sparkle(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      k = i % 2 ? r * 0.2 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
  ctx.fill();
}
const foil = ["#ffc9da", "#ffeebd", "#c9f3e2", "#c3deff", "#e0cffc", "#ffc9da"];
export function foilPaper(ctx: Ctx, w: number, h: number) {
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
// Writes on one line, smaller when it would not fit.
export function shrinkTo(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  width: number,
  size: number,
  family: keyof typeof families = "round",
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
export function barcode(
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
// Draws something around its own middle, tilted.
export function turned(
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
export function tape(
  ctx: Ctx,
  x: number,
  y: number,
  turn: number,
  color: string,
) {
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
export const inks: Record<string, string> = {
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
  Theater: "#8a3f5c",
  Awards: "#9a7420",
};
export const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(
  " ",
);
export function save(blob: Blob, file: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
