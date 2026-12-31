import { useCallback, useEffect, useRef, useState } from "react";
import {
  firstOnes,
  mount,
  pic,
  type Animal,
  type LiveMap,
  type Place,
} from "./map/live";
import { mapArt, sheetOf, sheetUrl, wearOf } from "./map/looks";
import {
  digits,
  firstDay,
  moodAt,
  newYear,
  phaseAt,
  secondsLeft,
} from "./map/time";
import {
  middle,
  most,
  settle,
  stars,
  tells,
  type Post,
  type Someone,
} from "./map/town";
import world from "./map/world.json";
import { fetchPosts, written } from "./list";
import { keepOwn, pictureOf, readOwn, saveOwn, type Own } from "./own";
import { Find, Portrait } from "./Find";
import { Cross, Glass } from "./icons";
import { Full, Wall } from "./Wall";
import { Write } from "./Write";

const fromPost = (post: Post): Someone => ({
  id: post.look,
  wear: wearOf(post.look),
  name: post.name,
  post,
});
const fromOwn = (own: Own): Someone => ({ ...fromPost(own), mine: true });

// The countdown follows the server's clock, because phones can be some seconds off.
// ?at=ten and ?at=morning show those moments before they come.
const previews: Record<string, number> = {
  ten: newYear - 14_000,
  morning: newYear + 8.5 * 3600_000,
};
function useClock() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let shift = 0;
    const tick = () => {
      clearTimeout(timer);
      const time = Date.now() + shift;
      setNow(time);
      timer = setTimeout(tick, 1004 - (time % 1000));
    };
    const at = previews[new URLSearchParams(location.search).get("at") ?? ""];
    if (at) shift = at - Date.now();
    else {
      const asked = performance.now();
      fetch("/countdown2026/now", { cache: "no-store" })
        .then((answer) => answer.text())
        .then((text) => {
          const trip = performance.now() - asked;
          const gap = Number(text) + trip / 2 - Date.now();
          if (trip < 5000 && Math.abs(gap) > 250) {
            shift = gap;
            tick();
          }
        })
        .catch(() => {});
    }
    tick();
    return () => clearTimeout(timer);
  }, []);
  return now;
}

type Open = { who: Someone; place: Place; height: number; width: number };

