"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Clapperboard,
  Images,
  TrainFront,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import {
  coverVideo,
  firstCover,
  photos,
  wideCovers,
  type Photo,
} from "@/content/site";
import { external } from "./BrandMark";
import { CoverClip } from "./CoverClip";
import { SectionLink } from "./Effects";
import { useSiteContent } from "./SiteContent";
import { dateText, useSchedule } from "./useSchedule";
import "./hero.css";

// The cover's only call to action. It names the next stop instead of repeating the menu.
function NextStopTicket() {
  const { ready, next } = useSchedule();
  const event = next[0];
  return (
    <SectionLink section="schedule" className="heroTicket">
      <span className="heroTicketStub">
        <TrainFront size={24} aria-hidden />
      </span>
      <span className="heroTicketText">
        <small>
          {event ? "สถานีถัดไป · " + dateText(event, true) : "ตารางกิจกรรม"}
        </small>
        <strong>
          {event?.title ?? (ready ? "ยังไม่มีขบวนถัดไป" : "ดูสถานีถัดไป")}
        </strong>
      </span>
      <ArrowRight size={19} aria-hidden />
    </SectionLink>
  );
}

// Upright screens show the first cover and four of the photos marked for them. The four change once
// a day, so another visit that day finds them already downloaded.
function draw(pool: Photo[], count: number) {
  let seed = Math.floor(Date.now() / 864e5) % 2147483647;
  const random = () => (seed = (seed * 48271 + 11) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) random();
  const left = [...pool];
  return Array.from(
    { length: Math.min(count, left.length) },
    () => left.splice(Math.floor(random() * left.length), 1)[0],
  );
}
type Mode = "video" | "photo";
export function Hero() {
  const { photos: added, hidden } = useSiteContent();
  const [covers, setCovers] = useState([firstCover]);
  const [index, setIndex] = useState(0);
  // Unset until the page knows what this visitor prefers. The photo shows meanwhile.
  const [mode, setMode] = useState<Mode>();
  const [held, setHeld] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const reduce = useReducedMotion();
  const count = covers.length;
  const film = mode === "video";
  // Runs once the first photo has painted, so nothing competes with it.
  function begin() {
    if (mode) return;
    // The same condition as the upright layout in hero.css.
    const upright = matchMedia(
      "(max-width: 700px), (max-aspect-ratio: 1)",
    ).matches;
    const visible = (p: Photo) => !hidden.includes(p.src);
    setCovers(
      upright
        ? [
            firstCover,
            ...draw(
              photos.filter((p) => p.cover?.phone && visible(p)),
              4,
            ),
          ]
        : // The first is already on screen, so it stays. Covers from the admin page come last.
          [...wideCovers, ...added.filter((p) => p.cover)].filter(
            (p) => p === firstCover || visible(p),
          ),
    );
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("cover");
    } catch {}
    const light =
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (navigator as { connection?: { saveData?: boolean } }).connection
        ?.saveData;
    setMode(
      saved === "video" || saved === "photo"
        ? saved
        : light
          ? "photo"
          : "video",
    );
  }
  function choose(next: Mode) {
    setMode(next);
    if (next === "video") setIndex(0);
    try {
      localStorage.setItem("cover", next);
    } catch {}
  }
  useEffect(() => {
    if (mode !== "photo" || held || reduce) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((n) => (n + 1) % count);
    }, 6500);
    return () => clearInterval(timer);
  }, [mode, count, index, held, reduce]);
  const step = (direction: number) =>
    setIndex((n) => (n + count + direction) % count);
  return (
    <section
      className="hero"
      id="home"
      tabIndex={-1}
      data-section="home"
      data-cover={film ? "video" : "photo"}
    >
      <div
        className="coverStage"
        onTouchStart={({ touches }) => {
          touchStart.current =
            touches.length === 1
              ? { x: touches[0].clientX, y: touches[0].clientY }
              : null;
        }}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
        onTouchEnd={({ changedTouches }) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (!start || film) return;
          const dx = changedTouches[0].clientX - start.x;
          const dy = changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.5)
            step(dx < 0 ? 1 : -1);
        }}
      >
        {covers.map((item, i) => {
          const tall = item.cover?.frame === "tall";
          // The frame is filled by height when the photo is wider than it.
          const fill = Math.ceil((item.width / item.height) * 100) + "vh";
          return (
            <div
              className="coverFrame"
              key={item.src}
              data-frame={item.cover?.frame}
              aria-hidden={i !== index}
            >
              {tall && (
                <div className="coverGlow" aria-hidden="true">
                  <Image src={item.src} alt="" fill sizes="20vw" />
                </div>
              )}
              <div className="coverPhoto">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  preload={i === 0}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  sizes={
                    tall
                      ? `(max-width: 700px) max(100vw, ${fill}), max(64vw, ${fill})`
                      : "(max-aspect-ratio: 1) 150vh, 115vw"
                  }
                  style={{ objectPosition: item.cover?.focus }}
                  onLoad={i === 0 ? begin : undefined}
                  onError={i === 0 ? begin : undefined}
                  quality={90}
                  draggable={false}
                />
              </div>
            </div>
          );
        })}
        {film && <CoverClip />}
      </div>
      <div className="heroCopy">
        <h1 lang="en">
          <span className="hand">All the way Beside</span>
          <span className="praewName">
            Praew
            <svg viewBox="0 0 78 74" aria-hidden="true">
              <defs>
                <radialGradient id="rose" cx="38%" cy="26%" r="75%">
                  <stop stopColor="#ffd1d9" />
                  <stop offset=".57" stopColor="#ff92b0" />
                  <stop offset=".88" stopColor="#f66e95" />
                  <stop offset="1" stopColor="#ffc3d2" />
                </radialGradient>
              </defs>
              <path
                d="M39 68C-20 31 7-15 36 15C59-16 102 17 39 68Z"
                fill="url(#rose)"
                stroke="#fff"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M16 27q0-9 7-9"
                fill="none"
                stroke="#ffecee"
                strokeLinecap="round"
                strokeWidth="5"
              />
            </svg>
          </span>
        </h1>
        <p className="coverLine" lang="en">
          BNK48 <i /> 6th Generation <i /> Team BIII
        </p>
        <NextStopTicket />
      </div>
      <div
        className="coverControls"
        role="group"
        aria-label="เลือกภาพปก"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHeld(true);
        }}
        onPointerLeave={() => setHeld(false)}
        onFocus={(e) => {
          // Only keyboard focus holds the slides. A click should not stop them for good.
          if (e.target.matches(":focus-visible")) setHeld(true);
        }}
        onBlur={() => setHeld(false)}
      >
        {mode === "photo" && (
          <>
            {covers.map((item, i) => (
              <button
                className="coverDot"
                key={item.src}
                aria-label={"รูปที่ " + (i + 1)}
                aria-current={i === index ? "true" : undefined}
                onClick={() => setIndex(i)}
              >
                <span />
              </button>
            ))}
          </>
        )}
        <div className="coverModes">
          <button
            aria-label="วิดีโอ"
            title="ปกวิดีโอ"
            aria-pressed={film}
            onClick={() => {
              if (!film) choose("video");
            }}
          >
            <Clapperboard size={16} aria-hidden />
          </button>
          <button
            aria-label="ภาพ"
            title="ปกภาพ"
            aria-pressed={mode === "photo"}
            onClick={() => {
              if (mode !== "photo") choose("photo");
            }}
          >
            <Images size={16} aria-hidden />
          </button>
        </div>
        {film && (
          <a
            className="coverFull"
            href={coverVideo.full}
            aria-label="ดู MV เต็มบน YouTube"
            {...external}
          >
            MV <ArrowUpRight size={12} aria-hidden />
          </a>
        )}
      </div>
      <svg
        className="heroShore"
        viewBox="0 0 1440 40"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 22Q180-4 380 18T760 20T1120 16T1440 14V41H0Z" />
      </svg>
    </section>
  );
}
