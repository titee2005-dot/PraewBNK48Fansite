import {
  barcode,
  box,
  dice,
  foilPaper,
  font,
  lift,
  navy,
  shrinkTo,
  sparkle,
  tape,
  turned,
  type Ctx,
} from "../passport/draw";
import { dayTone } from "../planner/days";
import { gather, type Pictures } from "../planner/picture";
import {
  bits,
  clock,
  disc,
  dot,
  flower,
  frame,
  heart,
  late,
  love,
  mix,
  portrait,
  puff,
} from "../planner/shapes";

// A party as a picture to share, in several looks: the day, the time, how many bills, and large
// portraits of who is taken and who is still wanted.
export type PartyPicture = {
  title: string;
  event: string;
  // FRI 8 JAN
  day: string;
  start: string;
  end?: string;
  closes: string;
  cups: { name: string; face?: string; wanted: boolean }[];
  bills: string;
  // The page it is on.
  site: string;
};
type Cup = PartyPicture["cups"][number];
type Painter = (ctx: Ctx, party: PartyPicture, its: Pictures) => void;

// As tall as a timeline shows a picture without cutting it.
const W = 1080,
  H = 1350;
// Who is missing and who is taken, each with the letters on it.
const pink = "#f9b3c6",
  onPink = "#7d2444",
  taken = "#a9e2c6",
  onTaken = "#14513a",
  plum = "#4a3a78",
  ink = "#2b2f5b";

// Everybody of the round side by side, each drawn around the middle of a place 320 wide.
function side(
  party: PartyPicture,
  width: number,
  paint: (cup: Cup, x: number, scale: number, i: number) => void,
  // How wide one of two may be.
  most = 330,
) {
  const count = party.cups.length,
    step = Math.min(most, width / count);
  party.cups.forEach((cup, i) =>
    paint(cup, W / 2 + (i - (count - 1) / 2) * step, step / 330, i),
  );
}
function face(
  ctx: Ctx,
  cup: Cup,
  x: number,
  y: number,
  w: number,
  h: number,
  round: number,
  its: Pictures,
) {
  portrait(ctx, { ...cup, color: "#b9cde0" }, x, y, w, h, round, its);
  if (!its.get(cup.face ?? "")) {
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    font(ctx, w * 0.42, "round", 700);
    ctx.fillText(cup.name[0], x + w / 2, y + h / 2 + w * 0.15);
  }
  if (!cup.wanted) return;
  // Grey and pale, so it is plain who is missing. Safari has no filters on a canvas.
  ctx.save();
  box(ctx, x, y, w, h, round);
  ctx.clip();
  ctx.globalCompositeOperation = "saturation";
  ctx.fillStyle = "#808080d9";
  ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#f4f4f65c";
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}
function tick(ctx: Ctx, x: number, y: number, size: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.24;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x - size * 0.5, y);
  ctx.lineTo(x - size * 0.12, y + size * 0.36);
  ctx.lineTo(x + size * 0.5, y - size * 0.4);
  ctx.stroke();
}
// What a cup still needs, in a word around `x`.
function state(ctx: Ctx, cup: Cup, x: number, y: number, size: number) {
  const color = cup.wanted ? onPink : onTaken;
  const word = cup.wanted ? "หาเพื่อน" : "มีแล้ว",
    mark = cup.wanted ? 0 : size * 1.1;
  font(ctx, size, "round", 700);
  const from = x - (ctx.measureText(word).width + mark) / 2;
  if (mark) tick(ctx, from + size * 0.4, y - size * 0.3, size * 0.7, color);
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.fillText(word, from + mark, y);
}
function label(
  ctx: Ctx,
  cup: Cup,
  x: number,
  y: number,
  w: number,
  size: number,
) {
  ctx.fillStyle = cup.wanted ? pink : taken;
  box(ctx, x - w / 2, y - size * 0.95, w, size * 1.75, size * 0.875);
  ctx.fill();
  state(ctx, cup, x, y + size * 0.3, size);
}
// The day on its colour and the number of bills beside it, together in the middle.
function marks(
  ctx: Ctx,
  p: PartyPicture,
  y: number,
  size: number,
  shape = (x: number, top: number, w: number, h: number) => {
    box(ctx, x, top, w, h, h / 2);
    ctx.fill();
  },
) {
  font(ctx, size, "round", 700);
  const both = [
      [p.day, dayTone(p.day)],
      [p.bills, navy],
    ].map(([text, color]) => ({
      ...{ text, color },
      w: ctx.measureText(text).width + size * 1.2,
    })),
    gap = 18;
  let x = W / 2 - (both[0].w + both[1].w + gap) / 2;
  ctx.textAlign = "center";
  for (const { text, color, w } of both) {
    ctx.fillStyle = color;
    shape(x, y - size * 1.08, w, size * 1.56);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, x + w / 2, y);
    x += w + gap;
  }
}
// The day and the bills, the time and when the queue closes, one below the other.
function when(ctx: Ctx, p: PartyPicture, y: number, most = 128) {
  marks(ctx, p, y, 56);
  clock(ctx, p, W / 2, y + 26 + most, most, clockInk(p));
  closing(ctx, p, y + 80 + most);
}
const clockInk = (p: PartyPicture) => mix(dayTone(p.day), "#1b2f55", 0.25);
function closing(ctx: Ctx, p: PartyPicture, y: number) {
  if (!p.closes) return;
  ctx.fillStyle = late;
  ctx.textAlign = "center";
  shrinkTo(ctx, "ปิดรอบ " + p.closes, W / 2, y, 500, 44);
}
// The event, and where the party is found with the way to write to its host.
function foot(ctx: Ctx, p: PartyPicture, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.event + "  ·  " + p.site, W / 2, y, 940, 30, "body");
}

