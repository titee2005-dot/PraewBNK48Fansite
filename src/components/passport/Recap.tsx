"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  Share2,
  X,
} from "lucide-react";
import type { Station } from "@/content/events";
import { facePosition } from "@/content/faces";
import { drawRecap, margin, ticketSize, type RecapTicket } from "./recapCard";
import {
  daysTo,
  lineOf,
  longDate,
  recapOf,
  shortDate,
  shortDay,
  type RecapFacts,
} from "./recapData";
import { save } from "./draw";
import { monthOf } from "./ShareSheet";
import { nameOf } from "./stampArt";
import { photoSource } from "./sticker";
import { StickerMark } from "./StickerMark";
import { usePassport, type Snap } from "./store";
import "./recap.css";

const spread = (i: number, k: number) => ((i + 1) * k * 0.61803398875) % 1;
const paper = ["#f8edd8", "#e8b765", "#5a1a2c", "#ffd0dc", "#cfe6f6"];
const confetti = Array.from({ length: 34 }, (_, i) => ({
  left: spread(i, 1) * 100 + "%",
  background: paper[i % paper.length],
  "--turn": spread(i, 2.3) * 900 - 450 + "deg",
  "--drift": spread(i, 4.9) * 160 - 80 + "px",
  "--wait": 0.5 + spread(i, 3.1) * 1.6 + "s",
  "--fall": 3 + spread(i, 6.7) * 2.4 + "s",
}));
const css = (style: Record<string, string | number>) =>
  style as React.CSSProperties;
const thai = /[\u0e00-\u0e7f]/;
// A name in Latin letters needs air around it between Thai words.
const withPraew = (name: string) =>
  name + (thai.test(name.at(-1)!) ? "" : " ") + "กับแพรว";

function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now() + 250;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / 1300);
      if (ref.current)
        ref.current.textContent = String(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return <span ref={ref}>{to}</span>;
}
// Praew at the event, or the photo the fan put in the book for it.
function Shot({
  event,
  snap,
  sizes,
}: {
  event: Station;
  snap?: Snap;
  sizes: string;
}) {
  if (snap)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={snap.url} alt="" />;
  const src = photoSource(event);
  return (
    <Image
      src={src}
      fill
      sizes={sizes}
      alt=""
      loading="eager"
      style={{ objectPosition: facePosition(src) }}
    />
  );
}
const whole = "(max-width: 700px) 130vw, 640px";
function Backdrop({ name, alt }: { name: string; alt: string }) {
  return (
    <div className="rcPhoto" data-photo={name}>
      <Image
        src={"/images/praew/" + name + ".webp"}
        fill
        sizes={whole}
        alt={alt}
        loading="eager"
      />
    </div>
  );
}
const Node = ({
  event,
  style,
}: {
  event: Station;
  style?: React.CSSProperties;
}) => (
  <span className="rcNode" style={style}>
    <StickerMark event={event} bare />
  </span>
);

