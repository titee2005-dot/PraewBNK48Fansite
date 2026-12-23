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
    // Faces are near the top of these photos.
    photo(x: number, y: number, w: number, h: number, high = 0.13) {
      if (!image) {
        box("#cfe5f6", x, y, w, h);
        if (bare)
          heart("#d9587c", x + w / 2, y + h * 0.45, Math.min(w, h) / 34);
        return;
      }
      const k = Math.max(w / image.width, h / image.height);
      ctx.drawImage(
        image,
        (image.width - w / k) / 2,
        (image.height - h / k) * high,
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
    p.box("#24476b", -92, -122, 184, 120, [50, 50, 16, 16]);
    p.within(
      "M-84-68C-84-98-66-114-42-114H42C66-114 84-98 84-68V-10H-84Z",
      () => p.photo(-84, -114, 168, 116),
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
    p.within("M-114-52a10 10 0 0 1 10-10H104a10 10 0 0 1 10 10V22H-114Z", () =>
      p.photo(-114, -62, 228, 86, 0.3),
    );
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