export function Town() {
  const now = useClock();
  const canvas = useRef<HTMLCanvasElement>(null);
  const map = useRef<LiveMap<Someone> | null>(null);
  const posts = useRef<Post[]>([]);
  const shown = useRef(new Map<string, number>());
  const arrivals = useRef<Someone[]>([]);
  const busy = useRef(false);
  const clock = useRef(0);
  const [open, setOpen] = useState<Open | null>(null);
  const [writing, setWriting] = useState(false);
  const [finding, setFinding] = useState<Animal<Someone>[] | null>(null);
  // The wall of everything that was written. Null until the list is here.
  const [letters, setLetters] = useState<Post[] | null>(null);
  const [reading, setReading] = useState(false);
  // The look of the visitor's own animal, once it is on the map.
  const [mine, setMine] = useState("");
  const visit = useRef(0);
  const [closed, setClosed] = useState(false);
  // How many people have joined. Zero until the list is here.
  const [people, setPeople] = useState(0);
  const [sent, setSent] = useState(false);
  const [full, setFull] = useState<string | null>(null);
  const [readers, setReaders] = useState<Animal<Someone>[]>([]);
  const [ready, setReady] = useState<string | null>(null);

  const phase = now === null ? null : phaseAt(now);
  const kind = phase === null ? null : phase === "day" ? "m" : "n";
  const mood = now === null ? null : JSON.stringify(moodAt(now));
  useEffect(() => {
    clock.current = now ?? 0;
  }, [now]);
  useEffect(() => {
    busy.current = writing || !!open || !!finding || reading;
  }, [writing, open, finding, reading]);

  // The town itself. Night and day are two pictures, so it starts again when the sun comes up.
  useEffect(() => {
    if (!kind) return;
    let stopped = false;
    let live: LiveMap<Someone> | null = null;
    // The pictures start loading now. The messages arrive in the meantime.
    for (const layer of firstOnes(innerWidth)) pic(mapArt(layer, kind));
    const timers: ReturnType<typeof setInterval>[] = [];
    const known = new Set<string>();
    const listReaders = () => {
      setReaders(live!.act.filter((a) => tells(a.c) && !a.out));
      setMine(live!.act.find((a) => a.c.mine && !a.out)?.c.id ?? "");
    };
    const mark = (list: Someone[]) => {
      for (const { post } of list)
        if (post) shown.current.set(post.id, clock.current);
    };

    const take = (list: Post[]) => {
      const mine = new Set(readOwn().map((own) => own.id));
      const fresh = list.filter((p) => !known.has(p.id) && !mine.has(p.id));
      posts.current = list.filter((p) => !mine.has(p.id));
      for (const post of list) known.add(post.id);
      return fresh;
    };
    // The wall stays as it is while somebody reads.
    const hang = () => setLetters((was) => was ?? written(posts.current));
    // One's own may not be on the list yet.
    const count = (list: Post[]) =>
      setPeople(new Set([...list, ...readOwn()].map((p) => p.id)).size);
    const begin = (list: Post[]) => {
      take(list);
      const own = readOwn().map(fromOwn);
      const cast = settle([...own, ...posts.current.map(fromPost)]);
      mark(cast);
      const element = canvas.current!;
      live = map.current = mount<Someone>(element, {
        world: world[kind],
        kind,
        art: mapArt,
        meta: sheetOf,
        url: sheetUrl,
        cast: [stars, ...cast],
        x: middle,
        seed: 7 + (Date.now() % 1000),
        sleepy: kind === "m" && firstDay(clock.current),
        font: getComputedStyle(element).fontFamily,
        hintText: "แตะเพื่ออ่าน",
        mineText: "ของฉัน",
        ...moodAt(clock.current),
        onReady: () => setReady(kind),
        reads: tells,
        room: (c) => roomFor(c, element),
        onPick: (animal, place) =>
          setOpen(
            animal && place
              ? {
                  who: animal.c,
                  place,
                  height: element.clientHeight,
                  width: element.clientWidth,
                }
              : null,
          ),
      });
      live.hint(live.act.find((a) => tells(a.c)) ?? null);
      listReaders();
    };

    const others = () =>
      live!.act.filter((a) => a.c.post && !a.c.mine && !a.out);
    const oldest = (list: Animal<Someone>[]): Animal<Someone> | undefined =>
      list.sort(
        (a, b) =>
          (shown.current.get(a.c.post?.id ?? "") ?? 0) -
          (shown.current.get(b.c.post?.id ?? "") ?? 0),
      )[0];

    // One newcomer at a time, and only while somebody is looking at the map.
    const arrive = async () => {
      if (!live || busy.current || document.hidden) return;
      const next = arrivals.current.shift();
      if (!next) return;
      mark([next]);
      if (live.act.length > most) {
        // The town is full. The one who has been here the longest goes home for a while.
        const out =
          oldest(others().filter((a) => live!.near(a, -24))) ??
          oldest(others());
        if (out) live.leave(out);
        await new Promise((done) => setTimeout(done, 900));
        if (stopped) return;
      }
      const animal = await live.drop(next, live.spot());
      if (stopped) return;
      if (animal && live.act.every((a) => a === animal || !tells(a.c)))
        live.hint(tells(animal.c) ? animal : null);
      listReaders();
    };
    // Everybody gets a turn when there are more messages than places.
    const turn = async () => {
      if (!live || busy.current || document.hidden || arrivals.current.length)
        return;
      const here = new Set(live.act.map((a) => a.c.post?.id));
      const next = posts.current
        .filter((p) => !here.has(p.id))
        .sort(
          (a, b) =>
            (shown.current.get(a.id) ?? 0) - (shown.current.get(b.id) ?? 0),
        )[0];
      if (!next) return;
      const hidden = oldest(others().filter((a) => !live!.near(a)));
      if (hidden && live.act.length > most) {
        mark([fromPost(next)]);
        await live.swap(hidden, fromPost(next));
        if (!stopped) listReaders();
      } else arrivals.current.push(fromPost(next));
    };
    const look = async () => {
      if (document.hidden) return;
      const answer = await fetchPosts();
      if (!answer || stopped || !live) return;
      setClosed(answer.closed);
      const list = answer.posts;
      const ids = new Set(list.map((p) => p.id));
      keepOwn(ids);
      count(list);
      const fresh = take(list);
      hang();
      arrivals.current.push(...fresh.slice(0, 40).reverse().map(fromPost));
      // A message that was taken down leaves the map as well.
      for (const { id } of readOwn()) ids.add(id);
      for (const a of [...live.act])
        if (a.c.post && !ids.has(a.c.post.id)) live.leave(a);
      listReaders();
    };
    // Back from another tab or app: what changed in the meantime shows at once.
    document.addEventListener("visibilitychange", look);

    // The town shows up even when the messages are slow. It fills at once when they come.
    const late = setTimeout(() => begin([]), 2500);
    fetchPosts().then((answer) => {
      clearTimeout(late);
      if (stopped || (live && !answer)) return;
      setClosed(answer?.closed ?? false);
      if (answer) {
        keepOwn(new Set(answer.posts.map((p) => p.id)));
        count(answer.posts);
      }
      live?.stop();
      begin(answer?.posts ?? []);
      if (answer) hang();
    });
    timers.push(
      setInterval(arrive, 2600),
      setInterval(turn, 9000),
      setInterval(look, 60_000 + Math.random() * 25_000),
    );
    return () => {
      stopped = true;
      clearTimeout(late);
      document.removeEventListener("visibilitychange", look);
      timers.forEach(clearInterval);
      live?.stop();
      map.current = null;
      setOpen(null);
    };
  }, [kind]);

  useEffect(() => {
    if (mood) map.current?.set(JSON.parse(mood));
  }, [mood]);
  // Nobody should miss the last ten seconds behind an open message.
  useEffect(() => {
    if (phase !== "ten" && phase !== "party") return;
    map.current?.tap(null);
    map.current?.hint(null);
  }, [phase]);

  // The screen stays on around midnight, so nobody finds it dark when the fireworks start.
  const awake = now !== null && Math.abs(now - newYear) < 4 * 60_000;
  useEffect(() => {
    if (!awake || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let over = false;
    const hold = async () => {
      if (document.hidden || over) return;
      lock = await navigator.wakeLock.request("screen").catch(() => undefined);
      if (over) lock?.release();
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", hold);
      lock?.release();
    };
  }, [awake]);

  const close = useCallback(() => {
    map.current?.release();
    setOpen(null);
  }, []);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      setFinding(null);
      setReading(false);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [close]);
  const closeFull = useCallback(() => setFull(null), []);

  const write = () => {
    close();
    setSent(false);
    setWriting(true);
  };
  const arrived = (own: Own) => {
    saveOwn(own);
    setWriting(false);
    setSent(true);
    setPeople((n) => n + 1);
    map.current?.drop(fromOwn(own)).then((animal) => {
      if (!animal) return;
      setMine(own.look);
      if (tells(animal.c)) setReaders((list) => [...list, animal]);
    });
  };
  const search = () => {
    close();
    setFinding(map.current?.act.filter((a) => !a.out) ?? []);
  };
  const goTo = (animal: Animal<Someone>) => {
    setFinding(null);
    map.current?.find(animal);
  };
  // Somebody with several animals visits one after the other.
  const goToMine = () => {
    const own = map.current?.act.filter((a) => a.c.mine && !a.out) ?? [];
    if (own.length) goTo(own[visit.current++ % own.length]);
  };
  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => setSent(false), 9000);
    return () => clearTimeout(timer);
  }, [sent]);

  const quiet = !open && !writing && !finding && !reading;
  const greeting = phase !== null && phase !== "count" && phase !== "ten";
  return (
    <main className={"town" + (kind === "m" ? " isDay" : "")}>
      <h1 className="unseen">รีวิว 2026 กับแพรว</h1>
      <canvas
        key={kind ?? "wait"}
        ref={canvas}
        className={
          "map" + (ready === kind ? " ready" : "") + (reading ? " away" : "")
        }
        role="img"
        aria-label="เมืองริมน้ำคืนข้ามปี แพรวกับโมเน่ต์เดินเล่นด้วยกัน ลากซ้ายขวาเพื่อดูรอบๆ แตะตัวละครเพื่ออ่านข้อความ"
        tabIndex={0}
        onKeyDown={(event) => {
          const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (way) map.current?.pan(way * 160);
        }}
      />

      {quiet && phase === "ten" && now !== null && (
        <div className="lastTen" role="timer" aria-live="assertive">
          <span key={secondsLeft(now)}>{secondsLeft(now)}</span>
        </div>
      )}
      {quiet && !(phase === "ten") && (
        <div className="sky">
          {sent ? (
            <div role="status">
              <strong className="big">มาถึงแล้ว</strong>
              <p>เพื่อนๆ ที่เปิดแผนที่อยู่จะเห็นตัวนี้ด้วย</p>
            </div>
          ) : greeting ? (
            <div>
              <strong className="hello">สวัสดีปีใหม่</strong>
              {now !== null && firstDay(now) && <p>1 มกราคม 2027</p>}
              {people > 0 && (
                <p className="people">
                  เข้าร่วมแล้ว <b>{people}</b> คน
                </p>
              )}
            </div>
          ) : (
            <>
              <p>อีกเท่านี้ก็ปี 2027 แล้ว</p>
              <div className="digits" role="timer">
                {[...(now === null ? "--:--:--" : digits(now))].map((d, i) => (
                  <span key={i} className={d === ":" ? "colon" : ""}>
                    {d === "-" ? "" : d}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {quiet && ready && phase !== "ten" && phase !== "party" && (
        <button
          type="button"
          className="side corner"
          aria-label="อ่านจดหมายถึงแพรวทั้งหมด"
          onClick={() => {
            close();
            setLetters((was) => was && written(posts.current));
            setReading(true);
          }}
        >
          <span aria-hidden="true" className="postbox" />
          <span>จดหมาย</span>
        </button>
      )}
      {quiet && ready && phase !== "ten" && phase !== "party" && (
        <div className="foot">
          {mine && (
            <button
              type="button"
              className="side"
              aria-label="ไปหาตัวของฉัน"
              onClick={goToMine}
            >
              <Portrait look={mine} height={34} />
              <span>ตัวฉัน</span>
            </button>
          )}
          {!closed && (
            <button type="button" className="main" onClick={write}>
              <span>สร้างตัวละคร</span>
            </button>
          )}
          <button
            type="button"
            className="side"
            aria-label="ค้นหาตัวละคร"
            onClick={search}
          >
            <Glass />
            <span>ค้นหา</span>
          </button>
        </div>
      )}

      {quiet && (
        <ul className="unseen" aria-label="ข้อความบนแผนที่">
          {readers.map((animal, i) => (
            <li key={i}>
              <button
                type="button"
                onFocus={() => map.current?.look(animal)}
                onClick={() => map.current?.tap(animal)}
              >
                {animal.c.post?.text ? "อ่านข้อความของ " : "ดูภาพของ "}
                {animal.c.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <Card open={open} onClose={close} onFull={(src) => setFull(src)} />
      )}
      {full && <Full src={full} onClose={closeFull} />}
      {reading && <Wall letters={letters} onClose={() => setReading(false)} />}
      {finding && (
        <Find people={finding} onClose={() => setFinding(null)} onFind={goTo} />
      )}
      {writing && (
        <Write
          kind={kind ?? "n"}
          onClose={() => setWriting(false)}
          onSent={arrived}
        />
      )}
    </main>
  );
}

// How much height the card wants, so the camera can look up when the screen is short.
const wide = 760;
const pictureHeight = (height: number) =>
  Math.round(Math.max(130, Math.min(240, height * 0.29)));
function roomFor(who: Someone, element: HTMLElement) {
  if (element.clientWidth >= wide) return 300;
  const text = who.post?.text ?? "";
  const marks = /[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g;
  const letters = text.replace(marks, "").length;
  const lines = Math.ceil((letters * 9.4) / (element.clientWidth - 70));
  const photo = who.post?.photo ? pictureHeight(element.clientHeight) : 0;
  return 40 + 56 + photo + (lines && lines * 29 + 36);
}

function Card({
  open: { who, place, height, width },
  onClose,
  onFull,
}: {
  open: Open;
  onClose: () => void;
  onFull: (src: string) => void;
}) {
  const isWide = width >= wide;
  const photo = who.post ? pictureOf(who.post) : "";
  const bottom = Math.max(18, Math.round(height - place.head + 23));
  const cardWidth = isWide ? (photo ? 580 : 420) : width - 34;
  const left = isWide
    ? Math.max(20, Math.min(width - cardWidth - 20, place.x - cardWidth / 2))
    : 17;
  const tail = Math.max(14, Math.min(cardWidth - 42, place.x - left - 14));
  const picture = photo && (
    <button
      type="button"
      className="photo"
      aria-label="ดูภาพเต็ม"
      style={isWide ? undefined : { height: pictureHeight(height) }}
      onClick={() => onFull(photo)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo} alt={"ภาพจาก " + who.name} />
    </button>
  );
  return (
    <section
      role="dialog"
      aria-label={(who.post?.text ? "ข้อความจาก " : "ภาพจาก ") + who.name}
      className={"card" + (isWide && photo ? " beside" : "")}
      style={{
        left,
        width: cardWidth,
        bottom,
        maxHeight: height - bottom - 14,
      }}
    >
      {isWide && picture}
      <div className="says">
        <header>
          <h2>{who.name}</h2>
          <button
            type="button"
            className="small"
            aria-label="ปิดข้อความ"
            autoFocus
            onClick={onClose}
          >
            <Cross />
          </button>
        </header>
        <div className="body">
          {!isWide && picture}
          {who.post?.text && <p>{who.post.text}</p>}
        </div>
      </div>
      <svg
        className="tail"
        aria-hidden="true"
        width="28"
        height="20"
        viewBox="0 0 28 20"
        shapeRendering="crispEdges"
        style={{ left: tail }}
      >
        <path fill="#2a1d4a" d="M0 0h28v6h-4v5h-4v5h-4v4h-4v-4H8v-5H4V6H0z" />
        <path fill="#fffaf0" d="M3 0h22v3h-4v5h-4v5h-3v3h-1v-3h-2V8H7V3H3z" />
      </svg>
    </section>
  );
}
