"use client";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  useRef,
  useId,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Disc3,
  Gamepad2,
  LayoutGrid,
  MessagesSquare,
  MicVocal,
  Music2,
  Play,
  Radio,
  Search,
  Smartphone,
  TrainFront,
  Video,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { clips, firstSong, watch, type Clip } from "@/content/archive";
import { videos } from "@/content/videos";
import { dateLabel } from "@/lib/dateLabel";
const PlayerContext = createContext<{
  active: string;
  select: (id: string) => void;
}>({ active: "", select: () => {} });
// Mounted in template.tsx on purpose: the player is a modal over its own thumbnail,
// so leaving the page closes the video instead of carrying it along.
export function Playback({ children }: { children: ReactNode }) {
  const [active, setActive] = useState("");
  return (
    <PlayerContext.Provider value={{ active, select: setActive }}>
      {children}
    </PlayerContext.Provider>
  );
}
export const archive = [...clips, ...videos].sort((a, b) =>
  b.date.localeCompare(a.date),
);
const newest = archive.filter((c) => c.release);
// Music opens on this song. The rest follow, newest first.
const songs = [
  ...newest.filter((c) => c.id === firstSong),
  ...newest.filter((c) => c.id !== firstSong),
];
const icons: Record<string, LucideIcon> = {
  "Music Video": Clapperboard,
  "Shock Me Girls": Zap,
  Performance: MicVocal,
  "Official Content": BadgeCheck,
  "NAKA Channel": Gamepad2,
  "Behind the Scenes": Video,
  Interview: MessagesSquare,
  Live: Radio,
  "Shorts & Teaser": Smartphone,
  Fancam: Camera,
};
const categories = Object.keys(icons);
// The one introduction clip sits with the official content.
const categoryOf = (clip: Clip) =>
  clip.kind === "Introduction" ? "Official Content" : clip.kind;
