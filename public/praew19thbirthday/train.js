"use strict";
// The birthday train of /praew19thbirthday. It draws everything by itself on one canvas; the wishes come
// from and go to src/app/praew19thbirthday. A changed picture needs a new file name.
{
  const $ = (id) => document.getElementById(id);
  const { floor, round, min, max, sin, cos, PI, abs, random } = Math;
  const A = ART.at,
    W = 1152,
    GAP = 136,
    FIRST = 284;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // the animals in the order of the picker: what each is called, and in every colour it comes in
  const ANIMALS = {
    alpaca: [
      "อัลปาก้า",
      {
        milk: "อัลปาก้านม",
        matcha: "อัลปาก้ามัทฉะ",
        thai: "อัลปาก้าชาไทย",
        banof: "อัลปาก้าบานอฟฟี่",
        straw: "อัลปาก้าสตรอว์เบอร์รี",
        choco: "อัลปาก้าช็อกโกแลต",
      },
    ],
    rabbit: [
      "กระต่าย",
      {
        white: "กระต่ายขาว",
        sky: "กระต่ายฟ้า",
        latte: "กระต่ายลาเต้",
        cream: "กระต่ายครีม",
        lemon: "กระต่ายเหลือง",
        lop: "กระต่ายหูตก",
        mint: "กระต่ายมินต์",
      },
    ],
    cat: [
      "แมว",
      {
        duo: "แมวส้มขาว",
        orange: "แมวส้ม",
        black: "แมวดำ",
        white: "แมวขาว",
        tabby: "แมวลาย",
        calico: "แมวสามสี",
        grey: "แมวเทา",
        siam: "แมววิเชียรมาศ",
      },
    ],
    dog: [
      "น้องหมา",
      {
        chi: "ชิวาวา",
        white: "น้องหมาขาว",
        cream: "น้องหมาครีม",
        gold: "น้องหมาทอง",
        duo: "น้องหมาสองสี",
      },
    ],
    mbear: ["หมี", { red: "หมีแดง", teddy: "หมีเท็ดดี้" }],
    mham: ["แฮมสเตอร์"],
    mouse: ["หนู", { grey: "หนูเทา", cream: "หนูครีม" }],
    squirrel: ["กระรอก"],
    fox: ["จิ้งจอก"],
    tiger: ["เสือ"],
    monkey: ["ลิง", { brown: "ลิงน้ำตาล", gold: "ลิงทอง" }],
    deer: ["กวาง"],
    roo: ["จิงโจ้"],
    fly: ["ผีเสื้อ"],
  };
  const WEARS = [
    "ไม่ใส่ชุด",
    "ปาร์ตี้",
    "คัพเค้ก",
    "นายสถานี",
    "เชฟขนม",
    "ดอกไม้",
    "มงกุฎ",
    "ทีมเชียร์",
    "ชาไทย",
    "กล้วยหอม",
  ];
  // what a carriage brings to the cake
  const CARS = {
    cake: ["สตรอว์เบอร์รี", "berry"],
    classic: ["คุกกี้หัวใจ", "heart"],
    garden: ["ดอกไม้น้ำตาล", "flower"],
    cafe: ["โดนัทมัทฉะ", "donut"],
    gift: ["โบว์น้ำตาล", "bow"],
    star: ["คุกกี้ดาว", "star"],
  };
  // how high the window sill is, and where the passenger sits behind the front of the carriage
  const SILL = {
      classic: 44,
      cake: 45,
      garden: 50,
      cafe: 44,
      gift: 44,
      star: 44,
    },
    INSIDE = { star: 1, garden: 2 };
  const WISH = 200;
  const animal = (kind, coat) => ANIMALS[kind][1]?.[coat] ?? ANIMALS[kind][0];

  // one place a day; the last is the cake. sky: the colour under the painted part; drift: what floats in the air
  const DAYS = [
      {
        iso: "2027-05-20",
        date: "20 MAY",
        name: "เนินมัทฉะ",
        sky: "#fff0dc",
        drift: ["#a9cc78", "#dcefb9"],
      },
      {
        iso: "2027-05-21",
        date: "21 MAY",
        name: "สวนกล้วย",
        sky: "#ffe3a6",
        drift: ["#ffdc6a", "#fff6cf"],
      },
      {
        iso: "2027-05-22",
        date: "22 MAY",
        name: "ธารชาไทย",
        sky: "#ffc592",
        drift: ["#ffc08a", "#fff3e2"],
      },
      {
        iso: "2027-05-23",
        date: "23 MAY",
        name: "สถานีเค้ก",
        sky: "#ffcbd9",
        drift: ["#ffc4da", "#ffffff"],
      },
    ],
    LAST = 3;
  // by the clock of Bangkok: before the first day the train is at the first place, from the birthday on at the cake
  const today = () =>
    max(
      0,
      DAYS.filter(
        (d) => d.iso <= new Date(Date.now() + 252e5).toISOString().slice(0, 10),
      ).length - 1,
    );
  let day = today(),
    early = day < LAST;
  const home = () => day === LAST;

  // ---------- pictures ----------
  const pics = {};
  const pic = (n) => {
    if (pics[n]) return pics[n];
    const i = new Image();
    i.ready = new Promise((ok) => {
      i.onload = () => {
        i.ok = true;
        ok(i);
      };
      i.onerror = () => ok(i);
    });
    i.src = "/images/praew19thbirthday/" + n + ".webp";
    return (pics[n] = i);
  };
  const train = pic("train-2");
  const places = (d) =>
    ["far_", "mid_", "near_", "ground_"]
      .map((n) => pic(n + d))
      .concat(d === LAST ? [pic("cake"), pic("platform")] : []);

  // ---------- who rides ----------
  const rider = ([name, look, wear, car, wish], mine) => {
    const [kind, coat] = look.split("-");
    return {
      name,
      kind,
      coat,
      wear: ART.wear.indexOf(wear),
      car,
      wish,
      mine,
      t0: -random() * 9,
      due: 1 + random() * 9,
      act: "",
      off: 0,
      v: 0,
    };
  };
  let cars = [],
    draft = null,
    mine = null,
    shut = false;
  const everyone = () => (draft && !draft.old ? [...cars, draft] : cars);
  const spot = (i) => FIRST + i * GAP;

  // ---------- screen ----------
  const view = $("view"),
    g = view.getContext("2d"),
    skyc = $("sky");
  let vw = 0,
    vh = 0,
    z = 1,
    k = 1,
    ty = 0,
    cam = -126,
    mode = "ride",
    dist = 0,
    speed = still ? 0 : 54,
    clock = 0;
  const snap = (v) => round(v * k) / k;
  const wide = () => vw / z,
    tall = () => vh / z;
  const sheetTop = () => {
    const s = document.querySelector(".sheet:not([hidden])");
    return s ? s.getBoundingClientRect().top : vh;
  };
  const wantTy = () => {
    if (mode === "read" || mode === "make")
      return max(178, (sheetTop() - 24) / z);
    return (
      tall() *
      (home() ? (tall() < 620 ? 0.77 : 0.74) : tall() < 620 ? 0.7 : 0.67)
    );
  };
  const paintSky = async () => {
    const d = day,
      dpr = min(3, devicePixelRatio || 1),
      t = await pic("sky_" + d).ready;
    if (d !== day) return;
    skyc.width = round(vw * dpr);
    skyc.height = round(vh * dpr);
    const s = skyc.getContext("2d"),
      r = z * dpr;
    s.imageSmoothingEnabled = false;
    s.setTransform(r, 0, 0, r, 0, 0);
    const h = max(360, tall() * 0.78);
    for (let x = 0; x < wide(); x += 64) s.drawImage(t, x, 0, 64, h);
    s.fillStyle = DAYS[d].sky;
    s.fillRect(0, h, wide(), tall());
  };
  const size = () => {
    vw = innerWidth;
    vh = innerHeight;
    z = vw >= 1000 && vh >= (home() ? 1100 : 680) ? 2 : 1;
    k = min(3, devicePixelRatio || 1) * z;
    view.width = round((vw * k) / z);
    view.height = round((vh * k) / z);
    ty = ty || wantTy();
    plates.clear();
    paintSky();
  };

  // ---------- little things that fly ----------
  const puffs = [],
    bits = [],
    loves = [],
    rise = [],
    petals = [...Array(still ? 0 : 16)].map(() => ({
      x: random(),
      y: random(),
      p: random() * 6,
      s: 0.6 + random() * 0.7,
    }));
  const flies = [...Array(6)].map((_, i) => ({
    x: i * 190 + random() * 90,
    p: random() * 9,
    c: ["#ffffff", "#ffe27a", "#ffb0cb", "#c9b2ff", "#ffc9a0", "#bfe4ff"][i],
  }));
  const sky = [
    [0, 70, 0.05, 0],
    [1, 130, 0.09, 260],
    [2, 40, 0.13, 420],
    [3, 170, 0.04, 560],
    [4, 100, 0.16, 760],
    [1, 30, 0.07, 930],
  ];
  const burst = (x, y, n, cols, up = 60, side = 130, long = 1) => {
    if (still) return;
    for (let i = 0; i < n; i++)
      bits.push({
        x: x + (random() - 0.5) * 70,
        y: y + (random() - 0.5) * 30,
        u: (random() - 0.5) * side,
        v: -up - random() * 90,
        c: cols[i % cols.length],
        t: 0,
        l: (1 + random() * 0.9) * long,
      });
  };
  const HEART = [
    ".##...##.",
    "#ow#.#oo#",
    "#woooooo#",
    "#ooooooo#",
    ".#ooooo#.",
    "..#ooo#..",
    "...#o#...",
    "....#....",
  ];
  const PARTY = [
    "#ff7fa8",
    "#ffd45c",
    "#8fd0ff",
    "#a6e8c4",
    "#c9b2ff",
    "#ffffff",
  ];

  // ---------- the nineteen candles ----------
  const CAKE = 60,
    UP = 50,
    FLAMES = ART.station.fl.map(([x, y, big], i) => ({
      x,
      y,
      big,
      i,
      out: false,
    })),
    ORDER = [...FLAMES].sort((a, b) => a.x - b.x);
  let wind = null,
    remain = 0,
    eager = false;
  // on a short screen the cake stands lower behind the platform, so that the candles are in sight
  const top = () => UP - (tall() < 620 ? 30 : 0);
  // every wish puts one topping on the cake; when all places are taken, the latest ones are seen
  const toppings = () => {
    const list = cars.map((r, i) => i).slice(-ART.station.pl.length);
    return list
      .map((i, n) => [i, ...ART.station.pl[n]])
      .sort((a, b) => a[2] - b[2]);
  };
  const blow = () => {
    if (!home()) return;
    unhint();
    if (remain > 1) {
      eager = true;
      return;
    } // the train is still rolling in: right after that
    if (!wind) wind = { t: 0 };
    else if (wind.t > 3.4 && wind.t < 9) wind.t = 9; // once more: the candles are lit again first
  };
  const party = () => {
    for (const x of [-150, 150])
      burst(CAKE + x, -150, 60, PARTY, 150, 260, 1.9);
    burst(CAKE, -300, 50, PARTY, 60, 300, 2);
    if (!still)
      for (let i = 0; i < 16; i++)
        rise.push({
          x: CAKE + (random() - 0.5) * max(360, wide()),
          y: 40 + random() * 160,
          c: i % 6,
          v: 62 + random() * 46,
          s: random() * 6,
          t: 0,
          l: 12,
        });
    for (const r of [...PETS, ...cars]) act(r, "cheer", random() * 0.7);
  };
  const candles = (dt) => {
    wind.t += dt;
    ORDER.forEach((f, n) => {
      const q = 0.35 + n * 0.055;
      if (wind.t < 9) {
        if (!f.out && wind.t > q) {
          f.out = true;
          if (!still)
            for (let i = 0; i < 2; i++)
              puffs.push({
                x: CAKE + f.x,
                y: f.y - top() + 5 - i * 4,
                t: 0,
                l: 1.1 + random() * 0.5,
                s: n + i,
                small: 1,
              });
        }
      } else if (f.out && wind.t > 9 + n * 0.05) f.out = false;
    });
    if (!wind.done && wind.t > 1.6) {
      wind.done = true;
      party();
    }
    if (wind.t > 10.4) wind = null;
  };

  // ---------- drawing ----------
  const bit = (c, n, x, y, low) => {
    const q = A[n],
      k = low ? q[5] - low : 0;
    c.drawImage(
      train,
      q[0],
      q[1] + k,
      q[2],
      q[3] - k,
      snap(x - q[4]),
      snap(y - q[5]) + k,
      q[2],
      q[3] - k,
    );
  };
  const strip = (n, f, y) => {
    const s = pic(n + day);
    if (!s.ok) return;
    const u = (cam - dist) * f;
    for (let x = -(((u % W) + W) % W); x < wide(); x += W)
      g.drawImage(s, snap(x), snap(y));
  };
  const plates = new Map();
  const plate = (r) => {
    const key = r.name + "|" + (r === draft);
    let c = plates.get(key);
    if (c) return c;
    c = document.createElement("canvas");
    c.width = Math.ceil(70 * k);
    c.height = Math.ceil(18 * k);
    const t = c.getContext("2d");
    t.scale(k, k);
    t.textAlign = "center";
    t.textBaseline = "middle";
    t.fillStyle = r.name ? "#5a2340" : "#a98b86";
    let s = r.name || "ชื่อของคุณ",
      px = 11.5;
    const font = () => (t.font = "500 " + px + "px Mitr, sans-serif");
    font();
    while (t.measureText(s).width > 66 && px > 9.5) {
      px -= 0.5;
      font();
    }
    while (t.measureText(s).width > 66)
      s = s.replace(/…$/, "").slice(0, -1) + "…";
    t.fillText(s, 35, 9.6);
    plates.set(key, c);
    return c;
  };
  const rides = new Map();
  const seen = new WeakMap(); // the last look that was ready: it stays until the next one is there
  const frames = (r, ask = true) => {
    const sheet = r.kind + "-" + r.coat,
      key = sheet + "-" + r.wear;
    let c = rides.get(key);
    if (c) {
      rides.delete(key);
      rides.set(key, c);
    } // the latest stand last
    if (!c && ask) {
      rides.set(key, (c = document.createElement("canvas")));
      if (rides.size > 48) {
        const [old, o] = rides.entries().next().value;
        rides.delete(old);
        o.ok = false;
        o.gone = true;
        o.width = o.height = 0;
      }
      const a = ART.an[r.kind],
        row = r.wear * a.h;
      pic(sheet).ready.then((s) => {
        if (c.gone) return;
        if (!s.ok) return rides.delete(key);
        c.width = a.w * PICS;
        c.height = a.h;
        c.getContext("2d").drawImage(
          s,
          0,
          row,
          a.w * PICS,
          a.h,
          0,
          0,
          a.w * PICS,
          a.h,
        );
        c.ok = true;
        if (mode !== "make" && mode !== "list")
          setTimeout(() => mode !== "make" && delete pics[sheet], 3000);
      });
    }
    return c;
  };
  // breathing all the time; now and then a blink, a look around or a wave; a cheer when touched
  const PLAY = ART.play,
    PICS = ART.pics;
  const act = (r, what, wait = 0) => {
    if (!still) {
      r.act = what;
      r.t0 = clock + wait;
      if (what === "cheer") r.love = clock + wait + 0.25;
    }
  };
  const moment = (r, t) => {
    if (r.pose !== undefined) return r.pose;
    if (still) return 0;
    if (r.act && t >= r.t0) {
      let u = (t - r.t0) * 10;
      for (const [f, d] of PLAY[r.act]) if ((u -= d) < 0) return f;
      r.act = "";
      r.t0 = t;
      r.due = t + 2 + random() * 6;
    }
    const f = floor(max(0, t - (r.act ? t : r.t0)) / 0.15) % 10;
    if (!r.act && t > r.due) {
      const q = random(),
        next = q < 0.5 ? "blink" : q < 0.8 ? "look" : "wave";
      if (f === (next === "blink" ? 4 : 0)) {
        r.act = next;
        r.t0 = t;
      }
    }
    return f;
  };
  const passenger = (c, r, x, y, t, sill) => {
    let a = ART.an[r.kind],
      s = frames(r, !glide || c !== g);
    if (s && s.ok) seen.set(r, [s, a]);
    else {
      // the figure of the picker stands in until its moving pictures are there
      const f = ART.full[r.kind],
        p = pics[r.kind + "-full"];
      if (p?.ok) {
        const h = f.oy - 10;
        return c.drawImage(
          p,
          r.wear * f.w,
          a.coats.indexOf(r.coat) * f.h,
          f.w,
          h,
          snap(x - f.ox),
          snap(y - sill + 1 - h),
          f.w,
          h,
        );
      }
      if (!seen.has(r)) return;
      [s, a] = seen.get(r);
      if (!s.ok) return;
    }
    c.drawImage(
      s,
      moment(r, t) * a.w,
      0,
      a.w,
      a.h,
      snap(x - a.ox),
      snap(y - sill + 1 - a.cut),
      a.w,
      a.h,
    );
  };
  const wheels = (c, x, y, at) => {
    const f = ((floor((dist / 8.587) * 8) % 8) + 8) % 8;
    for (const q of at) bit(c, "w" + f, x + q, y);
  };
  const carriage = (c, r, x, y, t) => {
    bit(c, r.car + "-b", x, y);
    if (INSIDE[r.car] === 1) passenger(c, r, x, y, t, SILL[r.car]);
    bit(c, r.car + "-f", x, y);
    if (INSIDE[r.car] !== 1) passenger(c, r, x, y, t, SILL[r.car]);
    if (INSIDE[r.car] === 2) bit(c, r.car + "-f", x, y, 60); // in front of the arch, behind the flowers of the box
    c.drawImage(
      plate(r),
      snap(x - 35),
      snap(y - 32.4),
      plate(r).width / k,
      plate(r).height / k,
    );
    wheels(c, x, y + 5, [-45, -27, 27, 45]);
  };
  // Monet drives and Praew has the first carriage. Their heads may turn to any place at any time: the
  // eyes go first, the head follows and the hair comes last. A wave and a cheer are short films.
  const GIRLS = ART.girls,
    PETS = [0, 1].map((n) => ({
      n,
      act: "",
      t0: 0,
      t: 0,
      yaw: 0,
      vy: 0,
      hair: 0,
      vh: 0,
      goal: 0,
      turn: 0,
      last: n ? 1 : -1,
      place: 0,
      due: 1.5 + n * 1.7 + random() * 2,
      wink: 1 + n + random() * 2,
      shut: -1,
    }));
  // which drawing of the girl, which piece over her eyes (0 none, then half shut, shut, left, right)
  const moveGirl = (r, t) => {
    const { step, side, lags, film } = GIRLS,
      [up, loop, down, fps] = film,
      rows = side * 2 + 1,
      still0 = lags * rows + side;
    if (still) return [still0, 0, 0];
    const on = r.act && t >= r.t0;
    if (r.act && r.act !== "wave" && r.act !== "cheer") r.act = "";
    if (on && !r.film && abs(r.yaw) < 3 && abs(r.hair) < 5) r.film = t;
    if (r.film) {
      const i = floor((t - r.film) * fps),
        end = up + loop * 3;
      if (on && i < end + down) {
        r.t = t;
        return [
          (lags * 2 + 1) * rows +
            (r.act === "cheer" ? up + loop + down : 0) +
            (i < up ? i : i < end ? up + ((i - up) % loop) : i - loop * 2),
          0,
          0,
        ];
      }
      r.film = 0;
      if (on) r.act = "";
      r.yaw = r.vy = r.hair = r.vh = r.goal = r.place = 0;
      r.due = t + 1.5 + random() * 2.5;
      r.wink = t + 1 + random() * 2;
    }
    if (!r.act && t > r.due) {
      const ahead = abs(r.goal) < 8;
      if (ahead && random() < 0.12) act(r, "wave");
      else {
        r.last = random() < 0.8 ? -r.last : r.last;
        r.goal = ahead ? r.last * (12 + random() * 11) : random() * 6 - 3;
        r.turn = t;
        // people blink as they turn
        if (abs(r.goal - r.yaw) > 11) r.wink = t + 0.08;
        r.due = t + (ahead ? 1.7 + random() * 2 : 2.6 + random() * 3);
      }
    }
    if (on) r.goal = 0;
    if (t > r.wink) {
      r.shut = t;
      r.wink = t + (random() < 0.15 ? 0.34 : 2.4 + random() * 3);
    }
    const goal = r.goal + (on ? 0 : sin(t * 0.6 + r.n * 2) * 1.6);
    let gap = min(0.25, max(0, t - r.t));
    r.t = t;
    while (gap > 1e-4) {
      const d = min(gap, 1 / 120),
        w = on ? 13 : 5.4;
      gap -= d;
      if (on || t - r.turn > 0.12) {
        r.vy += (w * w * (goal - r.yaw) - 2 * w * r.vy) * d;
        r.yaw += r.vy * d;
      }
      // a little slower, and it swings past once
      r.vh += (64 * (r.yaw - r.hair) - 7.4 * r.vh) * d;
      r.hair += r.vh * d;
    }
    if (abs(r.yaw / step - r.place) > 0.6)
      r.place = max(-side, min(side, round(r.yaw / step)));
    const lag = max(
        -lags,
        min(
          lags,
          round((r.hair - r.yaw) / 3.4 + sin(t * 1.5 + r.n * 2.4) * 0.72),
        ),
      ),
      b = t - r.shut,
      far = r.goal - r.yaw;
    return [
      (lag + lags) * rows + r.place + side,
      b < 0.05 || (b > 0.15 && b < 0.21)
        ? 1
        : b < 0.15
          ? 2
          : !on && abs(far) > 6
            ? far < 0
              ? 3
              : 4
            : 0,
      sin(t * 2 + r.n * 1.4) > 0.2 ? 1 : 0,
    ];
  };
  const girl = (c, r, x, y, t, sill) => {
    const s = pic("girls-1"),
      G = GIRLS;
    if (!s.ok) return;
    const [f, eyes, breath] = moveGirl(r, t),
      n = r.n * G.n + f,
      u = (n % G.c) * G.w,
      v = floor(n / G.c) * G.h,
      X = snap(x - G.ox),
      Y = snap(y - sill - G.cut),
      // she breathes above her hands, which stay on the sill
      low = G.cut - 9;
    c.drawImage(s, u, v, G.w, low, X, Y - breath, G.w, low);
    c.drawImage(
      s,
      u,
      v + low - breath,
      G.w,
      G.h - low + breath,
      X,
      Y + low - breath,
      G.w,
      G.h - low + breath,
    );
    if (!eyes) return;
    const [bw, bh, bc, bx, by] = G.bit,
      turns = (G.side * 2 + 1) * (G.lags * 2 + 1),
      q = ((r.n * turns + f) * 4 + eyes - 1) * 4,
      i = parseInt(G.bits.slice(q, q + 2), 36);
    c.drawImage(
      s,
      (i % bc) * bw,
      G.low + floor(i / bc) * bh,
      bw,
      bh,
      X + bx + parseInt(G.bits[q + 2], 36),
      Y - breath + by + parseInt(G.bits[q + 3], 36),
      bw,
      bh,
    );
  };
  const engine = (c, x, y, t) => {
    bit(c, "engine-b", x, y);
    bit(c, "engine-f", x, y);
    girl(c, PETS[0], x + 47, y, t, 45);
    wheels(c, x, y + 5, [-70, -50, 44, 64]);
    const f = ((floor((dist / 9.676) * 6) % 6) + 6) % 6;
    for (const q of [-22, 12]) bit(c, "W" + f, x + q, y + 5);
    // the rods follow the wheels
    const a = -dist / 15.4,
      px = cos(a) * 7.6,
      py = sin(a) * 7.6,
      wy = y - 10.4;
    const bar = (x0, x1, yy, h, l, d) => {
      c.fillStyle = "#1d1a33";
      c.fillRect(snap(x0 - 1), snap(yy - h / 2 - 1), snap(x1 - x0 + 2), h + 2);
      c.fillStyle = d;
      c.fillRect(snap(x0), snap(yy - h / 2), snap(x1 - x0), h);
      c.fillStyle = l;
      c.fillRect(snap(x0), snap(yy - h / 2), snap(x1 - x0), h / 2);
    };
    bar(x - 56, x - 40 + px * 0.9, y - 13, 2, "#f4f6ff", "#a9a7cc");
    bar(x - 24 + px, x + 14 + px, wy + py, 3, "#eceafc", "#9a98c2");
    for (const q of [-22, 12])
      bar(x + q + px - 2, x + q + px + 2, wy + py, 4, "#fff4cd", "#d79f3a");
  };
  const tender = (c, x, y, t) => {
    bit(c, "tender-b", x, y);
    bit(c, "tender-f", x, y);
    girl(c, PETS[1], x, y, t, 44);
    wheels(c, x, y + 5, [-45, -27, 27, 45]);
  };
  const jolt = (i) =>
    still || speed < 4 ? 0 : max(0, sin(clock * 6.2 - i * 0.9)) * 0.7;
  const station = (y) => {
    const s = pic("cake"),
      f = pic("platform"),
      [cw, ch, cx, cy] = ART.station.cake,
      [pw, ph, px, py] = ART.station.plat,
      x = CAKE - remain - cam,
      up = top();
    if (!s.ok || !f.ok) return;
    const seen = min(ch, cy + up - 16);
    g.drawImage(s, 0, 0, cw, seen, snap(x - cx), snap(y - up - cy), cw, seen);
    for (const [i, u, v] of toppings())
      bit(g, "top-" + CARS[cars[i].car][1], x + u, y - up + v);
    g.drawImage(f, snap(x - px), snap(y - 12 - py), pw, ph);
    for (const f of FLAMES) {
      if (f.out) continue;
      const lean = wind && wind.t < 2 ? min(3, wind.t * 9) : 0;
      bit(
        g,
        (f.big ? "fb" : "fl") + (still ? 0 : (floor(clock * 9) + f.i * 3) % 4),
        x + f.x + lean,
        y - up + f.y + 1,
      );
    }
    if (wind && wind.t < 1.5)
      for (let i = 0; i < 7; i++) {
        // the breath
        const u = ((wind.t * 1.5 + i * 0.21) % 1.4) / 1.4,
          v = -262 + (i % 4) * 9;
        g.globalAlpha = sin(u * PI) * 0.9;
        g.fillStyle = "#ffffff";
        g.fillRect(snap(x - 120 + u * 210), snap(y - up + v), 18, 1);
        g.fillRect(snap(x - 108 + u * 210), snap(y - up + v + 1), 12, 1);
        g.globalAlpha = 1;
      }
  };
  const draw = () => {
    const w = wide(),
      y = snap(ty),
      base = y - 5,
      c = g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, view.width, view.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    g.imageSmoothingEnabled = false;
    if (!train.ok) return;
    for (const [n, h, f, x0] of sky) {
      const span = w + 420,
        u = (((x0 + clock * 3 * (1 + f * 6) - cam * f) % span) + span) % span;
      bit(g, "cloud" + n, u - 200, 60 + ((h + 20) / 200) * max(120, ty - 250));
    }
    bit(
      g,
      "air0",
      ((((w * 0.16 + clock * 2.2 - cam * 0.05) % (w + 120)) + w + 120) %
        (w + 120)) -
        50,
      max(200, ty - (home() ? 340 : 266)) + sin(clock * 0.6) * 4,
    );
    bit(
      g,
      "air1",
      ((((w * 0.86 + clock * 1.7 - cam * 0.04) % (w + 120)) + w + 120) %
        (w + 120)) -
        50,
      max(216, ty - (home() ? 306 : 246)) + sin(clock * 0.5 + 2) * 4,
    );
    strip("far_", 0.06, y - 300);
    strip("mid_", 0.25, y - 214);
    strip("near_", 1, y - 216);
    strip("ground_", 1, y - 20);
    if (home()) station(y);
    const list = everyone(),
      a = max(0, floor((cam - FIRST - 90) / GAP)),
      b = min(list.length - 1, Math.ceil((cam + w - FIRST + 90) / GAP));
    if (!draft && !mine && !shut && b >= list.length - 1) {
      const x = spot(list.length) - cam;
      if (x < w + 90) {
        c.globalAlpha = 0.42;
        bit(c, "garden-b", x, base);
        bit(c, "garden-f", x, base);
        wheels(c, x, base + 5, [-45, -27, 27, 45]);
        c.globalAlpha = 1;
        c.fillStyle = "#cf2f68";
        c.fillRect(snap(x - 15), snap(base - 84), 30, 30);
        c.fillStyle = "#fff";
        c.fillRect(snap(x - 9), snap(base - 71), 18, 4);
        c.fillRect(snap(x - 2), snap(base - 78), 4, 18);
      }
    }
    const goal = glide ? glide.b : cam,
      near = vw / z + GAP;
    for (let i = max(0, a - 3); i <= min(list.length - 1, b + 3); i++)
      if (abs(spot(i) - goal - near / 2) < near) frames(list[i]);
    for (let i = b; i >= a; i--)
      carriage(
        c,
        list[i],
        spot(i) + list[i].off - cam,
        base - jolt(i + 2),
        clock,
      );
    if (cam < 148 + 90) tender(c, 148 - cam, base - jolt(1), clock);
    if (cam < 100) engine(c, -cam, base - jolt(0), clock);
    for (const p of puffs) {
      g.globalAlpha = min(1, (p.l - p.t) * 1.1) * 0.95;
      bit(
        g,
        "puff" +
          (p.small
            ? min(1, floor((p.t / p.l) * 2))
            : min(3, floor((p.t / p.l) * 3.4 + 0.4))),
        p.x - cam,
        base + p.y,
      );
      g.globalAlpha = 1;
    }
    for (const p of rise)
      bit(g, "bal" + p.c, p.x + sin(p.t * 1.4 + p.s) * 9 - cam, y + p.y);
    for (const p of loves) {
      const u = snap(p.x + sin(p.t * 3 + p.s) * 4 - cam),
        v = snap(base + p.y);
      g.globalAlpha = min(1, (p.l - p.t) * 2.4);
      HEART.forEach((row, j) => {
        for (let i = 0; i < 9; i++)
          if (row[i] !== ".") {
            g.fillStyle =
              row[i] === "#" ? "#8f1b46" : row[i] === "w" ? "#ffe6ee" : p.c;
            g.fillRect(u - 4 + i, v - 4 + j, 1, 1);
          }
      });
      g.globalAlpha = 1;
    }
    for (const p of bits) {
      g.globalAlpha = min(1, (p.l - p.t) * 2);
      g.fillStyle = p.c;
      g.fillRect(
        snap(p.x - cam),
        snap(y + p.y),
        3,
        abs(sin(p.t * 9 + p.u)) * 2.4 + 1,
      );
      g.globalAlpha = 1;
    }
    for (const f of flies) {
      const u =
          ((((f.x + sin(clock * 0.7 + f.p) * 30 - (cam - dist)) % (w + 60)) +
            w +
            60) %
            (w + 60)) -
          30,
        v = y + 52 + sin(clock * 1.3 + f.p * 2) * 18 + (f.p % 3) * 16,
        o = sin(clock * 11 + f.p) > 0;
      g.fillStyle = f.c;
      if (o) {
        g.fillRect(snap(u - 3), snap(v - 2), 3, 3);
        g.fillRect(snap(u + 1), snap(v - 2), 3, 3);
        g.fillRect(snap(u - 2), snap(v + 1), 2, 2);
        g.fillRect(snap(u + 1), snap(v + 1), 2, 2);
      } else {
        g.fillRect(snap(u - 1), snap(v - 3), 1, 4);
        g.fillRect(snap(u + 1), snap(v - 3), 1, 4);
      }
      g.fillStyle = "#4a3054";
      g.fillRect(snap(u), snap(v - 2), 1, 4);
    }
    for (const p of petals) {
      const u =
          ((((p.x * (w + 40) +
            clock * 16 * p.s +
            sin(clock + p.p) * 12 -
            cam * 0.3) %
            (w + 40)) +
            w +
            40) %
            (w + 40)) -
          20,
        v = (p.y * tall() + clock * 22 * p.s) % tall();
      g.fillStyle = DAYS[day].drift[sin(clock * 3 + p.p) > 0 ? 0 : 1];
      g.fillRect(snap(u), snap(v), 3, 2);
      g.fillRect(snap(u + 1), snap(v - 1), 2, 1);
    }
    if (mine || draft) {
      const r = draft || mine,
        i = draft && draft.old ? cars.indexOf(mine) : list.indexOf(r);
      if (i >= 0 && mode === "ride") {
        const x = spot(i) + r.off - cam,
          h = y - 178 + sin(clock * 4) * 3;
        g.fillStyle = "#5b2b25";
        g.fillRect(snap(x - 27), snap(h - 17), 54, 20);
        g.fillStyle = "#cf2f68";
        g.fillRect(snap(x - 25), snap(h - 15), 50, 16);
        g.fillStyle = "#5b2b25";
        for (let j = 0; j < 4; j++)
          g.fillRect(snap(x - 4 + j), snap(h + 3 + j), 8 - j * 2, 1);
        g.drawImage(tag(), snap(x - 27), snap(h - 17), 54, 20);
      }
    }
  };
  let tagc = null,
    tagk = 0;
  const tag = () => {
    if (tagc && tagk === k) return tagc;
    tagc = document.createElement("canvas");
    tagk = k;
    tagc.width = round(54 * k);
    tagc.height = round(20 * k);
    const t = tagc.getContext("2d");
    t.scale(k, k);
    t.fillStyle = "#fff";
    t.textAlign = "center";
    t.textBaseline = "middle";
    t.font = "500 11.5px Mitr, sans-serif";
    t.fillText("ตู้ของฉัน", 27, 10.4);
    return tagc;
  };

  // ---------- time ----------
  let glide = null,
    vel = 0,
    drag = null,
    steam = 0,
    arrival = null;
  const first = () => (home() ? CAKE - wide() / 2 : -126);
  const ends = () => {
    const n = everyone().length + (!draft && !mine && !shut ? 1 : 0);
    return [first(), max(first(), spot(n - 1) + 84 - wide())];
  };
  const centre = (i) => spot(i) - wide() / 2;
  const goTo = (x, quick) => {
    vel = 0;
    if (still) {
      cam = x;
      return;
    }
    if (abs(x - cam) > 2400) cam = x - Math.sign(x - cam) * 2400;
    glide = {
      a: cam,
      b: x,
      t: 0,
      l: quick ? 0.45 : min(1.5, 0.5 + abs(x - cam) / 2200),
    };
    everyone().forEach((r, i) => {
      if (spot(i) > x - 60 && spot(i) < x + vw / z + 60) frames(r);
    });
  };
  const step = (dt) => {
    clock += dt;
    if (arrival) {
      arrival.t += dt;
      const p = min(1, arrival.t / arrival.l),
        was = remain;
      remain = arrival.r * (1 - p) ** 2.1;
      dist += was - remain;
      speed = (was - remain) / max(dt, 0.001);
      if (p >= 1) {
        arrival = null;
        remain = 0;
        speed = 0;
        burst(-120, -60, 36, PARTY, 100);
        for (const r of [...PETS, ...cars]) act(r, "wave", random() * 0.8);
        if (eager) {
          eager = false;
          blow();
        }
      }
    } else if (!home()) {
      dist += speed * dt;
    }
    if (glide) {
      glide.t += dt;
      const p = min(1, glide.t / glide.l),
        e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      cam = glide.a + (glide.b - glide.a) * e;
      if (p >= 1) glide = null;
    } else if (!drag) {
      const [lo, hi] = ends();
      cam += vel * dt;
      vel *= Math.exp(-dt * 3.4);
      if (mode === "ride") {
        if (cam < lo) {
          cam += (lo - cam) * min(1, dt * 10);
          vel = 0;
        }
        if (cam > hi) {
          cam += (hi - cam) * min(1, dt * 10);
          vel = 0;
        }
      }
    }
    ty += (wantTy() - ty) * min(1, dt * (still ? 99 : 7));
    for (const r of everyone())
      if (r.off || r.v) {
        // rolls in from the end, and couples with a small bump
        r.v += (-r.off * 26 - r.v * 6.4) * dt;
        r.off += r.v * dt;
        if (abs(r.off) < 0.05 && abs(r.v) < 0.5) r.off = r.v = 0;
      }
    if (wind) candles(dt);
    steam += dt * (speed > 4 ? 1 : 0.22);
    if (steam > 0.34 && !still) {
      steam = 0;
      puffs.push({
        x: -66 + (random() - 0.5) * 4,
        y: -97,
        t: 0,
        l: speed > 4 ? 2.5 + random() * 0.8 : 1.3,
        s: random() * 6,
      });
    }
    for (const p of puffs) {
      p.t += dt;
      p.x += (speed * 0.75 + sin(p.t * 2.6 + p.s) * 9) * dt;
      p.y -= (25 - p.t * 5) * dt;
    }
    for (const p of rise) {
      p.t += dt;
      p.y -= p.v * dt;
    }
    for (const p of loves) {
      p.t += dt;
      p.y -= 34 * dt;
    }
    for (const r of [...PETS, ...everyone()])
      if (r.love && clock > r.love) {
        r.love = 0;
        const x =
          r === PETS[0]
            ? 47
            : r === PETS[1]
              ? 148
              : spot(everyone().indexOf(r)) + r.off;
        for (let i = 0; i < 4; i++)
          loves.push({
            x: x + (i - 1.5) * 15,
            y:
              (r === PETS[0] ? -122 : r === PETS[1] ? -132 : -92) - (i % 2) * 9,
            t: -i * 0.09,
            l: 1.3 + random() * 0.5,
            s: i * 2,
            c: ["#ff6f9f", "#ff94b6", "#ff6f9f", "#ffb35c"][i],
          });
      }
    for (const p of bits) {
      p.t += dt;
      p.x += p.u * dt;
      p.y += p.v * dt;
      p.v += 190 * dt;
      if (p.v > 74) p.v = 74;
      p.u *= 0.985;
    }
    for (const l of [puffs, bits, loves, rise])
      for (let i = l.length; i--;) if (l[i].t >= l[i].l) l.splice(i, 1);
  };
  let last = 0;
  const loop = (t) => {
    const dt = min(0.05, (t - last) / 1000 || 0);
    last = t;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  };

  // ---------- touching the train ----------
  const unhint = () => $("hint").classList.add("off");
  view.addEventListener("pointerdown", (e) => {
    view.setPointerCapture(e.pointerId);
    glide = null;
    vel = 0;
    drag = {
      x: e.clientX,
      y: e.clientY,
      cam,
      t: performance.now(),
      lx: e.clientX,
      lt: performance.now(),
      far: 0,
    };
  });
  view.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const n = performance.now(),
      d = e.clientX - drag.x;
    drag.far = max(drag.far, abs(d), abs(e.clientY - drag.y));
    if (mode === "make") return;
    const [lo, hi] = ends();
    let c = drag.cam - d / z;
    if (c < lo) c = lo + (c - lo) * 0.35;
    if (c > hi) c = hi + (c - hi) * 0.35;
    cam = c;
    if (n - drag.lt > 8) {
      vel =
        vel * 0.5 + (-(e.clientX - drag.lx) / z / (n - drag.lt)) * 1000 * 0.5;
      drag.lx = e.clientX;
      drag.lt = n;
    }
    if (drag.far > 30) unhint();
  });
  const up = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (performance.now() - d.lt > 90) vel = 0;
    if (e.type === "pointercancel" || d.far > 9) {
      if (mode === "read") settle();
      return;
    }
    vel = 0;
    const x = cam + e.clientX / z,
      y = e.clientY / z - ty;
    if (mode === "make") return;
    if (
      home() &&
      mode === "ride" &&
      y < max(-120, -84 - top()) &&
      y > -360 &&
      abs(x - CAKE) < 156
    ) {
      // a topping opens its wish, the rest of the cake blows out the candles
      const near = toppings()
        .map(([i, u, v]) => [Math.hypot(x - CAKE - u, y + top() - v + 7), i])
        .sort((a, b) => a[0] - b[0])[0];
      if (!near || near[0] >= 13) return blow();
      unhint();
      homeward = true;
      return read(near[1]);
    }
    if (y < -172 || y > 14) {
      if (mode === "read") close();
      return;
    }
    if (x > 84 && x < 210) return act(PETS[1], "cheer");
    if (x < 84 && x > -100) {
      act(PETS[0], "cheer");
      if (!still)
        for (let i = 0; i < 7; i++)
          puffs.push({
            x: -66 + (random() - 0.5) * 12,
            y: -97 - i * 5,
            t: 0,
            l: 2 + random(),
            s: i,
          });
      return;
    }
    const i = round((x - FIRST) / GAP);
    if (i === cars.length && !mine && !shut) return make();
    if (i >= 0 && i < cars.length) {
      unhint();
      read(i);
    }
  };
  view.addEventListener("pointerup", up);
  view.addEventListener("pointercancel", up);
  view.addEventListener(
    "wheel",
    (e) => {
      if (mode === "make") return;
      e.preventDefault();
      glide = null;
      const [lo, hi] = ends();
      cam = max(
        lo,
        min(
          hi,
          cam + (abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY) / z,
        ),
      );
      unhint();
    },
    { passive: false },
  );
  view.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    if (mode === "read") turn(d);
    else {
      const [lo, hi] = ends();
      goTo(max(lo, min(hi, cam + d * GAP)), true);
    }
  });
  const settle = () => {
    const i = max(
      0,
      min(cars.length - 1, round((cam + wide() / 2 - FIRST) / GAP)),
    );
    i === now ? goTo(centre(i), true) : read(i);
  };

  // ---------- small pictures ----------
  const small = (c, w, h) => {
    const d = min(3, devicePixelRatio || 1);
    c.width = round(w * d);
    c.height = round(h * d);
    c.style.width = w + "px";
    c.style.height = h + "px";
    const t = c.getContext("2d");
    t.setTransform(d, 0, 0, d, 0, 0);
    t.imageSmoothingEnabled = false;
    return t;
  };
  const fit = (c, w, h, aw, ah, paint) => {
    // paint(t) draws in an area of aw x ah dots
    const d = min(3, devicePixelRatio || 1),
      e = document.createElement("canvas"),
      m = 3;
    e.width = aw * m;
    e.height = ah * m;
    const q = e.getContext("2d");
    q.imageSmoothingEnabled = false;
    q.scale(m, m);
    const was = k;
    k = m;
    paint(q);
    k = was;
    const t = small(c, w, h),
      s = min(w / aw, h / ah);
    t.imageSmoothingEnabled = true;
    t.imageSmoothingQuality = "high";
    t.drawImage(e, (w - aw * s) / 2, h - ah * s, aw * s, ah * s);
  };
  const whole = async (c, r, w, h, head) => {
    const t = small(c, w, h),
      a = ART.full[r.kind],
      s = await pic(r.kind + "-full").ready,
      sx = r.wear * a.w,
      sy = ART.an[r.kind].coats.indexOf(r.coat) * a.h,
      top = a.top[r.wear];
    let y0 = a.oy + 2 - h;
    if (head) y0 = min(a.oy - 10 - h, top - 1);
    if (!head && (a.w > w + 3 || top < y0))
      return fit(c, w, h, a.w, a.oy + 3 - top, (q) =>
        q.drawImage(
          s,
          sx,
          sy + top - 1,
          a.w,
          a.oy + 3 - top,
          0,
          0,
          a.w,
          a.oy + 3 - top,
        ),
      );
    const cut = max(0, y0),
      n = min(h, a.h - cut);
    t.clearRect(0, 0, w, h);
    t.drawImage(
      s,
      sx,
      sy + cut,
      a.w,
      n,
      round(w / 2 - a.ox - 0.5),
      cut - y0,
      a.w,
      n,
    );
  };
  const face = (c, r, w, h) => whole(c, r, w, h, true);
  const cart = async (c, r, w, h) => {
    // the topping in front, its carriage behind it
    await train.ready;
    fit(c, w - 30, h, 150, 160, (t) => {
      bit(t, r.car + "-b", 75, 152);
      bit(t, r.car + "-f", 75, 152);
      for (const q of [-45, -27, 27, 45]) bit(t, "w0", 75 + q, 157);
    });
    const d = min(3, devicePixelRatio || 1),
      e = document.createElement("canvas"),
      q = A["top-" + CARS[r.car][1] + "L"];
    e.width = c.width;
    e.height = c.height;
    e.getContext("2d").drawImage(c, 0, 0);
    const t = small(c, w, h);
    t.drawImage(e, 0, 0, w - 30, h);
    t.drawImage(
      train,
      q[0],
      q[1],
      q[2],
      q[3],
      w - q[2] - 5,
      h - q[3] - 3,
      q[2],
      q[3],
    );
  };

  // ---------- reading ----------
  const open = (id) => {
    for (const s of document.querySelectorAll(".sheet")) s.hidden = s.id !== id;
  };
  const setMode = (m) => {
    mode = m;
    document.body.classList.toggle("ride", m === "ride");
  };
  let now = -1;
  const read = (i) => {
    now = i;
    const r = cars[i];
    setMode("read");
    open("letter");
    $("name").textContent = r.name;
    $("seat").textContent = animal(r.kind, r.coat);
    $("wish").textContent = r.wish;
    $("wish").scrollTop = 0;
    $("place").textContent = i + 1 + " / " + cars.length;
    $("place").hidden = r === mine;
    $("edit").hidden = r !== mine || shut;
    $("prev").disabled = i === 0;
    $("next").disabled = i === cars.length - 1;
    face($("face"), r, 56, 56);
    goTo(centre(i));
    act(r, "cheer", 0.15);
  };
  const turn = (d) => {
    const i = now + d;
    if (i >= 0 && i < cars.length) read(i);
  };
  let homeward = false; // a wish that was opened on the cake leads back to the cake
  const close = () => {
    open("");
    setMode("ride");
    if (homeward) {
      homeward = false;
      if (home()) goTo(first());
    }
  };
  $("prev").onclick = () => turn(-1);
  $("next").onclick = () => turn(1);
  for (const b of document.querySelectorAll("[data-close]")) b.onclick = close;

  // ---------- my carriage ----------
  let tab = 0;
  const tabs = [...$("tabs").children],
    panes = [...document.querySelectorAll("[data-pane]")];
  const cells = (items, sel, onpick, paint) =>
    items.map(([id, label, words, aria]) => {
      const b = document.createElement("button"),
        c = document.createElement("canvas");
      b.className = "pick";
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", id === sel);
      b.setAttribute("aria-label", aria || label);
      b.append(c);
      if (words) {
        const s = document.createElement("span");
        s.textContent = label;
        b.append(s);
      }
      b.onclick = () => onpick(id);
      paint(c, id);
      return b;
    });
  const radio = (box, ...a) => box.replaceChildren(...cells(...a));
  const pop = () => {
    const i = draft.old ? cars.indexOf(mine) : cars.length;
    burst(spot(i), -90, 12, PARTY, 30);
  };
  const choices = (jump) => {
    const d = draft,
      room = min(460, vw) - 32,
      w5 = floor((room - 32) / 5),
      w3 = floor((room - 16) / 3);
    if (tab === 0) {
      // three rows of animals and one of colours fill the pane
      const box = $("kinds"),
        at = box.scrollTop,
        coats = ART.an[d.kind].coats,
        h5 = max(44, min(58, floor(($("who").clientHeight - 151) / 3)));
      radio(
        box,
        Object.keys(ANIMALS).map((i) => [i, ANIMALS[i][0], 1]),
        d.kind,
        (i) => {
          if (i !== d.kind) {
            d.kind = i;
            d.coat = ART.an[i].coats[0];
          }
          changed();
        },
        (c, i) =>
          face(
            c,
            {
              kind: i,
              coat: i === d.kind ? d.coat : ART.an[i].coats[0],
              wear: 0,
            },
            w5,
            h5,
          ),
      );
      box.scrollTop = at;
      const w = max(40, min(w5, floor((room + 5) / coats.length) - 5));
      radio(
        $("coats"),
        coats.map((i) => [i, animal(d.kind, i)]),
        d.coat,
        (i) => {
          d.coat = i;
          changed();
        },
        (c, i) => face(c, { kind: d.kind, coat: i, wear: 0 }, w, 48),
      );
      if (jump) {
        box
          .querySelector("[aria-checked=true]")
          .scrollIntoView({ block: "nearest" });
        $("coats")
          .querySelector("[aria-checked=true]")
          .scrollIntoView({ block: "nearest", inline: "center" });
      }
    } else if (tab === 1)
      radio(
        $("wears"),
        WEARS.map((n, i) => [i, n, 1]),
        d.wear,
        (i) => {
          d.wear = i;
          changed();
        },
        (c, i) => whole(c, { kind: d.kind, coat: d.coat, wear: i }, w5, 82),
      );
    else if (tab === 2)
      radio(
        $("cars"),
        Object.entries(CARS).map(([i, [n]]) => [i, n, 1]),
        d.car,
        (i) => {
          d.car = i;
          changed();
        },
        (c, i) => cart(c, { car: i }, w3, 74),
      );
    for (const [i, b] of tabs.entries())
      b.setAttribute("aria-selected", i === tab);
    for (const [i, p] of panes.entries()) p.hidden = i !== tab;
    $("back").textContent = tab ? "ย้อนกลับ" : "ยกเลิก";
    $("on").textContent = tab < 3 ? "ต่อไป" : draft.old ? "บันทึก" : "ต่อขบวน";
    left();
  };
  const changed = () => {
    if (draft.old) Object.assign(mine, look(draft));
    choices();
    pop();
    act(draft.old ? mine : draft, "wave", 0.1);
  };
  const look = ({ kind, coat, wear, car, name }) => ({
    kind,
    coat,
    wear,
    car,
    name,
  });
  const left = () => {
    $("left").textContent = $("mywish").value.length + " / " + WISH;
  };
  const NEW = ["", "alpaca-milk", "none", "classic", ""];
  const make = () => {
    if ($("join").disabled) return;
    unhint();
    trouble("");
    if (!draft) draft = mine ? { ...mine, old: { ...mine } } : rider(NEW, true);
    $("myname").value = draft.name;
    $("mywish").value = draft.wish;
    $("mywish").maxLength = WISH;
    tab = 0;
    setMode("make");
    open("make");
    choices(true);
    for (const k in ANIMALS) pic(k + "-full");
    goTo(centre(draft.old ? cars.indexOf(mine) : cars.length));
  };
  tabs.forEach(
    (b, i) =>
      (b.onclick = () => {
        tab = i;
        choices(true);
      }),
  );
  $("myname").oninput = (e) => {
    draft.name = e.target.value.trim();
    if (draft.old) mine.name = draft.name;
  };
  $("mywish").oninput = (e) => {
    draft.wish = e.target.value;
    left();
  };
  $("back").onclick = () => {
    if (tab) {
      tab--;
      return choices(true);
    }
    if (draft.old) Object.assign(mine, draft.old);
    draft = null;
    trouble("");
    close();
  };
  $("on").onclick = async () => {
    if (tab < 3) {
      tab++;
      return choices(true);
    }
    for (const f of ["myname", "mywish"])
      if (!$(f).value.trim()) return $(f).focus();
    if ($("on").disabled) return;
    $("on").disabled = $("back").disabled = true;
    $("on").textContent = "กำลังส่ง…";
    trouble("");
    const problem = await send(draft);
    $("on").disabled = $("back").disabled = false;
    choices();
    if (problem) return trouble(problem);
    if (draft.old) {
      Object.assign(mine, look(draft), { wish: draft.wish });
      draft = null;
      const i = cars.indexOf(mine);
      counts();
      return read(i);
    }
    mine = draft;
    draft = null;
    cars.push(mine);
    mine.off = still ? 0 : 190;
    mine.v = -40;
    counts();
    open("");
    setMode("ride");
    goTo(centre(cars.length - 1) - 40, true);
    act(mine, "cheer", 0.7);
    setTimeout(
      () => burst(spot(cars.length - 1) - 66, -40, 46, PARTY, 80),
      still ? 0 : 420,
    );
    setTimeout(ticket, still ? 0 : 1900);
  };
  const ticket = () => {
    $("tname").textContent = mine.name;
    $("tseat").textContent = cars.indexOf(mine) + 1;
    $("ttop").textContent = CARS[mine.car][0];
    $("ticket").hidden = false;
    const c = $("stub"),
      b = c.getBoundingClientRect(),
      d = min(3, devicePixelRatio || 1);
    c.width = round(b.width * d);
    c.height = round(b.height * d);
    const t = c.getContext("2d"),
      was = k;
    t.imageSmoothingEnabled = false;
    t.setTransform(d, 0, 0, d, 0, 0);
    k = d;
    const gr = pic("ground_" + day);
    if (gr.ok) t.drawImage(gr, 300, 0, 320, 60, 0, b.height - 42, 320, 60);
    const mi = pic("mid_" + day);
    if (mi.ok) {
      t.globalCompositeOperation = "destination-over";
      t.drawImage(mi, 360, 40, 320, 180, 0, b.height - 42 - 166, 320, 180);
      t.globalCompositeOperation = "source-over";
    }
    plates.clear();
    carriage(t, { ...mine, pose: 22 }, round(b.width / 2), b.height - 27, 0);
    k = was;
    plates.clear();
    $("ride").focus({ preventScroll: true });
  };
  $("ride").onclick = () => {
    $("ticket").hidden = true;
    read(cars.indexOf(mine));
  };
  $("edit").onclick = make;

  // ---------- everybody ----------
  // a face is painted when it comes into sight, as the list can be long
  const faces = new WeakMap(),
    shown = new IntersectionObserver(
      (all) => {
        for (const { target, isIntersecting } of all)
          if (isIntersecting) {
            shown.unobserve(target);
            face(target, faces.get(target), 52, 52);
          }
      },
      { root: $("rows"), rootMargin: "300px" },
    );
  const rows = () => {
    shown.disconnect();
    const q = $("find").value.trim().toLowerCase(),
      hit = cars
        .map((r, i) => [r, i])
        .filter(([r]) => r.name.toLowerCase().includes(q));
    $("rows").replaceChildren(
      ...hit.map(([r, i]) => {
        const b = document.createElement("button"),
          c = document.createElement("canvas"),
          d = document.createElement("div"),
          n = document.createElement("b"),
          w = document.createElement("i"),
          e = document.createElement("em");
        n.textContent = r.name;
        w.textContent = r.wish;
        e.textContent = "ตู้ " + (i + 1);
        d.append(n, w);
        b.append(c, d, e);
        c.style.width = c.style.height = "52px";
        faces.set(c, r);
        shown.observe(c);
        b.onclick = () => read(i);
        return b;
      }),
    );
    if (!hit.length) {
      const p = document.createElement("p");
      p.id = "none";
      p.textContent = cars.length ? "ไม่พบชื่อนี้" : "ยังไม่มีตู้ในขบวน";
      $("rows").append(p);
    }
  };
  $("all").onclick = () => {
    unhint();
    $("find").value = "";
    setMode("list");
    open("list");
    rows();
    $("rows").scrollTop = 0;
  };
  $("find").oninput = rows;

  // ---------- which day it is, and which of the two openings ----------
  const board = () => {
    document.body.classList.toggle("home", home());
    $("title").textContent = home() ? "สุขสันต์วันเกิดแพรว" : "รถไฟอวยพรวันเกิดแพรว";
    $("route").hidden = !early;
    $("sub").hidden = early;
    [...$("route").children].forEach((li, i) => {
      const b = li.firstChild;
      i === day
        ? b.setAttribute("aria-current", "date")
        : b.removeAttribute("aria-current");
    });
    $("hint").firstChild.textContent = home()
      ? "แตะเค้กเพื่อเป่าเทียน"
      : cars.length
        ? "ปัดดูทั้งขบวน แตะตู้เพื่ออ่านคำอวยพร"
        : "มาต่อตู้แรกของขบวนกัน";
    $("hint").classList.remove("off");
  };
  const travel = async (d, quick) => {
    const old = day;
    $("veil").classList.add("on");
    await Promise.all([
      new Promise((ok) => setTimeout(ok, still || quick ? 0 : 360)),
      ...places(d).map((p) => p.ready),
      pic("sky_" + d).ready,
    ]);
    day = d;
    wind = null;
    arrival = null;
    remain = 0;
    eager = false;
    glide = null;
    vel = 0;
    for (const f of FLAMES) f.out = false;
    puffs.length = bits.length = rise.length = loves.length = 0;
    speed = still ? 0 : 54;
    if (home() && !still) {
      remain = early ? 420 : 300;
      arrival = { t: 0, l: early ? 4.6 : 3.6, r: remain };
    }
    if (home() && still) speed = 0;
    size();
    ty = wantTy();
    cam = first();
    board();
    if (old !== d)
      for (const n of ["far_", "mid_", "near_", "ground_", "sky_"])
        delete pics[n + old];
    setTimeout(() => $("veil").classList.remove("on"), 60);
  };
  $("route").replaceChildren(
    ...DAYS.map((d, i) => {
      const li = document.createElement("li"),
        b = document.createElement("button"),
        c = document.createElement("canvas"),
        t = document.createElement("b");
      b.type = "button";
      b.setAttribute("aria-label", d.date + " " + d.name);
      t.textContent = d.date;
      train.ready.then(() => {
        const q = A["stop" + i],
          m = small(c, 40, 38);
        m.drawImage(
          train,
          q[0],
          q[1],
          q[2],
          q[3],
          round(20 - q[2] / 2),
          37 - q[3],
          q[2],
          q[3],
        );
      });
      b.append(c, t);
      li.append(b);
      b.onclick = () => i !== day && travel(i);
      return li;
    }),
  );
  $("hint").onclick = () => (home() ? blow() : unhint());
  const counts = () => {
    $("count").textContent = cars.length || "";
    $("join").textContent = mine ? "ตู้ของฉัน" : "ต่อตู้ของฉัน";
    $("join").hidden = shut && !mine;
  };
  $("join").onclick = () => (mine ? read(cars.indexOf(mine)) : make());
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && ["read", "list"].includes(mode)) close();
  });

  // ---------- the wishes on the site, and which of them is one's own ----------
  const OWN = "praew-19-own";
  const own = () => {
    try {
      return JSON.parse(localStorage.getItem(OWN));
    } catch {
      return null;
    }
  };
  const trouble = (words) => {
    $("problem").textContent = words;
    $("problem").hidden = !words;
  };
  const send = async (d) => {
    const kept = own(),
      wish = {
        id: d.id || (d.id = crypto.randomUUID()),
        key: (d.old && kept?.key) || (d.key ||= crypto.randomUUID()),
        old: !!d.old,
        name: $("myname").value.trim(),
        text: $("mywish").value.trim(),
        look: [d.kind, d.coat, ART.wear[d.wear], d.car].join("-"),
      };
    try {
      const answer = await fetch("/praew19thbirthday/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(wish),
      });
      const said = await answer.json();
      if (!answer.ok) return said.problem || "ส่งไม่สำเร็จ ลองอีกครั้ง";
      d.name = said.name;
      d.wish = said.text;
      try {
        localStorage.setItem(
          OWN,
          JSON.stringify({
            ...wish,
            name: said.name,
            text: said.text,
            at: Date.now(),
          }),
        );
      } catch {}
      return "";
    } catch {
      return "ส่งไม่สำเร็จ เน็ตอาจสะดุด คำอวยพรยังอยู่ กดส่งอีกครั้งได้เลย";
    }
  };
  const fill = (r, { id, name, text, look }) => {
    const [kind, coat, wear, car] = look.split("-");
    return Object.assign(r, {
      id,
      name,
      wish: text,
      kind,
      coat,
      wear: ART.wear.indexOf(wear),
      car,
    });
  };
  let loaded = false,
    opening = true;
  const refresh = async () => {
    let all = null;
    try {
      const answer = await fetch("/praew19thbirthday/wishes", {
        cache: "no-cache",
      });
      if (answer.ok) all = await answer.json();
    } catch {}
    // nothing moves while somebody reads, writes or pulls the train
    if (loaded && (!all || mode !== "ride" || draft || drag || glide)) return;
    const kept = own(),
      posts = (all ? all.posts : []).filter(
        (p) => ANIMALS[p.look.split("-")[0]],
      );
    const at = kept ? posts.findIndex((p) => p.id === kept.id) : -1,
      late = kept && (!all || Date.now() - kept.at < 120000);
    // the list may be a moment older than what was just sent
    if (late && at < 0) posts.push(kept);
    else if (late) posts[at] = kept;
    const before = new Map(cars.map((r) => [r.id, r]));
    cars = posts.map((p) => {
      const r = before.get(p.id) || rider(NEW);
      if (!opening && !before.has(p.id) && !still) {
        r.off = 190;
        r.v = -40;
      }
      return fill(r, p);
    });
    for (const r of cars) r.mine = false;
    mine = (kept && cars.find((r) => r.id === kept.id)) || null;
    if (mine) mine.mine = true;
    if (all) shut = all.closed;
    counts();
    if (opening) board();
    opening = false;
    if (all) loaded = true;
  };
  setInterval(() => {
    if (document.hidden) return;
    if (early && today() === LAST && mode === "ride") {
      early = false;
      travel(LAST);
    }
    refresh();
  }, 60000);
  document.addEventListener(
    "visibilitychange",
    () => document.hidden || refresh(),
  );

  // ---------- start ----------
  {
    places(day);
    // the scene does not wait for the wishes, but nobody gets a second carriage before they are here
    $("join").disabled = true;
    refresh().finally(() => ($("join").disabled = false));
    if (home()) speed = 0;
    counts();
    board();
    size();
    ty = wantTy();
    cam = first();
    pic("girls-1");
    addEventListener("resize", size);
    if (document.fonts)
      Promise.all(
        ["500 12px Mitr", "400 16px 'IBM Plex Sans Thai'"].map((f) =>
          document.fonts.load(f, "กaA"),
        ),
      ).then(
        () => {
          plates.clear();
          tagc = null;
        },
        () => {},
      );
    setTimeout(() => {
      pic("alpaca-full");
      for (const r of cars.slice(-2)) frames(r);
    }, 2200);
    requestAnimationFrame(loop);
  }
}
