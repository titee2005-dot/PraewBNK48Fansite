"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { clips } from "@/content/archive";
import type { Station } from "@/content/events";
import { photos as sitePhotos } from "@/content/site";
import { PhotoCredit } from "../PhotoCredit";
import { LocalTrain } from "../TrainArt";
import { dateText } from "../useSchedule";
import { recapCard } from "./draw";
import { ShareCard } from "./ShareSheet";
import { StampMark } from "./StampMark";
import type { Snap } from "./store";
import "./recap.css";

const kinds: Record<string, string> = {
  Roadshow: "สายตามขบวน Roadshow",
  Fanmeet: "สายแฟนมีต",
  Concert: "สายคอนเสิร์ต",
  Festival: "สายเฟสติวัล",
  Handshake: "สายจับมือ",
  Special: "สายงานพิเศษ",
  Stage: "สายหน้าเวที",
  Election: "สายเลือกตั้ง",
  Screening: "สายซีรีส์",
  Signing: "สายลายเซ็น",
  Charity: "สายบุญ",
  Press: "สายงานเปิดตัว",
};
const monthOf = (m: number, month: "long" | "narrow" | "short") =>
  new Intl.DateTimeFormat("th-TH", { month, timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, m, 1)),
  );
// The value seen most often. The later one wins a tie.
function most<T>(values: T[]) {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => a[1] - b[1]).at(-1);
}
const poster = (e: Station) => e.image ?? "/events/" + e.id + ".webp";

// Numbers between 0 and 1 that are the same on every visit, for stars and confetti.
const spread = (i: number, k: number) => ((i + 1) * k * 0.61803398875) % 1;
const stars = Array.from({ length: 70 }, (_, i) => ({
  left: spread(i, 1) * 100 + "%",
  top: spread(i, 3.7) * 72 + "%",
  "--size": 1 + spread(i, 7.3) * 2.4 + "px",
  "--wait": -spread(i, 5.1) * 5 + "s",
}));
const paper = ["#ffd98a", "#ff8fb0", "#9fd8ff", "#fff6e6", "#c9a7ff"];
const confetti = Array.from({ length: 46 }, (_, i) => ({
  left: spread(i, 1) * 100 + "%",
  background: paper[i % paper.length],
  "--turn": spread(i, 2.3) * 900 - 450 + "deg",
  "--drift": spread(i, 4.9) * 160 - 80 + "px",
  "--wait": spread(i, 3.1) * 2.6 + "s",
  "--fall": 3.4 + spread(i, 6.7) * 2.6 + "s",
}));

function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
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
// A window of the train with Praew in it.
function Window({ src }: { src: string }) {
  const photo = sitePhotos.find((p) => p.src === src);
  if (!photo) return null;
  return (
    <figure className="recapWindow">
      <div>
        <Image
          src={photo.src}
          fill
          sizes="(max-width: 700px) 80vw, 420px"
          alt={photo.alt}
        />
      </div>
      <PhotoCredit photo={photo} />
    </figure>
  );
}
// The year as a line that winds down the page, row by row.
function RouteMap({ rows, mine }: { rows: Station[]; mine: Station[] }) {
  const cols = rows.length > 24 ? 4 : 3;
  const lines = Math.ceil(rows.length / cols);
  const x = (i: number) => {
    const n = i % cols;
    const at = Math.floor(i / cols) % 2 ? cols - 1 - n : n;
    return ((at + 0.5) / cols) * 100;
  };
  const y = (line: number) => ((line + 0.3) / lines) * 100;
  let path = `M${x(0)} ${y(0)}`;
  for (let line = 0; line < lines; line++) {
    const last = Math.min(rows.length, (line + 1) * cols) - 1;
    path += `L${x(last)} ${y(line)}`;
    if (line < lines - 1) {
      const side = line % 2 ? 1 : 99;
      path += `C${side} ${y(line)} ${side} ${y(line + 1)} ${x(last)} ${y(line + 1)}`;
    }
  }
  return (
    <div className="recapMap" tabIndex={0} role="group" aria-label="แผนที่งาน">
      <ol style={{ "--lines": lines } as React.CSSProperties}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d={path} />
          <path d={path} />
        </svg>
        {rows.map((e, i) => (
          <li
            key={e.id}
            data-went={mine.includes(e)}
            style={
              {
                left: x(i) + "%",
                top: y(Math.floor(i / cols)) + "%",
                width: 100 / cols + "%",
                "--i": i,
              } as React.CSSProperties
            }
          >
            <i aria-hidden>
              {mine.includes(e) && <Star size={13} fill="currentColor" />}
            </i>
            <time dateTime={e.date}>
              {dateText({ ...e, endDate: undefined }, true)}
            </time>
            <span>{e.title}</span>
            {mine.includes(e) && <em className="sr-only">ไปมาแล้ว</em>}
          </li>
        ))}
      </ol>
    </div>
  );
}