// A tea room: everybody looks out of a cup on the counter.
const cafe: Painter = (ctx, p, its) => {
  ctx.fillStyle = "#fff6ea";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffecd9";
  for (let x = 30; x < W; x += 120) ctx.fillRect(x, 0, 60, H);
  const roll = dice(p.day + p.start);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = ["#ffb9cb80", "#ffd98a80", "#b8dcf580"][i % 3];
    const x = i % 2 ? roll() * 170 : W - roll() * 170,
      y = 250 + roll() * 420;
    if (i % 4) heart(ctx, x, y, 26 + roll() * 26);
    else sparkle(ctx, x, y, 24);
    ctx.fill();
  }
  // What the sign hangs from, behind the awning.
  ctx.strokeStyle = "#a9744f";
  ctx.lineWidth = 8;
  for (const x of [330, W - 330]) {
    ctx.beginPath();
    ctx.moveTo(x, 130);
    ctx.lineTo(x, 196);
    ctx.stroke();
  }
  // The awning.
  const stripe = W / 12;
  ctx.save();
  lift(ctx, "#8e2f5233", 24, 12);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.rect(0, -60, W, 190);
  for (let i = 0; i < 12; i++) {
    ctx.moveTo((i + 1) * stripe, 130);
    ctx.arc((i + 0.5) * stripe, 130, stripe / 2, 0, Math.PI);
  }
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ff9db5";
  for (let i = 0; i < 12; i += 2) {
    ctx.fillRect(i * stripe, 0, stripe, 131);
    ctx.beginPath();
    ctx.arc((i + 0.5) * stripe, 130, stripe / 2, 0, Math.PI);
    ctx.fill();
  }
  // The sign.
  ctx.save();
  lift(ctx, "#6b432730", 22, 10);
  ctx.fillStyle = "#c98f63";
  box(ctx, 190, 186, W - 380, 112, 38);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#fffdf7";
  box(ctx, 201, 197, W - 402, 90, 28);
  ctx.fill();
  ctx.fillStyle = "#ff8fab";
  for (const x of [254, W - 254]) {
    heart(ctx, x, 244, 36);
    ctx.fill();
  }
  ctx.fillStyle = navy;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 266, 500, 66);
  when(ctx, p, 380, 124);
  // The counter.
  const counter = 1206;
  ctx.fillStyle = "#f3d3ae";
  ctx.fillRect(0, counter, W, H - counter);
  ctx.fillStyle = "#e9c298";
  for (let x = 0; x < W; x += 180) ctx.fillRect(x, counter, 5, H);
  ctx.fillStyle = "#c98f63";
  ctx.fillRect(0, counter - 26, W, 40);
  ctx.fillStyle = "#dca878";
  ctx.fillRect(0, counter - 26, W, 12);
  side(p, 990, (cup, x, scale) =>
    turned(ctx, x, counter - 20, 0, scale, () => {
      const body = cup.wanted ? pink : taken,
        edge = cup.wanted
          ? mix(pink, "#000000", 0.16)
          : mix(taken, "#000000", 0.2);
      // Behind the cup, down to the rim.
      ctx.save();
      ctx.beginPath();
      ctx.rect(-200, -640, 400, 486);
      ctx.clip();
      lift(ctx, "#6b432733", 18, 8);
      ctx.fillStyle = "#fff";
      box(ctx, -143, -556, 286, 468, 74);
      ctx.fill();
      ctx.shadowColor = "transparent";
      face(ctx, cup, -133, -546, 266, 448, 64, its);
      ctx.restore();
      // The saucer, the ear and the cup.
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.ellipse(0, -6, 146, 17, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = body;
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.arc(118, -96, 32, -1.3, 1.5);
      ctx.stroke();
      ctx.save();
      lift(ctx, "#6b432730", 14, 6);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-128, -152);
      ctx.bezierCurveTo(-126, -60, -98, -10, -50, -10);
      ctx.lineTo(50, -10);
      ctx.bezierCurveTo(98, -10, 126, -60, 128, -152);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = edge;
      box(ctx, -134, -162, 268, 18, 9);
      ctx.fill();
      state(ctx, cup, 0, -66, 46);
    }),
  );
  side(p, 990, (cup, x, scale) => {
    ctx.fillStyle = "#5d3a22";
    ctx.textAlign = "center";
    shrinkTo(ctx, cup.name, x, counter + 62, 300 * scale, 54);
  });
  foot(ctx, p, H - 20, "#6b4327");
};

