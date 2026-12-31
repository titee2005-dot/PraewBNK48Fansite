// One map, many small animals. Everything here only draws ready-made pictures and small squares.
const TAU = Math.PI * 2,
  { sin, cos, PI, max, min, abs, floor, round, hypot, sqrt } = Math,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x),
  lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t);
// The town is 3000 wide. The sky, the far bank and the river slide more slowly and are only half
// as wide. The square with the gate was there first; O is the ground that was added to its left.
const WW = 3000,
  FW = 1500,
  O = 750,
  WH = 844,
  pics = {};
const pic = (u) =>
  pics[u] ||
  (pics[u] = new Promise((r) => {
    // A crowded network drops things. Three more tries, then it may be asked for again later.
    let tries = 0;
    const go = () => {
      const i = new Image();
      i.onload = async () => {
        await i.decode?.().catch(() => {});
        i.ok = 1;
        r(i);
      };
      i.onerror = () => {
        if (++tries < 4) return setTimeout(go, 700 * tries);
        delete pics[u];
        r(i);
      };
      // the town comes before those who walk in it
      if (u.includes("/w/")) i.fetchPriority = "high";
      i.src = u;
    };
    go();
  }).then((i) => (pics[u + "#"] = i)));
// What the animals wear on the map: their sheets with the light of the hour already on them. A
// helper beside the page prepares them, where the browser has one, else the page does it.
const robes = new Map(),
  asked = new Map();
let helper;
const help = (u, ink) =>
  new Promise((done) => {
    const nobody = () => {
      helper = null;
      for (const answer of asked.values()) answer();
      asked.clear();
    };
    if (helper === undefined)
      try {
        helper = window.OffscreenCanvas
          ? new Worker("/images/countdown2026/robe-1.js")
          : null;
        if (helper) {
          helper.onmessage = ({ data: [address, picture] }) => {
            asked.get(address)?.(picture);
            asked.delete(address);
          };
          helper.onerror = nobody;
        }
      } catch {
        helper = null;
      }
    if (!helper) return done();
    const address = new URL(u, location.href).href;
    asked.set(address, done);
    helper.postMessage([address, ink]);
  });
const robe = (u, ink) => {
  let mine = robes.get(u);
  if (mine) return mine.here;
  mine = {};
  robes.set(u, mine);
  mine.here = help(u, ink).then(async (picture) => {
    if (!picture) {
      const i = await pic(u);
      delete pics[u];
      delete pics[u + "#"];
      if (!i.ok) {
        if (robes.get(u) === mine) robes.delete(u);
        return;
      }
      picture = cloth(i.naturalWidth, i.naturalHeight);
      const q = picture.getContext("2d");
      q.drawImage(i, 0, 0);
      q.globalCompositeOperation = "multiply";
      q.fillStyle = ink;
      q.fillRect(0, 0, picture.width, picture.height);
      q.globalCompositeOperation = "destination-in";
      q.drawImage(i, 0, 0);
    }
    mine.picture = picture;
  });
  return mine.here;
};
// The ground and what stands far back on it are cut into three pieces, 1000 wide each. A phone
// begins with the one in the middle, the others follow.
const PIECE = 1000;
const layers = [
  "sky",
  "far",
  "river",
  "ground-b",
  "mid-b",
  "front",
  "hem",
  "bits",
];
const sides = ["ground-a", "ground-c", "mid-a", "mid-c"];
const firstOnes = (width) =>
  width > PIECE - 100 ? [...layers, ...sides] : layers;
