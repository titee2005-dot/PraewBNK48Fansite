"use client";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useRef,
  useId,
  type ReactNode,
} from "react";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  Music2,
  Play,
  Search,
  TrainFront,
  X,
} from "lucide-react";
import { clips, performances, watch, type Clip } from "@/content/archive";
const PlayerContext = createContext<{
  active: string;
  select: (id: string) => void;
}>({ active: "", select: () => {} });
export function Playback({ children }: { children: ReactNode }) {
  const [active, select] = useState("");
  return (
    <PlayerContext.Provider value={{ active, select }}>
      {children}
    </PlayerContext.Provider>
  );
}
const songs = clips.filter((c) => c.release).reverse();
const archive = [...clips, ...performances].sort((a, b) =>
  b.date.localeCompare(a.date),
);
const categories = [
  "Music Video",
  "Performance",
  "Official Content",
  "Introduction",
];
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
function Cover({ clip, large = false }: { clip: Clip; large?: boolean }) {
  const [quality, set] = useState(large ? "maxresdefault" : "hqdefault");
  return quality ? (
    <Image
      unoptimized
      fill
      loading={large ? "eager" : "lazy"}
      src={"https://i.ytimg.com/vi/" + clip.id + "/" + quality + ".jpg"}
      alt=""
      onError={() => set(quality === "maxresdefault" ? "hqdefault" : "")}
    />
  ) : (
    <Film aria-hidden size={50} />
  );
}
function Cinema({
  clip,
  origin,
  close,
}: {
  clip: Clip;
  origin: React.RefObject<HTMLButtonElement | null>;
  close: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const tween = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const dialog = modal.current!,
      panel = pane.current!;
    dialog.showModal();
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
      <div className="cinemaPanel" ref={pane}>
        <div className="cinemaFrame">
          <Cover clip={clip} large />
          <iframe
            key={clip.id}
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
        <div className="cinemaBar">
          <TrainFront size={21} aria-hidden />
          <strong>{clip.title}</strong>
          <a
            href={watch(clip.id)}
            target="_blank"
            rel="noreferrer"
            aria-label="ดูบน YouTube"
          >
            YouTube <ArrowUpRight size={16} />
          </a>
          <button onClick={dismiss} aria-label="ปิดวิดีโอ">
            <X size={21} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
export function Player({
  clip,
  featured = false,
  intro = false,
}: {
  clip: Clip;
  featured?: boolean;
  intro?: boolean;
}) {
  const { active, select } = useContext(PlayerContext),
    id = useId(),
    playing = active === id;
  const origin = useRef<HTMLButtonElement>(null);
  return (
    <article
      className={[
        "screen videoTicket",
        featured ? "feature" : intro ? "introClip" : "",
      ].join(" ")}
    >
      <div className="screenFrame">
        <button
          ref={origin}
          aria-haspopup="dialog"
          className="thumb"
          aria-label={"Play " + clip.title + " · " + clip.kind}
          onClick={() => select(id)}
        >
          <Cover key={clip.id} clip={clip} large={featured} />
          <span className="playDisc">
            <Play fill="currentColor" size={featured ? 23 : 21} />
            <span aria-hidden="true">Play</span>
          </span>
        </button>
      </div>
      {playing && (
        <Cinema clip={clip} origin={origin} close={() => select("")} />
      )}
      <div className="screenInfo">
        <div>
          <div className="clipMeta">
            <TrainFront size={17} aria-hidden />
            {clip.kind}
            <span aria-hidden>·</span>
            <time dateTime={clip.date}>
              {dateFormat.format(new Date(clip.date))}
            </time>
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
            rel="noreferrer"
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
            <a href={clip.stream}>
              Streaming
              <ArrowUpRight size={16} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
export function Introduction() {
  const clip = clips.find((c) => c.kind === "Introduction");
  return clip ? <Player clip={clip} intro /> : null;
}
function Tabs({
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
          {it}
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
  const [ref, api] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
  });
  const years = [...new Set(songs.map((c) => c.date.slice(0, 4)))],
    types = [...new Set(songs.map((c) => c.release!))];
  const list = songs.filter(
    (c) =>
      (year === "All" || c.date.startsWith(year)) &&
      (kind === "All" || kind === c.release),
  );
  const song = list[current],
    performance = performances.find((c) => c.songId === song?.id);
  function pick(i: number) {
    setCurrent(i);
    setLive(false);
    select("");
    api?.scrollTo(i);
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
            {list.length > 1 && (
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
            <div ref={ref} className="trackPicker">
              <div>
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
  const [query, search] = useState(""),
    [kind, setKind] = useState("All");
  if (music) return <Music compact={compact} />;
  const visible = archive.filter(
    (c) =>
      (compact
        ? c.kind === "Official Content"
        : kind === "All" || c.kind === kind) &&
      [c.title, c.info, c.kind, c.date]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="archiveLibrary">
      {!compact && (
        <div className="mediaToolbar">
          <label className="videoSearch">
            <Search size={18} />
            <input
              type="search"
              aria-label="ค้นหาวิดีโอ"
              placeholder="ค้นหาวิดีโอ"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <Tabs
            items={["All", ...categories]}
            value={kind}
            change={setKind}
            label="หมวดวิดีโอ"
          />
        </div>
      )}
      {categories.map((category) => {
        const group = visible.filter((c) => c.kind === category);
        if (!group.length) return null;
        return (
          <section key={category} className="clipGroup" aria-label={category}>
            {!compact && (
              <h2>
                <Clapperboard size={22} />
                {category}
                <small>{group.length}</small>
              </h2>
            )}
            <div className="videoGrid">
              {group.slice(0, compact ? 2 : undefined).map((c) => (
                <Player key={c.id} clip={c} />
              ))}
            </div>
          </section>
        );
      })}
      {!visible.length && (
        <div className="emptyClips" role="status">
          ไม่พบวิดีโอที่ตรงกัน
          <button
            className="btn"
            onClick={() => {
              search("");
              setKind("All");
            }}
          >
            ล้างตัวกรอง
          </button>
        </div>
      )}
    </div>
  );
}