// A page of a diary with a photo of everybody.
const diary: Painter = (ctx, p, its) => {
  ctx.fillStyle = "#cfe3f7";
  ctx.fillRect(0, 0, W, H);
  for (let y = 26, n = 0; y < H; y += 52, n++)
    for (let x = n % 2 ? 56 : 30; x < W; x += 52)
      disc(ctx, x, y, 8, "#ffffff8c");
  const x = 44,
    top = 66,
    w = W - x * 2,
    high = H - top - 62;
  ctx.fillStyle = "#f6b8c8";
  box(ctx, x + 14, top + 14, w, high, 38);
  ctx.fill();
  ctx.save();
  lift(ctx, "#2b4a6e40", 36, 12);
  ctx.fillStyle = "#fffdf6";
  box(ctx, x, top, w, high, 38);
  ctx.fill();
  ctx.restore();
  ctx.save();
  box(ctx, x, top, w, high, 38);
  ctx.clip();
  ctx.fillStyle = "#dfeaf4";
  for (let y = top + 46; y < H; y += 46) ctx.fillRect(x, y, w, 1.5);
  for (let gx = x + 46; gx < W; gx += 46) ctx.fillRect(gx, top, 1.5, high);
  ctx.restore();
  for (let rx = x + 78; rx < x + w - 50; rx += 88) {
    disc(ctx, rx, top + 34, 13, "#b9cde0");
    ctx.strokeStyle = "#8fa5bd";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rx, top + 32);
    ctx.bezierCurveTo(rx - 22, top + 6, rx - 16, top - 40, rx + 2, top - 30);
    ctx.stroke();
  }
  turned(ctx, W / 2, 196, -1.4, 1, () => {
    ctx.fillStyle = "#fff0a3";
    box(ctx, -330, -30, 660, 62, 20);
    ctx.fill();
  });
  ctx.fillStyle = navy;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 214, 640, 96, "script");
  flower(ctx, 132, 180, 92, "#ffb3c6");
  flower(ctx, 112, 268, 54, "#c9b6f2");
  ctx.fillStyle = "#ff8fab";
  turned(ctx, W - 136, 194, 14, 1, () => {
    heart(ctx, 0, 0, 74);
    ctx.fill();
  });
  ctx.fillStyle = "#ffcf5c";
  sparkle(ctx, W - 116, 276, 26);
  when(ctx, p, 316, 118);
  side(p, 960, (cup, cx, scale, i) =>
    turned(ctx, cx, 870, [-2, 1.4, -1, 2][i % 4], scale, () => {
      ctx.save();
      lift(ctx, "#24314a3d", 24, 10);
      ctx.fillStyle = "#fff";
      ctx.fillRect(-152, -312, 304, 686);
      ctx.restore();
      face(ctx, cup, -136, -296, 272, 496, 4, its);
      ctx.fillStyle = navy;
      ctx.textAlign = "center";
      shrinkTo(ctx, cup.name, 0, 264, 270, 68, "script");
      label(ctx, cup, 0, 320, 250, 44);
      tape(
        ctx,
        0,
        -312,
        i % 2 ? 4 : -4,
        ["#f8b4c6", "#a9d3f5", "#ffdf8a", "#cdbcf4"][i % 4],
      );
    }),
  );
  foot(ctx, p, H - 18, navy);
};