const Bogie = ({ x }: { x: number }) => (
  <>
    <rect x={x - 46} y="168" width="92" height="13" rx="5" fill="#35101b" />
    {[x - 26, x + 26].map((cx) => (
      <g key={cx} fill="#35101b">
        <circle cx={cx} cy="185" r="17" />
        <circle cx={cx} cy="185" r="9" fill="#cfc4b4" />
        <circle cx={cx} cy="185" r="3" />
      </g>
    ))}
  </>
);
const Livery = ({ clip }: { clip: string }) => (
  <g clipPath={`url(#${clip})`}>
    <path fill="#f8edd8" d="M0 10H330V180H0Z" />
    <path fill="#cfc4b4" d="M0 10H330V25H0Z" />
    <path fill="#5a1a2c" d="M0 126H330V180H0Z" />
    <path fill="#e8b765" d="M0 133H330V138H0Z" />
    {clip === "rcHead" && (
      <>
        <path
          fill="#1f3866"
          d="M180 40H186C204 46 217 72 227 104H180a6 6 0 0 1-6-6V46a6 6 0 0 1 6-6Z"
        />
        <path fill="#fff" opacity=".18" d="M188 46 206 98H194L181 60Z" />
      </>
    )}
  </g>
);
// Seats nobody has a trip for yet.
const extras = ["train-smile", "own-garden", "sunlight", "own-gloves"];
// Every trip has a window. The engine comes first, so the year passes in order.
function Train({
  trips,
  photos,
}: {
  trips: Station[];
  photos: ReadonlyMap<string, Snap>;
}) {
  const cars = Math.max(1, Math.ceil((trips.length - 2) / 3));
  const seats = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => trips[from + i]);
  const wagons = [
    // The car furthest from the engine is drawn first.
    ...Array.from({ length: cars }, (_, i) => cars - 1 - i).map((n) => ({
      head: false,
      seats: seats(2 + n * 3, 3),
    })),
    { head: true, seats: seats(0, 2) },
  ];
  const length = cars * 330 + 252;
  return (
    <div className="rcRails">
      <div
        className="rcTrain"
        style={css({
          "--long": length,
          "--ride": (length + 540) / 270 + "s",
        })}
      >
        {wagons.map(({ head, seats }, i) => (
          <div key={i} className="rcWagon" data-head={head}>
            <svg viewBox={head ? "0 0 252 204" : "0 0 330 204"} aria-hidden>
              <defs>
                <clipPath id={head ? "rcHead" : "rcCar"}>
                  {head ? (
                    <path d="M12 10H150C196 10 222 42 240 96Q252 130 252 150V158a12 12 0 0 1-12 12H12a12 12 0 0 1-12-12V22a12 12 0 0 1 12-12Z" />
                  ) : (
                    <rect y="10" width="318" height="160" rx="12" />
                  )}
                </clipPath>
              </defs>
              {!head && (
                <rect x="312" y="32" width="24" height="132" fill="#35101b" />
              )}
              <rect
                x={head ? 36 : 110}
                width={head ? 84 : 98}
                height="12"
                rx="5"
                fill="#a99d8e"
              />
              <Bogie x={62} />
              <Bogie x={head ? 188 : 256} />
              <Livery clip={head ? "rcHead" : "rcCar"} />
              {head && <circle cx="234" cy="150" r="8" fill="#ffe9a8" />}
            </svg>
            {seats.map((e, k) => (
              <span key={k}>
                {e ? (
                  <Shot
                    event={e}
                    snap={photos.get(String(e.id))}
                    sizes="100px"
                  />
                ) : (
                  <Image
                    src={"/images/praew/" + extras[(i * 2 + k) % 4] + ".webp"}
                    fill
                    sizes="100px"
                    alt=""
                    loading="eager"
                  />
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Calendar({ month }: { month: RecapFacts["month"] }) {
  const [y, m] = month.key.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return (
    <div
      className="rcCalendar"
      style={css({ "--rows": Math.ceil((first + days) / 7) })}
    >
      {["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"].map((d) => (
        <b key={d}>{d}</b>
      ))}
      {Array.from({ length: days }, (_, i) => {
        const here = month.events.filter(
          (e) => Number(e.date.slice(8)) === i + 1,
        );
        return (
          <span
            key={i}
            data-many={here.length > 1}
            style={i ? undefined : { gridColumnStart: first + 1 }}
          >
            {here.length
              ? here.map((e) => (
                  <i key={e.id} style={css({ "--i": month.events.indexOf(e) })}>
                    <StickerMark event={e} bare />
                  </i>
                ))
              : i + 1}
          </span>
        );
      })}
    </div>
  );
}

function AllStations({ trips }: { trips: Station[] }) {
  const { spots, path, size, height, dated } = lineOf(trips.length);
  return (
    <div
      className="rcLine"
      style={css({ "--high": height, "--size": size, "--n": trips.length })}
    >
      <svg viewBox={`0 0 540 ${height}`} aria-hidden>
        <path d={path} pathLength={1} />
      </svg>
      {trips.map((e, i) => (
        <span
          key={e.id}
          style={css({ "--x": spots[i].x, "--y": spots[i].y, "--i": i })}
        >
          <Node event={e} />
          {dated && <small>{shortDate(e)}</small>}
        </span>
      ))}
    </div>
  );
}

// The ticket to keep, and its picture ready before the button is pressed: phones only
// open their share sheet straight from a tap.
function Finish({
  ticket,
  file,
  more,
}: {
  ticket: RecapTicket;
  file: string;
  more: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<File | null>(null);
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    let gone = false;
    drawRecap(ticket)
      .then(({ alone, blob }) => {
        if (gone) return;
        alone.setAttribute("role", "img");
        alone.setAttribute("aria-label", "ตั๋วสรุปปีของคุณ");
        stage.current?.replaceChildren(alone);
        setImage(new File([blob], file + ".jpg", { type: "image/jpeg" }));
      })
      .catch(() => !gone && setProblem(true));
    return () => {
      gone = true;
    };
  }, [ticket, file]);
  const canShare = !!image && !!navigator.canShare?.({ files: [image] });
  return (
    <>
      <div className="recapConfetti" aria-hidden>
        {confetti.map((bit, i) => (
          <i key={i} style={css(bit)} />
        ))}
      </div>
      <div className="rcBox">
        <div
          ref={stage}
          className="rcTicket"
          aria-busy={!image && !problem}
          style={css({
            "--ratio":
              (ticketSize[0] + margin * 2) / (ticketSize[1] + margin * 2),
          })}
        />
        {problem && <p role="alert">ทำภาพไม่สำเร็จ ลองปิดแล้วเปิด Recap อีกครั้ง</p>}
        <div className="rcActions">
          {canShare && (
            <button
              className="rcMain"
              onClick={() =>
                navigator.share({ files: [image] }).catch(() => {})
              }
            >
              <Share2 size={19} aria-hidden /> แชร์
            </button>
          )}
          <button
            className={canShare ? "rcSoft" : "rcMain"}
            disabled={!image}
            onClick={() => image && save(image, image.name)}
          >
            <Download size={19} aria-hidden /> บันทึก
          </button>
        </div>
        <button className="rcMore" onClick={more}>
          เลือกการ์ดแบบอื่น
        </button>
      </div>
    </>
  );
}

type Page = {
  id: string;
  // Dark words on a light page.
  light?: boolean;
  // Seconds on screen when it runs by itself.
  time?: number;
  body: (on: boolean) => React.ReactNode;
};
// The year in ten pages: her photos and the fan's numbers in turn.
export function Recap({
  year,
  rows,
  mine,
  next,
  today,
  name,
  photos,
  share,
  close,
}: {
  year: string;
  rows: Station[];
  mine: Station[];
  next?: Station;
  today: string;
  name: string;
  photos: ReadonlyMap<string, Snap>;
  // Opens the other cards.
  share: () => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const { book } = usePassport();
  const [at, setAt] = useState(0);
  // Runs by itself until the reader takes over. Anyone who asked for less motion starts by hand.
  const [auto, setAuto] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [held, setHeld] = useState(false);
  const [hidden, setHidden] = useState(false);
  const pressed = useRef(0);
  const from = useRef(0);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const look = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      dialog.close();
    };
  }, []);
  const went = mine.length > 0;
  // Without a single stamp this tells Praew's year instead.
  const trips = went ? mine : rows;
  const facts = useMemo(
    () => recapOf(trips, book.stamps),
    [trips, book.stamps],
  );
  const { span, every, month, week, noted } = facts;
  const monthName = monthOf(Number(month.key.slice(5)) - 1, "long");
  const ticket = useMemo<RecapTicket>(
    () => ({
      title: withPraew(name.trim() || "ฉัน"),
      year,
      events: trips,
      own: Object.fromEntries([...photos].map(([id, { url }]) => [id, url])),
      facts: [
        ["ได้เจอกัน", String(trips.length), "ครั้ง"],
        month.events.length > 1
          ? ["บ่อยที่สุด", monthName, ""]
          : ["ครั้งแรก", shortDate(trips[0]), ""],
        ...(span
          ? [["รวม", String(span), "วัน"] as [string, string, string]]
          : []),
      ],
    }),
    [name, year, trips, photos, month, monthName, span],
  );
  const first = trips[0],
    latest = trips.at(-1)!;
  const left = next ? daysTo(next, today) : 0;

  const when = today.startsWith(year) ? "ปีนี้" : "ปี " + year + " ";
  const pages: Page[] = [
    {
      id: "cover",
      time: 5,
      body: () => (
        <>
          <Backdrop name="carriage" alt="แพรวเท้าคางที่หน้าต่างรถไฟ" />
          <div className="rcBox rcCover">
            <p className="rcScript" lang="en">
              Recap
            </p>
            <h2 aria-label={year}>
              {[...year].map((n, i) => (
                <span key={i} style={css({ "--i": i })} aria-hidden>
                  {n}
                </span>
              ))}
            </h2>
            <p>
              {!went
                ? "หนึ่งปีของแพรว"
                : "หนึ่งปีของ" +
                  (name.trim() && !thai.test(name.trim()[0]) ? " " : "") +
                  withPraew(name.trim() || "เรา")}
            </p>
          </div>
        </>
      ),
    },
    {
      id: "count",
      time: 7,
      body: (on) => (
        <>
          <div className="rcBox rcCount">
            <h2>{went ? when + "คุณไปหาแพรว" : when + "แพรวออกงานมาแล้ว"}</h2>
            <strong data-digits={String(trips.length).length}>
              {on ? <CountUp to={trips.length} /> : trips.length}
            </strong>
            <div>
              <b>{went ? "ครั้ง" : "งาน"}</b>
              <p>
                {!went ? (
                  "เคยไปงานไหน กลับไปแตะรับตราได้เลย"
                ) : mine.length === rows.length ? (
                  <>
                    ครบทุกงานของปี
                    <br />
                    ไม่ขาดเลยสักครั้ง
                  </>
                ) : (
                  <>
                    จาก {rows.length} งานตลอดปี
                    <br />
                    ไปกี่ครั้งก็ดีใจทุกครั้ง
                  </>
                )}
              </p>
            </div>
          </div>
          <Train trips={trips} photos={photos} />
        </>
      ),
    },
  ];
  if (went)
    pages.push({
      id: "first",
      time: 5.5,
      body: () => (
        <>
          <div className="rcPhoto" data-photo="first">
            <Shot
              event={first}
              snap={photos.get(String(first.id))}
              sizes={whole}
            />
          </div>
          <div className="rcBox rcFirst">
            <h2>ครั้งแรกของปี</h2>
            <div className="rcSign">
              <StickerMark event={first} mark />
              <h3 data-long={first.title.length > 26}>{first.title}</h3>
              <p>
                <span>{longDate(first)}</span>
                {trips[1] && <span>ถัดไป {nameOf(trips[1])}</span>}
              </p>
            </div>
          </div>
        </>
      ),
    });
  if (month.events.length > 1)
    pages.push({
      id: "month",
      light: true,
      time: 6.5,
      body: () => (
        <div className="rcBox rcMonth">
          <p>{went ? "เดือนที่ได้เจอกันบ่อยที่สุด" : "เดือนที่แพรวออกงานบ่อยที่สุด"}</p>
          <h2 data-long={monthName.length > 7}>{monthName}</h2>
          <p>{month.events.length} งานในเดือนเดียว</p>
          <Calendar month={month} />
        </div>
      ),
    });
  if (went && span > 6)
    pages.push({
      id: "span",
      time: 5.5,
      body: (on) => (
        <>
          <Backdrop name="train-window" alt="แพรวมองออกไปนอกหน้าต่างรถไฟ" />
          <div className="rcBox rcSpan">
            <h2>
              <strong>{on ? <CountUp to={span} /> : span}</strong> วัน
            </h2>
            <p>
              จากวันแรกถึงวันล่าสุดที่ได้เจอกัน
              {every > 1 && (
                <>
                  <br />
                  เฉลี่ยแล้วเจอกันทุก {every} วัน
                </>
              )}
            </p>
            <div className="rcTwo">
              {[first, latest].map((e) => (
                <span key={e.id}>
                  <Node event={e} />
                  <small>{shortDate(e)}</small>
                </span>
              ))}
            </div>
          </div>
        </>
      ),
    });
  if (went && week) {
    const quiet = week.stops.filter((s) => !s.event).length;
    pages.push({
      id: "week",
      time: 6.5,
      body: () => (
        <div className="rcBox rcWeek">
          <div className="rcWeekTop">
            <strong>{week.count}</strong>
            <div>
              <h2>
                {week.days > 1 ? "งานใน " + week.days + " วัน" : "งานในวันเดียว"}
              </h2>
              <p>ช่วงที่ได้เจอกันถี่ที่สุด</p>
            </div>
          </div>
          <ol
            style={css({
              "--k": Math.min(1, 680 / (week.count * 124 + quiet * 40)),
            })}
          >
            {week.stops.map(({ day, event }, i) => (
              <li
                key={event?.id ?? day}
                data-quiet={!event}
                style={css({ "--i": i })}
              >
                {event ? (
                  <>
                    <Node event={event} />
                    <div>
                      <small>{shortDay(day)}</small>
                      <b data-long={nameOf(event).length > 14}>
                        {nameOf(event)}
                      </b>
                    </div>
                    <span className="rcThumb">
                      <Shot
                        event={event}
                        snap={photos.get(String(event.id))}
                        sizes="130px"
                      />
                    </span>
                  </>
                ) : (
                  <small>{shortDay(day)}</small>
                )}
              </li>
            ))}
          </ol>
        </div>
      ),
    });
  }
  if (went && noted) {
    const snap = photos.get(String(noted.event.id));
    pages.push({
      id: "note",
      time: 6,
      body: () => (
        <>
          {snap ? (
            <div className="rcPhoto" data-photo="own">
              <Shot event={noted.event} snap={snap} sizes={whole} />
            </div>
          ) : (
            <Backdrop name="sunlight" alt="แพรวยิ้มกลางแสงแดด" />
          )}
          <div className="rcBox rcNote">
            <h2>ที่คุณเขียนไว้ในสมุด</h2>
            <div>
              <figure>
                <blockquote data-long={noted.note.length > 46}>
                  {noted.note}
                </blockquote>
                <figcaption>
                  {nameOf(noted.event)} · {longDate(noted.event)}
                </figcaption>
              </figure>
              <StickerMark event={noted.event} mark />
            </div>
          </div>
        </>
      ),
    });
  }
  if (trips.length > 1)
    pages.push({
      id: "all",
      light: true,
      time: 7,
      body: () => (
        <div className="rcBox rcAll">
          <h2>{went ? "ทุกสถานีที่ได้เจอกัน" : "ทุกสถานีของแพรว"}</h2>
          <p>
            {trips.length} สถานี ตลอดปี {year}
          </p>
          <AllStations trips={trips} />
        </div>
      ),
    });
  pages.push(
    {
      id: "next",
      time: 6,
      body: () => (
        <>
          <Backdrop name="platform" alt="แพรวยืนรอรถไฟที่ชานชาลา" />
          <div className="rcBox rcNext">
            <h2>แล้วเจอกันนะ</h2>
            <div>
              <p>
                <span>สถานีต่อไป</span>
                {next && <span>{left > 1 ? `อีก ${left} วัน` : "พรุ่งนี้"}</span>}
              </p>
              <b data-long={!!next && nameOf(next).length > 15}>
                {next ? nameOf(next) : "รอประกาศ"}
              </b>
              <p>{next ? longDate(next) : "เร็วๆ นี้"}</p>
            </div>
          </div>
        </>
      ),
    },
    {
      id: "end",
      body: () =>
        went ? (
          <Finish ticket={ticket} file={"praew-recap-" + year} more={share} />
        ) : (
          <div className="rcBox rcStart">
            <span>
              <Image
                src="/images/praew/own-beret.webp"
                fill
                sizes="(max-width: 700px) 80vw, 400px"
                alt="แพรวยิ้มในชุดหมวกเบเรต์"
                loading="eager"
              />
            </span>
            <h2>เริ่มเก็บตราดวงแรกกัน</h2>
            <p>เช็กอินงานที่เคยไปในสมุด แล้ว Recap ของคุณจะมีตั๋วให้แชร์</p>
            <button className="rcMain" onClick={close}>
              กลับไปเก็บตรา
            </button>
          </div>
        ),
    },
  );

  const last = at === pages.length - 1;
  const still = held || hidden;
  const go = (step: number) =>
    setAt((n) => Math.min(pages.length - 1, Math.max(0, n + step)));
  const drag = (px: number) =>
    frame.current?.style.setProperty("--drag", px + "px");
  // A long press stops the story, and letting go does not turn the page.
  const step = (by: number) => ({
    onPointerDown: () => {
      pressed.current = performance.now();
      setHeld(true);
    },
    onPointerUp: () => setHeld(false),
    onPointerLeave: () => setHeld(false),
    onPointerCancel: () => setHeld(false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: (e: React.MouseEvent) => {
      // A key press has no pointer before it.
      if (e.detail && performance.now() - pressed.current > 380) return;
      go(by);
    },
  });
  return (
    <dialog
      ref={ref}
      className="recap"
      aria-label={"Recap " + year}
      data-lenis-prevent
      onCancel={close}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === " " && !(e.target as Element).closest("button,a,input")) {
          e.preventDefault();
          setAuto((on) => !on);
        }
      }}
    >
      <div
        ref={frame}
        className="recapFrame"
        data-slide={pages[at].id}
        data-light={!!pages[at].light}
        data-held={held}
        data-still={still}
        onTouchStart={(e) => {
          from.current = e.touches[0].clientX;
        }}
        onTouchMove={(e) => {
          const moved = e.touches[0].clientX - from.current;
          e.currentTarget.dataset.drag = "true";
          // Nothing lies before the first page or after the last.
          drag((moved > 0 ? !at : last) ? moved * 0.2 : moved);
        }}
        onTouchCancel={(e) => {
          delete e.currentTarget.dataset.drag;
          drag(0);
        }}
        onTouchEnd={(e) => {
          const moved = e.changedTouches[0].clientX - from.current;
          delete e.currentTarget.dataset.drag;
          drag(0);
          if (Math.abs(moved) > 45) {
            // The finger was down for a swipe, not for a tap.
            pressed.current = 0;
            go(moved < 0 ? 1 : -1);
          }
        }}
      >
        <div className="rcCard">
          {pages.map((p, i) => {
            const off = i - at;
            if (Math.abs(off) > 1) return null;
            return (
              <section
                key={p.id}
                className="rcPage"
                data-page={p.id}
                data-on={!off}
                data-off={off}
                inert={!!off}
                style={{ zIndex: i }}
              >
                {p.body(!off)}
              </section>
            );
          })}
        </div>
        <div className="recapTop">
          <div className="recapTimes" aria-hidden>
            {pages.map((p, i) => {
              const now = i === at && auto && !last;
              return (
                <i key={p.id} data-done={i < at || (i === at && !now)}>
                  {now && (
                    <b
                      style={{
                        animationDuration: p.time + "s",
                        animationPlayState: still ? "paused" : "running",
                      }}
                      onAnimationEnd={() => go(1)}
                    />
                  )}
                </i>
              );
            })}
          </div>
          <span>สายรุ้งในใจ {year}</span>
          {!last && (
            <button
              className="recapAuto"
              aria-pressed={auto}
              aria-label="เลื่อนอัตโนมัติ"
              onClick={() => setAuto(!auto)}
            >
              {auto ? (
                <Pause size={15} fill="currentColor" aria-hidden />
              ) : (
                <Play size={15} fill="currentColor" aria-hidden />
              )}
              {auto ? "อัตโนมัติ" : "เลื่อนเอง"}
            </button>
          )}
          <button onClick={close} aria-label="ปิด Recap">
            <X size={21} />
          </button>
        </div>
        <button
          className="recapStep"
          data-side="back"
          aria-label="หน้าก่อนหน้า"
          disabled={!at}
          {...step(-1)}
        >
          <ChevronLeft size={22} />
        </button>
        <button
          className="recapStep"
          data-side="next"
          aria-label="หน้าถัดไป"
          disabled={last}
          {...step(1)}
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </dialog>
  );
}
