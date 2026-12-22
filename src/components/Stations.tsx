"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { usePraew } from "./usePraew";
import useEmblaCarousel from "embla-carousel-react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  X,
  Clock3,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Maximize2,
} from "lucide-react";
import { events as fixed, type Station } from "@/content/events";
import { useStationScroll } from "./useStationScroll";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

function cutoff(e: Station) {
  const date = e.endDate ?? e.date;
  return (
    Date.parse(date + "T" + (e.endTime ?? "00:00") + ":00+07:00") +
    (e.endTime ? 0 : 86400000)
  );
}
function useSchedule() {
  const { extra } = usePraew();
  const events = [...extra, ...fixed];
  const [now, set] = useState<number | null>(null);
  useEffect(() => {
    let timer: number;
    const update = () => {
      clearTimeout(timer);
      const time = Date.now();
      set(time);
      const remaining = [...fixed, ...extra]
        .map(cutoff)
        .filter((t) => t > time)
        .map((t) => t - time);
      timer = window.setTimeout(update, Math.min(60000, ...remaining));
    };
    update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
    };
  }, [extra]);
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  return {
    events,
    ready: now !== null,
    next: sorted.filter((e) => now !== null && cutoff(e) > now),
    past: events
      .filter((e) => now !== null && cutoff(e) <= now)
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}
const format = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Bangkok",
});
function dateText(e: Station) {
  return e.endDate
    ? format.formatRange(new Date(e.date), new Date(e.endDate))
    : format.format(new Date(e.date));
}
function Poster({ event, large = false }: { event: Station; large?: boolean }) {
  return (
    <Image
      unoptimized
      src={event.image ?? "/events/" + event.id + ".webp"}
      width={640}
      height={640}
      alt={large ? "โปสเตอร์ " + event.title : ""}
      draggable={false}
    />
  );
}
function EventPoster({ event, close }: { event: Station; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="eventPoster"
      data-lenis-prevent
      ref={ref}
      aria-label={event.title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <Poster event={event} large />
        <button onClick={close} aria-label="ปิดโปสเตอร์">
          <X />
        </button>
        {event.source && (
          <a href={event.source} target="_blank" rel="noopener">
            ดูประกาศ <ArrowUpRight size={16} />
          </a>
        )}
      </div>
    </dialog>
  );
}
export function Schedule({ compact = false }: { compact?: boolean }) {
  const { events, ready, next, past } = useSchedule();
  const [filter, set] = useState("");
  const reduced = useReducedMotion();
  if (!ready) return <div className="eventLoading" aria-busy="true" />;
  return (
    <div className="departures">
      {!compact && (
        <div className="departHead">
          <h1>Schedule</h1>
          <CategoryPicker
            value={filter}
            change={set}
            options={[
              "",
              ...Array.from(new Set(events.map((e) => e.category))).sort(),
            ]}
          />
        </div>
      )}
      {[next, past].map((group, i) => {
        const rows = group.filter((e) => !filter || e.category === filter);
        if (!rows.length || (compact && i && next.length)) return null;
        return (
          <section key={i} className={i ? "pastTrips" : "nextTrips"}>
            {(!compact || i === 1) && (
              <h3>{i ? "กิจกรรมที่ผ่านมา" : "กิจกรรมที่กำลังจะมาถึง"}</h3>
            )}
            <DepartureStrip key={filter} slide={!i || compact}>
              {rows.map((e, index) => {
                const content = (
                  <>
                    <Poster event={e} />
                    <div>
                      <time dateTime={e.date}>
                        <CalendarDays size={15} />
                        {dateText(e)}
                      </time>
                      <h4>{e.title}</h4>
                      <p>
                        <MapPin size={14} />
                        {e.venue}
                      </p>
                      {e.hours && (
                        <p>
                          <Clock3 size={14} />
                          {e.hours}
                        </p>
                      )}
                    </div>
                  </>
                );
                return (
                  <motion.div
                    key={e.id}
                    initial={reduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{ duration: 0.42, delay: (index % 3) * 0.07 }}
                  >
                    <a
                      className="departure"
                      href={e.source ?? e.image ?? "/events/" + e.id + ".webp"}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {content}
                      <ArrowUpRight className="eventArrow" size={17} />
                    </a>
                  </motion.div>
                );
              })}
            </DepartureStrip>
          </section>
        );
      })}
    </div>
  );
}

export function StationTimeline() {
  const { past, ready } = useSchedule();
  const [year, filter] = useState("");
  const [id, start] = useState<string | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("station");
    queueMicrotask(() => start(value));
  }, []);
  if (!ready) return <div className="eventLoading" aria-busy="true" />;
  if (!past.length) return <p>ยังไม่มีกิจกรรมที่ผ่านมา</p>;
  const rows = past.filter((e) => e.date.startsWith(year));
  const initial = Math.max(
    0,
    rows.findIndex((e) => String(e.id) === id),
  );
  return (
    <div className="stationBook">
      <div className="stationYears">
        {["", ...new Set(past.map((e) => e.date.slice(0, 4)))].map((y) => (
          <button
            key={y}
            aria-pressed={year === y}
            onClick={() => {
              if (y !== year) {
                start(null);
                filter(y);
                history.replaceState(null, "", location.pathname);
              }
            }}
          >
            {year === y && (
              <motion.span
                className="yearLens"
                layoutId="yearLens"
                transition={{ duration: reduced ? 0 : 0.32 }}
              />
            )}
            {y || "ทุกปี"}
          </button>
        ))}
      </div>
      <WindowGallery
        key={year + ":" + initial + ":" + rows.length}
        rows={rows}
        initial={initial}
      />
    </div>
  );
}
function WindowGallery({
  rows,
  initial,
}: {
  rows: Station[];
  initial: number;
}) {
  const [zoom, show] = useState(false);
  const reduced = useReducedMotion();
  const [active, select] = useState(initial);
  const [direction, setDirection] = useState(1);
  const [ref, api] = useEmblaCarousel({
    startIndex: initial,
    skipSnaps: false,
    duration: reduced ? 0 : 31,
  });
  const rail = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useStationScroll(frame, active, rows.length, go);
  useEffect(() => {
    if (!api) return;
    const change = () => {
      setDirection(
        api.selectedScrollSnap() > api.previousScrollSnap() ? 1 : -1,
      );
      select(api.selectedScrollSnap());
    };
    api.on("select", change);
    return () => {
      api.off("select", change);
    };
  }, [api]);
  useEffect(() => {
    const box = rail.current,
      button = box?.children[active] as HTMLElement;
    if (!box || !button) return;
    box.scrollTo({
      left: button.offsetLeft - (box.clientWidth - button.offsetWidth) / 2,
      top: button.offsetTop - (box.clientHeight - button.offsetHeight) / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [active]);
  const current = rows[active];
  function go(i: number) {
    if (!api) return;
    if (Math.abs(i - active) > 1 && !reduced) {
      api.containerNode().animate(
        [
          { opacity: 0.2, filter: "blur(5px)" },
          { opacity: 1, filter: "blur(0)" },
        ],
        { duration: 380, easing: "ease-out" },
      );
    }
    api.scrollTo(i, !!reduced || Math.abs(i - active) > 1);
  }
  return (
    <div
      ref={frame}
      className="stationLayout"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          go(active + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div
        className="stationRail"
        ref={rail}
        data-lenis-prevent
        aria-label="เลือกสถานี"
      >
        {rows.map((e, i) => (
          <button
            key={e.id}
            aria-current={i === active ? "step" : undefined}
            onClick={() => go(i)}
          >
            {i === active && (
              <motion.span
                layoutId="stopLens"
                className="stopLens"
                transition={{ duration: reduced ? 0 : 0.3 }}
              />
            )}
            <time>{dateText(e)}</time>
            <strong>{e.title}</strong>
          </button>
        ))}
      </div>
      <div className="stationCarriage">
        <div className="windowGlass" ref={ref}>
          <div className="windowTrack">
            {rows.map((e, i) => (
              <div className="windowPane" key={e.id} aria-hidden={active !== i}>
                <div
                  className="posterGlow"
                  style={{
                    backgroundImage:
                      "url(" + (e.image ?? "/events/" + e.id + ".webp") + ")",
                  }}
                />
                <Poster event={e} large />
              </div>
            ))}
          </div>
        </div>
        <button
          className="fullPoster"
          onClick={() => show(true)}
          aria-label="ขยายโปสเตอร์"
        >
          <Maximize2 size={17} />
        </button>
        {zoom && <EventPoster event={current} close={() => show(false)} />}
        <div className="windowCaption" aria-live="polite">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              className="windowInfo"
              key={current.id}
              initial={{ opacity: 0, x: direction * 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.32, ease: "easeOut" }}
            >
              <small>
                {current.category} · {dateText(current)}
              </small>
              <h2>{current.title}</h2>
              <p>
                <MapPin size={15} />
                {current.venue}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="windowFooter">
          <button
            disabled={!active}
            onClick={() => go(active - 1)}
            aria-label="สถานีก่อนหน้า"
          >
            <ArrowLeft />
          </button>
          <span>
            {String(active + 1).padStart(2, "0")} / {rows.length}
          </span>
          <button
            disabled={active === rows.length - 1}
            onClick={() => go(active + 1)}
            aria-label="สถานีถัดไป"
          >
            <ArrowRight />
          </button>
          <a href={current.source || "/schedule"}>
            {current.source ? "ดูประกาศ" : "ตารางงาน"}
            <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </div>
  );
}

function CategoryPicker({
  value,
  options,
  change,
}: {
  value: string;
  options: string[];
  change: (s: string) => void;
}) {
  const [open, toggle] = useState(false);
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) toggle(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <div
      className="categoryPicker"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          toggle(false);
          trigger.current?.focus();
        }
        if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
          e.preventDefault();
          if (!open) {
            toggle(true);
            return;
          }
          const items = Array.from(
            root.current!.querySelectorAll<HTMLButtonElement>(
              ".categoryOptions button",
            ),
          );
          const i = items.indexOf(document.activeElement as HTMLButtonElement);
          items[
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? items.length - 1
                : i < 0
                  ? options.indexOf(value)
                  : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) %
                    items.length
          ]?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        aria-expanded={open}
        aria-controls="event-options"
        onClick={() => toggle(!open)}
      >
        {value || "ทุกกิจกรรม"}
        <ChevronDown size={17} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id="event-options"
            className="categoryOptions"
            data-lenis-prevent
            initial={{ opacity: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -5 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          >
            {options.map((option) => (
              <button
                key={option}
                aria-pressed={option === value}
                onClick={() => {
                  change(option);
                  trigger.current?.focus();
                  toggle(false);
                }}
              >
                {option || "ทุกกิจกรรม"}
                {option === value && <Check size={16} />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DepartureStrip({
  children,
  slide,
}: {
  children: React.ReactNode[];
  slide: boolean;
}) {
  const reduce = useReducedMotion();
  const [ref, api] = useEmblaCarousel({
    active: slide,
    align: "start",
    containScroll: "trimSnaps",
    duration: reduce ? 0 : 25,
  });
  const [position, setPosition] = useState(0),
    [count, setCount] = useState(0);
  useEffect(() => {
    if (!api || !slide) return;
    const update = () => {
      setPosition(api.selectedScrollSnap());
      setCount(api.scrollSnapList().length);
    };
    update();
    api.on("select", update).on("reInit", update);
    return () => {
      api.off("select", update).off("reInit", update);
    };
  }, [api, slide]);
  if (!slide) return <div className="departureRows">{children}</div>;
  return (
    <div
      className="eventStrip"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          if (e.key === "ArrowLeft") api?.scrollPrev();
          else api?.scrollNext();
        }
      }}
    >
      <div ref={ref} className="stripViewport">
        <div className="tripTrack">{children}</div>
      </div>
      {count > 1 && (
        <div className="stripButtons">
          <button
            disabled={!position}
            aria-label="กิจกรรมก่อนหน้า"
            onClick={() => api?.scrollPrev()}
          >
            <ChevronLeft size={19} />
          </button>
          <span aria-live="polite">
            {position + 1} / {count}
          </span>
          <button
            disabled={position === count - 1}
            aria-label="กิจกรรมถัดไป"
            onClick={() => api?.scrollNext()}
          >
            <ChevronRight size={19} />
          </button>
        </div>
      )}
    </div>
  );
}
