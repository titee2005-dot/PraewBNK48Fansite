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