// Photocards on foil. Those that are wanted shine.
const cards: Painter = (ctx, p, its) => {
  foilPaper(ctx, W, H);
  const roll = dice(p.day + p.start);
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = ["#ff9dbb66", "#a8c8ff66", "#c8b0ff66"][i % 3];
    heart(ctx, roll() * W, roll() * H, 26 + roll() * 46);
    ctx.fill();
  }
  ctx.fillStyle = plum;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 124, 860, 100);
  when(ctx, p, 228, 136);
  side(p, 1010, (cup, x, scale, i) =>
    turned(ctx, x, 826, i % 2 ? 0.8 : -0.8, scale, () => {
      ctx.save();
      if (cup.wanted) lift(ctx, "#f58fac", 36, 0);
      else lift(ctx, "#4a3a7845", 26, 10);
      ctx.fillStyle = cup.wanted ? pink : taken;
      box(ctx, -157, -334, 314, 748, 36);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#fff";
      box(ctx, -146, -323, 292, 726, 27);
      ctx.fill();
      face(ctx, cup, -136, -313, 272, 554, 20, its);
      ctx.save();
      box(ctx, -136, -313, 272, 554, 20);
      ctx.clip();
      const shine = ctx.createLinearGradient(-136, -313, 136, 20);
      shine.addColorStop(0.18, "#ffffff00");
      shine.addColorStop(0.3, "#ffffff5c");
      shine.addColorStop(0.36, "#ffd9f052");
      shine.addColorStop(0.46, "#ffffff00");
      ctx.fillStyle = shine;
      ctx.fillRect(-136, -313, 272, 554);
      ctx.restore();
      ctx.fillStyle = plum;
      ctx.textAlign = "center";
      shrinkTo(ctx, cup.name, 0, 302, 268, 58);
      label(ctx, cup, 0, 361, 256, 45);
    }),
  );
  foot(ctx, p, H - 26, plum);
};