const notes: Record<string, ReactNode> = {
  "Shock Me Girls": "ซีรีส์ รักช็อตใจ ยัยช็อตฟีล ที่แพรวรับบท “มินตรา”",
  "NAKA Channel": "รายการที่แพรวร่วมเล่น ปัจจุบันช่องใช้ชื่อ iAM ORIGINALS",
  Interview: (
    <>
      แพรวให้สัมภาษณ์กับช่องข่าวและรายการต่าง ๆ{" "}
      <Link href="/interviews">ดูรวมกับบทความ</Link>
    </>
  ),
  Fancam: "คลิปจากแฟน ๆ ที่ตามถ่ายแพรวบนเวที",
};
// How many of a kind show before the visitor asks for the rest.
const preview = 6;
// hqdefault exists for every video, so it is always the base. The large cover adds
// maxresdefault on top. YouTube answers a missing size with a 120px placeholder.
function Cover({ clip, large = false }: { clip: Clip; large?: boolean }) {
  const [sharp, setSharp] = useState(large);
  const [missing, setMissing] = useState(false);
  const url = "https://i.ytimg.com/vi/" + clip.id + "/";
  return (
    <>
      <Disc3 className="coverDisc" aria-hidden />
      {!missing && (
        <Image
          unoptimized
          fill
          loading={large ? "eager" : "lazy"}
          src={url + "hqdefault.jpg"}
          alt=""
          onError={() => setMissing(true)}
        />
      )}
      {sharp && (
        <Image
          unoptimized
          fill
          src={url + "maxresdefault.jpg"}
          alt=""
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth <= 120) setSharp(false);
          }}
          onError={() => setSharp(false)}
        />
      )}
    </>
  );
}
// Every clip by its kind, for the list beside the player: the opened one and its own kind
// first. The order holds while the player is open, so the list does not jump under the finger.
function playlist(clip: Clip) {
  const own = categoryOf(clip);
  const first = (c: Clip) => (c.id === clip.id ? 0 : 1);
  return [own, ...categories.filter((kind) => kind !== own)]
    .map((kind) => ({
      kind,
      clips: archive
        .filter((c) => categoryOf(c) === kind)
        .sort((a, b) => first(a) - first(b)),
    }))
    .filter(({ clips }) => clips.length);
}
function Kind({ name }: { name: string }) {
  const Icon = icons[name];
  return (
    <>
      <Icon size={16} aria-hidden />
      <span lang="en">{name}</span>
    </>
  );
}
function Cinema({
  clip: opened,
  origin,
  close,
}: {
  clip: Clip;
  origin: React.RefObject<HTMLButtonElement | null>;
  close: () => void;
}) {
  const [clip, setClip] = useState(opened);
  const [list] = useState(() => playlist(opened));
  const modal = useRef<HTMLDialogElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const tween = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const dialog = modal.current!,
      panel = pane.current!;
    dialog.showModal();
    // The browser would focus the player first, and YouTube then swallows Escape.
    dialog.querySelector<HTMLButtonElement>(".cinemaBar button")?.focus();
    const start = origin.current!.getBoundingClientRect();
    const end = panel.getBoundingClientRect();
    const x = start.left - end.left,
      y = start.top - end.top;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      tween.current = panel.animate(
        [
          {
            transform:
              "translate(" +
              x +
              "px," +
              y +
              "px) scale(" +
              start.width / end.width +
              ")",
          },
          { transform: "none" },
        ],
        { duration: 460, easing: "cubic-bezier(.2,.8,.22,1)", fill: "both" },
      );
    }
    return () => {
      tween.current?.cancel();
      dialog.close();
    };
  }, [origin]);
  function dismiss() {
    const dialog = modal.current;
    if (!dialog || dialog.dataset.closing) return;
    dialog.dataset.closing = "true";
    const animation = tween.current;
    if (!animation) {
      close();
      return;
    }
    const panel = pane.current!,
      start = getComputedStyle(panel).transform;
    animation.cancel();
    const end = origin.current!.getBoundingClientRect(),
      box = panel.getBoundingClientRect();
    tween.current = panel.animate(
      [
        { transform: start },
        {
          transform:
            "translate(" +
            (end.left - box.left) +
            "px," +
            (end.top - box.top) +
            "px) scale(" +
            end.width / box.width +
            ")",
        },
      ],
      { duration: 320, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" },
    );
    tween.current.onfinish = close;
  }
  return (
    <dialog
      ref={modal}
      className="cinema"
      aria-label={clip.title}
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className="cinemaGlow" aria-hidden="true">
        <Cover key={clip.id} clip={clip} />
      </div>
      <div className="cinemaPanel">
        <div className="cinemaBar">
          <TrainFront size={20} aria-hidden />
          <span lang="en">Now playing</span>
          <span className="cinemaKind">
            <Kind name={categoryOf(clip)} />
          </span>
          <button onClick={dismiss} aria-label="ปิดวิดีโอ">
            <X size={22} />
          </button>
        </div>
        <div className="cinemaFrame" ref={pane}>
          <Cover key={clip.id} clip={clip} large />

          <iframe
            key={"play-" + clip.id}
            title={clip.title + " · " + clip.kind}
            src={
              "https://www.youtube-nocookie.com/embed/" +
              clip.id +
              "?autoplay=1&playsinline=1&rel=0"
            }
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        {/* Scrolls on its own, so the film stays in view. */}
        <div className="cinemaMore">
          <div className="cinemaInfo">
            <div aria-live="polite">
              <p>
                <time dateTime={clip.date}>{dateLabel(clip.date)}</time>
              </p>
              <h2>{clip.title}</h2>
              <p>{clip.info}</p>
            </div>
            <div className="cinemaLinks">
              {clip.stream && (
                <a href={clip.stream} target="_blank" rel="noopener noreferrer">
                  <Music2 size={17} aria-hidden /> ฟังเพลง
                </a>
              )}
              <a
                href={watch(clip.id)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="ดูบน YouTube"
              >
                YouTube <ArrowUpRight size={17} aria-hidden />
              </a>
            </div>
          </div>
          <section className="cinemaNext" aria-label="เลือกคลิปอื่น">
            <h3>เลือกคลิปอื่น</h3>
            {list.map(({ kind, clips }) => (
              <div key={kind} className="cinemaGroup">
                <h4 className="cinemaKind">
                  <Kind name={kind} />
                  <small>{clips.length}</small>
                </h4>
                <div>
                  {clips.map((c) => (
                    <button
                      key={c.id}
                      aria-label={"เล่น " + c.title + " · " + c.kind}
                      aria-current={c.id === clip.id ? "true" : undefined}
                      onClick={() => setClip(c)}
                    >
                      <span className="cinemaStill">
                        <Cover clip={c} />
                        <Play size={16} fill="currentColor" aria-hidden />
                      </span>
                      <span>
                        <strong>{c.title}</strong>
                        <small>
                          {c.id === clip.id ? "กำลังเล่น" : dateLabel(c.date)}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </dialog>
  );
}
export function Player({
  clip,
  featured = false,
  intro = false,
  small = false,
}: {
  clip: Clip;
  featured?: boolean;
  intro?: boolean;
  /** Title only, for a shelf of episodes. */
  small?: boolean;
}) {
  const { active, select } = useContext(PlayerContext),
    id = useId(),
    playing = active === id;
  const origin = useRef<HTMLButtonElement>(null);
  return (
    <article
      className={[
        "screen videoTicket",
        featured ? "feature" : intro ? "introClip" : small ? "episode" : "",
      ].join(" ")}
    >
      <div className="screenFrame">
        <button
          ref={origin}
          aria-haspopup="dialog"
          className="thumb"
          aria-label={"เล่น " + clip.title + " · " + clip.kind}
          onClick={() => select(id)}
        >
          <Cover key={clip.id} clip={clip} large={featured} />
          <span className="playDisc">
            <Play fill="currentColor" size={featured ? 23 : 21} />
            <span aria-hidden="true">เล่น</span>
          </span>
        </button>
      </div>
      {playing && (
        <Cinema clip={clip} origin={origin} close={() => select("")} />
      )}
      {small ? (
        <div className="screenInfo">
          <h3>{clip.title}</h3>
        </div>
      ) : (
        <div className="screenInfo">
          <div>
            <div className="clipMeta">
              <TrainFront size={17} aria-hidden />
              {clip.kind}
              <span aria-hidden>·</span>
              <time dateTime={clip.date}>{dateLabel(clip.date)}</time>
            </div>
            <h3>{clip.title}</h3>
            {!intro && <p>{clip.info}</p>}
            {featured && (
              <div className="soundRail" aria-hidden>
                {[
                  8, 15, 10, 21, 14, 25, 12, 8, 18, 24, 12, 6, 14, 22, 9, 15, 6,
                ].map((height, i) => (
                  <i
                    key={i}
                    style={{ height, animationDelay: -i * 0.17 + "s" }}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="clipActions">
            <a
              href={watch(clip.id)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={"ดู " + clip.title + " บน YouTube"}
            >
              <svg width="21" viewBox="0 0 24 18" aria-hidden>
                <rect width="24" height="18" rx="5" fill="#e83d51" />
                <path d="M10 5L17 9L10 13Z" fill="white" />
              </svg>
              YouTube
              <ArrowUpRight size={16} />
            </a>
            {clip.stream && (
              <a href={clip.stream} target="_blank" rel="noopener noreferrer">
                ฟังเพลง
                <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
export function Introduction() {
  const clip = clips.find((c) => c.kind === "Introduction");
  return clip ? <Player clip={clip} intro /> : null;
}
export function Tabs({
  items,
  value,
  change,
  label,
}: {
  items: string[];
  value: string;
  change: (v: string) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="mediaTabs">
      {items.map((it) => (
        <button key={it} aria-pressed={it === value} onClick={() => change(it)}>
          {it === "All" ? "ทั้งหมด" : it}
        </button>
      ))}
    </div>
  );
}
function Music({ compact }: { compact: boolean }) {
  const [year, setYear] = useState("All"),
    [kind, setKind] = useState("All"),
    [current, setCurrent] = useState(0),
    [live, setLive] = useState(false);
  const { select } = useContext(PlayerContext);
  const picker = useRef<HTMLDivElement>(null);
  const years = [...new Set(songs.map((c) => c.date.slice(0, 4)))],
    types = [...new Set(songs.map((c) => c.release!))];
  const list = songs.filter(
    (c) =>
      (year === "All" || c.date.startsWith(year)) &&
      (kind === "All" || kind === c.release),
  );
  const song = list[current],
    performance = videos.find((c) => c.songId === song?.id);
  function pick(i: number) {
    setCurrent(i);
    setLive(false);
    select("");
    // On a phone the songs scroll sideways. Bring the chosen one into view.
    const box = picker.current,
      choice = box?.children[i] as HTMLElement | undefined;
    if (box && choice)
      box.scrollTo({ left: choice.offsetLeft - box.offsetLeft - 16 });
  }
  return (
    <div className="musicLibrary">
      {!compact && (
        <div className="mediaToolbar">
          <Tabs
            label="ปีที่เผยแพร่"
            items={["All", ...years]}
            value={year}
            change={(v) => {
              setYear(v);
              pick(0);
            }}
          />
          {types.length > 1 && (
            <Tabs
              label="ประเภทผลงาน"
              items={["All", ...types]}
              value={kind}
              change={(v) => {
                setKind(v);
                pick(0);
              }}
            />
          )}
        </div>
      )}
      {!song ? (
        <p role="status">ไม่พบผลงานตามตัวกรองนี้</p>
      ) : (
        <>
          <div className="versionBar">
            {performance && (
              <Tabs
                label="เวอร์ชันวิดีโอ"
                items={["Music Video", "Performance"]}
                value={live ? "Performance" : "Music Video"}
                change={(v) => {
                  if ((v === "Performance") !== live) {
                    setLive(v === "Performance");
                    select("");
                  }
                }}
              />
            )}
            {!compact && list.length > 1 && (
              <div className="songNav">
                <button
                  aria-label="เพลงก่อนหน้า"
                  onClick={() =>
                    pick((current + list.length - 1) % list.length)
                  }
                >
                  <ChevronLeft />
                </button>
                <span aria-live="polite">
                  {current + 1} / {list.length}
                </span>
                <button
                  aria-label="เพลงถัดไป"
                  onClick={() => pick((current + 1) % list.length)}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </div>
          <Player
            key={song.id + live}
            clip={live && performance ? performance : song}
            featured
          />
          {list.length > 1 && (
            <div className="trackPicker">
              <div ref={picker}>
                {list.map((s, i) => (
                  <button
                    className="trackChoice"
                    key={s.id}
                    aria-pressed={current === i}
                    onClick={() => {
                      if (current !== i) pick(i);
                    }}
                  >
                    <span className="trackImage">
                      <Cover clip={s} />
                    </span>
                    <span>
                      <small>
                        {s.release} · {s.date.slice(0, 4)}
                      </small>
                      <strong>{s.title}</strong>
                    </span>
                    {current === i && <Music2 size={18} />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
export function Library({
  music = false,
  compact = false,
}: {
  music?: boolean;
  compact?: boolean;
}) {
  const [query, setQuery] = useState(""),
    [kind, setKind] = useState("All");
  const top = useRef<HTMLDivElement>(null);
  const filters = useRef<HTMLDivElement>(null);
  // On a phone the kinds scroll sideways. Keep the chosen one in view.
  useEffect(() => {
    const box = filters.current;
    const button = box?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (!box || !button) return;
    box.scrollTo({
      left: button.offsetLeft - (box.clientWidth - button.offsetWidth) / 2,
    });
  }, [kind]);
  function choose(next: string) {
    setKind(next);
    history.replaceState(
      null,
      "",
      next === "All"
        ? location.pathname
        : "?" + new URLSearchParams({ kind: next }),
    );
  }
  // A link can open the page on one kind: /videos?kind=Fancam
  useEffect(() => {
    if (compact || music) return;
    const wanted = new URLSearchParams(location.search).get("kind");
    if (wanted && categories.includes(wanted))
      queueMicrotask(() => setKind(wanted));
  }, [compact, music]);
  if (music) return <Music compact={compact} />;
  const searching = query.trim() !== "";
  const browsing = kind === "All" && !searching;
  // The newest music video opens the page, until the visitor starts to filter.
  const lead = !compact && browsing ? newest[0] : undefined;
  const visible = archive.filter(
    (c) =>
      (compact
        ? c.kind === "Official Content"
        : kind === "All" || categoryOf(c) === kind) &&
      [c.title, c.info, c.kind, c.date]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="archiveLibrary" ref={top}>
      {!compact && (
        <div className="videoFinder">
          <label className="videoSearch">
            <Search size={19} aria-hidden />
            <input
              type="search"
              aria-label="ค้นหาวิดีโอ"
              placeholder="ค้นหาจากชื่อเพลง รายการ หรืองาน"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {searching && (
              <button
                type="button"
                aria-label="ล้างคำค้น"
                onClick={(e) => {
                  setQuery("");
                  e.currentTarget.parentElement
                    ?.querySelector("input")
                    ?.focus();
                }}
              >
                <X size={18} aria-hidden />
              </button>
            )}
          </label>
          <div
            className="kindGrid"
            role="group"
            aria-label="หมวดวิดีโอ"
            ref={filters}
          >
            {["All", ...categories].map((item) => {
              const Icon = icons[item] ?? LayoutGrid;
              return (
                <button
                  key={item}
                  aria-pressed={item === kind}
                  onClick={() => choose(item)}
                >
                  <Icon size={19} aria-hidden />
                  <span>{item === "All" ? "ทั้งหมด" : item}</span>
                  <small aria-hidden>
                    {item === "All"
                      ? archive.length
                      : archive.filter((c) => categoryOf(c) === item).length}
                  </small>
                </button>
              );
            })}
          </div>
          <p className="found" role="status">
            {searching &&
              visible.length > 0 &&
              "พบ " +
                visible.length +
                " คลิป" +
                (kind === "All" ? "" : " ใน " + kind)}
          </p>
        </div>
      )}
      {lead && (
        <div className="leadFilm">
          <Player clip={lead} featured />
        </div>
      )}
      {categories.map((category) => {
        const group = visible.filter(
          (c) => categoryOf(c) === category && c !== lead,
        );
        if (!group.length) return null;
        const shown = group.slice(
          0,
          compact ? 2 : browsing ? preview : undefined,
        );
        const Icon = icons[category];
        return (
          <section key={category} className="clipGroup" aria-label={category}>
            {!compact && (
              <h2>
                <Icon size={22} aria-hidden />
                {category}
                <small>{group.length}</small>
              </h2>
            )}
            {!compact && notes[category] && (
              <p className="clipNote">{notes[category]}</p>
            )}
            <div className="videoGrid">
              {shown.map((c) => (
                <Player key={c.id} clip={c} />
              ))}
            </div>
            {!compact && shown.length < group.length && (
              <button
                className="btn moreClips"
                onClick={() => {
                  choose(category);
                  top.current?.scrollIntoView();
                }}
              >
                ดู {category} ทั้งหมด {group.length} คลิป
              </button>
            )}
          </section>
        );
      })}
      {!visible.length && (
        <div className="emptyClips" role="status">
          ไม่พบวิดีโอที่ตรงกัน
          <button
            className="btn"
            onClick={() => {
              setQuery("");
              choose("All");
            }}
          >
            ล้างตัวกรอง
          </button>
        </div>
      )}
    </div>
  );
}
