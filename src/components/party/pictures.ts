import {
  barcode,
  box,
  dice,
  foilPaper,
  font,
  lift,
  lines,
  navy,
  shrinkTo,
  sparkle,
  tape,
  turned,
  write,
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
  muted,
  portrait,
  puff,
  rose,
} from "../planner/shapes";

// A party as a picture to share, in several looks. Who is still wanted stands out in each of them.
export type PartyPicture = {
  title: string;
  event: string;
  // FRI 8 JAN
  day: string;
  start: string;
  end?: string;
  closes: string;
  cups: { name: string; face?: string; wanted: boolean }[];
  name: string;
  bills: string;
  note: string;
  // How to reach the writer.
  contact: string;
};
type Cup = PartyPicture["cups"][number];
type Painter = (ctx: Ctx, party: PartyPicture, its: Pictures) => void;

// As tall as a timeline shows a picture without cutting it.
const W = 1080,
  H = 1350;
const pink = "#e0527f",
  plum = "#4a3a78",
  ink = "#2b2f5b";

// Everybody of the round side by side, each drawn around the middle of a place 320 wide.
function side(
  party: PartyPicture,
  width: number,
  paint: (cup: Cup, x: number, scale: number, i: number) => void,
) {
  const count = party.cups.length,
    step = Math.min(330, width / count);
  party.cups.forEach((cup, i) =>
    paint(cup, W / 2 + (i - (count - 1) / 2) * step, step / 330, i),
  );
}
// Those who are taken already step back a little.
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
  if (cup.wanted) return;
  ctx.fillStyle = "#ffffff73";
  box(ctx, x, y, w, h, round);
  ctx.fill();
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
function state(
  ctx: Ctx,
  cup: Cup,
  x: number,
  y: number,
  size: number,
  color = cup.wanted ? "#fff" : muted,
) {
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
  ctx.fillStyle = cup.wanted ? pink : "#e4ebf2";
  box(ctx, x - w / 2, y - size * 0.95, w, size * 1.75, size * 0.875);
  ctx.fill();
  state(ctx, cup, x, y + size * 0.3, size);
}
// The day on its colour, as wide as it needs to be. Returns its width.
function dayMark(ctx: Ctx, day: string, x: number, y: number, size: number) {
  font(ctx, size, "round", 700);
  const w = ctx.measureText(day).width + size * 1.3;
  ctx.fillStyle = dayTone(day);
  box(ctx, x - w / 2, y - size * 1.1, w, size * 1.6, size * 0.8);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText(day, x, y);
  return w;
}
// The day, the time and when the queue closes, one below the other in the middle.
function when(ctx: Ctx, p: PartyPicture, x: number, y: number, most = 124) {
  dayMark(ctx, p.day, x, y, 46);
  clock(ctx, p, x, y + 28 + most, most, mix(dayTone(p.day), "#1b2f55", 0.25));
  if (!p.closes) return;
  ctx.fillStyle = late;
  ctx.textAlign = "center";
  shrinkTo(ctx, "ปิดรอบ " + p.closes, x, y + 76 + most, 500, 42);
}
// Whose party it is, and below it what they wrote, on two lines at most.
function about(
  ctx: Ctx,
  p: PartyPicture,
  y: number,
  width: number,
  color = navy,
  soft = muted,
) {
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  shrinkTo(
    ctx,
    p.name + " · " + p.bills,
    W / 2,
    y + (p.note ? 0 : 38),
    width,
    p.note ? 46 : 54,
  );
  if (!p.note) return;
  let size = 34;
  do font(ctx, size, "body", 700);
  while (lines(ctx, p.note, width, 9).length > 2 && (size -= 2) > 24);
  const two = lines(ctx, p.note, width, 2).length > 1;
  if (two) font(ctx, (size = Math.min(size, 28)), "body", 700);
  ctx.fillStyle = soft;
  write(ctx, p.note, W / 2, y + (two ? 42 : 54), width, size * 1.22, 2);
}
// How to reach them, as the button that it is on the page.
function reach(
  ctx: Ctx,
  p: PartyPicture,
  y: number,
  fill: string,
  color = "#fff",
  width = 800,
) {
  ctx.save();
  lift(ctx, "#24314a33", 20, 8);
  ctx.fillStyle = fill;
  box(ctx, W / 2 - width / 2, y, width, 84, 42);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.contact, W / 2, y + 57, width - 70, 42, "body");
}
function foot(ctx: Ctx, p: PartyPicture, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  const site = p.contact.includes(location.host) ? "" : "  ·  " + location.host;
  shrinkTo(ctx, p.event + site, W / 2, y, 940, 27, "body");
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
  // The sign hangs from it.
  ctx.strokeStyle = "#a9744f";
  ctx.lineWidth = 8;
  for (const x of [330, W - 330]) {
    ctx.beginPath();
    ctx.moveTo(x, 150);
    ctx.lineTo(x, 206);
    ctx.stroke();
  }
  ctx.save();
  lift(ctx, "#6b432730", 22, 10);
  ctx.fillStyle = "#c98f63";
  box(ctx, 190, 194, W - 380, 138, 42);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#fffdf7";
  box(ctx, 203, 207, W - 406, 112, 30);
  ctx.fill();
  ctx.fillStyle = "#ff8fab";
  for (const x of [254, W - 254]) {
    heart(ctx, x, 264, 40);
    ctx.fill();
  }
  ctx.fillStyle = navy;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 288, 500, 74);
  when(ctx, p, W / 2, 404, 106);
  // The counter.
  const counter = 984;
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
      const body = cup.wanted ? pink : "#fbfdff",
        edge = cup.wanted ? "#c23c69" : "#c6d3e0";
      // Behind the cup, down to the rim.
      ctx.save();
      lift(ctx, "#6b432733", 18, 8);
      disc(ctx, 0, -214, 122, "#fff");
      ctx.restore();
      face(ctx, cup, -112, -326, 224, 224, 112, its);
      // The saucer, the ear and the cup.
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.ellipse(0, -6, 146, 17, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = cup.wanted ? body : edge;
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
    shrinkTo(ctx, cup.name, x, counter + 57, 300 * scale, 46);
  });
  ctx.fillStyle = "#fffaf1";
  box(ctx, 84, counter + 78, W - 168, 148, 30);
  ctx.fill();
  about(ctx, p, counter + 130, 840);
  reach(ctx, p, counter + 238, navy);
  foot(ctx, p, H - 15, "#6b4327");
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
  turned(ctx, W / 2, 222, -1.4, 1, () => {
    ctx.fillStyle = "#fff0a3";
    box(ctx, -330, -30, 660, 62, 20);
    ctx.fill();
  });
  ctx.fillStyle = navy;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 240, 640, 100, "script");
  flower(ctx, 132, 196, 92, "#ffb3c6");
  flower(ctx, 190, 262, 54, "#c9b6f2");
  ctx.fillStyle = "#ff8fab";
  turned(ctx, W - 136, 194, 14, 1, () => {
    heart(ctx, 0, 0, 74);
    ctx.fill();
  });
  ctx.fillStyle = "#ffcf5c";
  sparkle(ctx, W - 196, 262, 26);
  when(ctx, p, W / 2, 344, 116);
  side(p, 950, (cup, cx, scale, i) =>
    turned(ctx, cx, 774, [-3, 2, -1.6, 3][i % 4], scale, () => {
      ctx.save();
      lift(ctx, "#24314a3d", 24, 10);
      ctx.fillStyle = "#fff";
      ctx.fillRect(-140, -188, 280, 396);
      ctx.restore();
      face(ctx, cup, -122, -170, 244, 222, 4, its);
      ctx.fillStyle = navy;
      ctx.textAlign = "center";
      shrinkTo(ctx, cup.name, 0, 106, 250, 60, "script");
      label(ctx, cup, 0, 164, 212, 36);
      tape(
        ctx,
        0,
        -188,
        i % 2 ? 4 : -4,
        ["#f8b4c6", "#a9d3f5", "#ffdf8a", "#cdbcf4"][i % 4],
      );
    }),
  );
  turned(ctx, W / 2, 1078, -0.8, 1, () => {
    ctx.save();
    lift(ctx, "#24314a33", 22, 9);
    ctx.fillStyle = "#fff3b8";
    ctx.fillRect(-420, -68, 840, 148);
    ctx.restore();
    ctx.translate(-W / 2, 0);
    about(ctx, p, -14, 770);
  });
  reach(ctx, p, 1180, rose);
  foot(ctx, p, H - 18, navy);
};

