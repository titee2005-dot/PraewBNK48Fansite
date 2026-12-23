"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { clips } from "@/content/archive";
import type { Station } from "@/content/events";
import { photos as sitePhotos } from "@/content/site";
import { PhotoCredit } from "../PhotoCredit";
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

type Slide = { id: string; photo?: string; body: React.ReactNode };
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

  const slides: (Slide | false)[] = [
    {
      id: "start",
      photo: "/images/praew/birthday-star.webp",
      body: (
        <>
          <p>บันทึกการเดินทาง</p>
          <h2>
            ปี {year}
            <br />
            บนขบวนเดียวกับแพรว
          </h2>
          <p>{name ? name + " พร้อมออกเดินทางหรือยัง" : "พร้อมออกเดินทางหรือยัง"}</p>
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
          <div className="recapStamps" aria-hidden>
            {trips.slice(-9).map((e) => (
              <StampMark key={e.id} event={e} size={110} />
            ))}
          </div>
          <p>{went ? "ปีนี้คุณไปหาแพรวมา" : "ปีนี้แพรวออกไปเจอแฟนๆ"}</p>
          <h2 className="recapNumber">
            {trips.length}
            <span>งาน</span>
          </h2>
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
                    sizes="220px"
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
    !!kind &&
      !!month && {
        id: "kind",
        body: (
          <>
            <p>{went ? "คุณคือ" : "ปีนี้แพรวเป็น"}</p>
            <h2>{kinds[kind[0]] ?? "สายเดินทาง"}</h2>
            <p>
              {went ? "ไป" : "มี"}งานแนวนี้ {kind[1]} ครั้ง และคึกคักที่สุดใน
              <b>{monthOf(month[0], "long")}</b>
            </p>
            <div className="recapBars" aria-hidden>
              {perMonth.map((n, m) => (
                <span key={m} data-top={n === top}>
                  <b>{n || ""}</b>
                  <i style={{ height: (n / top) * 100 + "%" }} />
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
          <ol className="recapRoute" tabIndex={0} aria-label="งานในปีนี้">
            {rows.map((e) => (
              <li key={e.id} data-went={mine.includes(e)}>
                <time dateTime={e.date}>
                  {dateText({ ...e, endDate: undefined }, true)}
                </time>
                <span>{e.title}</span>
                {mine.includes(e) && <em className="sr-only">ไปมาแล้ว</em>}
              </li>
            ))}
          </ol>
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
      photo: "/images/praew/roadshow-white.webp",
      body: (
        <>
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
  const photo = sitePhotos.find((p) => p.src === slide.photo);
  const last = at === shown.length - 1;
  const go = (step: number) =>
    setAt((n) => Math.min(shown.length - 1, Math.max(0, n + step)));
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
      <div className="recapFrame" data-slide={slide.id} data-photo={!!photo}>
        <div className="recapBack" key={slide.id + "-back"}>
          {photo && (
            <Image
              src={photo.src}
              fill
              sizes="(max-width: 700px) 100vw, 520px"
              alt={photo.alt}
            />
          )}
        </div>
        <div className="recapBody" key={slide.id} aria-live="polite">
          {slide.body}
        </div>
        {photo && <PhotoCredit photo={photo} />}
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