type Slide = { id: string; body: React.ReactNode };
export function Recap({
  year,
  today,
  rows,
  mine,
  name,
  photos,
  close,
}: {
  year: string;
  today: string;
  rows: Station[];
  mine: Station[];
  name: string;
  photos: ReadonlyMap<string, Snap>;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const went = mine.length > 0;
  // Without a single stamp this tells Praew's year instead.
  const trips = went ? mine : rows;
  const kind = most(trips.map((e) => e.category));
  const month = most(trips.map((e) => Number(e.date.slice(5, 7)) - 1));
  const card = useMemo(() => {
    const kind = most(mine.map((e) => e.category));
    const month = most(mine.map((e) => Number(e.date.slice(5, 7)) - 1));
    return recapCard(
      year,
      name,
      mine,
      rows.length,
      kind && month
        ? [
            ["เดือนที่ไปบ่อยสุด", monthOf(month[0], "long")],
            ["ตัวตนของคุณ", (kinds[kind[0]] ?? "สายเดินทาง").split(" ")[0]],
          ]
        : [],
    );
  }, [year, name, mine, rows]);
  const songs = clips.filter((c) => c.release && c.date.startsWith(year));
  const snaps = mine.filter((e) => photos.has(String(e.id))).slice(-5);
  const perMonth = Array.from(
    { length: 12 },
    (_, m) => trips.filter((e) => Number(e.date.slice(5, 7)) - 1 === m).length,
  );
  const top = Math.max(...perMonth);
  const ring = trips.slice(-12);

  const slides: (Slide | false)[] = [
    {
      id: "start",
      body: (
        <>
          <Window src="/images/praew/birthday-star.webp" />
          <p className="recapYear" aria-hidden>
            {year}
          </p>
          <h2>บนขบวนเดียวกับแพรว</h2>
          <p>{name ? "บันทึกการเดินทางของ " + name : "บันทึกการเดินทางตลอดทั้งปี"}</p>
          {today.startsWith(year) && (
            <small>นับถึง {dateText({ date: today } as Station)}</small>
          )}
        </>
      ),
    },
    {
      id: "count",
      body: (
        <>
          <p>{went ? "ปีนี้คุณไปหาแพรวมา" : "ปีนี้แพรวออกไปเจอแฟนๆ"}</p>
          <div className="recapRing">
            <div aria-hidden>
              {ring.map((e, i) => (
                <span
                  key={e.id}
                  style={
                    {
                      "--angle": (360 / ring.length) * i + "deg",
                      "--i": i,
                    } as React.CSSProperties
                  }
                >
                  <StampMark event={e} size={92} />
                </span>
              ))}
            </div>
            <h2>
              <CountUp key={trips.length} to={trips.length} />
              <small>งาน</small>
            </h2>
          </div>
          <p>
            {went
              ? mine.length === rows.length
                ? "ครบทุกงาน ไม่พลาดแม้แต่ขบวนเดียว"
                : "จากทั้งหมด " + rows.length + " งานของแพรวในปีนี้"
              : "เคยไปงานไหนมา กลับไปแตะรับตราในสมุดได้เลย"}
          </p>
        </>
      ),
    },
    {
      id: "ends",
      body: (
        <>
          <h2>{trips.length > 1 ? "จากวันแรกถึงวันล่าสุด" : "งานเดียวที่จำไม่ลืม"}</h2>
          <div className="recapEnds">
            {(trips.length > 1 ? [trips[0], trips.at(-1)!] : trips).map(
              (e, i) => (
                <figure key={e.id}>
                  <Image
                    src={poster(e)}
                    width={400}
                    height={500}
                    sizes="260px"
                    alt=""
                  />
                  <figcaption>
                    {trips.length > 1 && (
                      <small>{i ? "งานล่าสุด" : "งานแรก"}</small>
                    )}
                    <strong>{e.title}</strong>
                    {dateText(e, true)}
                  </figcaption>
                </figure>
              ),
            )}
          </div>
        </>
      ),
    },
    !!kind && {
      id: "kind",
      body: (
        <>
          <p>{went ? "ปีนี้คุณคือ" : "ปีนี้แพรวเป็น"}</p>
          <div className="recapFoil">
            <div>
              <StampMark
                event={trips.findLast((e) => e.category === kind[0])!}
                size={190}
              />
              <h2>{kinds[kind[0]] ?? "สายเดินทาง"}</h2>
              <p>
                {went ? "ไป" : "มี"}งานแนวนี้ {kind[1]} ครั้ง
              </p>
              <small lang="en">BESIDE PRAEW · {year}</small>
            </div>
          </div>
        </>
      ),
    },
    !!month && {
      id: "months",
      body: (
        <>
          <p>เดือนที่คึกคักที่สุด</p>
          <h2>{monthOf(month[0], "long")}</h2>
          <p>{month[1]} งานในเดือนเดียว</p>
          <div className="recapCity" aria-hidden>
            {perMonth.map((n, m) => (
              <span key={m} data-top={m === month[0]} data-empty={!n}>
                <b>{n || ""}</b>
                <i
                  style={
                    {
                      height: 7 + (n / top) * 93 + "%",
                      "--i": m,
                    } as React.CSSProperties
                  }
                />
                {monthOf(m, "short").replace(/\./g, "")}
              </span>
            ))}
          </div>
        </>
      ),
    },
    went && {
      id: "route",
      body: (
        <>
          <h2>เส้นทางของคุณ</h2>
          <RouteMap rows={rows} mine={mine} />
        </>
      ),
    },
    snaps.length > 0 && {
      id: "snaps",
      body: (
        <>
          <h2>ภาพที่คุณเก็บไว้</h2>
          <div className="recapSnaps" data-count={snaps.length}>
            {snaps.map((e) => (
              <figure key={e.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photos.get(String(e.id))!.url} alt={e.title} />
                <figcaption>{dateText(e, true)}</figcaption>
              </figure>
            ))}
          </div>
        </>
      ),
    },
    songs.length > 0 && {
      id: "songs",
      body: (
        <>
          <div className="recapRecord">
            <i aria-hidden />
            <Window src="/images/praew/beach.webp" />
          </div>
          <p>ระหว่างทาง แพรวมีเพลงใหม่ให้ฟัง</p>
          <h2>{songs.length} เพลง</h2>
          <ul className="recapSongs">
            {songs.map((s) => (
              <li key={s.id}>{s.title}</li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: "end",
      body: went ? (
        <>
          <h2>ขอบคุณที่ร่วมทางมาด้วยกัน</h2>
          <ShareCard draw={card} file={"praew-recap-" + year} />
        </>
      ) : (
        <>
          <h2>แล้วเจอกันที่สถานีถัดไป</h2>
          <p>เก็บตราประทับในสมุดก่อน แล้ว Recap ของคุณจะมีการ์ดให้แชร์</p>
          <button className="inkButton" onClick={close}>
            กลับไปเก็บตรา
          </button>
        </>
      ),
    },
  ];
  const shown = slides.filter((s) => !!s);
  const slide = shown[at];
  const last = at === shown.length - 1;
  const go = (step: number) =>
    setAt((n) => Math.min(shown.length - 1, Math.max(0, n + step)));
  const from = useRef(0);
  return (
    <dialog
      ref={ref}
      className="recap"
      aria-label={"Recap " + year}
      data-lenis-prevent
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div
        className="recapScene"
        aria-hidden
        data-slide={slide.id}
        style={{ "--at": at / (shown.length - 1) } as React.CSSProperties}
      >
        <div className="recapStars">
          {stars.map((star, i) => (
            <i key={i} style={star as React.CSSProperties} />
          ))}
        </div>
        <div className="recapMoon" />
        <div className="recapHills" />
        <div className="recapHills" />
        <div className="recapTrain">
          <LocalTrain />
        </div>
        {last && went && (
          <div className="recapConfetti">
            {confetti.map((bit, i) => (
              <i key={i} style={bit as React.CSSProperties} />
            ))}
          </div>
        )}
      </div>
      <div
        className="recapFrame"
        data-slide={slide.id}
        onTouchStart={(e) => {
          from.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const moved = e.changedTouches[0].clientX - from.current;
          if (Math.abs(moved) > 55) go(moved < 0 ? 1 : -1);
        }}
      >
        <div className="recapBody" key={slide.id} aria-live="polite">
          {slide.body}
        </div>
        <div className="recapTop">
          <div className="recapBarsTop" aria-hidden>
            {shown.map((s, i) => (
              <i key={s.id} data-done={i <= at} />
            ))}
          </div>
          <button onClick={close} aria-label="ปิด Recap">
            <X size={21} />
          </button>
        </div>
        <button
          className="recapStep"
          data-side="back"
          aria-label="หน้าก่อนหน้า"
          disabled={!at}
          onClick={() => go(-1)}
        >
          <ChevronLeft size={22} />
        </button>
        <button
          className="recapStep"
          data-side="next"
          aria-label="หน้าถัดไป"
          disabled={last}
          onClick={() => go(1)}
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </dialog>
  );
}
