import { faceIn } from "@/content/faces";
import { shortNames, type Station } from "@/content/events";
import { dice, font, inks, months, navy, type Ctx } from "./draw";

// A drawing of its own for every event, inside a square from -150 to 150.
// The white edge is cut around it afterwards, so a drawing can have any outline.
type Pen = ReturnType<typeof penOf>;
function penOf(
  ctx: Ctx,
  event: Station,
  name: string,
  brief: boolean,
  image: HTMLImageElement | undefined,
  bare: boolean,
) {
  const [, month, day] = event.date.split("-");
  const date = Number(day) + " " + months[Number(month) - 1];
  const fill = (color: string | CanvasGradient, d: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  };
  const line = (color: string, width: number, d: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.stroke(new Path2D(d));
  };
  const dot = (
    color: string | CanvasGradient,
    x: number,
    y: number,
    r: number,
    ry = r,
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r, ry, 0, 0, 7);
    ctx.fill();
  };
  const box = (
    color: string | CanvasGradient,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number | number[] = 0,
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const at = (x: number, y: number, turn: number, paint: () => void) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((turn * Math.PI) / 180);
    paint();
    ctx.restore();
  };
  const within = (d: string, paint: () => void) => {
    ctx.save();
    ctx.clip(new Path2D(d));
    paint();
    ctx.restore();
  };
  const shade = (y1: number, y2: number, a: string, b: string) => {
    const g = ctx.createLinearGradient(0, y1, 0, y2);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  const text = (
    words: string,
    x: number,
    y: number,
    width: number,
    size: number,
    color: string,
  ) => {
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    font(ctx, size, "round", 700);
    const wide = ctx.measureText(words).width;
    if (wide > width)
      font(ctx, Math.max(size * 0.68, (size * width) / wide), "round", 700);
    ctx.fillText(words, x, y, width);
  };
  const heart = (color: string, x: number, y: number, s: number, turn = 0) =>
    at(x, y, turn, () => {
      ctx.scale(s, s);
      fill(
        color,
        "M0 9C-3 6-11 1-11-5C-11-10-7-12-4-12C-2-12-1-11 0-9C1-11 2-12 4-12C7-12 11-10 11-5C11 1 3 6 0 9Z",
      );
    });
  const star = (color: string, x: number, y: number, r: number, turn = 0) =>
    at(x, y, turn, () => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
          k = i % 2 ? r * 0.48 : r;
        ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k);
      }
      ctx.fill();
    });
  return {
    ctx,
    brief,
    fill,
    line,
    dot,
    box,
    at,
    within,
    shade,
    text,
    heart,
    star,
    // Her whole head in the window, never closer than that.
    // In a photo the fan chose, the face is likely near the top.
    photo(x: number, y: number, w: number, h: number) {
      if (!image) {
        box("#cfe5f6", x, y, w, h);
        if (bare)
          heart("#d9587c", x + w / 2, y + h * 0.45, Math.min(w, h) / 34);
        return;
      }
      const { width, height } = image;
      const [middle, top, chin] = faceIn(image.src) ?? [0.5, 0, 0];
      const k = Math.max(
        w / width,
        h / height,
        chin && Math.min(h * 0.6, w * 0.8) / ((chin - top) * height),
      );
      const inside = (from: number, room: number) =>
        Math.min(room, Math.max(0, from));
      ctx.drawImage(
        image,
        inside(middle * width - w / k / 2, width - w / k),
        chin
          ? inside(((top + chin) / 2) * height - (h / k) * 0.44, height - h / k)
          : (height - h / k) * 0.13,
        w / k,
        h / k,
        x,
        y,
        w,
        h,
      );
    },
    date(y: number, color: string, width = 210, size = 62, x = 0) {
      if (!bare) text(date, x, y, width, size, color);
    },
    // The date on a band of its own.
    band(y: number, color: string, width = 236, words = "#fff") {
      if (bare) return;
      box(color, -width / 2, y - 35, width, 70, 20);
      text(date, 0, y + 2, width - 26, 60, words);
    },
    name(y: number, color: string, words = "#fff", width = 230) {
      if (brief || bare) return;
      font(ctx, 30, "round", 700);
      const w = Math.min(width, ctx.measureText(name).width + 34);
      box(color, -w / 2, y - 21, w, 42, 21);
      text(name, 0, y + 1, w - 24, 30, words);
    },
  };
}