// The bill itself, coming out of a smiling till.
const bill: Painter = (ctx, p, its) => {
  ctx.fillStyle = "#ffeef2";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffb9cb5c";
  for (let x = 0; x < W; x += 120) ctx.fillRect(x, 0, 60, H);
  for (let y = 0; y < H; y += 120) ctx.fillRect(0, y, W, 60);
  const x = 108,
    w = W - x * 2,
    top = 190,
    end = H - 74,
    left = x + 50,
    right = x + w - 50;
  ctx.save();
  lift(ctx, "#8e2f5250", 36, 14);
  ctx.fillStyle = "#ff9db5";
  box(ctx, 54, 30, W - 108, 200, 60);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#ffc4d2";
  box(ctx, 82, 50, W - 164, 106, 42);
  ctx.fill();
  ctx.fillStyle = "#a63a5c";
  box(ctx, 82, 176, W - 164, 30, 15);
  ctx.fill();
  ctx.strokeStyle = "#5a2338";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  for (const at of [-1, 1]) {
    disc(ctx, W / 2 + at * 82, 92, 15, "#5a2338");
    disc(ctx, W / 2 + at * 82 - 5, 87, 5, "#fff");
    disc(ctx, W / 2 + at * 134, 118, 22, "#ff8fab");
    ctx.fillStyle = "#fff";
    heart(ctx, W / 2 + at * 360, 106, 54);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(W / 2 + at * 18, 106, 18, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  // The paper, cut in points at the foot.
  ctx.save();
  lift(ctx, "#8e2f5240", 30, 12);
  ctx.fillStyle = "#fffdf9";
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x + w, top);
  ctx.lineTo(x + w, end);
  for (let i = 23; i >= 0; i--)
    ctx.lineTo(x + (i * w) / 24, end + (i % 2 ? 22 : 0));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const shade = ctx.createLinearGradient(0, top, 0, top + 40);
  shade.addColorStop(0, "#7a2b453d");
  shade.addColorStop(1, "#7a2b4500");
  ctx.fillStyle = shade;
  ctx.fillRect(x, top, w, 40);
  const tear = (y: number) => {
    ctx.strokeStyle = "#e3a3b5";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.setLineDash([4, 14]);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  ctx.fillStyle = navy;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 292, 720, 78);
  when(ctx, p, 384, 116);
  tear(614);
  side(
    p,
    800,
    (cup, x, scale) =>
      turned(ctx, x, 872, 0, scale, () => {
        ctx.fillStyle = cup.wanted ? pink : taken;
        box(ctx, -155, -292, 310, 502, 40);
        ctx.fill();
        face(ctx, cup, -145, -282, 290, 482, 31, its);
        ctx.fillStyle = navy;
        ctx.textAlign = "center";
        shrinkTo(ctx, cup.name, 0, 278, 310, 66);
        label(ctx, cup, 0, 342, 296, 52);
      }),
    267,
  );
  tear(1206);
  barcode(ctx, p.day + p.start, left, end - 34, right - left, 24);
  foot(ctx, p, H - 14, "#8e2f52");
};

// The room of a game where a party waits for its last players.
const pixel: Painter = (ctx, p, its) => {
  ["#8fc7ff", "#a3d3ff", "#b8deff", "#cfe8ff", "#e6e6ff", "#ffe3f1"].forEach(
    (c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, Math.round((H * i) / 6 / dot) * dot, W, H);
    },
  );
  const roll = dice(p.start);
  ctx.fillStyle = "#ffffffd9";
  for (let y = 30; y < H; y += 220)
    for (const x of [-60 + roll() * 110, W - 120 - roll() * 80])
      bits(
        ctx,
        puff,
        Math.round(x / 10) * 10,
        y + Math.round(roll() * 9) * 10,
        11,
      );
  frame(ctx, 60, 34, W - 120, 424, "#ffd0e0", "#fff8ec");
  ctx.fillStyle = "#ff6f96";
  bits(ctx, love, 108, 76, 11);
  bits(ctx, love, W - 108 - 77, 76, 11);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 142, 640, 92);
  marks(ctx, p, 232, 52, (x, y, w, h) => {
    ctx.fillRect(x + dot, y, w - dot * 2, h);
    ctx.fillRect(x, y + dot, w, h - dot * 2);
  });
  clock(ctx, p, W / 2, 374, 122, clockInk(p));
  closing(ctx, p, 424);
  const found = p.cups.filter((c) => !c.wanted).length;
  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  font(ctx, 44, "round", 700);
  ctx.fillText(`PARTY ${found}/${p.cups.length}`, 66, 514);
  p.cups.forEach((c, i) => {
    ctx.fillStyle = i < found ? "#ff6f96" : "#2b2f5b3d";
    bits(ctx, love, W - 66 - (p.cups.length - i) * 54, 480, 6);
  });
  side(p, 1000, (cup, x, scale) =>
    turned(ctx, x, 866, 0, scale, () => {
      frame(
        ctx,
        -160,
        -328,
        320,
        736,
        cup.wanted ? pink : mix(taken, "#ffffff", 0.3),
        cup.wanted ? "#fff0f4" : mix(taken, "#ffffff", 0.88),
      );
      face(ctx, cup, -130, -298, 260, 526, 0, its);
      ctx.fillStyle = ink;
      ctx.fillRect(-130, 228, 260, dot);
      ctx.textAlign = "center";
      shrinkTo(ctx, cup.name, 0, 292, 256, 54);
      ctx.fillStyle = cup.wanted ? pink : taken;
      ctx.fillRect(-120, 312, 240, 62);
      state(ctx, cup, 0, 357, 42);
    }),
  );
  foot(ctx, p, H - 24, ink);
};

export const looks = {
  cafe: ["คาเฟ่", cafe],
  diary: ["สมุด", diary],
  cards: ["การ์ด", cards],
  bill: ["บิล", bill],
  pixel: ["พิกเซล", pixel],
} satisfies Record<string, [string, Painter]>;
export type LookName = keyof typeof looks;

export async function drawParty(name: LookName, party: PartyPicture) {
  const its = await gather(party.cups.map((c) => c.face));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  looks[name][1](canvas.getContext("2d")!, party, its);
  return canvas;
}