// Photocards on foil. Those that are wanted shine.
const cards: Painter = (ctx, p, its) => {
  foilPaper(ctx, W, H);
  const roll = dice(p.day + p.name);
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = ["#ff9dbb66", "#a8c8ff66", "#c8b0ff66"][i % 3];
    heart(ctx, roll() * W, roll() * H, 26 + roll() * 46);
    ctx.fill();
  }
  ctx.fillStyle = plum;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 140, 860, 112);
  when(ctx, p, W / 2, 242);
  side(p, 1010, (cup, x, scale, i) =>
    turned(ctx, x, 756, i % 2 ? 1.2 : -1.2, scale, () => {
      ctx.save();
      if (cup.wanted) lift(ctx, "#ff5f93", 44, 0);
      else lift(ctx, "#4a3a7845", 26, 10);
      ctx.fillStyle = cup.wanted ? pink : "#fff";
      box(ctx, -156, -228, 312, 448, 34);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#fff";
      box(ctx, -147, -219, 294, 430, 27);
      ctx.fill();
      face(ctx, cup, -134, -206, 268, 268, 20, its);
      ctx.save();
      box(ctx, -134, -206, 268, 268, 20);
      ctx.clip();
      const shine = ctx.createLinearGradient(-134, -206, 134, 62);
      shine.addColorStop(0.18, "#ffffff00");
      shine.addColorStop(0.3, "#ffffff5c");
      shine.addColorStop(0.36, "#ffd9f052");
      shine.addColorStop(0.46, "#ffffff00");
      ctx.fillStyle = shine;
      ctx.fillRect(-134, -206, 268, 268);
      ctx.restore();
      ctx.fillStyle = plum;
      ctx.textAlign = "center";
      shrinkTo(ctx, cup.name, 0, 110, 264, 50);
      label(ctx, cup, 0, 166, 240, 38);
    }),
  );
  ctx.fillStyle = "#ffffffb8";
  box(ctx, 90, 1014, W - 180, 150, 34);
  ctx.fill();
  about(ctx, p, 1070, 840, plum, "#5c4d8a");
  reach(ctx, p, 1188, plum);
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
  shrinkTo(ctx, p.title, W / 2, 312, 720, 92);
  when(ctx, p, W / 2, 398, 112);
  tear(608);
  // A line for each of them.
  const room = Math.min(124, 380 / p.cups.length),
    first = 807 - (p.cups.length * room) / 2;
  p.cups.forEach((cup, i) => {
    const middle = first + (i + 0.5) * room,
      size = room - 20;
    face(ctx, cup, left, middle - size / 2, size, size, size / 2, its);
    if (cup.wanted) {
      ctx.strokeStyle = pink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(left + size / 2, middle, size / 2, 0, 7);
      ctx.stroke();
    }
    ctx.fillStyle = cup.wanted ? navy : muted;
    ctx.textAlign = "left";
    shrinkTo(ctx, cup.name, left + size + 28, middle + 18, 360, 54);
    label(ctx, cup, right - 122, middle, 244, 42);
  });
  tear(1006);
  about(ctx, p, 1060, 760);
  reach(ctx, p, 1154, rose, "#fff", 764);
  barcode(ctx, p.name + p.day + p.start, left, end - 23, right - left, 17);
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
  frame(ctx, 60, 44, W - 120, 432, "#ffd0e0", "#fff8ec");
  ctx.fillStyle = "#ff6f96";
  bits(ctx, love, 108, 96, 11);
  bits(ctx, love, W - 108 - 77, 96, 11);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  shrinkTo(ctx, p.title, W / 2, 166, 640, 104);
  // The day as a bar with corners.
  ctx.fillStyle = dayTone(p.day);
  ctx.fillRect(W / 2 - 180, 204, 360, 72);
  ctx.fillRect(W / 2 - 180 - dot, 204 + dot, 360 + dot * 2, 72 - dot * 2);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  font(ctx, 48, "round", 700);
  ctx.fillText(p.day, W / 2, 257);
  clock(ctx, p, W / 2, 384, 112, mix(dayTone(p.day), "#1b2f55", 0.25));
  ctx.fillStyle = late;
  ctx.textAlign = "center";
  if (p.closes) shrinkTo(ctx, "ปิดรอบ " + p.closes, W / 2, 436, 500, 40);
  const taken = p.cups.filter((c) => !c.wanted).length;
  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  font(ctx, 44, "round", 700);
  ctx.fillText(`PARTY ${taken}/${p.cups.length}`, 66, 536);
  p.cups.forEach((c, i) => {
    ctx.fillStyle = i < taken ? "#ff6f96" : "#2b2f5b3d";
    bits(ctx, love, W - 66 - (p.cups.length - i) * 54, 502, 6);
  });
  side(p, 1000, (cup, x, scale, i) =>
    turned(ctx, x, 786, 0, scale, () => {
      frame(
        ctx,
        -156,
        -230,
        312,
        460,
        cup.wanted ? "#ff8fb0" : "#b9cde0",
        cup.wanted ? "#fff0f4" : "#f6f9fc",
      );
      ctx.fillStyle = cup.wanted ? pink : muted;
      ctx.textAlign = "left";
      font(ctx, 34, "round", 700);
      ctx.fillText("P" + (i + 1), -122, -168);
      ctx.fillStyle = ink;
      ctx.fillRect(-116, -152 + dot, 232, 232 - dot * 2);
      ctx.fillRect(-116 + dot, -152, 232 - dot * 2, 232);
      face(ctx, cup, -110, -146, 220, 220, 0, its);
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      shrinkTo(ctx, cup.name, 0, 125, 264, 48);
      ctx.fillStyle = cup.wanted ? pink : "#dfe7ef";
      ctx.fillRect(-122, 146, 244, 58);
      ctx.fillRect(-122 - dot, 146 + dot, 244 + dot * 2, 58 - dot * 2);
      state(ctx, cup, 0, 188, 40);
    }),
  );
  frame(ctx, 60, 1030, W - 120, 276, "#ffe08a", "#fff8ec");
  about(ctx, p, 1098, 850, ink);
  ctx.fillStyle = ink;
  ctx.fillRect(130, 1196, W - 260, 80);
  ctx.fillRect(130 - dot, 1196 + dot, W - 260 + dot * 2, 80 - dot * 2);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  shrinkTo(ctx, p.contact, W / 2, 1250, 740, 42, "body");
  foot(ctx, p, H - 14, ink);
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