const arts: Record<string, (p: Pen) => void> = {
  // Praew & Wawa's birthday: a cake with two candles.
  0(p) {
    for (const [x, c] of [
      [-28, "#7fb8e4"],
      [28, "#ef7f9f"],
    ] as const) {
      p.box(c, x - 8, -122, 16, 46, 5);
      p.fill(
        "#ffb937",
        `M${x}-150C${x + 16}-132 ${x + 9}-120 ${x}-120C${x - 9}-120 ${x - 16}-132 ${x}-150Z`,
      );
    }
    p.box("#ffd3df", -78, -82, 156, 70, 18);
    p.fill(
      "#ef7f9f",
      "M-78-62C-78-82-70-86-56-86H56C70-86 78-82 78-62C78-44 58-44 56-58C52-36 30-38 28-56C24-40 6-40 2-56C-2-36-26-38-28-56C-32-40-54-40-56-58C-60-44-78-44-78-62Z",
    );
    p.box("#fff1d6", -124, -18, 248, 106, 22);
    p.fill(
      "#cf4d74",
      "M-124 2C-124-18-116-24-102-24H102C116-24 124-18 124 2C124 18 102 18 98 4C94 22 70 22 66 4C60 20 38 20 34 4C28 22 4 22 0 4C-6 20-28 20-34 4C-40 22-62 22-66 4C-72 20-94 20-98 4C-102 18-124 18-124 2Z",
    );
    p.date(54, "#a8345b");
    p.box("#9cc9ea", -142, 84, 284, 18, 9);
    p.name(118, "#2f6fa8");
  },
  // MBK: the train seen from the front, Praew at the window.
  1(p) {
    p.box("#24476b", -92, 74, 184, 34, 10);
    p.box("#4f9bd4", -112, -146, 224, 238, [70, 70, 28, 28]);
    p.box("#24476b", -98, -132, 196, 134, [56, 56, 14, 14]);
    p.box("#a9d8f5", -90, -112, 26, 104, [26, 4, 4, 8]);
    p.box("#a9d8f5", 64, -112, 26, 104, [4, 26, 8, 4]);
    p.within("M-58-116a10 10 0 0 1 10-10H48a10 10 0 0 1 10 10V-4H-58Z", () =>
      p.photo(-58, -126, 116, 122),
    );
    p.box("#ef7f9f", -112, 6, 224, 12);
    p.box("#fff8e6", -98, 14, 196, 58, 12);
    p.date(45, "#24476b", 178, 54);
    for (const x of [-84, 84]) p.dot("#ffe08a", x, 82, 12);
    p.name(118, "#cf4d74");
  },
  // Ratchadamri: the skytrain between the towers.
  2(p) {
    for (const [x, y, w, c] of [
      [-132, -78, 48, "#9cc3e2"],
      [-88, -138, 54, "#7aaed6"],
      [-30, -104, 48, "#b9a7e0"],
      [22, -146, 58, "#6f9fcb"],
      [82, -94, 50, "#a4cbe8"],
    ] as const) {
      p.box(c, x, y, w, 110, [8, 8, 0, 0]);
      for (let i = 0; i < 6; i++)
        p.box(
          "#fff6cf",
          x + 10 + (i % 2) * (w - 32),
          y + 14 + (i >> 1) * 22,
          12,
          12,
          3,
        );
    }
    p.box("#fffaf0", -148, -36, 296, 66, [16, 46, 12, 12]);
    p.box("#cf4d74", -148, 4, 296, 11);
    for (let i = 0; i < 6; i++) p.box("#24476b", -134 + i * 46, -24, 34, 21, 6);
    p.box("#8296a8", -148, 30, 296, 13, 4);
    p.band(74, "#24476b", 244);
    p.name(122, "#4f9bd4");
  },
  // Shock Me Girls: a clapperboard and a bolt.
  3(p) {
    p.fill("#ffd23f", "M92-150L40-66H82L62-6L142-98H98L126-150Z");
    p.at(-120, -72, -11, () => {
      p.box("#2b2140", 0, -34, 226, 34, 8);
      for (let i = 0; i < 4; i++)
        p.fill("#fff", `M${14 + i * 56}-34h24l-18 34h-24Z`);
    });
    p.box("#2b2140", -126, -72, 252, 172, 16);
    p.within("M-114-52a10 10 0 0 1 10-10H8V26H-114Z", () =>
      p.photo(-114, -62, 122, 88),
    );
    p.box("#f04fa0", 16, -62, 98, 88, [4, 10, 10, 4]);
    p.text("2", 64, -14, 90, 92, "#fff");
    p.date(62, "#ffd23f", 224, 62);
    p.name(118, "#a0489b");
  },
  // Heart to Heart: hers in front of ours.
  4(p) {
    p.heart("#8cc4ec", 58, -56, 7.6, 16);
    p.heart("#ef7f9f", -24, -24, 11.4, -6);
    p.ctx.save();
    p.ctx.translate(-24, -24);
    p.ctx.rotate(-0.1);
    p.ctx.scale(10.2, 10.2);
    p.ctx.clip(
      new Path2D(
        "M0 9C-3 6-11 1-11-5C-11-10-7-12-4-12C-2-12-1-11 0-9C1-11 2-12 4-12C7-12 11-10 11-5C11 1 3 6 0 9Z",
      ),
    );
    p.photo(-11.5, -12.5, 23, 22);
    p.ctx.restore();
    p.band(68, "#cf4d74", 240);
    p.name(118, "#2f6fa8");
  },
  // The election result: a rosette with a crown.
  5(p) {
    p.fill("#a8443c", "M-62 20L-104 146L-62 128L-40 150L-6 40Z");
    p.fill("#c65a4e", "M62 20L104 146L62 128L40 150L6 40Z");
    p.ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2,
        k = 100 + 9 * Math.cos(a * 18);
      p.ctx.lineTo(Math.cos(a) * k, -22 + Math.sin(a) * k);
    }
    p.ctx.fillStyle = "#e7b23c";
    p.ctx.fill();
    p.dot("#fff6d8", 0, -22, 84);
    p.within("M-76-22a76 76 0 1 0 152 0a76 76 0 1 0-152 0Z", () =>
      p.photo(-76, -98, 152, 152),
    );
    p.fill("#ffd23f", "M-46-96L-56-146L-26-124L0-152L26-124L56-146L46-96Z");
    for (const x of [-22, 0, 22]) p.dot("#cf4d74", x, -108, 6);
    p.band(66, "#a8443c", 252);
    p.name(118, "#24476b");
  },
  // Journey of Dreams: a night train past the moon.
  6(p) {
    p.fill("#ffd873", "M30-150A98 98 0 1 0 112-4A84 84 0 1 1 30-150Z");
    p.dot("#f4c353", -44, -62, 10);
    p.dot("#f4c353", -26, -20, 7);
    for (const [x, y, r] of [
      [70, -108, 17],
      [112, -62, 10],
      [36, -62, 9],
    ])
      p.star("#a78be8", x, y, r, 12);
    for (const [x, y, r] of [
      [-96, 54, 44],
      [-40, 40, 52],
      [38, 36, 56],
      [98, 54, 44],
    ])
      p.dot("#6a55ad", x, y, r);
    p.box("#6a55ad", -138, 52, 276, 62, 31);
    p.at(-104, 8, -5, () => {
      p.box("#fff8e6", 0, -56, 208, 58, [12, 38, 8, 8]);
      p.box("#ef7f9f", 0, -18, 208, 10);
      for (let i = 0; i < 5; i++) p.box("#3d3170", 13 + i * 36, -45, 26, 20, 5);
    });
    p.date(66, "#fff", 224, 64);
    p.name(120, "#ffd873", "#3d3170");
  },
  // Sustainability Expo: the earth with a sprout.
  7(p) {
    p.fill("#6dbb5a", "M0-112C-8-146-40-152-66-144C-60-116-32-100 0-112Z");
    p.fill("#4f9a44", "M0-112C6-150 40-156 72-150C66-118 34-98 0-112Z");
    p.dot("#8fd0f5", 0, -14, 100);
    p.within("M-100-14a100 100 0 1 0 200 0a100 100 0 1 0-200 0Z", () => {
      p.fill(
        "#3f8f45",
        "M-104-60C-70-108-22-96-28-66C-32-44-60-50-58-26C-56-4-92 0-112-14Z",
      );
      p.fill(
        "#3f8f45",
        "M10-84C46-104 96-74 104-30C90-6 60-14 50-32C40-46 6-52 10-84Z",
      );
      p.fill("#3f8f45", "M-30 6C0-10 40 4 36 30C30 60-20 60-30 40Z");
      p.dot("#ffffff33", -34, -58, 44, 26);
    });
    p.band(66, "#2f8062", 246);
    p.name(118, "#59aee6");
  },
  // AnotherDot!: dots, one of them her.
  8(p) {
    p.dot("#ffce45", 88, -98, 48);
    p.text("!", 88, -94, 60, 76, "#24314a");
    p.dot("#5cc7b2", 108, -12, 38);
    p.dot("#8c7be0", -118, 34, 30);
    p.dot("#f2708f", -28, -40, 104);
    p.within("M-122-40a94 94 0 1 0 188 0a94 94 0 1 0-188 0Z", () =>
      p.photo(-122, -134, 188, 188),
    );
    p.band(72, "#24314a", 244);
    p.name(121, "#f2708f");
  },
  // Handshake: two hands and a heart.
  9(p) {
    p.heart("#ef7f9f", 0, -108, 3.8);
    p.heart("#ffc2d1", -52, -92, 2, -18);
    p.heart("#ffc2d1", 52, -92, 2, 18);
    p.at(-84, -14, 14, () => {
      p.box("#5b9bd0", -62, -40, 66, 80, 14);
      p.box("#fff", -6, -44, 20, 88, 9);
    });
    p.at(84, -14, -14, () => {
      p.box("#ef7f9f", -4, -40, 66, 80, 14);
      p.box("#fff", -14, -44, 20, 88, 9);
    });
    p.fill(
      "#ffd9bf",
      "M-72-40C-40-60-10-60 10-50L70-34C82-10 78 14 66 26L20 38C-20 44-60 30-74 20Z",
    );
    p.fill(
      "#ffc7a6",
      "M72-42C44-62 20-62 2-52L-32-30C-42-20-30-8-18-12L4-20C30-10 52 8 64 24L76 18Z",
    );
    for (const [x, y] of [
      [-40, 16],
      [-18, 26],
      [6, 30],
      [30, 26],
    ])
      p.at(x, y, 28, () => p.box("#ffc7a6", -11, -15, 23, 34, 11));
    p.band(80, "#b8486b", 240);
    p.name(127, "#5b9bd0");
  },
  // Busking and random play dance: a boombox.
  10(p) {
    p.line(
      "#24476b",
      15,
      "M-84-70V-104C-84-116-76-122-66-122H66C76-122 84-116 84-104V-70",
    );
    p.line("#cf4d74", 8, "M-22-88V-138L18-146V-98");
    p.dot("#cf4d74", -32, -88, 13, 10);
    p.dot("#cf4d74", 8, -98, 13, 10);
    p.box("#3fb0a6", -142, -76, 284, 172, 26);
    p.box("#1f2e4a", -124, -62, 248, 70, 14);
    p.date(-25, "#ffe08a", 226, 62);
    for (const x of [-88, 88]) {
      p.dot("#1f2e4a", x, 51, 38);
      p.dot("#ffce45", x, 51, 26);
      p.dot("#1f2e4a", x, 51, 11);
    }
    p.box("#fff8e6", -42, 26, 84, 50, 8);
    p.dot("#1f2e4a", -18, 51, 10);
    p.dot("#1f2e4a", 18, 51, 10);
    p.name(118, "#24476b");
  },
  // The Haunted Graveyard: a shy ghost behind the stone.
  11(p) {
    p.fill("#efeaff", "M-58 0V-90C-58-128-32-150 0-150C32-150 58-128 58-90V0Z");
    p.dot("#3a3158", -20, -96, 8, 12);
    p.dot("#3a3158", 20, -96, 8, 12);
    p.dot("#ffb3c7", -36, -78, 10, 6);
    p.dot("#ffb3c7", 36, -78, 10, 6);
    p.dot("#3a3158", 0, -74, 6, 8);
    p.box("#7d7699", -114, -48, 228, 150, [76, 76, 8, 8]);
    p.box("#6a6387", -100, -34, 200, 136, [64, 64, 4, 4]);
    p.dot("#efeaff", -62, -46, 20, 15);
    p.dot("#efeaff", 62, -46, 20, 15);
    p.date(32, "#fff", 184, 60);
    p.fill(
      "#5c8f4f",
      "M-138 108C-140 84-126 78-116 92C-112 70-96 70-90 92C-82 76-66 78-62 96H62C66 78 82 76 90 92C96 70 112 70 116 92C126 78 140 84 138 108Z",
    );
    p.name(121, "#3a3158");
  },
  // Halloween: the lantern and two bats.
  12(p) {
    const bat =
      "M0-8C6-20 12-20 14-12C24-24 42-22 50-8C40-10 36-4 34 4C26-4 18-2 14 6C8 0 4 4 0 12C-4 4-8 0-14 6C-18-2-26-4-34 4C-36-4-40-10-50-8C-42-22-24-24-14-12C-12-20-6-20 0-8Z";
    p.at(-92, -112, -14, () => p.fill("#4b3a78", bat));
    p.at(96, -118, 14, () => p.fill("#4b3a78", bat));
    p.fill(
      "#5a8a3c",
      "M-14-84C-12-112-4-128 16-134L28-116C14-110 12-98 14-84Z",
    );
    p.dot("#e87a1f", -78, 6, 62, 90);
    p.dot("#e87a1f", 78, 6, 62, 90);
    p.dot("#f28c28", -38, 4, 66, 97);
    p.dot("#f28c28", 38, 4, 66, 97);
    p.dot("#ff9f3d", 0, 4, 52, 99);
    p.fill("#3b2347", "M-72-22L-44-66L-20-22Z");
    p.fill("#3b2347", "M72-22L44-66L20-22Z");
    p.fill(
      "#3b2347",
      "M-92-4C-50 14 50 14 92-4C82 18 66 28 48 32L38 18L24 36H-24L-38 18L-48 32C-66 28-82 18-92-4Z",
    );
    p.band(68, "#3b2347", 230, "#ffce45");
    p.name(118, "#e87a1f");
  },
  // Rama 3: the bridge over the river.
  13(p) {
    const round = "M-132-14a132 132 0 1 0 264 0a132 132 0 1 0-264 0Z";
    p.within(round, () => {
      p.box(p.shade(-146, 40, "#ff9f80", "#ffe3a8"), -140, -150, 280, 200);
      p.dot("#fff3cf", 0, -36, 40);
      p.box("#2f86b8", -140, 26, 280, 130);
      p.box("#58a6d2", -140, 26, 280, 9);
    });
    p.fill("#f5f0ff", "M-11 28L-6-134H6L11 28Z");
    for (let i = 1; i < 7; i++)
      for (const s of [-1, 1])
        p.line("#fff", 3.5, `M0 ${-138 + i * 12}L${s * i * 20} 12`);
    p.box("#24476b", -140, 10, 280, 15, 5);
    p.at(-104, 8, 0, () => {
      p.box("#cf4d74", 0, -22, 82, 22, [6, 14, 3, 3]);
      for (let i = 0; i < 4; i++) p.box("#fff3cf", 7 + i * 18, -16, 12, 8, 2);
    });
    p.date(66, "#fff", 212, 62);
    p.name(120, "#24476b");
  },
  // Live Talk: her on the phone.
  14(p) {
    p.fill(
      "#ffce45",
      "M-136-104a24 24 0 0 1 24-24h40v62h-36l-20 20v-22a24 24 0 0 1-8-18Z",
    );
    p.heart("#fff", -102, -94, 1.7);
    p.fill(
      "#8cc4ec",
      "M136-56a24 24 0 0 0-24-24H72v62h36l20 20v-22a24 24 0 0 0 8-18Z",
    );
    for (const x of [90, 104, 118]) p.dot("#fff", x, -48, 5);
    p.box("#24314a", -82, -150, 164, 258, 28);
    p.within(
      "M-72-122a18 18 0 0 1 18-18H54a18 18 0 0 1 18 18V80a18 18 0 0 1-18 18H-54a18 18 0 0 1-18-18Z",
      () => p.photo(-72, -140, 144, 238),
    );
    p.box("#e5383b", -62, -130, 66, 30, 9);
    p.text("LIVE", -29, -114, 58, 23, "#fff");
    p.band(64, "#4f7a3a", 250);
    p.name(116, "#24314a");
  },
  // Union Mall: a shopping bag.
  15(p) {
    p.line("#a8345b", 11, "M-42-84V-112C-42-152 42-152 42-112V-84");
    p.fill("#f6a9bd", "M-112-92H112L128 98H-128Z");
    p.within("M-112-92H112L128 98H-128Z", () => {
      for (let i = -5; i < 6; i += 2)
        p.box("#ffffff59", i * 26 - 13, -100, 26, 210);
    });
    p.dot("#a8345b", -42, -76, 7);
    p.dot("#a8345b", 42, -76, 7);
    p.at(-62, -8, 0, () => {
      p.box("#2f6fa8", 0, -40, 124, 40, [12, 28, 6, 6]);
      p.box("#fff8e6", 0, -14, 124, 7);
      for (let i = 0; i < 4; i++) p.box("#fff8e6", 10 + i * 26, -32, 18, 13, 4);
      for (const x of [26, 98]) p.dot("#24476b", x, 2, 8);
    });
    p.band(54, "#fff", 218, "#a8345b");
    p.name(116, "#2f6fa8");
  },
  // The press tour: a microphone and flashes.
  16(p) {
    p.star("#ffce45", -98, -96, 28, 10);
    p.star("#8cc4ec", 100, -108, 22, -8);
    p.star("#ffce45", 112, -66, 12);
    p.fill("#3c4a5e", "M-28 30H28L18 150H-18Z");
    p.dot("#8b98a9", 0, -92, 56, 58);
    p.within("M-56-92a56 58 0 1 0 112 0a56 58 0 1 0-112 0Z", () => {
      for (let i = -5; i < 6; i++) {
        p.line("#6b7889", 3, `M${i * 18 - 60}-160l120 140`);
        p.line("#6b7889", 3, `M${i * 18 + 60}-160l-120 140`);
      }
    });
    p.box("#24314a", -58, -56, 116, 22, 9);
    p.box("#cf4d74", -124, -38, 248, 96, 18);
    p.box("#fff", -114, -28, 228, 76, 11);
    p.date(12, "#cf4d74", 212, 62);
    p.name(96, "#56657a");
  },
  // Fan Festival: a hand fan and two light sticks.
  17(p) {
    for (const s of [-1, 1])
      p.at(s * 92, 0, s * 24, () => {
        p.box("#24314a", -11, 26, 22, 62, 8);
        p.box(s < 0 ? "#ff8fb0" : "#7fd0ff", -14, -118, 28, 146, 14);
        p.box("#ffffff8c", -6, -106, 8, 116, 4);
      });
    p.box("#c98a4a", -11, 40, 22, 100, 8);
    p.dot("#f08a3c", 0, -40, 104, 100);
    p.within("M-94-40a94 90 0 1 0 188 0a94 90 0 1 0-188 0Z", () =>
      p.photo(-94, -130, 188, 182),
    );
    p.band(64, "#c26a24", 244);
    p.name(116, "#24314a");
  },
  // The general election: a vote going into the box.
  18(p) {
    p.at(4, -86, 6, () => {
      p.box("#fff3cf", -56, -62, 112, 126, 8);
      p.heart("#e5525f", 0, -18, 3.1);
      p.line("#d9c48e", 6, "M-34 34H34");
    });
    p.box("#8f342e", -134, -44, 268, 36, 10);
    p.box("#4a1814", -76, -36, 152, 12, 6);
    p.box("#b94a41", -120, -14, 240, 112, [0, 0, 16, 16]);
    p.date(44, "#fff", 212, 64);
    p.name(117, "#e7b23c", "#4a1814");
  },
  // The charity concert: a record with a heart.
  19(p) {
    p.dot("#2a2440", 46, -36, 98);
    for (const r of [84, 70, 56]) {
      p.ctx.strokeStyle = "#5a5080";
      p.ctx.lineWidth = 3;
      p.ctx.beginPath();
      p.ctx.arc(46, -36, r, 0, 7);
      p.ctx.stroke();
    }
    p.dot("#ffce45", 46, -36, 34);
    p.box(p.shade(-130, 60, "#8d78d6", "#d58ac6"), -138, -132, 164, 190, 12);
    p.heart("#fff", -56, -52, 4.8);
    p.line("#cf4d74", 6, "M-108-54H-82L-70-78L-54-28L-42-54H-4");
    p.band(68, "#6a55ad", 248);
    p.name(119, "#cf4d74");
  },
  // Emmy's birthday: a present.
  20(p) {
    p.fill("#3f8fd0", "M-4-88C-30-150-104-146-96-108C-90-84-40-80-4-88Z");
    p.fill("#3f8fd0", "M4-88C30-150 104-146 96-108C90-84 40-80 4-88Z");
    p.fill("#2c6fa8", "M-14-94C-34-126-74-126-72-108C-68-96-40-92-14-94Z");
    p.fill("#2c6fa8", "M14-94C34-126 74-126 72-108C68-96 40-92 14-94Z");
    p.box("#ffe08a", -114, -40, 228, 140, [0, 0, 16, 16]);
    for (const [x, y] of [
      [-84, -14],
      [-50, 84],
      [58, -16],
      [92, 84],
      [-96, 76],
      [90, 0],
    ])
      p.dot("#ffc94a", x, y, 8);
    p.box("#ffc94a", -130, -84, 260, 48, 12);
    p.box("#3f8fd0", -20, -84, 40, 184);
    p.dot("#58a6e0", 0, -86, 18, 15);
    p.band(34, "#fff", 212, "#2c6fa8");
    p.name(116, "#cf4d74");
  },
  // Special Olympics: a medal.
  21(p) {
    p.fill("#d6493f", "M-88-150H-34L16-48L-26-28Z");
    p.fill("#2f6fa8", "M88-150H34L-16-48L26-28Z");
    p.dot("#c98a1e", 0, 22, 106);
    p.dot("#f0b93a", 0, 22, 96);
    p.dot("#ffd873", 0, 22, 82);
    p.star("#e09a1c", 0, -26, 24);
    p.date(26, "#7a4b05", 158, 58);
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        p.at(s * (18 + i * 14), 84 - i * i * 3.2, s * (-62 - i * 8), () =>
          p.dot("#c98a1e", 0, 0, 6, 11),
        );
    p.name(126, "#2f8062");
  },
  // Chapter: Next — a book with her on the cover.
  22(p) {
    p.box("#e9e2d0", -88, -138, 206, 240, 10);
    p.line("#cfc4a8", 3, "M110-130V92M103-130V92");
    p.box("#6a55ad", -110, -148, 206, 246, [10, 16, 16, 10]);
    p.box("#54418f", -110, -148, 24, 246, [10, 0, 0, 10]);
    p.within("M-70-126a10 10 0 0 1 10-10H72a10 10 0 0 1 10 10V18H-70Z", () =>
      p.photo(-70, -136, 152, 156),
    );
    p.fill("#ffce45", "M48-148H76V-84L62-98L48-84Z");
    p.date(58, "#ffe08a", 160, 58, 5);
    p.name(118, "#cf4d74");
  },
  // 48EXPO, the eighth anniversary: an 8.
  23(p) {
    for (const [x, y, c, t] of [
      [-112, -108, "#ef7f9f", 20],
      [110, -124, "#7fb8e4", -24],
      [-122, -40, "#7fd0b4", -40],
      [118, -50, "#ffce45", 30],
    ] as const)
      p.at(x, y, t, () => p.box(c, -14, -7, 28, 14, 5));
    p.dot("#c9862a", 0, -76, 88, 74);
    p.dot("#c9862a", 0, 32, 116, 78);
    p.dot("#f2ab3d", 0, -78, 80, 66);
    p.dot("#f2ab3d", 0, 30, 108, 70);
    p.dot("#fff6d8", 0, -80, 48, 36);
    p.star("#ef7f9f", 0, -78, 28);
    p.date(34, "#7a3f08", 190, 64);
    p.name(118, "#cf4d74");
  },
  // Santy Factory: a snow globe.
  24(p) {
    p.dot("#a9d8f5", 0, -34, 108);
    p.within("M-108-34a108 108 0 1 0 216 0a108 108 0 1 0-216 0Z", () => {
      p.dot("#fff", -40, 66, 110, 60);
      p.dot("#eef7ff", 60, 70, 90, 56);
      p.box("#d6493f", -62, -36, 68, 56, 4);
      p.fill("#8f342e", "M-76-32L-28-78L20-32Z");
      p.fill("#fff", "M-76-32L-28-78L20-32L8-34L-28-66L-64-34Z");
      p.box("#ffe08a", -50, -20, 18, 18, 3);
      p.box("#7a3f28", -22, -14, 20, 34, 3);
      p.fill("#2f8062", "M52-92L82-40H66L94-2H10L38-40H22Z");
      p.star("#ffce45", 52, -94, 13);
      for (const [x, y] of [
        [-80, -72],
        [-50, -110],
        [4, -112],
        [84, -74],
        [-90, -20],
        [18, -72],
      ])
        p.dot("#fff", x, y, 6);
    });
    p.fill("#a8332b", "M-104 34H104L124 104H-124Z");
    p.box("#e7b23c", -108, 28, 216, 12, 6);
    p.date(74, "#fff", 212, 58);
    p.name(121, "#2f8062");
  },
  // (N)EXTENSION, the documentary: a film reel.
  26(p) {
    p.box("#3a3550", 40, -18, 108, 46, 5);
    for (let i = 0; i < 3; i++)
      for (const y of [-12, 13]) p.box("#fff1e0", 92 + i * 18, y, 10, 9, 2);
    p.dot("#3a3550", -20, -42, 106);
    p.dot("#b49ad6", -20, -42, 95);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      p.dot("#fff1e0", -20 + Math.cos(a) * 56, -42 + Math.sin(a) * 56, 25);
    }
    p.dot("#3a3550", -20, -42, 15);
    p.dot("#7fd0c4", -20, -42, 7);
    p.band(66, "#3a3550", 246, "#ffd9b8");
    p.name(118, "#8a6cb8");
  },
  // Guardians of Goddess: Athena's owl in gold.
  27(p) {
    p.fill("#8f7434", "M-84-88L-104-150L-34-122Z");
    p.fill("#8f7434", "M84-88L104-150L34-122Z");
    p.fill("#b8974a", "M-104-20C-150 8-150 74-118 96L-76 60Z");
    p.fill("#b8974a", "M104-20C150 8 150 74 118 96L76 60Z");
    p.dot("#cfae5c", 0, -16, 108, 112);
    p.dot("#f4e6bd", 0, 40, 84, 60);
    for (const x of [-42, 42]) {
      p.dot("#f4e6bd", x, -62, 45);
      p.dot("#fff", x, -62, 34);
      p.dot("#2c2a30", x * 0.92, -60, 21);
      p.dot("#fff", x * 0.92 + 7, -68, 7);
    }
    p.fill("#e0812f", "M-15-42H15L0-14Z");
    p.fill(
      "#8f7434",
      "M-92-104C-60-128-22-112 0-88C22-112 60-128 92-104C60-104 24-94 0-70C-24-94-60-104-92-104Z",
    );
    p.band(48, "#2c2a30", 232, "#ffdf8a");
    p.name(112, "#8f7434");
  },
  // Masaka no Confession: she comes out of the love letter.
  28(p) {
    p.fill("#8a5a34", "M-132-42L0-142L132-42V96H-132Z");
    p.box("#fff8e6", -92, -150, 184, 190, 10);
    p.within("M-82-132a8 8 0 0 1 8-8H74a8 8 0 0 1 8 8V30H-82Z", () =>
      p.photo(-82, -140, 164, 160),
    );
    p.fill(
      "#d9a464",
      "M-132-42L0 40L132-42V88a14 14 0 0 1-14 14H-118a14 14 0 0 1-14-14Z",
    );
    p.line("#b57f42", 5, "M-126 96L-36 20M126 96L36 20");
    p.heart("#d6493f", 0, 22, 2.5);
    p.date(72, "#5e3818", 220, 58);
    p.name(124, "#d6493f");
  },
  // Japan Expo: the tea she poured at the Hachi Cha booth.
  29(p) {
    p.line("#e66a86", 13, "M26-84L52-150H84");
    p.fill(
      "#cfe3a4",
      "M-92-84H92L74 92a14 14 0 0 1-14 12H-60a14 14 0 0 1-14-12Z",
    );
    p.within(
      "M-92-84H92L74 92a14 14 0 0 1-14 12H-60a14 14 0 0 1-14-12Z",
      () => {
        p.box("#6fa052", -100, -56, 200, 170);
        p.fill(
          "#8fbd6c",
          "M-100-56C-70-44-50-66-20-54S50-44 100-58V-30C60-16 30-40-10-26S-70-18-100-30Z",
        );
      },
    );
    p.box("#1f4d38", -106, -104, 212, 26, 13);
    p.dot("#fff8e6", 0, -14, 69);
    p.within("M-61-14a61 61 0 1 0 122 0a61 61 0 1 0-122 0Z", () =>
      p.photo(-61, -75, 122, 122),
    );
    p.band(70, "#1f4d38", 238);
    p.name(121, "#e66a86");
  },
  // War of Goddess: a silver shield and two spears.
  30(p) {
    for (const s of [-1, 1])
      p.at(0, -20, s * 42, () => {
        p.box("#6a6474", -5, -110, 10, 238, 4);
        p.fill("#aeb4c4", "M0-164L17-126L0-102L-17-126Z");
      });
    p.fill(
      "#2b2a36",
      "M-94-104C-58-100-26-112 0-132C26-112 58-100 94-104V-16C94 46 48 88 0 110C-48 88-94 46-94-16Z",
    );
    p.fill(
      "#c9cfdd",
      "M-80-88C-50-86-22-96 0-112C22-96 50-86 80-88V-16C80 36 42 72 0 92C-42 72-80 36-80-16Z",
    );
    p.fill("#8f97ab", "M0-112C22-96 50-86 80-88V-16C80 36 42 72 0 92Z");
    p.fill("#ffd23f", "M16-90L-36-22H-6L-20 32L38-38H8L30-90Z");
    p.band(58, "#2b2a36", 236, "#e8ecf6");
    p.name(116, "#6f5aa8");
  },
  // The press conference: she looks through the lens.
  31(p) {
    p.fill("#ffd23f", "M112-152L82-108H104L90-72L138-122H114L130-152Z");
    p.box("#c23a86", -62, -132, 90, 40, 12);
    p.box("#2b2140", -112, -118, 34, 18, 7);
    p.box("#f04fa0", -136, -106, 272, 186, 28);
    p.box("#ffc4e2", -136, -70, 272, 18);
    p.dot("#2b2140", 0, -24, 86);
    p.dot("#fff", 0, -24, 76);
    p.within("M-70-24a70 70 0 1 0 140 0a70 70 0 1 0-140 0Z", () =>
      p.photo(-70, -94, 140, 140),
    );
    p.dot("#fff", -108, -86, 9);
    p.band(72, "#2b2140", 246, "#ffd23f");
    p.name(121, "#c23a86");
  },
  // The Guitar Mag Awards: a red guitar.
  32(p) {
    p.star("#ffce45", -104, -98, 28, -12);
    p.star("#ffce45", -56, -132, 15, 10);
    p.star("#ffce45", 124, 0, 17, 10);
    p.at(-6, 4, 38, () => {
      p.box("#6b3f22", -11, -176, 22, 150, 4);
      for (let i = 0; i < 6; i++) p.box("#e8d9b8", -11, -140 + i * 18, 22, 3);
      p.box("#2a2028", -19, -190, 38, 42, [12, 12, 5, 5]);
      for (const y of [-180, -165])
        for (const x of [-25, 25]) p.dot("#e8d9b8", x, y, 5);
      p.fill(
        "#c4262e",
        "M-20-56C-34-84-70-70-66-36C-64-14-84-4-84 32C-84 78-44 92 0 92C44 92 84 78 84 32C84-4 64-14 66-36C70-70 34-84 20-56C12-44-12-44-20-56Z",
      );
      p.fill(
        "#fff3e4",
        "M-34-20C-48 0-60 20-46 50C-30 70 10 66 26 52C10 30 20 0 14-24Z",
      );
      for (const y of [-14, 14]) p.box("#2a2028", -24, y, 48, 15, 5);
      p.box("#e8d9b8", -24, 46, 48, 9, 4);
      p.line("#f8f3e6", 2, "M-6-176V50M0-176V50M6-176V50");
    });
    p.band(68, "#2a2028", 244, "#ffce45");
    p.name(119, "#c4262e");
  },
  // Trainee Stage, the truth in a dream: the moon behind the curtain.
  33(p) {
    p.box("#2b2550", -126, -132, 252, 208, 8);
    p.fill("#ffe08a", "M20-104A52 52 0 1 0 56-24A44 44 0 1 1 20-104Z");
    for (const [x, y, r] of [
      [-62, -72, 11],
      [58, -84, 13],
      [-52, -8, 8],
      [68, -14, 8],
    ])
      p.star("#fff6d8", x, y, r, 8);
    for (const s of [-1, 1]) {
      p.ctx.save();
      p.ctx.scale(s, 1);
      p.fill(
        "#a81f35",
        "M138-132H46C52-70 78-34 104-8C96 20 98 56 100 84H138Z",
      );
      p.line(
        "#7d1226",
        5,
        "M112-118C112-70 116-40 118-14M86-118C90-80 100-50 112-22M118 10V74",
      );
      p.box("#ffce45", 96, -14, 42, 13, 6);
      p.ctx.restore();
    }
    p.fill(
      "#c72c42",
      "M-142-150H142V-114C124-94 100-94 86-114C70-94 44-94 29-114C14-94-14-94-29-114C-44-94-70-94-86-114C-100-94-124-94-142-114Z",
    );
    p.box("#8a5a3a", -146, 66, 292, 34, 8);
    p.band(52, "#fff1e0", 222, "#8f1a30");
    p.name(118, "#8f1a30");
  },
  // Siam-Nippon Summer Fest: a water gun.
  34(p) {
    p.dot("#e8453c", 74, -88, 56);
    p.fill(
      "#8edcf7",
      "M-104-54C-140-70-150-104-138-132C-126-110-116-112-112-136C-98-114-92-92-94-74Z",
    );
    p.dot("#8edcf7", -142, -48, 8, 11);
    p.dot("#8edcf7", -78, -122, 9, 12);
    p.at(0, -8, 4, () => {
      p.box("#ff8a3c", -114, -52, 40, 26, 7);
      p.box("#ffd23f", -84, -66, 200, 58, [16, 28, 14, 10]);
      p.fill(
        "#ff6fa0",
        "M46-14H98L118 62a10 10 0 0 1-10 12H80a12 12 0 0 1-12-10Z",
      );
      p.line("#ff8a3c", 9, "M8-8C4 26 34 32 54 22");
      p.box("#3fc4b4", -52, -110, 116, 50, 22);
      p.box("#ffffff8c", -36, -100, 60, 10, 5);
      p.box("#ff8a3c", -8, -68, 28, 14, 4);
      p.line("#ff8a3c", 8, "M-58-37H84");
    });
    p.band(64, "#1f6fae", 244);
    p.name(116, "#e8453c");
  },
  // Our Final Moment Together: popcorn at the last screening.
  35(p) {
    for (const [x, y, r] of [
      [-70, -66, 30],
      [70, -66, 30],
      [-38, -96, 34],
      [38, -98, 34],
      [0, -122, 28],
      [0, -76, 36],
      [-92, -50, 18],
      [92, -50, 18],
    ])
      p.dot("#ffedb0", x, y, r);
    for (const [x, y] of [
      [-44, -104],
      [30, -108],
      [-4, -80],
      [66, -72],
      [-74, -70],
      [2, -130],
    ])
      p.dot("#f5c95c", x, y, 11, 8);
    const cup = "M-108-52H108L86 104H-86Z";
    p.fill("#fff", cup);
    p.within(cup, () => {
      for (const i of [-2, 0, 2])
        p.fill("#f58ab8", `M${i * 44 - 22}-52h44l${-i * 4 - 4} 160h-36Z`);
    });
    p.box("#d94f8c", -116, -60, 232, 18, 9);
    p.heart("#d94f8c", 0, -10, 2.3);
    p.band(56, "#7d3f8f", 236);
    p.name(119, "#d94f8c");
  },
  // THAI LIZM at Songkran: a bubble over the splash.
  36(p) {
    p.dot("#c79bf0", -108, -112, 24);
    p.dot("#fff8", -114, -120, 7);
    p.dot("#7fc8ff", 116, -60, 19);
    p.dot("#ff9fd0", 104, -118, 12);
    p.fill(
      "#3aa0ee",
      "M-146 66C-152 24-128 0-122-30C-106-8-104 4-88 10C-78-6 78-6 88 10C104 4 106-8 122-30C128 0 152 24 146 66C120 104-120 104-146 66Z",
    );
    p.dot("#7a5be0", 0, -46, 98);
    p.dot("#a8e6ff", 0, -46, 90);
    p.within("M-84-46a84 84 0 1 0 168 0a84 84 0 1 0-168 0Z", () =>
      p.photo(-84, -130, 168, 168),
    );
    p.line("#ffffffd9", 8, "M-72-74C-66-94-52-108-36-114");
    p.band(64, "#5a3fc0", 246);
    p.name(116, "#ff5fa8");
  },
  // Masaka no Confession once more: this time out loud.
  37(p) {
    p.heart("#d6493f", 116, -112, 2.4, 14);
    p.heart("#ef9a8c", 134, -58, 1.5, 20);
    p.heart("#ef9a8c", 88, -140, 1.3, -10);
    p.at(-18, -34, -14, () => {
      p.fill(
        "#6b4426",
        "M-76 24H-34L-22 96a10 10 0 0 1-10 12H-52a12 12 0 0 1-12-10Z",
      );
      p.box("#8a5a34", -112, -40, 60, 80, [30, 8, 8, 30]);
      p.fill("#f2c14a", "M-58-40L82-100V100L-58 40Z");
      p.fill("#fff3d0", "M-58-14L82-46V-16L-58 0Z");
      p.dot("#8a5a34", 84, 0, 24, 102);
      p.dot("#4d2f18", 86, 0, 15, 84);
    });
    p.band(68, "#5e3818", 244, "#ffdf8a");
    p.name(119, "#c98a1e");
  },
  // Thai Festival Tokyo: a tuk-tuk in front of Fuji.
  38(p) {
    p.dot("#e8453c", 76, -100, 48);
    p.fill("#4a78b8", "M-146 36L-62-120C-54-132-32-132-24-120L62 36Z");
    p.fill(
      "#fff",
      "M-62-120C-54-132-32-132-24-120L0-76L-16-86L-30-66L-44-86L-58-64L-70-84L-88-72Z",
    );
    p.fill(
      "#1f8f6a",
      "M-44-62H92a20 20 0 0 1 20 18V-34H-54V-50a12 12 0 0 1 10-12Z",
    );
    p.fill("#d8f0fa", "M-40-34H92L108 0H-40Z");
    p.line("#1f5f4a", 7, "M-40-34V0M26-34V0M94-34L110 0");
    p.fill("#ffce45", "M-66-4H26V6H104C130 6 142 16 142 40H-72Z");
    p.box("#e8453c", -70, 14, 210, 7);
    p.dot("#fff8e6", 126, 12, 8);
    for (const x of [-34, 104]) {
      p.dot("#24314a", x, 30, 21);
      p.dot("#cfd8e4", x, 30, 9);
    }
    p.band(78, "#24476b", 244);
    p.name(126, "#e8453c");
  },
  // Locker Box: she waits behind the door.
  39(p) {
    p.box("#d94f9c", -112, -148, 170, 246, 12);
    p.box("#8f2a66", -100, -136, 146, 222, 8);
    p.within("M-94-122a8 8 0 0 1 8-8H32a8 8 0 0 1 8 8V46H-94Z", () =>
      p.photo(-94, -130, 134, 176),
    );
    p.fill("#f48cc2", "M58-148L138-124V84L58 98Z");
    p.line("#b83a80", 6, "M82-112L114-104M82-94L114-87M82-76L114-70");
    p.box("#ffd23f", 74, -34, 13, 34, 6);
    p.star("#fff", 106, -28, 14, 10);
    p.star("#ffd23f", 118, 14, 10, -10);
    p.heart("#fff", 96, 22, 1.2);
    p.band(68, "#7d1f5a", 250);
    p.name(119, "#d94f9c");
  },
  // Kom Chad Luek Awards: a trophy on the red carpet.
  40(p) {
    p.fill("#c4262e", "M-58 40H58L142 150H-142Z");
    p.line(
      "#d9a32c",
      14,
      "M-62-104C-124-112-122-40-52-34M62-104C124-112 122-40 52-34",
    );
    p.fill("#f0b93a", "M-72-128H72C74-50 44-8 0-8C-44-8-74-50-72-128Z");
    p.fill("#ffdc80", "M-56-116H-26C-28-70-20-44-6-26C-38-34-56-66-56-116Z");
    p.box("#d9a32c", -82, -142, 164, 20, 10);
    p.star("#fff6d8", 12, -74, 32);
    p.box("#d9a32c", -12, -12, 24, 40);
    p.box("#24202c", -58, 22, 116, 40, 6);
    p.band(72, "#8f1a22", 236, "#ffe6a0");
    p.name(121, "#24202c", "#ffe6a0");
  },
  // On Cloud 9: a nine with its foot in the clouds.
  41(p) {
    p.line("#7f5fc0", 34, "M56-78C64-22 44 14-18 18");
    p.dot("#7f5fc0", 0, -80, 72);
    p.dot("#5cc7b2", 0, -80, 62);
    p.dot("#fff", 0, -80, 54);
    p.within("M-51-80a51 51 0 1 0 102 0a51 51 0 1 0-102 0Z", () =>
      p.photo(-51, -131, 102, 102),
    );
    for (const [x, y, r] of [
      [-106, 70, 36],
      [-58, 64, 40],
      [2, 72, 42],
      [62, 66, 38],
      [108, 72, 34],
    ])
      p.dot("#9fd8f2", x, y, r);
    p.box("#9fd8f2", -140, 64, 280, 44, 22);
    p.star("#ffce45", -104, -92, 20, -10);
    p.star("#ffce45", 112, -104, 15, 12);
    p.dot("#ff9fc0", 112, -14, 9);
    p.dot("#9fd8f2", -92, -14, 12);
    p.date(72, "#4a358a", 226, 60);
    p.name(124, "#7f5fc0");
  },
  // The 6th generation's fanmeet: class is starting soon.
  42(p) {
    p.dot("#d6493f", 88, -124, 24, 22);
    p.dot("#d6493f", 72, -124, 20, 22);
    p.line("#6b4426", 6, "M80-142C80-150 86-154 92-154");
    p.fill("#5a9a44", "M82-144C62-160 52-150 50-146C58-136 72-136 82-144Z");
    p.box("#b07a48", -138, -106, 276, 192, 14);
    p.box("#2f6650", -124, -92, 248, 164, 6);
    p.text("6", -74, -42, 80, 92, "#fff6d8");
    p.line("#f7b6c8", 5, "M-112-4C-92-10-60-10-38-4");
    p.heart("#f58fae", 4, -44, 2.3, -8);
    p.line("#fff6d8", 5, "M44-58H104M44-38H104M44-18H84");
    p.date(38, "#fff", 224, 62);
    p.box("#8a5a34", -130, 82, 260, 15, 6);
    p.box("#fff", -96, 74, 34, 10, 4);
    p.box("#f58fae", -54, 74, 24, 10, 4);
    p.name(121, "#2f6650");
  },
  // Ponytail to Shushu in Mahachai: a lifebuoy on the river mouth.
  43(p) {
    p.dot("#fff8e6", 0, -36, 112);
    for (let i = 0; i < 4; i++)
      p.at(0, -36, 45 + i * 90, () =>
        p.fill(
          "#ff86a8",
          "M-34-107A112 112 0 0 1 34-107L22-68A71 71 0 0 0-22-68Z",
        ),
      );
    p.dot("#4f9bd4", 0, -36, 74);
    p.within("M-69-36a69 69 0 1 0 138 0a69 69 0 1 0-138 0Z", () =>
      p.photo(-69, -105, 138, 138),
    );
    p.fill(
      "#58aee0",
      "M-146 44C-122 20-104 20-84 42C-64 20-44 20-24 42C-6 20 14 20 32 42C52 20 72 20 90 42C108 22 126 22 146 44V78C146 96 132 102 118 102H-118C-132 102-146 96-146 78Z",
    );
    p.line(
      "#d8f0fc",
      6,
      "M-140 50C-120 30-104 32-84 52C-64 30-44 32-24 52C-6 30 14 32 32 52C52 30 72 32 90 52C108 32 124 32 140 50",
    );
    p.date(76, "#fff", 226, 56);
    p.name(124, "#ff6f96");
  },
  // The 2-Shot: her side is taken, the other one is yours.
  44(p) {
    p.at(48, -34, 11, () => {
      p.box("#9cc9ea", -72, -98, 150, 176, 8);
      p.box("#eaf5fd", -60, -86, 126, 122, 3);
      p.dot("#7fb4dc", 6, -36, 25);
      p.fill("#7fb4dc", "M-40 36C-40 4-20-8 6-8C32-8 52 4 52 36Z");
      p.text("?", 6, -32, 40, 40, "#fff");
    });
    p.at(-46, -34, -8, () => {
      p.box("#24476b", -80, -104, 160, 186, 9);
      p.box("#fff", -74, -98, 148, 174, 6);
      p.within("M-63-87H63V36H-63Z", () => p.photo(-63, -87, 126, 123));
    });
    p.heart("#ef7f9f", 20, -122, 2.1, 6);
    p.band(70, "#2f6fa8", 246);
    p.name(121, "#ef7f9f");
  },
  // POPCYCLE: an ice pop with one eye and a tongue.
  45(p) {
    p.star("#ffce45", -112, -104, 24, -12);
    p.star("#5cc7b2", 114, -116, 18, 14);
    p.dot("#f04fa0", 118, -44, 13);
    p.dot("#7fb8ff", -118, -34, 15);
    p.box("#e8c48c", -17, 50, 34, 70, 14);
    const pop =
      "M-78-66C-78-116-46-150 0-150C46-150 78-116 78-66V56a18 18 0 0 1-18 18H-60a18 18 0 0 1-18-18Z";
    p.fill("#ff8a3c", pop);
    p.within(pop, () => {
      p.box("#f04fa0", -80, -152, 160, 74);
      p.fill(
        "#f04fa0",
        "M-80-80C-66-56-54-56-44-78C-30-50-12-52-2-78C10-54 28-54 38-78C50-56 66-58 80-80Z",
      );
      p.box("#ffd23f", -80, 14, 160, 70);
    });
    p.box("#ffffff73", -60, -112, 13, 62, 6);
    p.dot("#fff", 8, -84, 35);
    p.dot("#2a1f4a", 13, -81, 18);
    p.dot("#fff", 20, -89, 6);
    p.fill("#6a1f3a", "M-40-30H44C42 2 24 14 2 14C-20 14-38 0-40-30Z");
    p.fill("#ff9fc0", "M-18 2C-10-12 16-12 24 2C16 12-8 14-18 2Z");
    p.band(58, "#4a2f8f", 238, "#ffe08a");
    p.name(119, "#f04fa0");
  },
  // MEGA SHOW, among the art toys: she is the prize in the capsule.
  46(p) {
    p.dot("#ff9fc8", 0, -46, 104);
    p.dot("#fdeef7", 0, -46, 94);
    p.within("M-88-46a88 88 0 1 0 176 0a88 88 0 1 0-176 0Z", () =>
      p.photo(-88, -134, 176, 176),
    );
    p.line("#ffffffd9", 8, "M-74-76C-68-96-54-110-38-116");
    p.fill(
      "#d94f8c",
      "M-110 14H110L118 98a10 10 0 0 1-10 10H-108a10 10 0 0 1-10-10Z",
    );
    p.box("#ff9fc8", -118, 4, 236, 20, 10);
    p.dot("#ffd23f", -92, -118, 15);
    p.dot("#7fd0ff", 102, -114, 19);
    p.dot("#fff", 96, -121, 5);
    p.star("#ffd23f", 118, -62, 13, 12);
    p.date(64, "#fff", 218, 62);
    p.name(121, "#7d4fc0");
  },
  // Busking at The Promenade: a fountain that sings.
  47(p) {
    for (const s of [-1, 1]) {
      p.line("#8edcf7", 13, `M0-104C${s * 26}-150 ${s * 74}-132 ${s * 80}-62`);
      p.line("#5bb8e8", 10, `M0-88C${s * 16}-120 ${s * 44}-108 ${s * 48}-62`);
    }
    p.dot("#f04f80", 0, -122, 23);
    p.box("#24314a", -11, -104, 22, 84, 6);
    p.line("#f04f80", 7, "M-118-60V-112L-88-120V-72");
    p.dot("#f04f80", -127, -58, 12, 9);
    p.dot("#f04f80", -97, -70, 12, 9);
    p.line("#7d5fc8", 7, "M118-52V-108C122-94 138-94 138-76");
    p.dot("#7d5fc8", 109, -50, 12, 9);
    p.fill("#dfe8f0", "M-94-60H94C90-28 52-18 0-18C-52-18-90-28-94-60Z");
    p.dot("#6fc6ee", 0, -60, 90, 13);
    p.box("#b8c8d8", -22, -22, 44, 50);
    p.fill(
      "#dfe8f0",
      "M-146 26H146L128 90a14 14 0 0 1-14 10H-114a14 14 0 0 1-14-10Z",
    );
    p.dot("#6fc6ee", 0, 26, 138, 14);
    p.date(66, "#24476b", 222, 58);
    p.name(121, "#f04f80");
  },
  // Bon Odori: a paper lantern under a string of lights.
  48(p) {
    p.line("#3a3a9a", 5, "M-146-130C-90-96-40-98 0-128C40-98 90-96 146-130");
    for (const [x, y, c] of [
      [-122, -106, "#ffd23f"],
      [-84, -94, "#7fd0ff"],
      [84, -94, "#7fd0ff"],
      [122, -106, "#ffd23f"],
    ] as const)
      p.dot(c, x, y, 13);
    p.box("#24243a", -44, -146, 88, 20, 6);
    p.dot("#c4262e", 0, -30, 116, 104);
    p.dot("#e8453c", 0, -30, 106, 98);
    for (const y of [-88, -58, -2, 26])
      p.line(
        "#c4262e",
        4,
        `M${-Math.sqrt(1 - ((y + 30) / 98) ** 2) * 104} ${y}H${Math.sqrt(1 - ((y + 30) / 98) ** 2) * 104}`,
      );
    p.dot("#ffd23f", 0, -40, 80);
    p.within("M-73-40a73 73 0 1 0 146 0a73 73 0 1 0-146 0Z", () =>
      p.photo(-73, -113, 146, 146),
    );
    p.band(68, "#3a3a9a", 244, "#ffe24a");
    p.name(119, "#c4262e");
  },
  // WHISPER ROAR: a small lion with a large voice.
  49(p) {
    p.ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2,
        k = 118 + 12 * Math.cos(a * 14);
      p.ctx.lineTo(Math.cos(a) * k, -24 + Math.sin(a) * k);
    }
    p.ctx.fillStyle = "#4a3f9a";
    p.ctx.fill();
    for (const x of [-66, 66]) {
      p.dot("#f0c27a", x, -96, 25);
      p.dot("#d98f9f", x, -94, 13);
    }
    p.dot("#f7d596", 0, -28, 86, 82);
    p.line("#2b2550", 8, "M-52-52C-44-64-30-64-22-52M22-52C30-64 44-64 52-52");
    p.fill("#a8566a", "M-15-36H15L0-20Z");
    p.fill(
      "#7d2440",
      "M-42-14C-14-20 14-20 42-14C44 26 22 44 0 44C-22 44-44 26-42-14Z",
    );
    p.fill("#fff", "M-30-15L-22 4L-13-17ZM30-15L22 4L13-17Z");
    p.dot("#ef8fa4", 0, 28, 24, 14);
    for (const s of [-1, 1])
      p.line(
        "#2b2550",
        4,
        `M${s * 54}-24L${s * 82}-30M${s * 54}-12L${s * 82}-10`,
      );
    p.band(70, "#2b2550", 242, "#e4c8ff");
    p.name(121, "#7d5fc8");
  },
  // The press day of the charity match: a football among the microphones.
  50(p) {
    p.dot("#fff", 0, -58, 88);
    p.within("M-88-58a88 88 0 1 0 176 0a88 88 0 1 0-176 0Z", () => {
      const five = "M0-29L28-9L17 24H-17L-28-9Z";
      p.at(0, -62, 0, () => p.fill("#24314a", five));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        p.at(Math.cos(a) * 86, -62 + Math.sin(a) * 86, i * 72 + 180, () =>
          p.fill("#24314a", five),
        );
        p.line(
          "#24314a",
          5,
          `M${Math.cos(a) * 28} ${-62 + Math.sin(a) * 28}L${Math.cos(a) * 60} ${-62 + Math.sin(a) * 60}`,
        );
      }
    });
    p.ctx.strokeStyle = "#24314a";
    p.ctx.lineWidth = 7;
    p.ctx.beginPath();
    p.ctx.arc(0, -58, 88, 0, 7);
    p.ctx.stroke();
    for (const [x, turn, c] of [
      [-94, -16, "#d6493f"],
      [94, 16, "#2f8062"],
    ] as const)
      p.at(x, 40, turn, () => {
        p.box("#24314a", -9, -58, 18, 76, 6);
        p.box(c, -17, -106, 34, 54, 17);
        p.box("#ffffff80", -9, -98, 7, 34, 3);
      });
    p.band(66, "#2f6fa8", 248);
    p.name(117, "#d6493f");
  },
  // Nippon Haku: a lucky cat.
  51(p) {
    p.fill("#fffaf0", "M-82-84L-76-146L-28-114Z");
    p.fill("#fffaf0", "M82-84L76-146L28-114Z");
    p.fill("#ef8f9a", "M-70-98L-67-126L-44-111Z");
    p.fill("#ef8f9a", "M70-98L67-126L44-111Z");
    p.box("#fffaf0", -100, 0, 200, 100, [60, 60, 26, 26]);
    p.dot("#fffaf0", 0, -52, 92, 74);
    p.line("#24314a", 8, "M-52-62C-44-76-28-76-20-62M20-62C28-76 44-76 52-62");
    p.fill("#e8453c", "M-9-46H9L0-36Z");
    p.line("#24314a", 5, "M-18-30C-12-20-4-22 0-32C4-22 12-20 18-30");
    p.dot("#f7b3b8", -58, -38, 15, 10);
    p.dot("#f7b3b8", 58, -38, 15, 10);
    p.box("#e8453c", -82, 8, 164, 20, 10);
    p.dot("#ffce45", 0, 24, 14);
    p.dot("#dcc7a6", 112, -78, 31);
    p.line("#dcc7a6", 48, "M96 26C118 0 118-40 112-72");
    p.dot("#fffaf0", 112, -78, 26);
    p.line("#fffaf0", 38, "M96 26C118 0 118-40 112-72");
    for (const x of [100, 112, 124]) p.line("#dcc7a6", 5, `M${x}-98V-86`);
    p.band(68, "#e8453c", 236);
    p.name(119, "#24314a", "#ffe08a");
  },
  // Ponytail to Shushu in Ngamwongwan: the ponytail and the shushu.
  52(p) {
    p.fill(
      "#6b4630",
      "M34-92C104-122 148-66 132-10C126 22 142 38 126 64C100 52 84 22 82-8C80-40 62-58 34-62Z",
    );
    p.line("#8f6446", 5, "M62-88C104-84 116-46 108-6M56-76C84-70 96-40 98-8");
    p.dot("#7d5338", -26, -58, 86, 82);
    p.line(
      "#99704f",
      5,
      "M-92-84C-60-108-20-104 26-80M-104-52C-60-78-14-82 28-72M-96-16C-64-46-14-62 28-62",
    );
    p.dot("#f7d3bb", -26, 22, 34, 26);
    p.fill(
      "#dfeefa",
      "M-116 96C-116 52-80 34-46 26L-26 42L-6 26C28 34 64 52 64 96Z",
    );
    p.fill("#4f86bc", "M-62 24L-26 50L10 24L24 34L-26 72L-76 34Z");
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      p.dot("#ff8fb0", 42 + Math.cos(a) * 18, -78 + Math.sin(a) * 25, 15);
    }
    p.dot("#ff6f96", 42, -78, 14, 20);
    p.dot("#fff", 30, -98, 4);
    p.dot("#fff", 58, -64, 4);
    p.dot("#fff", 32, -58, 4);
    p.band(72, "#2f6fa8", 246);
    p.name(122, "#ff6f96");
  },
  // Luksorn & Mail's birthday: two balloons tied together.
  53(p) {
    p.line("#8a7aa8", 4, "M-52 6C-50 40-14 44 0 70M52-2C48 40 14 44 0 70");
    p.line(
      "#c79bf0",
      5,
      "M-146-126C-126-108-104-106-88-116M146-132C128-112 108-106 94-116",
    );
    for (const [x, y, c, l] of [
      [54, -66, "#f27fae", "#ffc0d8"],
      [-52, -76, "#8f6fd0", "#c4aef0"],
    ] as const) {
      p.fill(c, `M${x - 11} ${y + 88}L${x} ${y + 68}L${x + 11} ${y + 88}Z`);
      p.dot(c, x, y, 64, 74);
      p.at(x - 28, y - 32, 28, () => p.dot(l, 0, 0, 11, 20));
    }
    p.text("L", -48, -72, 60, 70, "#fff");
    p.text("M", 58, -62, 66, 66, "#fff");
    p.fill(
      "#4a3f8a",
      "M0 34C-26 10-62 14-60 34C-60 52-26 56 0 40C26 56 60 52 60 34C62 14 26 10 0 34Z",
    );
    p.dot("#6a5cb0", 0, 36, 12);
    p.band(74, "#4a3f8a", 242);
    p.name(124, "#d94f8c");
  },
};
// Events added later have no drawing yet: her photo in one of three frames.
const frames: ((p: Pen, ink: string) => void)[] = [
  (p, ink) => {
    p.dot(ink, 0, -20, 128);
    p.within("M-116-20a116 116 0 1 0 232 0a116 116 0 1 0-232 0Z", () =>
      p.photo(-116, -136, 232, 220),
    );
    p.band(70, ink, 250);
    p.name(121, navy);
  },
  (p, ink) => {
    p.box(ink, -106, -146, 212, 240, 16);
    p.photo(-94, -134, 188, 160);
    p.date(60, "#fff", 190, 60);
    p.name(119, navy);
  },
  (p, ink) => {
    p.box("#fff8e6", -148, -110, 296, 146, 18);
    p.within("M-138-100H138V26H-138Z", () => p.photo(-138, -100, 276, 140));
    p.band(56, ink, 296);
    p.name(108, navy);
  },
];

export const nameOf = (e: Station) =>
  shortNames[e.id] ?? e.title.split(" · ").at(-1)!;
// Centred on 0, in a square 300 wide.
export function drawArt(
  ctx: Ctx,
  event: Station,
  image: HTMLImageElement | undefined,
  brief: boolean,
  // The drawing alone, without its date and name.
  bare = false,
) {
  const pen = penOf(ctx, event, nameOf(event), brief, image, bare);
  const art = arts[event.id];
  if (art) return art(pen);
  const roll = dice(String(event.id) + event.date);
  frames[Math.floor(roll() * frames.length)](pen, inks[event.category] ?? navy);
}