// draws the pieces that are in view; says whether all of them are here
const land = (g, U, name, y, x, w, shift = x) => {
  let all = true;
  [..."abc"].forEach((n, i) => {
    if (i * PIECE > x + w || (i + 1) * PIECE < x) return;
    const u = U(name + "-" + n),
      p = got(u);
    if (p) g.drawImage(p, i * PIECE - shift, y);
    else {
      all = false;
      pic(u);
    }
  });
  return all;
};
const got = (u) => {
  const i = pics[u + "#"];
  return i && i.ok ? i : null;
};
const cloth = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
const mul = (s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// what each kind likes to do when it stands still: [movement, how often, seconds]
const HABIT = {
  alpaca: [
    ["idle", 2.4, 3],
    ["graze", 1.8, 4.2],
    ["sit", 1.2, 7],
    ["front", 1.2, 2.4],
    ["wave", 1.8, 3],
    ["dance", 1.8, 3.4],
    ["shake", 1.4, 1.5],
    ["shy", 1.4, 3],
    ["nap", 0.5, 9],
  ],
  dog: [
    ["idle", 2, 2.4],
    ["sit", 4, 4.5],
    ["graze", 2, 3.4],
    ["front", 2, 2.6],
    ["jump", 1.4, 1],
    ["nap", 0.5, 8],
  ],
  cat: [
    ["idle", 4, 5],
    ["sit", 4, 4.6],
    ["graze", 1.4, 2.6],
    ["front", 1, 2.6],
    ["nap", 1.6, 10],
  ],
  rabbit: [
    ["idle", 3, 3],
    ["sit", 3, 4],
    ["graze", 3, 3.6],
    ["front", 1, 2.4],
    ["jump", 1, 1],
    ["nap", 0.6, 8],
  ],
  penguin: [
    ["idle", 2.2, 3],
    ["sit", 2.2, 4],
    ["front", 1.8, 3],
    ["jump", 0.8, 1],
    ["graze", 2.4, 3.4],
    ["dance", 2, 3.4],
    ["shy", 1.6, 3.2],
    ["fly", 1.6, 2.6],
    ["nap", 0.6, 7],
  ],
  // Praew and Monet
  duo: [
    ["idle", 5],
    ["front", 1.2],
    ["dance", 1.5],
    ["shy", 1.1],
    ["jump", 0.6],
    ["wai", 1.2],
    ["peace", 1.3],
    ["selfie", 1.3],
    ["sing", 1.4],
    ["sparkler", 1.3],
    ["clap", 0.9],
  ],
};
// and at midnight
const PARTY = {
  duo: ["jump", "dance", "gaze", "front", "sparkler", "clap"],
  alpaca: ["jump", "dance", "gaze", "wave"],
  penguin: ["jump", "dance", "gaze", "fly"],
};
const DUR = {
  walk: 1,
  idle: 3.2,
  sit: 3.4,
  graze: 3.6,
  front: 1.5,
  jump: 0.85,
  gaze: 2.6,
  nap: 3.4,
  dance: 1.7,
  shy: 2.4,
  fly: 1.1,
  wave: 1.5,
  shake: 0.95,
};
const PACE = {
  duo: {
    idle: 3.6,
    front: 2.5,
    dance: 3.9,
    shy: 2.9,
    jump: 0.9,
    wai: 3.2,
    peace: 2.9,
    selfie: 3.4,
    sing: 4.4,
    sparkler: 3.9,
    clap: 3,
  },
};
const dur = (a, n) => PACE[a.sp]?.[n] ?? DUR[n];
// a tapped alpaca waves; the others look at you their own way
const hello = (a) => (a.m.an.wave ? "wave" : "front");
// Praew and Monet turn round step by step: 1 is to the right, -1 to the left, 0 towards you
const facing = (a) =>
  !a.pair || a.st === "walk" || a.st === "idle" ? a.dir : 0;
// While they walk or rest each of the two is drawn by herself and looks where she likes: 0 is at the
// other one, 4 far away from her. The one behind has the way ahead at 2, the one in front at 3.
const wayOn = (n, dir) => (n ? dir > 0 : dir < 0) + 2;
const FX = {
  idol: { k: "n", c: ["#ffd86b", "#ff9fc4", "#9fdcff"], v: -15 },
  witch: { k: "s", c: ["#d3a6ff", "#a56bff", "#ffe27a"], v: -7 },
  xmas: { k: "s", c: ["#ffffff", "#bfe4ff"], v: 9 },
  santa: { k: "s", c: ["#ffffff", "#bfe4ff"], v: 9 },
  thai: { k: "s", c: ["#ffe27a", "#ffc23d", "#fff4c4"], v: -6 },
  crown: { k: "s", c: ["#ffe27a", "#fff4c4"], v: -6 },
  yukata: { k: "p", c: ["#ffb0cb", "#ff8fb4"], v: 11 },
  flower: { k: "p", c: ["#ffb0cb", "#fff0a8", "#ffffff"], v: 11 },
  berry: { k: "h", c: ["#ff7f95"], v: -13 },
  bow: { k: "h", c: ["#ff9fc4"], v: -13 },
  bee: { k: "s", c: ["#ffd23d", "#fff0a0"], v: -7 },
  sport: { k: "s", c: ["#ffffff", "#ffe27a"], v: -7 },
  stick: { k: "s", c: ["#ff9fc4", "#ffffff"], v: -9 },
  rain: { k: "p", c: ["#8fd3ff", "#c9ecff"], v: 20 },
  party: { k: "p", c: ["#ff8fb8", "#ffd36b", "#7fd0ff"], v: 12 },
};
const SPEED = {
    alpaca: 23,
    dog: 30,
    cat: 25,
    rabbit: 34,
    penguin: 14,
    duo: 23,
  },
  SIDE = 26, // Praew stands this far to the left of the middle, Monet to the right
  SH = {
    duo: [16, 4.6],
    alpaca: [17, 4.4],
    dog: [13, 3.6],
    cat: [11, 3.2],
    rabbit: [11, 3.2],
    penguin: [10, 3.2],
  };
const HIGH = 604; // in front of the houses
const snowy = (x, y) => x > 330 && x < 372 + O - (y - 560) * 0.12,
  paved = (x, y) =>
    abs(x - 750 - O) < 150 + ((y - 486) / 358) * 170 || x > 2700;
function mount(cv, o) {
  const still = matchMedia("(prefers-reduced-motion: reduce)"),
    W = o.world,
    k = o.kind || "n",
    night = k === "n",
    g = cv.getContext("2d", { alpha: false });
  let cw = 0,
    ch = 0,
    dpr = 2,
    s = 1,
    vw = 390,
    top = 0,
    cam = 0,
    base = 0,
    lift = 0,
    liftTo = 0,
    FF = 0.34, // how fast the sky and the far bank slide compared with the ground
    FB = 0.6,
    LOW = 748, // the buttons cover the ground below this on a phone
    soft = false; // drawn one step coarser, where the full sharpness is too much for the device
  // the next coarser step at which a square of the picture still is a whole number of dots
  const softer = () => {
    const next = (round(s * dpr) - 1) / s;
    return next < max(1, 0.66 * (window.devicePixelRatio || 1)) ? dpr : next;
  };
  let was = soft;
  const size = () => {
    const w = cv.clientWidth || 390,
      h = cv.clientHeight || 844;
    if (w === cw && h === ch && soft === was) return;
    was = soft;
    const mid = cam + vw / 2;
    cw = w;
    ch = h;
    // a very large canvas is drawn a little coarser, to stay smooth
    dpr = max(w * h > 1.6e6 ? 1.5 : 2, min(3, window.devicePixelRatio || 1));
    s =
      Math.ceil(
        max(h < 480 ? min(1, (h / WH) * 1.3) : 1, h / WH, w / FW) * dpr - 0.02,
      ) / dpr;
    if (soft) dpr = softer();
    cv.width = round(w * dpr);
    cv.height = round(h * dpr);
    vw = w / s;
    FF = min(0.34, (FW - vw) / (WW - vw));
    FB = min(0.6, (FW - vw) / (WW - vw));
    LOW = vw < 700 ? 748 : 790;
    base = WH - h / s;
    lift = min(lift, base);
    liftTo = min(liftTo, base);
    top = base - lift;
    cam = cl(mid - vw / 2, 0, WW - vw);
  };
  size();
  cam = cl((o.x ?? 750 + O) - vw / 2, 0, WW - vw);
  const U = (n) => o.art(n, k);
  // The town appears when all of it is here, never half painted.
  let ready = false,
    later = false; // the gestures of Praew and Monet come after everything else
  Promise.all(firstOnes(vw).map((n) => pic(U(n)))).then(() => {
    if (!live) return;
    ready = true;
    o.onReady?.();
    ahead();
  });
  // Once the first view is there the rest is fetched, one after the other and the nearest first, so
  // that a swipe finds everything ready.
  const ahead = async () => {
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    await Promise.all(
      act.filter((a) => near(a)).map((a) => dress(a.u, a.pair)),
    );
    for (const n of sides) await pic(U(n));
    if (navigator.connection?.saveData) return;
    later = true;
    const here = new Set();
    while (live) {
      const far = (a) => abs(a.x - cam - vw / 2),
        a = act
          .filter((q) => !here.has(q.u) && !robes.has(q.u))
          .sort((p, q) => far(p) - far(q))[0];
      if (a && !document.hidden) {
        here.add(a.u);
        await fetch(a.u, { priority: "low" })
          .then((q) => q.blob())
          .catch(() => {});
        await wait(60);
      } else await wait(4000);
    }
  };
  const off = new AbortController();
  let aim = null,
    vel = 0,
    drag = null,
    t = 0,
    last = 0,
    raf = 0,
    live = true,
    vis = true,
    pick = null,
    follow = null, // the camera stays with this one until the map is touched
    hint = null,
    flash = [0, 0, 0, 0],
    hue = [0, 0, 0],
    boom = 0,
    slow = 0;
  const r = mul(o.seed || 7);
  const L = Array.from({ length: WW / 100 + 1 }, () => []);
  for (const l of W.lights)
    for (
      let n = max(0, floor((l[0] - l[2]) / 100));
      n <= min(WW, l[0] + l[2]) / 100;
      n++
    )
      L[n].push(l);
  const glow = (x, y) => {
    if (!night) return 1;
    let v = 0;
    for (const l of L[floor(cl(x, 0, WW) / 100)]) {
      const d = hypot((x - l[0]) / l[2], (y - l[1]) / l[3]);
      if (d < 1) v += (1 - d) * l[4] * 1.5;
    }
    return min(1, v);
  };
  const parts = [],
    prints = [],
    P = (x, y, vx, vy, life, c, z, q) => {
      if (parts.length < (slow ? 140 : 420) && near({ x }, 60))
        parts.push({ x, y, vx, vy, l: life, m: life, c, z, ...q });
    };
  // ---- the animals ----
  const make = (c, h) => {
    const m = o.meta(c.id);
    const a = {
      c,
      m,
      sp: m.sp,
      n: c.name || "",
      home: h,
      x: h[0] + (r() * 2 - 1) * (c.pair ? 60 : h[2]),
      y: h[1] + (r() * 2 - 1) * h[3],
      dir: r() < 0.5 ? -1 : 1,
      f: 1,
      st: "idle",
      t: r() * 3,
      len: 0.6 + r() * 3,
      ph: r(),
      v: 0,
      z: 0,
      vz: 0,
      sq: 0,
      mine: c.mine,
      fx: FX[c.wear],
      k: floor(r() * 9),
      b: 0,
      bn: 4 + r() * 12,
      foot: 0,
      u: o.url(c.id),
      u2: m.more && o.url(m.more.id),
    };
    a.who =
      c.pair &&
      [0, 1].map((n) => ({
        way: wayOn(n, a.dir),
        to: wayOn(n, a.dir),
        hold: 1 + r() * 3, // until she looks somewhere else
        late: 0, // until she looks back at the one who looked at her
        lid: 1 + r() * 4, // until she blinks
        talk: 0,
        joy: 0,
      }));
    a.chat = 9 + r() * 9; // until one of them says something to the other
    a.lag = a.off = 0; // the steps of the two are not the same to the dot
    a.set = 1; // 1 while they stand, 0 while they walk
    a.pair = c.pair?.map((n, i) => ({
      n,
      sp: a.sp,
      side: i ? 1 : -1,
      get x() {
        return a.x;
      },
      get y() {
        return a.y;
      },
    }));
    return a;
  };
  const act = o.cast.map((c, i) => {
    const a = make(c, c.at);
    if (!a.pair) {
      const d = ((a.home[1] - 616) / 130) * (LOW - 748);
      a.home = [c.at[0], c.at[1] + d, c.at[2], c.at[3]];
      a.y += d;
    }
    if (o.sleepy && a.m.an.nap && i % 5 < 3) {
      a.st = "nap";
      a.len = 1e9;
    }
    if (c.st) {
      a.st = c.st;
      a.len = c.len || 3;
    }
    a.f = facing(a);
    return a;
  });
  // Praew and Monet carry their own light with them
  const dress = (u, bright) =>
      robe(
        u,
        !night
          ? "rgb(255,240,226)"
          : bright
            ? "rgb(255,246,230)"
            : "rgb(176,170,222)",
      ),
    worn = (a, u = a.u) => robes.get(u)?.picture;
  // the ones in view first, everybody else a moment later
  const near = (a, edge = 90) => abs(a.x - cam - vw / 2) < vw / 2 + edge;
  const middle = cam + vw / 2;
  for (const a of act
    .filter((a) => near(a))
    .sort((p, q) => abs(p.x - middle) - abs(q.x - middle)))
    dress(a.u, a.pair);
  // A crowd of hundreds would fill the memory of a phone, so only those around the view keep theirs.
  const rest = setInterval(() => {
    for (const a of act)
      if (near(a, 130)) {
        dress(a.u, a.pair);
        if (later && a.u2) dress(a.u2, a.pair);
      }
    tidy();
  }, 1500);
  // What stands in the way, sorted into strips of 100, because this is asked thousands of times.
  const blocks = Array.from({ length: WW / 100 + 1 }, () => []);
  for (const q of W.rects)
    if (!/jar|balls|bench|basket|fire/.test(q.k)) {
      const from = q.x + q.w * 0.12 - 10,
        to = q.x + q.w * 0.88 + 10;
      for (let n = max(0, floor(from / 100)); n <= min(WW, to) / 100; n++)
        blocks[n].push([from, to, q.b - 10, q.b + 5]);
    }
  const free = (x, y) => {
    for (const q of blocks[floor(cl(x, 0, WW) / 100)])
      if (x > q[0] && x < q[1] && y > q[2] && y < q[3]) return false;
    return hypot((x - 1306 - O) / 104, (y - 704) / 38) >= 1;
  };
  const room = (a, x, y) => {
    let m = 9;
    for (const b of act) {
      if (b === a) continue;
      // Praew and Monet are tall and wide: nobody should stand behind them for long
      const big = a.pair || b.pair,
        to = b.st === "walk" || b.way;
      m = min(
        m,
        hypot(
          (x - (to ? b.tx : b.x)) / (big ? 88 : 52),
          (y - (to ? b.ty : b.y)) / (big ? 58 : 25),
        ),
      );
    }
    return m;
  };
  // Long walks go around the houses, the lamps and the ponds.
  const open = (a, x, y) => {
    const n = Math.ceil(hypot(x - a.x, y - a.y) / 8);
    let out = free(a.x, a.y);
    for (let i = 1; i < n; i++) {
      const ok = free(lerp(a.x, x, i / n), lerp(a.y, y, i / n));
      if (out && !ok) return false;
      out ||= ok;
    }
    return true;
  };
  // Everybody roams the whole town. Out of many spots around, one with room and with fewer people
  // about is taken, so the crowd spreads out by itself. Praew and Monet take long walks past the gate.
  const go = (a) => {
    const h = a.home,
      spots = [];
    for (let i = 0; i < 20; i++) {
      const d = (r() < 0.5 ? -1 : 1) * (50 + r() * (i < 12 ? 210 : 420)),
        x = a.pair ? h[0] + (r() * 2 - 1) * h[2] : a.x + d,
        y = a.pair
          ? h[1] + (r() * 2 - 1) * h[3]
          : cl(a.y + (r() * 2 - 1) * min(110, abs(d) * 0.6), HIGH, LOW);
      if (
        x < 34 ||
        x > WW - 34 ||
        abs(x - a.x) < (a.pair ? 150 : 16) ||
        !free(x, y)
      )
        continue;
      const q = room(a, x, y);
      if (q < 0.5) continue;
      let about = 0;
      for (const b of act)
        if (b !== a && abs((b.st === "walk" ? b.tx : b.x) - x) < 110) about++;
      spots.push([min(1.7, q) - about * 0.05, x, y]);
    }
    spots.sort((p, q) => q[0] - p[0]);
    const to = spots.find((q) => open(a, q[1], q[2]));
    a.t = 0;
    if (to) {
      [, a.tx, a.ty] = to;
      a.st = "walk";
    } else {
      a.st = "idle";
      a.len = 2;
    }
  };
  for (let n = 0; n < (act.length > 60 ? 3 : 14); n++)
    for (const a of act) {
      // the pair begins in the middle, the others make room
      if (a.pair || (room(a, a.x, a.y) >= 1 && free(a.x, a.y))) continue;
      let bs = room(a, a.x, a.y);
      for (let i = 0; i < 14; i++) {
        const h = a.home,
          x = cl(h[0] + (r() * 2 - 1) * (h[2] + 8 + n * 40), 20, WW - 20),
          y = cl(h[1] + (r() * 2 - 1) * (h[3] + 4), HIGH, LOW);
        if (!free(x, y)) continue;
        const q = room(a, x, y);
        if (q > bs) {
          bs = q;
          a.x = x;
          a.y = y;
        }
      }
    }
  // a penguin lets itself fall and slides along on its belly
  const slide = (a) => {
    for (let i = 0; i < 12; i++) {
      const d = i % 3 === 2 ? -a.dir : a.dir,
        x = a.x + d * (30 + r() * 44),
        y = cl(a.y + (r() - 0.5) * 14, HIGH, LOW);
      if (
        x < 20 ||
        x > WW - 20 ||
        !free(x, y) ||
        !free((x + a.x) / 2, (y + a.y) / 2) ||
        room(a, x, y) < 0.8
      )
        continue;
      a.dir = d;
      a.way = [a.x, a.y];
      a.tx = x;
      a.ty = y;
      return;
    }
  };
  // what Praew and Monet can do right now (their second sheet may still be on its way), nothing twice in a row
  const able = (a, all, name = (q) => q) => {
    if (!a.pair) return all;
    const here = all.filter(
        (q) =>
          name(q) === "idle" ||
          a.m.an[name(q)] ||
          (a.m.more?.an[name(q)] && worn(a, a.u2)),
      ),
      other = here.filter((q) => name(q) !== a.did);
    return other.length ? other : here;
  };
  const next = (a) => {
    a.way = null;
    a.hop = 0;
    if (a.st !== "walk") a.did = a.st;
    if (o.party) {
      const q = able(a, PARTY[a.sp] || ["jump", "gaze", "front"]);
      a.st = q[floor(r() * q.length)];
      a.len =
        dur(a, a.st) * (a.st === "gaze" || a.pair ? 1 : 1 + floor(r() * 3));
      a.t = 0;
      if (r() < 0.14) go(a);
      return;
    }
    if (o.gaze) {
      a.st = r() < 0.8 && (!a.pair || worn(a, a.u2)) ? "gaze" : "front";
      a.len = a.pair ? dur(a, a.st) : 2.6 + r() * 2;
      a.t = 0;
      return;
    }
    // the pair is mostly on its way: after a rest or a gesture it always walks on
    if (r() < (!a.pair ? 0.34 : a.st !== "walk" ? 1 : 0.15)) {
      go(a);
      return;
    }
    const H = able(a, HABIT[a.sp], (q) => q[0]);
    let w = 0;
    for (const q of H) w += q[1];
    let v = r() * w;
    for (const q of H) {
      v -= q[1];
      if (v <= 0) {
        a.st = q[0];
        a.len = q[2] * (0.7 + r() * 0.7);
        if (q[0] === "jump") a.len = DUR.jump * (1 + floor(r() * 2));
        // the pair always finishes what it has begun
        if (a.pair)
          a.len =
            a.st === "idle"
              ? 1.6 + r() * 3.8
              : dur(a, a.st) * (a.st === "jump" ? 2 : 1);
        if (q[0] === "graze" && a.sp === "penguin") slide(a);
        break;
      }
    }
    a.t = 0;
  };
  const heart = (x, y, c) =>
    P(
      x,
      y,
      (r() - 0.5) * 14,
      -26 - r() * 16,
      1.1 + r() * 0.5,
      c || ["#ff7fa8", "#ffb0cb", "#ff5f7f"][floor(r() * 3)],
      1,
      { k: "h", w: r() * 6 },
    );
  // a little light around Praew and Monet
  const twinkle = (a) =>
    P(
      a.x + (r() - 0.5) * 124,
      a.y - a.z - r() * a.m.top * 1.1,
      0,
      -5,
      0.9 + r() * 0.6,
      ["#ffe27a", "#ffffff", "#ffb0d8"][floor(r() * 3)],
      1,
      { k: "s", w: r() * 6 },
    );
  const some = (...all) => all[floor(r() * all.length)];
  const look = (w, to, hold) => {
    // a blink often goes with a turn of the head
    if (abs(w.to - to) > 1 && r() < 0.5) w.lid = 0;
    w.to = to;
    w.hold = hold;
  };
  // Praew and Monet look around, each in her own time. Now and then one of them says something to
  // the other, who does not always look back. True as soon as both are ready to turn round.
  const gaze = (a, dt, to) => {
    const here = abs(a.f) === 1,
      stays = here && a.f === to,
      rests = a.st !== "walk";
    a.who.forEach((w, n) => {
      const home = wayOn(n, here ? a.f : to || a.f);
      w.lid -= dt;
      if (w.lid < -0.17) w.lid = r() < 0.12 ? 0.15 : 1.8 + r() * 4.6;
      if (!stays) {
        // first the way ahead, then the turn
        w.to = home;
        if (!here) w.way = home;
        w.late = w.talk = w.joy = 0;
        w.hold = 0.5 + r() * 1.6;
      } else {
        w.hold -= dt;
        w.talk -= dt;
        w.joy -= dt;
        if (w.late > 0 && (w.late -= dt) <= 0) {
          const q = a.who[1 - n];
          look(w, 0, 0.8 + r() * 0.8);
          q.hold = max(0.3, w.hold + (r() - 0.4) * 0.7);
          for (const e of [w, q]) {
            e.talk = 0;
            e.joy = min(w.hold, q.hold);
            e.wide = r() < 0.5;
          }
        } else if (w.hold < 0) {
          if (w.to !== home)
            look(w, home, rests ? 0.5 + r() * 1.8 : 1.8 + r() * 5.4);
          else
            look(w, home < 3 ? some(3, 4) : some(1, 2, 4, 4), 0.8 + r() * 1.7);
          w.lips = r() < 0.3;
        }
      }
      w.way += cl(w.to - w.way, -dt * 11, dt * 11);
    });
    if (stays && (a.chat -= dt) < 0) {
      const n = some(0, 1);
      a.chat = 15 + r() * 21;
      look(a.who[n], 0, 1.1 + r() * 0.9);
      a.who[n].talk = 0.6 + r() * 0.5;
      if (r() < 0.45) a.who[1 - n].late = 0.4 + r() * 0.4;
    }
    return !here || (a.set === 1 && a.who.every((w) => w.way === w.to));
  };
  const step = (a, dt) => {
    a.t += dt;
    if (a.pair && a.in && !a.out && r() < dt * 1.3) twinkle(a);
    if (a.out) {
      a.out += dt;
      a.z += dt * (30 + a.out * 520);
      if (r() < dt * 40)
        P(
          a.x + (r() - 0.5) * 18,
          a.y - a.z - r() * 50,
          0,
          -8,
          0.9,
          ["#ffe27a", "#ffffff", "#ff9fc4"][floor(r() * 3)],
          1,
          { k: "s", w: r() * 6 },
        );
      if (a.out > 1.1) act.splice(act.indexOf(a), 1);
      return;
    }
    if (a.pair) {
      const on = a.st === "walk";
      if (on && !a.on) {
        a.ph = 0.125; // the first step begins with the feet side by side
        a.lag = some(-1, 1) * (0.04 + r() * 0.05);
      }
      if (!on) a.off = 0;
      a.on = on;
      if (on && abs(a.tx - a.x) > 3) a.dir = a.tx < a.x ? -1 : 1;
    }
    const to = facing(a),
      quick = dt * (a.pair ? 4.6 : 11);
    if (!a.pair || gaze(a, dt, to) || a.f === to)
      a.f += cl(to - a.f, -quick, quick);
    // the two finish turning before they go on
    const turning = a.pair && a.f !== to;
    a.set = cl(a.set + (a.st === "walk" && !turning ? -6 : 6) * dt, 0, 1);
    if (turning) a.t = 0;
    a.sq *= Math.pow(0.002, dt);
    if (a.z > 0 || a.vz) {
      a.vz -= (a.z > 120 ? 120 : 300) * dt;
      if (a.z > 40 && a.born && r() < dt * 40)
        P(
          a.x + (r() - 0.5) * 18,
          a.y - a.z - r() * 50,
          0,
          -8,
          0.9,
          ["#ffe27a", "#ffffff", "#ff9fc4"][floor(r() * 3)],
          1,
          { k: "s", w: r() * 6 },
        );
      a.z += a.vz * dt;
      if (a.z <= 0) {
        a.z = 0;
        if (a.vz < -120)
          for (let i = 0; i < 14; i++)
            P(
              a.x + (r() - 0.5) * 30,
              a.y - r() * 30,
              (r() - 0.5) * 60,
              -20 - r() * 30,
              1.1 + r() * 0.7,
              ["#ffe27a", "#ffffff", "#ff9fc4"][i % 3],
              1,
              { k: "s", w: r() * 6, gr: 20 },
            );
        a.sq = a.vz < -120 ? 0.95 : 0.5;
        a.vz = 0;
        puff(a, a.sq > 0.6 ? 12 : 5);
      }
    }
    if (pick === a) {
      if (a.st !== hello(a)) {
        a.st = hello(a);
        a.way = null;
        a.t = 0;
      }
      a.len = 1e9;
      return;
    }
    if (turning) {
      a.v = 0;
      return;
    }
    if (a.st === "walk") {
      const dx = a.tx - a.x,
        dy = (a.ty - a.y) * 1.5,
        d = hypot(dx, dy),
        V = SPEED[a.sp] * (o.party ? 1.3 : 1),
        want = min(V, sqrt(2 * 26 * max(0, d)) + 3);
      a.v += cl(want - a.v, -60 * dt, 34 * dt);
      if (d < 1.2) {
        a.v = 0;
        next(a);
        return;
      }
      if (abs(dx) > 3) a.dir = dx < 0 ? -1 : 1;
      if (a.pair)
        a.off += cl((d > 50 ? a.lag : 0) - a.off, -dt * 0.06, dt * 0.06);
      if (a.pair && d > 36) a.end = 0;
      else if (a.pair && !a.end && d < 30) {
        // and so does the last one
        const e = a.ph + d / a.m.s - 0.125,
          k = ((round(e * 2) / 2 - e) * a.m.s) / d;
        a.tx += dx * k;
        a.ty += (dy / 1.5) * k;
        a.end = 1;
      }
      const q = a.v * dt;
      a.x += (dx / d) * q;
      a.y += ((dy / d) * q) / 1.5;
      const p0 = a.ph;
      a.ph = (a.ph + q / a.m.s) % 1;
      const hits =
        a.sp === "rabbit"
          ? [0.8]
          : a.sp === "penguin"
            ? [0.02, 0.52]
            : [0.0, 0.25, 0.5, 0.75];
      for (const e of hits)
        if ((p0 < e && a.ph >= e) || (p0 > a.ph && (e > p0 || e <= a.ph))) {
          a.foot++;
          track(a);
        }
    } else {
      a.v = 0;
      if (a.way) {
        const p = 1 - Math.pow(1 - min(1, a.t / 2), 2.4);
        a.x = lerp(a.way[0], a.tx, p);
        a.y = lerp(a.way[1], a.ty, p);
        if (r() < dt * 34 * (1 - p)) puff(a, 1);
      }
      if (a.st === "fly" && !a.hop && a.t > a.len * 0.5) {
        a.hop = 1;
        a.vz = 92;
      }
      if (a.st === "shy" && !a.pair && r() < dt * 0.9)
        heart(a.x + (r() - 0.5) * 18, a.y - a.m.top * 0.85);
      if (
        (a.st === "dance" || a.st === "sing") &&
        r() < dt * (a.pair ? 2.4 : 1.5)
      )
        P(
          a.x + (r() - 0.5) * (a.pair ? 96 : 30),
          a.y - a.m.top * (0.7 + r() * 0.3),
          (r() - 0.5) * 12,
          -15,
          1.2 + r() * 0.6,
          FX.idol.c[floor(r() * 3)],
          1,
          { k: "n", w: r() * 6 },
        );
      if (a.st === "shake" && r() < dt * 26)
        P(
          a.x + (r() - 0.5) * 26,
          a.y - a.m.top * (0.25 + r() * 0.6),
          (r() - 0.5) * 80,
          -14 - r() * 18,
          0.4 + r() * 0.3,
          "#ffffff",
          1,
          { gr: 70 },
        );
      if ((a.t >= a.len && a.st !== "nap") || (a.st === "nap" && a.t > a.len))
        next(a);
    }
    if (a.st === "nap" && floor(a.t * 0.55) !== floor((a.t - dt) * 0.55))
      P(
        a.x + a.dir * 10,
        a.y - a.m.top * 0.62,
        5 * a.dir,
        -11,
        2.4,
        "#ffffff",
        1,
        { k: "z", w: r() * 6 },
      );
    if (!o.party) {
      a.bn -= dt;
      if (a.bn < 0) {
        a.b = 2.6;
        a.bn = 9 + r() * 17;
      }
      if (a.b > 0) a.b -= dt;
    }
    if (
      a.st !== "nap" &&
      !a.pair &&
      night &&
      snowy(a.x, a.y) &&
      r() < dt * 0.35
    )
      for (let i = 0; i < 4; i++)
        P(
          a.x + a.dir * 15,
          a.y - a.m.top * 0.62,
          a.dir * (5 + r() * 7),
          -3 - r() * 3,
          0.8 + r() * 0.5,
          "#dfe9ff",
          1 + r() * 1.4,
          { a: 0.6 },
        );
    if (o.party && !a.pair && r() < dt * 0.35)
      heart(a.x + (r() - 0.5) * 14, a.y - a.m.top - 2);
    if (a.fx && a.st !== "nap" && r() < dt * (a.st === "walk" ? 2.1 : 1.1)) {
      const q = a.fx;
      P(
        a.x + (r() - 0.5) * 24,
        a.y - a.m.top * (0.25 + r() * 0.8),
        (r() - 0.5) * 10,
        q.v,
        1 + r() * 0.8,
        q.c[floor(r() * q.c.length)],
        1,
        { k: q.k, w: r() * 6 },
      );
    }
  };
  const puff = (a, n) => {
    const sn = snowy(a.x, a.y),
      pv = paved(a.x, a.y);
    for (let i = 0; i < n; i++)
      P(
        a.x + (r() - 0.5) * 16,
        a.y - 1,
        (r() - 0.5) * 34,
        -10 - r() * 16,
        0.35 + r() * 0.35,
        sn
          ? r() < 0.5
            ? "#ffffff"
            : "#c9d9f5"
          : pv
            ? "#cdbccc"
            : r() < 0.5
              ? "#8fcf6d"
              : "#5fae5e",
        1 + floor(r() * 2),
        { gr: 52 },
      );
  };
  const track = (a) => {
    const sn =
        snowy(a.x, a.y) &&
        !(hypot((a.x - 196 - O) / 104, (a.y - 716) / 33) < 1),
      pv = paved(a.x, a.y),
      w = a.pair ? SIDE : a.sp === "alpaca" ? 8 : 5,
      dx = a.foot % 2 ? w : -w;
    if (sn && near(a, 60)) {
      prints.push({
        x: a.x + dx * 0.8,
        y: a.y - (a.foot % 4 < 2 ? 0 : 2),
        l: 9,
      });
      if (prints.length > 90) prints.shift();
    }
    if (slow && a.foot % 2) return;
    const n = a.sp === "rabbit" ? 4 : pv ? 1 : 2;
    for (let i = 0; i < n; i++)
      P(
        a.x + dx - a.dir * 4,
        a.y - 1,
        -a.dir * (4 + r() * 12),
        -5 - r() * 12,
        0.3 + r() * 0.32,
        sn
          ? "#ffffff"
          : pv
            ? "#d9c8d2"
            : ["#8fcf6d", "#5fae5e", "#b4dd7c"][floor(r() * 3)],
        r() < 0.6 ? 1 : 2,
        { gr: 46, a: pv ? 0.55 : 0.9 },
      );
  };
  // ---- fireworks ----
  const fw = [],
    FC = [
      ["#fff3c4", "#ffcf57", "#ff9a3d"],
      ["#ffe3ee", "#ff8fb8", "#ff4f86"],
      ["#e3f6ff", "#7fd0ff", "#3f8cff"],
      ["#efe3ff", "#b48cff", "#7a4fe0"],
      ["#e6ffe9", "#86ecA0", "#34b56a"],
      ["#fff", "#ffd6e6", "#ffd36b"],
    ];
  let shoot = 0,
    nth = 0;
  const D5 = {
    2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    0: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  };
  const burst = (x, y, kind, c, R) => {
    const q = [],
      add = (vx, vy, cc, l, w) =>
        q.push({
          x,
          y,
          vx,
          vy,
          c: cc || c,
          l: l || 1.5 + r() * 0.8,
          m: l || 2.2,
          tw: r() * 9,
          w: w || 1,
        }),
      c2 = FC[floor(r() * 5)];
    if (kind === "heart")
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * TAU,
          X = 16 * sin(a) ** 3,
          Y = -(13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a));
        add((X * R) / 15, (Y * R) / 15, c, 2.3);
        if (i % 2 === 0) add((X * R) / 24, (Y * R) / 24, FC[5], 1.9);
      }
    else if (kind === "year")
      [..."2027"].forEach((d, n) =>
        D5[d].forEach((row, j) =>
          [...row].forEach((v, i) => {
            if (v === "1")
              for (const [a, b] of [
                [0, 0],
                [0.5, 0],
                [0, 0.5],
                [0.5, 0.5],
              ])
                add(
                  ((n * 6.5 + i + a - 12) * R) / 8.8,
                  ((j + b - 3.2) * R) / 8.8,
                  FC[0],
                  3,
                );
          }),
        ),
      );
    else if (kind === "ring") {
      for (let i = 0; i < 54; i++) {
        const a = (i / 54) * TAU,
          k = 0.96 + r() * 0.08;
        add(cos(a) * R * k, sin(a) * R * 0.42 * k + cos(a) * R * 0.18, c, 1.9);
      }
      for (let i = 0; i < 46; i++) {
        const a = i * 2.39996,
          e = sqrt((i + 0.5) / 46) * 0.5;
        add(cos(a) * R * e, sin(a) * R * e, c2, 1.6);
      }
    } else if (kind === "palm") {
      for (let i = 0; i < 17; i++) {
        const a = (i / 17) * TAU + r() * 0.2,
          v = R * (0.8 + r() * 0.3);
        for (let k = 0; k < 4; k++)
          add(
            cos(a) * v * (1 - k * 0.07),
            sin(a) * v * (1 - k * 0.07) - R * 0.2,
            k ? c : FC[5],
            2 - k * 0.12,
            2,
          );
      }
    } else {
      const w = kind === "willow",
        n = w ? 110 : 168;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996,
          z = 1 - (2 * (i + 0.5)) / n,
          e = sqrt(1 - z * z),
          v = R * (0.9 + r() * 0.14);
        add(
          cos(a) * e * v,
          sin(a) * e * v,
          w ? FC[0] : i % 9 === 0 ? FC[5] : c,
          w ? 2.5 + r() * 0.9 : 1.6 + r() * 0.6,
          w ? 2.2 : 1,
        );
      }
      if (!w)
        for (let i = 0; i < 60; i++) {
          const a = i * 2.39996,
            z = 1 - (2 * (i + 0.5)) / 60,
            e = sqrt(1 - z * z),
            v = R * 0.46;
          add(cos(a) * e * v, sin(a) * e * v, c2, 1.3 + r() * 0.5);
        }
    }
    fw.push({
      q,
      g: kind === "willow" ? 30 : kind === "palm" ? 26 : 14,
      d:
        kind === "year" || kind === "heart"
          ? 0.12
          : kind === "willow"
            ? 0.2
            : 0.15,
      kind,
      c,
      x,
      y,
      t: 0,
      R,
    });
  };
  const rockets = [];
  const SHOW = [
    "year",
    "peony",
    "willow",
    "ring",
    "peony",
    "heart",
    "palm",
    "peony",
    "willow",
    "peony",
    "palm",
    "ring",
  ];
  const launch = (kx) => {
    const kind = SHOW[nth % SHOW.length],
      i = nth++,
      hill = 290 - top,
      y1 = cl(hill - 150, 70, 130),
      y0 = y1 + top,
      yh = max(10, hill - 20 - y1);
    let c = FC[(i * 3 + 1) % 5],
      R = 86 + r() * 34,
      X = cam * FF + vw * (kx ?? 0.16 + ((i * 0.381966) % 1) * 0.68),
      y = y0 + ((i * 0.618) % 1) * yh;
    if (kind === "year") {
      X = cam * FF + vw * 0.5;
      y = top + max(y1 + 34, min(hill - 38, 154));
      R = min(104, vw * 0.25);
    }
    if (kind === "heart") {
      c = FC[1];
      R = 88;
    }
    if (kind === "willow") R *= 1.08;
    rockets.push({
      x: X + (r() - 0.5) * 24,
      X,
      y: 404,
      Y: y,
      t: 0,
      m: 0.85 + r() * 0.3,
      kind,
      c,
      R,
    });
  };
  // ---- small moving things ----
  const few = cw < 800,
    flakes = Array.from({ length: few ? 52 : 108 }, () => [
      310 + r() * 870,
      r() * WH,
      0.6 + r() * 0.9,
      r() * 9,
    ]),
    petals = Array.from({ length: few ? 16 : 32 }, () => [
      1100 + O + r() * 820,
      430 + r() * 380,
      r() * 9,
    ]),
    fly = Array.from({ length: few ? 16 : 32 }, () => [
      1080 + O + r() * 800,
      560 + r() * 230,
      r() * 9,
      r(),
    ]),
    stars = Array.from({ length: 42 }, () => [
      r() * FW,
      r() * 250,
      r() * 9,
      0.6 + r() * 1.6,
    ]),
    glint = Array.from({ length: few ? 30 : 64 }, () => [
      r() * FW,
      400 + r() * 46,
      r() * 9,
      0.5 + r() * 1.4,
    ]),
    lan = Array.from({ length: few ? 5 : 9 }, (_, i) => [r(), r(), r() * 9, i]),
    cloud = [
      [60, 96, 0, 5],
      [520, 60, 1, 4],
      [880, 140, 3, 3.4],
      [1200, 84, 2, 5],
      [300, 214, 1, 2.4],
    ];
  const boats = [
    [260, 416, 5],
    [900, 430, -4],
  ];
  const B = (n, x, y, fl) => {
    const i = got(U("bits")),
      q = W.bits[n];
    if (!i || !q) return;
    if (fl) {
      g.save();
      g.translate(x, y);
      g.scale(-1, 1);
      g.drawImage(i, q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]);
      g.restore();
    } else
      g.drawImage(i, q[0], q[1], q[2], q[3], x - q[4], y - q[5], q[2], q[3]);
  };
  const R2 = (v) => round(v * s * dpr) / (s * dpr); // whole device pixels keep the pixels square while everything still glides
  function frameOf(a) {
    if (a.pair && (a.f !== facing(a) || !(a.m.an[a.st] || a.two))) {
      const q = a.m.an.turn;
      return q[0] + round(((1 - a.f) / 2) * (q[1] - 1));
    }
    if (!a.pair && abs(a.f) < 0.74) return a.m.an.front[0];
    const n = a.st,
      q = a.two ? a.m.more.an[n] : a.m.an[n];
    if (n === "walk") return q[0] + (floor(a.ph * q[1]) % q[1]);
    const d = dur(a, n);
    return q[0] + (floor((a.t / d) * q[1]) % q[1]);
  }
  // Praew and Monet while they walk or rest: a step or a breath of each, where she looks, her eyes
  // and her mouth. They are drawn facing both ways, so that nobody changes sides.
  function both(a, i) {
    const q = a.m.solo,
      left = a.f < 0,
      each = q.steps + q.breaths + q.settles,
      piece = (n, cell, k) => {
        const [w, h, c, low, x, y] = q.bit,
          at = (cell * 5 + k) * 4,
          v = parseInt(q.bits.slice(at, at + 4), 36),
          m = floor(v / 1600);
        g.drawImage(
          i,
          (m % c) * w,
          low + floor(m / c) * h,
          w,
          h,
          (floor(v / 40) % 40) + x - q.x[n],
          (v % 40) + y - q.y,
          w,
          h,
        );
      };
    // the one who is further away comes first
    for (const n of left ? [0, 1] : [1, 0]) {
      const w = a.who[n],
        p = (a.ph + (n && a.off)) * 2 + 2,
        // a step, a breath, or something between the two
        at =
          a.set < 0.17
            ? floor((p % 1) * q.steps)
            : q.steps +
              (a.set > 0.83
                ? floor((a.t / 2.6) * q.breaths) % q.breaths
                : q.breaths + floor(a.set * q.settles)),
        cell = ((n * 2 + left) * each + at) * q.ways + round(w.way),
        laughs = w.joy > 0 && w.way < 1.5,
        shut = -w.lid,
        eyes = laughs ? 2 : shut < 0 ? -1 : +(shut > 0.045 && shut < 0.125),
        mouth = laughs
          ? [n ? 3 : -1, 4][+w.wide]
          : (w.talk > 0 && sin(w.talk * 47) + sin(w.talk * 31) > 0) !== !!w.lips
            ? 3
            : -1;
      g.drawImage(
        i,
        (cell % q.c) * q.w,
        q.top + floor(cell / q.c) * q.h,
        q.w,
        q.h,
        -q.x[n],
        -q.y,
        q.w,
        q.h,
      );
      if (eyes >= 0) piece(n, cell, eyes);
      if (mouth >= 0) piece(n, cell, mouth);
    }
  }
  function beast(a) {
    const m = a.m,
      extra = a.pair && a.f === facing(a) && m.more?.an[a.st];
    a.two = extra && worn(a, a.u2);
    const i = a.two || worn(a);
    if (!i) {
      dress(a.u, a.pair);
      return;
    }
    if (!a.in) {
      a.in = 1;
      if (!a.z) a.sq = 0.75;
    }
    const x = R2(a.x),
      y = R2(a.y),
      f = frameOf(a),
      J =
        a.st === "jump"
          ? (() => {
              const p = (a.t / dur(a, "jump")) % 1;
              return p > 0.2 && p < 0.75
                ? sin(((p - 0.2) / 0.55) * PI) * (a.sp === "alpaca" ? 15 : 17)
                : 0;
            })()
          : 0,
      z = a.z + J,
      h = SH[a.sp];
    if (a.pair) {
      // a soft pink light goes with them
      g.globalCompositeOperation = "lighter";
      g.fillStyle = "#ff7fb8";
      for (const q of [76, 58, 40]) {
        g.globalAlpha = (night ? 0.11 : 0.06) * (1 + sin(t * 2.1) * 0.14);
        g.beginPath();
        g.ellipse(x, y - 1, q, q * 0.29, 0, 0, TAU);
        g.fill();
      }
      g.globalCompositeOperation = "source-over";
    }
    g.globalAlpha = (night ? 0.36 : 0.26) * (1 - min(0.6, z / 70));
    g.fillStyle = night ? "#100a2c" : "#3a2b55";
    // in step with the walk one of the two is a little closer
    const e = a.f * 2.9 + (1 - abs(a.f)) * 0.6;
    for (const [dx, dy] of a.pair
      ? [
          [-SIDE, e],
          [SIDE, -e],
        ]
      : [[1, -0.5]]) {
      g.beginPath();
      g.ellipse(
        x + dx,
        y + dy,
        h[0] * (1 - min(0.45, z / 90)),
        h[1] * (1 - min(0.45, z / 90)),
        0,
        0,
        TAU,
      );
      g.fill();
    }
    g.globalAlpha = 1;
    const fx = a.f < 0 && !a.pair ? -1 : 1,
      sq = 1 - a.sq * 0.24 + (a.z > 2 ? 0.05 : 0);
    g.save();
    g.translate(x, y - R2(z));
    g.scale(fx * (1 + a.sq * 0.16), sq);
    if (a.out) g.globalAlpha = cl(1.6 - a.out * 1.6, 0, 1);
    const cut = [
      (f % m.c) * m.w,
      floor(f / m.c) * m.h,
      m.w,
      m.h,
      -m.x,
      -m.y,
      m.w,
      m.h,
    ];
    if (a.pair && abs(a.f) === 1) both(a, i);
    else g.drawImage(i, ...cut);
    // the same picture is added once more where a lamp shines on it
    const li = night && !a.pair ? glow(a.x, a.y) : 0;
    if (li > 0.05) {
      g.globalCompositeOperation = "lighter";
      g.globalAlpha *= 0.45 * li;
      g.drawImage(i, ...cut);
    }
    g.restore();
  }
  function bubble(a) {
    const i = a.k;
    if (a.b <= 0 || a.pair || a.mine) return;
    const p = a.b > 2.3 ? (2.6 - a.b) / 0.3 : a.b < 0.25 ? a.b / 0.25 : 1,
      x = R2(a.x + a.dir * 4),
      y = R2(a.y - a.m.top - 13 - sin(t * 3 + i) * 1.2);
    g.save();
    g.translate(x, y);
    g.scale(ease(p), ease(p));
    g.fillStyle = "#2a1d4a";
    g.fillRect(-9, -8, 18, 14);
    g.fillRect(-8, -9, 16, 16);
    g.fillRect(-2, 7, 4, 2);
    g.fillRect(-1, 9, 2, 1);
    g.fillStyle = "#fffaf0";
    g.fillRect(-8, -7, 16, 12);
    g.fillRect(-7, -8, 14, 14);
    g.fillRect(-1, 6, 2, 2);
    g.drawImage(ICON[(i * 7 + floor(a.bn)) % ICON.length], -4, -5);
    g.restore();
  }
  const ICON = [
    [
      "#ff5f8a",
      [".##.##..", "#o#####.", "#######.", ".#####..", "..###...", "...#...."],
    ],
    [
      "#7a5fe0",
      ["..####..", "..#..#..", "..#..#..", ".##.##..", "###.###.", ".#...#.."],
    ],
    [
      "#f2a21f",
      ["...#....", "..###...", "#######.", ".#####..", ".##.##..", ".#...#.."],
    ],
    [
      "#ff5f8a",
      [".##.##..", "#o#####.", "#######.", ".#####..", "..###...", "...#...."],
    ],
  ].map(([color, rows]) => {
    const c = cloth(8, 6),
      q = c.getContext("2d");
    rows.forEach((row, y) =>
      [...row].forEach((v, x) => {
        if (v === ".") return;
        q.fillStyle = v === "#" ? color : "#ffffff";
        q.fillRect(x, y, 1, 1);
      }),
    );
    return c;
  });
  function part(p) {
    const a = min(1, (p.l / p.m) * 1.7) * (p.a ?? 1);
    g.globalAlpha = a;
    if (p.k === "h") {
      const x = R2(p.x + sin(p.w + p.l * 5) * 3),
        y = R2(p.y);
      g.fillStyle = p.c;
      g.fillRect(x - 2.5, y - 2, 2, 1);
      g.fillRect(x + 0.5, y - 2, 2, 1);
      g.fillRect(x - 3, y - 1, 6, 2);
      g.fillRect(x - 2, y + 1, 4, 1);
      g.fillRect(x - 1, y + 2, 2, 1);
      g.fillStyle = "#fff";
      g.fillRect(x - 2, y - 1, 1, 1);
    } else if (p.k === "z") {
      const z = 1 + (1 - p.l / p.m) * 0.7,
        x = R2(p.x + sin(p.w + p.l * 2) * 3),
        y = R2(p.y);
      g.fillStyle = "#fff";
      g.fillRect(x, y, 4 * z, 1);
      g.fillRect(x + 2 * z, y + z, z, z);
      g.fillRect(x + z, y + 2 * z, z, z);
      g.fillRect(x, y + 3 * z, 4 * z, 1);
    } else if (p.k === "n") {
      const x = R2(p.x + sin(p.w + p.l * 4) * 2.5),
        y = R2(p.y);
      g.fillStyle = "#2a1d4a";
      g.fillRect(x - 1, y - 4, 5, 2);
      g.fillStyle = p.c;
      g.fillRect(x + 1, y - 4, 1, 6);
      g.fillRect(x + 1, y - 4, 3, 1);
      g.fillRect(x + 3, y - 3, 1, 2);
      g.fillRect(x - 1, y + 1, 3, 2);
    } else if (p.k === "s") {
      const x = R2(p.x + sin(p.w + p.l * 2) * 2),
        y = R2(p.y),
        v = sin(p.w + p.l * 9);
      g.fillStyle = p.c;
      g.fillRect(x, y, 1, 1);
      if (v > -0.2) {
        g.fillRect(x - 1, y, 3, 1);
        g.fillRect(x, y - 1, 1, 3);
      }
      if (v > 0.75) {
        g.fillRect(x - 2, y, 5, 1);
        g.fillRect(x, y - 2, 1, 5);
      }
    } else if (p.k === "p") {
      const v = sin(p.w + p.l * 5);
      g.fillStyle = p.c;
      g.fillRect(R2(p.x + v * 3), R2(p.y), v > 0 ? 2 : 1, v > 0 ? 1 : 2);
    } else {
      g.fillStyle = p.c;
      g.fillRect(R2(p.x), R2(p.y), p.z, p.z);
    }
    g.globalAlpha = 1;
  }
  function draw() {
    size();
    const X = R2(cam);
    g.setTransform(s * dpr, 0, 0, s * dpr, 0, -top * s * dpr);
    g.imageSmoothingEnabled = false;
    const I = (n) => got(U(n));
    let i;
    const sx = R2(cam * FF);
    const sy = max(0, top - 42);
    if ((i = I("sky"))) g.drawImage(i, sx, 0, vw, 404, 0, R2(sy), vw, 404);
    else {
      g.fillStyle = night ? "#171246" : "#94c1f4";
      g.fillRect(0, 0, vw, WH);
    }
    if (night)
      for (const q of stars) {
        const v = sin(t * q[3] + q[2]);
        if (v > 0.35) {
          const x = round(q[0] - sx),
            y = round(q[1] + sy);
          g.globalAlpha = (v - 0.35) * 1.4;
          g.fillStyle = "#fff";
          g.fillRect(x, y, 1, 1);
          if (v > 0.82) {
            g.fillRect(x - 1, y, 3, 1);
            g.fillRect(x, y - 1, 1, 3);
          }
        }
      }
    g.globalAlpha = 1;
    cloud.forEach((q, n) => {
      const x =
        ((((q[0] + t * q[3]) % (FW + 260)) + FW + 260) % (FW + 260)) - 200;
      g.globalAlpha = night ? 0.5 : 0.92;
      B("cloud" + (n % 5), R2(x - sx * 1.12), R2(q[1] + sy));
    });
    g.globalAlpha = 1;
    // lanterns let go into the sky, a balloon with a heart
    if (night)
      for (const q of lan) {
        const p = (t * 0.009 * (1 + q[1] * 0.5) + q[0]) % 1,
          x = R2(((q[3] * 171) % FW) - sx * 1.1 + sin(t * 0.3 + q[2]) * 12),
          y = R2(392 - p * (380 - top)),
          z = q[3] % 3 ? 1 : 1.5;
        if (x < -20 || x > vw + 20) continue;
        g.globalAlpha = min(1, p * 8, (1 - p) * 4);
        g.fillStyle = "rgba(255,170,80,.16)";
        g.beginPath();
        g.arc(x, y, 11 * z, 0, TAU);
        g.fill();
        g.fillStyle = "#b5511f";
        g.fillRect(x - 4 * z, y - 5 * z, 8 * z, 10 * z);
        g.fillStyle = "#ff9c38";
        g.fillRect(x - 3 * z, y - 6 * z, 6 * z, 11 * z);
        g.fillStyle = "#ffd77a";
        g.fillRect(x - 2 * z, y - 1 * z, 4 * z, 6 * z);
        g.fillStyle = "#fff6d0";
        g.fillRect(x - 1 * z, y + 2 * z, 2 * z, 3 * z);
        g.globalAlpha = 1;
      }
    B(
      "float",
      R2(1090 + sin(t * 0.11) * 60 - sx * 1.32),
      R2(330 + sin(t * 0.6) * 5),
    );
    if (o.fire || fw.length || rockets.length) sparks();
    const fx = R2(cam * FB);
    if ((i = I("far"))) g.drawImage(i, fx, 0, vw, 176, 0, 228, vw, 176);
    if ((i = I("river"))) {
      const e = slow ? 5 : 2;
      for (let y = 0; y < 70; y += e) {
        const d = sin(t * 1.7 + y * 0.55) * (0.4 + y * 0.018);
        g.drawImage(i, cl(fx + d, 0, FW - vw), y, vw, e, 0, 396 + y, vw, e);
      }
    }
    if (flash[3] > 0.01) {
      g.globalCompositeOperation = "lighter";
      for (const w of fw) {
        const a = max(0, 1 - w.t / 1.5) * 0.5;
        if (a <= 0) continue;
        for (let y = 0; y < 50; y += 3) {
          const n = w.R * (0.5 + y / 70) * (0.6 + 0.4 * sin(y * 2.1 + t * 7));
          g.globalAlpha = a * (1 - y / 64) * 0.6;
          g.fillStyle = w.c[1];
          g.fillRect(R2(w.x - cam * FF - n / 2), 398 + y, n, 1);
        }
      }
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
    }
    for (const q of glint) {
      const v = sin(t * q[3] + q[2]);
      if (v < 0.5) continue;
      const x = R2(q[0] - fx);
      if (x < -6 || x > vw) continue;
      g.globalAlpha = (v - 0.5) * 1.5;
      g.fillStyle = night ? "#cfd6ff" : "#ffffff";
      g.fillRect(x, round(q[1]), 3 + (q[1] - 396) / 16, 1);
    }
    g.globalAlpha = 1;
    for (const b of boats) {
      const x =
        ((((b[0] + t * b[2]) % (FW + 240)) + FW + 240) % (FW + 240)) - 120;
      B("boat", R2(x - fx), R2(b[1] + sin(t * 1.3 + b[0]) * 0.8), b[2] < 0);
    }
    for (let n = 0; n < 7; n++) {
      const x = ((n * 223 + t * (2 + (n % 3))) % (FW + 60)) - 30;
      B(
        "krathong",
        R2(x - fx),
        R2(426 + ((n * 37) % 26) + sin(t * 1.6 + n) * 0.6),
      );
    }
    g.fillStyle = night ? "#34406e" : "#a9d38a";
    if (X < PIECE || X + vw > 2 * PIECE) g.fillRect(0, 452, vw, WH - 452);
    land(g, U, "ground", 452, X, vw);
    // the last train of the year
    const tx = -260 + ((t + 14) % 60) * 62;
    if (tx < WW + 260) {
      B("train", R2(tx - X), R2(482 + (floor(t * 9) % 2 ? 0.5 : 0)));
      if (night) {
        g.globalCompositeOperation = "lighter";
        for (let n = 0; n < 9; n++) {
          g.globalAlpha = 0.1 * (1 - n / 9);
          g.fillStyle = "#ffe2a0";
          g.fillRect(
            R2(tx + 228 + n * 9 - X),
            R2(470 - n * 1.2),
            9,
            8 + n * 1.6,
          );
        }
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
      }
    }
    for (const q of prints) {
      g.globalAlpha = min(0.5, (q.l / 9) * 0.6);
      g.fillStyle = night ? "#5a68b8" : "#a9b6d6";
      g.fillRect(R2(q.x - X), R2(q.y), 2, 1);
      g.fillRect(R2(q.x - X), R2(q.y) - 1, 1, 1);
    }
    g.globalAlpha = 1;
    // The big wheel turns, the cabins stay upright. Its twelve pictures are painted turning the
    // other way, so they are shown backwards.
    const wa = t * 0.1,
      wn = (12 - (round((wa / TAU) * 144) % 12)) % 12;
    B("w" + wn, 1050 + O - X, 566);
    for (let n = 0; n < 12; n++) {
      const a = (n / 12) * TAU + wa;
      B(
        "c" + (n % 6),
        R2(1050 + O + cos(a) * 82 - X),
        R2(460 + sin(a) * 82 + 21 + sin(t * 1.4 + n) * 0.4),
      );
    }
    land(g, U, "mid", 300, X, vw);
    B(o.y27 ? "g27" : "g26", 750 + O - X, 606);
    if (slow < 2) smoke();
    // animals and things, the nearest last
    const fr = I("front"),
      li = [];
    for (const q of W.rects)
      if (q.x + q.w > X - 10 && q.x < X + vw + 10) li.push([q.b, 0, q]);
    for (const a of act)
      if (a.x > X - 70 && a.x < X + vw + 70)
        li.push([
          a === pick || (a === follow && a.st !== "walk") ? WH : a.y,
          1,
          a,
        ]);
    li.sort((a, b) => a[0] - b[0]);
    g.save();
    g.translate(-X, 0);
    for (const q of li) {
      if (q[1] === 0) {
        if (fr)
          g.drawImage(
            fr,
            q[2].u,
            q[2].v,
            q[2].w,
            q[2].h,
            q[2].x,
            q[2].y,
            q[2].w,
            q[2].h,
          );
        if (q[2].k === "fire") flame(q[2].x + q[2].w / 2, q[2].b - 5);
      } else beast(q[2]);
    }
    for (const p of parts) part(p);
    for (const a of act)
      if (
        a.in &&
        !a.out &&
        a.x > X - 40 &&
        a.x < X + vw + 40 &&
        !pick &&
        a !== hint
      )
        bubble(a);
    if (night)
      for (const q of fly) {
        const v = sin(t * 1.7 + q[2]);
        if (v < 0) continue;
        const x = q[0] + sin(t * 0.5 + q[2]) * 16,
          y = q[1] + cos(t * 0.7 + q[2] * 2) * 9;
        g.globalAlpha = v * 0.18;
        g.fillStyle = "#e6ff8a";
        g.fillRect(R2(x) - 2, R2(y) - 2, 5, 5);
        g.globalAlpha = v;
        g.fillStyle = "#f7ffc4";
        g.fillRect(R2(x), R2(y), 1, 1);
      }
    g.globalAlpha = 1;
    g.restore();
    if ((i = I("hem"))) g.drawImage(i, X, 0, vw, 60, 0, WH - 60, vw, 60);
    for (const q of flakes) {
      const x = q[0] + sin(t * q[2] + q[3]) * 9 - X,
        y = (q[1] + t * 17 * q[2]) % WH;
      if (x < -4 || x > vw || (y < 330 && q[2] > 1.1)) continue;
      g.globalAlpha =
        cl(min(q[0] - 310, 1180 - q[0]) / 90, 0, 0.9) * (y < 420 ? 0.6 : 1);
      g.fillStyle = "#fff";
      const z = q[2] > 1.15 ? 2 : 1;
      g.fillRect(R2(x), R2(y), z, z);
    }
    g.globalAlpha = 1;
    for (const q of petals) {
      const p = (t * 13 + q[2] * 50) % 420,
        x = q[0] - p * 0.42 + sin(t * 1.4 + q[2]) * 9 - X,
        y = 430 + ((q[1] - 430 + p) % 390);
      if (x < -4 || x > vw) continue;
      g.fillStyle = floor(t * 3 + q[2]) % 2 ? "#ffc4d6" : "#ff9dbd";
      g.fillRect(R2(x), R2(y), 2, floor(t * 3 + q[2]) % 2 ? 1 : 2);
    }
    if (o.party) {
      for (const q of conf) {
        const y = ((q[1] + t * q[2]) % (WH + 20)) - 10,
          x =
            ((((q[0] + sin(t * 1.7 + q[3]) * 16) % (vw + 20)) + vw + 20) %
              (vw + 20)) -
            10;
        g.fillStyle = q[4];
        const v = abs(sin(t * 5 + q[3]));
        g.fillRect(R2(x), R2(y), 3, max(1, 3 * v));
      }
    }
    if (flash[3] > 0.02) {
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = flash[3] * 0.1;
      g.fillStyle = `rgb(${flash[0] | 0},${flash[1] | 0},${flash[2] | 0})`;
      g.fillRect(0, 396, vw, WH - 396);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
    }
    names(X);
  }
  const conf = Array.from({ length: 46 }, () => [
    r() * vw,
    r() * WH,
    26 + r() * 30,
    r() * 9,
    ["#ff8fb8", "#ffd36b", "#7fd0ff", "#b48cff", "#86eca0"][floor(r() * 5)],
  ]);
  // A name stays with its animal all the time. Where two of them cross, the one in front is on top
  // and the other one goes pale for that while. Each name is written once and then only copied.
  let wrote = 0,
    fonts = 0;
  document.fonts?.addEventListener("loadingdone", () => fonts++, {
    signal: off.signal,
  });
  const rank = (a) =>
    (a === pick || a === hint || a === follow ? 4000 : 0) +
    (a.sp === "duo" ? 3000 : a.mine ? 2000 : 0) +
    a.y;
  const sign = (a, f) => {
    const key = f + "/" + dpr + "/" + fonts;
    if (a.nk === key) return;
    a.nk = key;
    const font =
      (a.mine || a.sp === "duo" ? "600 " : "500 ") +
      f +
      "px " +
      (o.font || "sans-serif");
    g.font = font;
    a.nw = g.measureText(a.n).width / 2 + 3;
    a.nc ??= cloth(1, 1);
    a.nc.width = Math.ceil((a.nw * 2 + 6) * dpr);
    a.nc.height = Math.ceil(f * 2.2 * dpr);
    const q = a.nc.getContext("2d");
    q.scale(dpr, dpr);
    q.font = font;
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.lineJoin = "round";
    q.lineWidth = 3.2;
    q.strokeStyle = night ? "rgba(24,14,58,.82)" : "rgba(60,40,84,.7)";
    q.strokeText(a.n, a.nw + 3, f * 1.1);
    q.fillStyle = a.mine ? "#ffe27a" : a.sp === "duo" ? "#ffb9dc" : "#fff";
    q.fillText(a.n, a.nw + 3, f * 1.1);
  };
  function names(X) {
    const now = performance.now(),
      soft = 1 - Math.exp((wrote - now) / 260),
      pairs = act.filter((p) => p.pair),
      put = [];
    wrote = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const f = round(12 * min(1.25, s)),
      called = act.flatMap((a) =>
        !a.in || a.out || !near(a, 60) ? [] : (a.pair ?? (a.n ? [a] : [])),
      );
    for (const a of called.sort((a, b) => rank(b) - rank(a))) {
      sign(a, f);
      // the two names stand side by side, each under its own feet
      const x = (a.x - X) * s + (a.side ? a.side * max(a.nw + 1, SIDE * s) : 0),
        y = (a.y - top + 8.5) * s;
      // no name is written across Praew and Monet
      const hidden = pairs.some(
        (p) =>
          a.y < p.y &&
          !a.side &&
          abs((p.x - X) * s - x) < 46 * s + a.nw &&
          y < (p.y - top) * s &&
          y > (p.y - p.m.top - top) * s,
      );
      const crossed = put.some(
          (q) =>
            abs(q[1] - x) < (q[0].nw + a.nw) * 0.86 && abs(q[2] - y) < f * 0.9,
        ),
        want = hidden ? 0 : crossed ? 0.5 : 1;
      a.nl = a.nl === undefined ? want : a.nl + (want - a.nl) * soft;
      put.push([a, x, y]);
    }
    for (const [a, x, y] of put.reverse()) {
      if (a.nl < 0.02) continue;
      g.globalAlpha = a.nl;
      const w = a.nc.width / dpr,
        h = a.nc.height / dpr;
      g.drawImage(
        a.nc,
        round((x - w / 2) * dpr) / dpr,
        round((y - h / 2) * dpr) / dpr,
        w,
        h,
      );
    }
    g.globalAlpha = 1;
    if (pick) return;
    if (hint && hint !== follow && !near(hint, -8))
      hint =
        act.find((a) => a.in && !a.out && near(a, -60) && o.reads(a.c)) ?? hint;
    if (hint && !hint.mine && !hint.pair && act.includes(hint))
      tag(hint, o.reads(hint.c) ? o.hintText : hint.n, "#fffaf0");
    for (const a of act) if (a.mine) tag(a, o.mineText, "#ffd45e");
  }
  // a little sign above somebody's head
  function tag(a, text, paper) {
    if (!text || !a.in || a.out || !near(a, -8)) return;
    g.font = "500 14px " + (o.font || "sans-serif");
    const w = round(g.measureText(text).width) + 22,
      x = round(cl((a.x - R2(cam)) * s, w / 2 + 8, cw - w / 2 - 8)),
      y = round((a.y - a.z - a.m.top - top) * s - 32 - sin(t * 3) * 2),
      h = 30;
    g.fillStyle = "#2a1d4a";
    g.fillRect(x - w / 2 - 2, y - h / 2, w + 4, h);
    g.fillRect(x - w / 2, y - h / 2 - 2, w, h + 4);
    g.fillStyle = paper;
    g.fillRect(x - w / 2, y - h / 2, w, h);
    const p = round((a.x - R2(cam)) * s);
    g.fillStyle = "#2a1d4a";
    g.fillRect(p - 6, y + h / 2, 12, 4);
    g.fillRect(p - 4, y + h / 2 + 4, 8, 2);
    g.fillStyle = paper;
    g.fillRect(p - 4, y + h / 2, 8, 4);
    g.fillStyle = "#2a1d4a";
    g.fillRect(p - 2, y + h / 2 + 4, 4, 2);
    g.fillStyle = "#33204f";
    g.fillText(text, x, y + 1);
  }
  function flame(x, y) {
    for (let n = 0; n < (slow ? 10 : 20); n++) {
      const p = (t * 1.5 + n * 0.137) % 1,
        w = (1 - p) * 7 * (n % 2 ? 1 : 0.72),
        q = sin(t * 7 + n * 2.1) * (1 - p) * 3.4,
        z = max(1, round((1 - p) * 5));
      g.globalAlpha = 1 - p * 0.55;
      g.fillStyle =
        p < 0.22
          ? "#fff6c4"
          : p < 0.46
            ? "#ffd257"
            : p < 0.72
              ? "#ff9a3c"
              : "#f0592f";
      g.fillRect(
        round(x + q + ((n % 5) - 2) * w * 0.28 - z / 2),
        round(y - p * 23),
        z,
        z,
      );
    }
    g.globalAlpha = 1;
    if (r() < 0.12)
      P(
        x + (r() - 0.5) * 6,
        y - 18,
        (r() - 0.5) * 10,
        -22 - r() * 14,
        1,
        "#ffc65c",
        1,
        {},
      );
  }
  function smoke() {
    const x = 196 + O - cam,
      y = 500;
    if (x < -60 || x > vw + 40) return;
    for (let n = 0; n < 7; n++) {
      const p = (t * 0.12 + n / 7) % 1;
      g.globalAlpha = (1 - p) * 0.42 * min(1, p * 7);
      g.fillStyle = night ? "#a9a7e0" : "#ffffff";
      const z = 3 + p * 9;
      g.beginPath();
      g.arc(R2(x + p * 22 + sin(p * 7 + n) * 3), R2(y - p * 52), z, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  function sparks() {
    const off = cam * FF;
    g.save();
    g.translate(-off, 0);
    for (const q of rockets) {
      const p = q.t / q.m;
      for (let n = 0; n < 9; n++) {
        const pe = 1 - (1 - max(0, p - n * 0.018)) ** 2.2;
        g.globalAlpha = (1 - n / 9) * 0.9;
        g.fillStyle = n < 2 ? "#fff" : n < 5 ? "#ffe2a0" : "#ff9a4a";
        g.fillRect(
          R2(lerp(q.x, q.X, pe) + (n > 3 ? sin(n * 9 + t * 40) : 0)),
          R2(lerp(q.y, q.Y, pe)),
          n < 3 ? 2 : 1,
          2,
        );
      }
    }
    for (const w of fw) {
      const gl = max(0, 1 - w.t / 1.1);
      if (gl > 0) {
        const a = g.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.R * 1.9);
        a.addColorStop(0, w.c[1]);
        a.addColorStop(1, "rgba(0,0,0,0)");
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = gl * 0.5;
        g.fillStyle = a;
        g.fillRect(w.x - w.R * 1.9, w.y - w.R * 1.9, w.R * 3.8, w.R * 3.8);
        if (w.t < 0.12) {
          g.globalAlpha = 1 - w.t / 0.12;
          g.fillStyle = "#fff";
          g.fillRect(w.x - 5, w.y - 1.5, 10, 3);
          g.fillRect(w.x - 1.5, w.y - 5, 3, 10);
        }
        g.globalCompositeOperation = "source-over";
      }
      const fix = w.kind === "year" || w.kind === "heart",
        long = w.kind === "willow" || w.kind === "palm",
        N = slow ? 3 : long ? 8 : 5,
        far = (long ? 8 : 5) / N,
        lit = w.q.filter(
          (p) => p.l > 0 && (p.l / p.m >= 0.36 || sin(t * 26 + p.tw) >= -0.05),
        );
      let ink = "",
        dim = 0;
      const dot = (c, x, y, z) => {
        if (c !== ink) g.fillStyle = ink = c;
        g.fillRect(R2(x), R2(y), z, z);
      };
      for (const p of lit) dim += min(1, (p.l / p.m) * 2.6) / lit.length;
      g.globalAlpha = dim * (fix ? 0.2 : 0.15);
      for (let n = 0; n < lit.length; n += 2)
        if (lit[n].l / lit[n].m > 0.3)
          dot(lit[n].c[1], lit[n].x - 3, lit[n].y - 3, 7);
      for (let n = N; n > 0 && !fix; n--) {
        g.globalAlpha = dim * (1 - n / (N + 1)) * 0.78;
        for (const p of lit) {
          const e = 0.03 * p.w * far * n;
          dot(
            p.c[n > N / 2 ? 2 : 1],
            p.x - p.vx * e,
            p.y - (p.vy - w.g * 0.12 * far * n) * e,
            n < N / 2 ? 2 : 1,
          );
        }
      }
      let al = -1;
      for (const p of lit) {
        const k = p.l / p.m,
          v = min(1, Math.ceil(k * 13) / 5),
          z = k > 0.6 ? 3 : 2;
        if (v !== al) g.globalAlpha = al = v;
        dot(p.c[k > 0.74 ? 0 : k > 0.42 ? 1 : 2], p.x - z / 2, p.y - z / 2, z);
        if (p.tw > 7.4 && k < 0.5 && k > 0.1 && sin(t * 17 + p.tw) > 0.2) {
          g.fillStyle = ink = "#fff";
          g.fillRect(R2(p.x) - 2, R2(p.y), 5, 1);
          g.fillRect(R2(p.x), R2(p.y) - 2, 1, 5);
        }
      }
    }
    g.globalAlpha = 1;
    g.restore();
  }
  function fire(dt) {
    if (o.fire) {
      shoot -= dt;
      if (shoot <= 0) {
        if (nth % 6 === 5 && o.fire > 0.5) {
          launch(0.24);
          launch(0.76);
        } else launch();
        shoot = (0.3 + r() * 0.36) / o.fire;
      }
    }
    for (let i = rockets.length; i--;) {
      const q = rockets[i];
      q.t += dt;
      if (q.t >= q.m) {
        burst(q.X, q.Y, q.kind, q.c, q.R);
        rockets.splice(i, 1);
        const c = q.c[1];
        hue = [1, 3, 5].map((n) => parseInt(c.slice(n, n + 2), 16));
        boom = min(1, boom + 0.6);
      }
    }
    for (let i = fw.length; i--;) {
      const w = fw[i];
      w.t += dt;
      let any = 0;
      for (const p of w.q) {
        p.l -= dt;
        if (p.l <= 0) continue;
        any = 1;
        const d = Math.pow(w.d * 0.16, dt);
        p.vx *= d;
        p.vy =
          p.vy * d +
          w.g * dt * (w.kind === "year" || w.kind === "heart" ? 0.25 : 1);
        p.x += p.vx * dt * 2.6;
        p.y += p.vy * dt * 2.6;
      }
      if (!any) fw.splice(i, 1);
    }
    boom *= Math.pow(0.2, dt);
    const e = min(1, dt * 7);
    flash = flash.map((v, n) => v + ((n < 3 ? hue[n] : boom) - v) * e);
  }
  function tick(dt) {
    t += dt;
    for (const a of act) step(a, dt);
    for (let i = parts.length; i--;) {
      const p = parts[i];
      p.l -= dt;
      if (p.l <= 0) {
        parts.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gr) p.vy += p.gr * dt;
    }
    for (let i = prints.length; i--;) {
      prints[i].l -= dt;
      if (prints[i].l <= 0) prints.splice(i, 1);
    }
    if (o.fire || fw.length || rockets.length) fire(dt);
    lift += (liftTo - lift) * min(1, dt * 4.5);
    if (abs(liftTo - lift) < 0.2) lift = liftTo;
    top = base - lift;
    if (!drag && abs(vel) > 2) {
      cam = cl(cam + vel * dt, 0, WW - vw);
      vel *= Math.pow(0.02, dt);
    }
    if (follow && (pick || follow.out || !act.includes(follow))) follow = null;
    if (follow) aim = cl(follow.x - vw / 2, 0, WW - vw);
    if (aim != null && !drag) {
      cam += (aim - cam) * min(1, dt * 5.5);
      if (abs(aim - cam) < 0.3) aim = null;
    }
  }
  let acc = 0,
    nf = 0,
    since = 0;
  const loop = (now) => {
    if (!live) return;
    raf = requestAnimationFrame(loop);
    if (!vis || !ready || document.hidden) {
      last = since = now;
      acc = nf = 0;
      return;
    }
    const dt = min(0.05, (now - last) / 1000);
    last = now;
    const c0 = performance.now();
    tick(dt);
    draw();
    acc += performance.now() - c0;
    if (++nf === 60) {
      const m = acc / nf;
      slow = m > 22 ? 2 : m > 10 ? 1 : slow && m > 7 ? 1 : 0;
      pace((now - since) / nf);
      since = now;
      acc = 0;
      nf = 0;
    }
  };
  // Below 50 pictures a second for a while the map is drawn coarser. Where that does not help, for
  // example because the phone saves its battery, it goes back to the sharp one and stays there.
  let late = 0,
    before = 0,
    done = false;
  const pace = (gap) => {
    if (done || gap > 200) return;
    if (!soft) {
      late = gap > 20 ? late + 1 : 0;
      if (late < 3) return;
      if (softer() === dpr) done = true;
      else {
        soft = true;
        before = gap;
        late = 0;
      }
    } else if (++late === 3) {
      done = true;
      if (gap > before * 0.88) soft = false;
    }
  };
  let calm = 0;
  const settle = () => {
    if (follow) aim = cl(follow.x - vw / 2, 0, WW - vw);
    if (aim != null) cam = aim;
    aim = null;
    lift = liftTo;
    top = base - lift;
    for (const a of act) {
      a.z = 0;
      a.vz = 0;
      if (pick === a) a.st = hello(a);
      a.f = facing(a);
    }
    for (let i = act.length; i--;) if (act[i].out) act.splice(i, 1);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    clearInterval(calm);
    if (still.matches)
      calm = setInterval(() => {
        if (!live) return clearInterval(calm);
        if (!ready || document.hidden) return;
        settle();
        draw();
      }, 200);
    else {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };
  // somebody new drops from the sky into the middle of the view; the others make room
  // (or into the place of one that has just left)
  const spot = () => {
    let to = [cl(cam + vw / 2, 40, WW - 40), 728],
      bs = -1;
    for (let i = 0; i < 60; i++) {
      const x = cl(cam + vw * (0.12 + r() * 0.76), 40, WW - 40),
        y = 630 + r() * 112,
        q = free(x, y) ? room({}, x, y) : -1;
      if (q > bs) {
        bs = q;
        to = [x, y];
      }
    }
    return [...to, 34, 8];
  };
  const drop = (c, home) =>
    dress(o.url(c.id)).then(() => {
      if (!live) return null;
      const x = home ? home[0] : cl(cam + vw / 2, 40, WW - 40),
        a = Object.assign(make(c, home || [x, 728, 60, 8]), {
          x,
          y: home ? home[1] : 731,
          dir: 1,
          f: 1,
          st: "front",
          t: 0,
          len: 3.4,
          z: 330,
          vz: -40,
          bn: 20,
          born: 1,
          in: 1,
        });
      for (const b of act)
        if (
          abs(b.x - a.x) < (b.pair ? 98 : 62) &&
          abs(b.y - a.y) < 40 &&
          b !== pick
        ) {
          const d = b.x < a.x ? -1 : 1;
          b.tx = cl(a.x + d * ((b.pair ? 106 : 74) + r() * 34), 20, WW - 20);
          b.ty = cl(b.y + (b.y > a.y - 8 ? -26 : 0), HIGH, LOW);
          b.st = "walk";
          b.t = 0;
        }
      act.push(a);
      for (let i = 0; i < 26; i++) {
        const q = (i / 26) * TAU;
        P(
          a.x + cos(q) * 8,
          a.y - 20 + sin(q) * 8,
          cos(q) * (30 + r() * 30),
          sin(q) * (22 + r() * 22) - 10,
          1.6 + r() * 0.9,
          ["#ffe27a", "#ffffff", "#ff9fc4"][i % 3],
          1,
          { k: "s", w: r() * 6 },
        );
      }
      return a;
    });
  // out of sight one animal quietly takes the place of another; in sight it flies off first
  // Sheets nobody wears any more leave the memory of the phone.
  const tidy = () => {
    const used = new Set(
      act.filter((a) => a === pick || near(a, 340)).flatMap((a) => [a.u, a.u2]),
    );
    for (const [u, { picture }] of robes)
      if (picture && !used.has(u)) {
        picture.close?.();
        robes.delete(u);
      }
  };
  const swap = (a, c) =>
    dress(o.url(c.id)).then(() => {
      const i = act.indexOf(a);
      if (!live || i < 0 || a === pick || near(a)) return false;
      const b = make(c, a.home);
      b.x = a.x;
      b.y = a.y;
      b.in = 1;
      act[i] = b;
      tidy();
      if (hint === a) hint = null;
      return true;
    });
  const leave = (a) => {
    if (a !== pick && !a.out) {
      a.out = 0.01;
      a.st = hello(a);
      if (hint === a) hint = null;
    }
  };
  const pos = (e) => {
    const b = cv.getBoundingClientRect();
    return [
      ((e.clientX - b.left) * cw) / b.width / s,
      ((e.clientY - b.top) * ch) / b.height / s + top,
    ];
  };
  cv.style.touchAction = "pan-y pinch-zoom";
  cv.style.cursor = "grab";
  const letGo = () => {
    if (follow && hint === follow && !o.reads(hint.c)) hint = null;
    follow = null;
  };
  const dn = (e) => {
      const p = pos(e);
      drag = { p, cam, m: 0, x: p[0], t: performance.now() };
      vel = 0;
      aim = null;
      letGo();
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {}
    },
    mv = (e) => {
      if (!drag) return;
      const p = pos(e),
        n = performance.now(),
        d = drag.p[0] - p[0];
      drag.m = max(drag.m, abs(d));
      vel = lerp(vel, (drag.x - p[0]) / max(0.008, (n - drag.t) / 1000), 0.4);
      drag.x = p[0];
      drag.t = n;
      cam = cl(drag.cam + d, 0, WW - vw);
      if (still.matches) draw();
      if (pick && drag.m > 14) tap(null);
    };
  const up = (e) => {
    if (!drag) return;
    const p = pos(e),
      m = drag.m;
    drag = null;
    if (m >= 5) return;
    vel = 0;
    const x = p[0] + cam,
      y = p[1];
    let best = -1,
      bd = 1e9;
    act.forEach((a, i) => {
      if (!a.in || a.out) return;
      const h = a.m.top,
        dx = max(0, abs(a.x - x) - (a.pair ? SIDE : 0)),
        dy = a.y - y;
      if (dx < (a.sp === "alpaca" ? 25 : 21) && dy > -9 && dy < h + 9) {
        const d = dx + abs(dy - h / 2) * 0.6;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
    });
    tap(best < 0 ? null : act[best]);
  };
  // where the card can go: the camera slides sideways, and looks up when the card needs the room
  const place = (a) => {
    const c = cl(a.x - vw / 2, 0, WW - vw),
      T = base - liftTo;
    return {
      x: (a.x - c) * s,
      head: (a.y - a.m.top - T) * s,
      foot: (a.y - T) * s,
    };
  };
  const rise = (a) => {
    const head = (a.y - a.m.top - base) * s,
      foot = (a.y - base) * s;
    liftTo = cl(
      max(o.tilt || 0, min(o.room(a.c) - head, ch - 26 - foot) / s),
      0,
      base,
    );
  };
  const release = () => {
    const a = pick;
    pick = null;
    liftTo = min(base, o.tilt || 0);
    if (a) {
      a.st = "idle";
      a.len = 1.4;
      a.t = 0;
    }
  };
  const greet = (a, calm, len = 1.8) => {
    a.b = 0;
    a.st = hello(a);
    a.way = null;
    a.t = 0;
    a.len = a.pair ? dur(a, a.st) : len;
    if (calm) return;
    a.vz = 92;
    a.z = 0.1;
    if (a.pair) for (let n = 0; n < 16; n++) twinkle(a);
    else
      for (let n = 0; n < 7; n++)
        heart(a.x + (r() - 0.5) * 24, a.y - a.m.top * 0.8);
    puff(a, 4);
  };
  const tap = (a, calm) => {
    const reads = a && o.reads(a.c);
    if (pick && pick !== a) release();
    if (a) greet(a, calm);
    if (reads) {
      pick = a;
      hint = null;
      aim = cl(a.x - vw / 2, 0, WW - vw);
      rise(a);
    }
    o.onPick(reads ? a : null, reads ? place(a) : null);
  };
  cv.addEventListener("pointerdown", dn, { signal: off.signal });
  cv.addEventListener("pointermove", mv, { signal: off.signal });
  cv.addEventListener("pointerup", up, { signal: off.signal });
  cv.addEventListener(
    "pointercancel",
    () => {
      drag = null;
    },
    { signal: off.signal },
  );
  cv.addEventListener(
    "wheel",
    (e) => {
      const d = abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (d && !e.ctrlKey) {
        cam = cl(cam + d / s, 0, WW - vw);
        aim = null;
        letGo();
        if (pick) tap(null);
        e.preventDefault();
      }
    },
    { passive: false, signal: off.signal },
  );
  still.addEventListener("change", run, { signal: off.signal });
  const io = window.IntersectionObserver
    ? new IntersectionObserver((e) => {
        vis = e[e.length - 1].isIntersecting;
      })
    : null;
  io?.observe(cv);
  for (let i = 0; i < 60; i++) tick(0.05);
  run();
  return {
    act,
    tap,
    drop,
    swap,
    leave,
    release,
    near,
    spot,
    set: (q) => {
      const was = o.party,
        look = o.gaze,
        lit = o.fire;
      Object.assign(o, q);
      if ("tilt" in q && !pick) liftTo = min(base, o.tilt || 0);
      if (o.fire && !lit) {
        shoot = 0;
        nth = 0;
      }
      if (!!was !== !!o.party || !!look !== !!o.gaze)
        for (const a of act)
          if (a !== pick && !a.out && !a.vz) {
            a.st = "idle";
            a.t = 9;
            a.len = r() * 0.6;
          }
    },
    hint: (a) => {
      hint = a;
    },
    find: (a) => {
      if (pick) tap(null);
      follow = hint = a;
      vel = 0;
      greet(a, false, 4);
    },
    pan: (d) => {
      letGo();
      aim = cl((aim ?? cam) + d, 0, WW - vw);
      if (pick) tap(null);
    },
    look: (a) => {
      letGo();
      hint = a;
      aim = cl(a.x - vw / 2, 0, WW - vw);
    },
    stop: () => {
      live = false;
      off.abort();
      cancelAnimationFrame(raf);
      clearInterval(calm);
      clearInterval(rest);
      io?.disconnect();
    },
    stat: () => ({ slow, soft, cam, vw, s, top, n: act.length, fw: fw.length }),
  };
}
// the chosen animal strolls through the town, close up; it turns round whenever something changes
function stroll(cv, o) {
  const W = o.world,
    k = o.kind || "n",
    U = (n) => o.art(n, k),
    D = max(2, min(3, window.devicePixelRatio || 1));
  for (const n of ["ground-b", "mid-b", "front"]) pic(U(n));
  const g = cv.getContext("2d"),
    tm = cloth(150, 170),
    tg = tm.getContext("2d"),
    r = mul(5);
  let live = true,
    last = 0,
    t = 0,
    x = o.x || 690 + O,
    dir = 1,
    ph = 0,
    hold = 0,
    cw = 0,
    ch = 0,
    cur = null,
    f = 1,
    bits = [],
    hop = 0;
  const Y = o.y || 742;
  const spark = (n) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      bits.push([
        x + cos(a) * 14,
        Y - 34 + sin(a) * 20,
        cos(a) * (16 + r() * 22),
        sin(a) * (14 + r() * 18) - 6,
        1 + r() * 0.5,
        ["#ffe27a", "#ffffff", "#ff9fc4"][i % 3],
        r() * 6,
      ]);
    }
  };
  const draw = () => {
    const w = cv.clientWidth || 390,
      h = cv.clientHeight || 300;
    if (!w || !h) return;
    if (w !== cw || h !== ch) {
      cw = w;
      ch = h;
      cv.width = round(w * D);
      cv.height = round(h * D);
    }
    const z = cl(floor(((h - (o.head || 0)) / 124) * D) / D, 1, 3),
      vw = w / z,
      vh = h / z,
      cx = cl(x - vw / 2, 0, WW - vw),
      cy = min(WH - vh, Y - vh + (o.foot || 22)),
      q = D * z,
      R = (v) => round(v * q) / q;
    g.setTransform(q, 0, 0, q, 0, 0);
    g.imageSmoothingEnabled = false;
    g.fillStyle = k === "n" ? "#2c3478" : "#98c4e2";
    g.fillRect(0, 0, vw, vh);
    g.translate(-R(cx), -R(cy));
    let i;
    land(g, U, "ground", 452, cx, vw, 0);
    land(g, U, "mid", 300, cx, vw, 0);
    const fr = got(U("front")),
      put = (a) => {
        if (fr)
          for (const b of W.rects)
            if (
              a &&
              b.b <= Y &&
              b.k !== "balls" &&
              b.x < cx + vw &&
              b.x + b.w > cx
            )
              g.drawImage(fr, b.u, b.v, b.w, b.h, b.x, b.y, b.w, b.h);
      };
    put(true);
    const m = o.look();
    i = got(m.url);
    if (!i) pic(m.url);
    else cur = m;
    if (cur && (i = got(cur.url))) {
      const n =
          hold > 0 || abs(f) < 0.74
            ? cur.an.front[0]
            : cur.an.walk[0] + (floor(ph * cur.an.walk[1]) % cur.an.walk[1]),
        H = hop > 0 ? sin((1 - hop / 0.5) * PI) * 13 : 0,
        b = SH[cur.sp];
      g.globalAlpha = 0.34;
      g.fillStyle = "#100a2c";
      g.beginPath();
      g.ellipse(
        R(x) + 1,
        Y - 0.5,
        b[0] * (1 - H / 50),
        b[1] * (1 - H / 50),
        0,
        0,
        TAU,
      );
      g.fill();
      g.globalAlpha = 1;
      tg.clearRect(0, 0, 150, 170);
      tg.drawImage(
        i,
        (n % cur.c) * cur.w,
        floor(n / cur.c) * cur.h,
        cur.w,
        cur.h,
        0,
        0,
        cur.w,
        cur.h,
      );
      const sq = hop > 0.42 ? 0.92 : 1 + 0.012 * sin(t * 5);
      g.save();
      g.translate(R(x), Y - R(H));
      g.scale((f < 0 ? -1 : 1) * (2 - sq), sq);
      g.drawImage(tm, 0, 0, cur.w, cur.h, -cur.x, -cur.y, cur.w, cur.h);
      g.restore();
    }
    put(false);
    for (const p of bits) {
      g.globalAlpha = min(1, p[4] * 1.6);
      g.fillStyle = p[5];
      const X = R(p[0]),
        V = R(p[1]);
      g.fillRect(X, V, 1, 1);
      if (sin(p[6] + t * 9) > -0.2) {
        g.fillRect(X - 1, V, 3, 1);
        g.fillRect(X, V - 1, 1, 3);
      }
    }
    g.globalAlpha = 1;
  };
  const tick = (dt) => {
    t += dt;
    hop = max(0, hop - dt);
    if (hold > 0) hold -= dt;
    else if (cur) {
      x += dir * 25 * dt;
      ph = (ph + (25 * dt) / cur.s) % 1;
      if (x > (o.to || 1080 + O)) dir = -1;
      if (x < (o.from || 560 + O)) dir = 1;
    }
    f += cl(dir - f, -dt * 11, dt * 11);
    if (hold > 0) f = 1;
    for (let i = bits.length; i--;) {
      const p = bits[i];
      p[4] -= dt;
      p[0] += p[2] * dt;
      p[1] += p[3] * dt;
      if (p[4] <= 0) bits.splice(i, 1);
    }
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const loop = (n) => {
    if (!live) return;
    requestAnimationFrame(loop);
    const dt = min(0.05, (n - last) / 1000);
    if (o.fps && n - last < 1000 / o.fps - 3) return;
    last = n;
    if (!still.matches) tick(dt);
    draw();
  };
  requestAnimationFrame(loop);
  return {
    stop: () => {
      live = false;
    },
    show: (s2) => {
      hold = s2 ?? 1.5;
      hop = 0.5;
      spark(16);
    },
    hold: (v) => {
      hold = v;
    },
  };
}
export { mount, stroll, pic, firstOnes };
