import type { CSSProperties } from "react";
import type { Post } from "./map/town";

// The frames of the letters: the colour of the paper and of the band around it. The pattern on the
// band and the little things at the corners are a picture of the same name and number.
const frames: Record<string, [paper: string, band: string][]> = {
  bow: [
    ["#ffedf3", "#ffb0cc"],
    ["#f5edff", "#cbb0f0"],
  ],
  idol: [
    ["#e9f1ff", "#7fa9ee"],
    ["#ffedf4", "#ff9cc0"],
    ["#e6f8ee", "#7fcfa4"],
    ["#fff8dc", "#f5c544"],
  ],
  xmas: [
    ["#fff4f0", "#e4566a"],
    ["#f0faf0", "#5cae74"],
  ],
  thai: [
    ["#fff8e0", "#edb840"],
    ["#fff2ea", "#dd7a5c"],
  ],
  yukata: [
    ["#ffeff5", "#f5a3c0"],
    ["#eff1ff", "#8f9ce0"],
  ],
  witch: [
    ["#f1eaff", "#8c6fd2"],
    ["#fff1e2", "#ec8a45"],
  ],
  rain: [
    ["#e8f5ff", "#79bdee"],
    ["#fffae0", "#f2c94a"],
  ],
  bee: [
    ["#fff8d8", "#ffcd3a"],
    ["#fff2de", "#f8ac4c"],
  ],
  berry: [
    ["#fff0ec", "#f0647c"],
    ["#fdf0f7", "#ee86b0"],
  ],
  // Without a costume the frame goes with the animal.
  alpaca: [["#fffaf0", "#e9cfa8"]],
  dog: [["#fffaf0", "#d9b98f"]],
  cat: [["#fffaf0", "#f2b27c"]],
  rabbit: [["#fffaf0", "#c7b6e6"]],
  penguin: [["#f3f8ff", "#9cc4ec"]],
};

// The frame of every letter by its id. Those with the same costume take turns, counted from the
// oldest letter, so nobody's frame changes when new ones arrive.
export function dress(letters: Post[]) {
  const count: Record<string, number> = {};
  const frame = new Map<string, CSSProperties>();
  for (const { id, look } of [...letters].reverse()) {
    const [kind, , wear] = look.split("-");
    const name = wear in frames ? wear : kind;
    const turn = (count[name] ?? 0) % frames[name].length;
    count[name] = turn + 1;
    const [paper, band] = frames[name][turn];
    frame.set(id, {
      "--paper": paper,
      "--band": band,
      "--art": `url(/images/countdown2026/p/frame-${name}-${turn}.webp)`,
    } as CSSProperties);
  }
  return frame;
}
