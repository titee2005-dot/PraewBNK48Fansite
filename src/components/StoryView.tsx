"use client";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type SyntheticEvent,
} from "react";
import { ChevronLeft, ChevronRight, Volume2, VolumeX, X } from "lucide-react";
import { channels } from "@/content/archive";
import type { StoryDay } from "@/lib/stories";
import { external } from "./BrandMark";
import { dayName } from "./planner/days";

// How long a picture stays, in seconds. Where movement is turned off it stays until the next tap.
const stay = 6;
// A clip comes whole and plays from memory. Asked for piece by piece, as a video element does, no
// copy near the visitor would be kept, and every play would count against the store's allowance.
const clips = new Map<string, Promise<string>>();
function fetchClip(src: string) {
  const clip =
    clips.get(src) ??
    fetch(src)
      .then((res) => (res.ok ? res.blob() : Promise.reject(Error(src))))
      .then((data) => URL.createObjectURL(data));
  clip.catch(() => clips.delete(src));
  // The last one used is at the end. A phone has no room for many of them.
  clips.delete(src);
  clips.set(src, clip);
  const [[oldest, old]] = clips;
  if (clips.size > 4) {
    clips.delete(oldest);
    old.then(URL.revokeObjectURL, () => {});
  }
  return clip;
}

/** All stories one after the other, like on Instagram: tap for the next, hold to stop, pull down to leave. */
export function StoryView({
  days,
  start,
  close,
}: {
  days: StoryDay[];
  start: string;
  close: () => void;
}) {
  const all = days.flatMap((day) => day.stories);
  const [at, setAt] = useState(() =>
    Math.max(
      0,
      all.findIndex((s) => s.id === start),
    ),
  );
  const story = all[at];
  const { by } = story;
  const title =
    "สตอรี่ของ" + (by ? " " + by + " " : "แพรว ") + dayName(story.date);
  const day = days.find((d) => d.date === story.date)!.stories;
  const [loaded, setLoaded] = useState("");
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  const [sound, setSound] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    frame = useRef<HTMLDivElement>(null),
    film = useRef<HTMLVideoElement>(null),
    quiet = useRef(true);
  // The button for going back on a phone leaves the story, not the page.
  const leave = () => history.back();
  const turn = useCallback(
    (step: number) => {
      if (at + step >= all.length) history.back();
      else setAt(Math.max(0, at + step));
    },
    [at, all.length],
  );
  useLayoutEffect(() => {
    const box = dialog.current!;
    box.showModal();
    return () => box.close();
  }, []);
  useEffect(() => {
    history.pushState(null, "");
    addEventListener("popstate", close);
    return () => removeEventListener("popstate", close);
  }, [close]);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") turn(1);
      if (e.key === "ArrowLeft") turn(-1);
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [turn]);

  // The next one is on its way while this one is seen.
  const next = all[at + 1];
  useEffect(() => {
    if (!next || loaded !== story.id) return;
    new window.Image().src = next.image;
    if (next.clip) fetchClip(next.clip).catch(() => {});
  }, [next, loaded, story.id]);

  // One player for all clips. A phone that let it speak once lets it speak again.
  const { clip } = story;
  useEffect(() => {
    const video = film.current!;
    if (!clip) return;
    let gone = false;
    fetchClip(clip)
      .then(async (src) => {
        if (gone) return;
        video.src = src;
        video.muted = quiet.current;
        await video.play().catch((error) => {
          if (gone || error.name !== "NotAllowedError") return;
          video.muted = quiet.current = true;
          setSound(false);
          return video.play();
        });
      })
      .catch(() => {});
    return () => {
      gone = true;
      video.pause();
      video.removeAttribute("src");
      video.load();
      setPlaying(false);
    };
  }, [clip]);
  useEffect(() => {
    const video = film.current!;
    if (!video.src) return;
    if (held) video.pause();
    else video.play().catch(() => {});
  }, [held]);
  useEffect(() => {
    const away = () => setHeld(document.hidden);
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, []);

  // A finger that rests stops the story. One that moves turns the page or pulls it down.
  const touch = useRef<{ x: number; y: number; at: number; wait: number }>(
    null,
  );
  const swallow = useRef(false);
  const onControls = (e: SyntheticEvent) =>
    !!(e.target as Element).closest(".storyTop");
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button || onControls(e)) return;
    const wait = window.setTimeout(() => setHeld(true), 200);
    touch.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, wait };
  }
  function move(e: PointerEvent) {
    const from = touch.current;
    if (!from || e.pointerType === "mouse") return;
    const pull = e.clientY - from.y;
    if (pull > 12 && pull > Math.abs(e.clientX - from.x))
      frame.current!.style.translate = `0 ${pull}px`;
  }
  function up(e: PointerEvent) {
    const from = touch.current;
    if (!from) return;
    touch.current = null;
    clearTimeout(from.wait);
    setHeld(false);
    frame.current!.style.translate = "";
    const x = e.clientX - from.x,
      y = e.clientY - from.y,
      far = Math.max(Math.abs(x), Math.abs(y)) > 12,
      long = e.timeStamp - from.at > 260;
    // A mouse turns the page with the click that follows, unless it held the story.
    swallow.current = far || long;
    if (e.pointerType === "mouse" || e.type !== "pointerup") return;
    if (!far) {
      const { left, width } = frame.current!.getBoundingClientRect();
      if (!long) turn(e.clientX < left + width / 3 ? -1 : 1);
    } else if (y > 90 && y > Math.abs(x)) leave();
    else if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y))
      turn(x < 0 ? 1 : -1);
  }
  const click = (step: number) => () => {
    if (!swallow.current) turn(step);
    swallow.current = false;
  };

  const ready = loaded === story.id;
  const running = !held && (clip ? playing : ready);
  return (
    <dialog
      ref={dialog}
      className="storyView"
      aria-label={title}
      data-lenis-prevent
      onCancel={(e) => {
        e.preventDefault();
        leave();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) leave();
      }}
    >
      {/* eslint-disable @next/next/no-img-element -- these are as small as they can be already */}
      <img className="storyGlow" src={story.thumb} alt="" aria-hidden />
      <div
        className="storyFrame"
        ref={frame}
        data-held={held}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
        // The tap was seen to already. Its click could land on what is beneath the viewer.
        onTouchEnd={(e) => {
          if (e.cancelable && !onControls(e)) e.preventDefault();
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* The clip waits beneath its first moment, since an iPhone plays nothing that is hidden. */}
        <video
          ref={film}
          className="storyPicture"
          hidden={!clip}
          playsInline
          onPlaying={() => setPlaying(true)}
          onEnded={() => turn(1)}
        />
        <img
          key={story.id}
          className="storyPicture"
          data-gone={playing}
          src={story.image}
          alt={title}
          draggable={false}
          ref={(img) => {
            if (img?.complete && img.naturalWidth) setLoaded(story.id);
          }}
          onLoad={() => setLoaded(story.id)}
        />
        <button
          className="storyTurn"
          data-way="back"
          aria-label="ก่อนหน้า"
          aria-disabled={!at}
          onClick={click(-1)}
        >
          <ChevronLeft aria-hidden />
        </button>
        <button
          className="storyTurn"
          data-way="on"
          aria-label="ถัดไป"
          onClick={click(1)}
        >
          <ChevronRight aria-hidden />
        </button>
        <div className="storyTop">
          <div className="storyBars" aria-hidden>
            {day.map((s) => (
              <i key={s.id} data-seen={all.indexOf(s) < at}>
                {s === story && (
                  <b
                    key={clip ? String(playing) : ""}
                    style={{
                      animationDuration: (story.seconds ?? stay) + "s",
                      animationPlayState: running ? "running" : "paused",
                    }}
                    onAnimationEnd={() => !clip && turn(1)}
                  />
                )}
              </i>
            ))}
          </div>
          <a
            href={
              by
                ? `https://x.com/BesidePraewTH/status/${story.id}`
                : channels.instagram
            }
            {...external}
          >
            {by ? (
              <i aria-hidden>{by[0]}</i>
            ) : (
              <Image
                src="/images/praew/iam.webp"
                alt=""
                width={36}
                height={36}
              />
            )}
            <span>
              <strong>{by ?? "praew.bnk48.official"}</strong>
              <small lang="en">
                {dayName(story.date)} {story.date.slice(0, 4)}
              </small>
            </span>
          </a>
          {clip && (
            <button
              aria-label={sound ? "ปิดเสียง" : "เปิดเสียง"}
              onClick={() => {
                film.current!.muted = quiet.current = sound;
                setSound(!sound);
              }}
            >
              {sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
            </button>
          )}
          <button aria-label="ปิดสตอรี่" onClick={leave}>
            <X aria-hidden />
          </button>
        </div>
      </div>
    </dialog>
  );
}
