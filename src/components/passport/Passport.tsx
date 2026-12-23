"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  Download,
  Play,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";
import type { Station } from "@/content/events";
import { Rail } from "../TrainArt";
import { dateText } from "../useSchedule";
import { bookCard, tripCard } from "./draw";
import { StampMark } from "./StampMark";
import { save, ShareCard, Sheet } from "./ShareSheet";
import { Recap } from "./Recap";
import {
  addStamp,
  backup,
  removeStamp,
  restore,
  setName,
  setNote,
  setPhoto,
  shrink,
  usePassport,
  useTrips,
} from "./store";
import "./passport.css";

const monthName = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  month: "long",
  timeZone: "UTC",
});
function pagesOf(
  trips: Station[],
  picked: string,
  stamps: Record<string, unknown>,
) {
  // Newest first.
  const years = [...new Set(trips.map((e) => e.date.slice(0, 4)))].reverse();
  const year = years.includes(picked) ? picked : (years[0] ?? "");
  const rows = trips.filter((e) => e.date.startsWith(year));
  return { years, year, rows, mine: rows.filter((e) => stamps[String(e.id)]) };
}
export function Passport() {
  const { trips, today, next } = useTrips();
  const { book, photos, failed } = usePassport();
  const [picked, setPicked] = useState("");
  const [open, setOpen] = useState<Station | null>(null);
  const [sharing, setSharing] = useState(false);
  const [recap, setRecap] = useState(false);
  const { years, year, rows, mine } = useMemo(
    () => pagesOf(trips, picked, book.stamps),
    [trips, picked, book.stamps],
  );
  const card = useMemo(
    () => bookCard(book.name, year, mine, rows.length),
    [book.name, year, mine, rows],
  );
  if (!today || !year) return <div className="eventLoading" aria-busy="true" />;
  // Newest month first, like the schedule.
  const byMonth = new Map<string, Station[]>();
  for (const e of [...rows].reverse()) {
    const month = e.date.slice(0, 7);
    byMonth.set(month, [...(byMonth.get(month) ?? []), e]);
  }
  return (
    <div className="passport">
      <section className="passCover">
        <div className="passEmblem" aria-hidden>
          <Rail />
          <span lang="en">Passport</span>
        </div>
        <div className="passHolder">
          <label>
            <small>ชื่อผู้โดยสาร</small>
            <input
              value={book.name}
              maxLength={40}
              autoComplete="nickname"
              placeholder="ใส่ชื่อของคุณ"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <p className="passCount" role="status">
            <strong>{mine.length}</strong> / {rows.length}
            <span>งานที่ไปมาในปี {year}</span>
          </p>
          <div className="passTrack" aria-hidden>
            <i style={{ width: (mine.length / rows.length) * 100 + "%" }} />
          </div>
          <div className="passActions">
            <button onClick={() => setRecap(true)}>
              <Play size={17} fill="currentColor" aria-hidden /> ดู Recap {year}
            </button>
            <button disabled={!mine.length} onClick={() => setSharing(true)}>
              <Share2 size={17} aria-hidden /> แชร์สมุด
            </button>
          </div>
        </div>
      </section>
      {failed && (
        <p className="passNote" role="alert">
          เบราว์เซอร์นี้บันทึกข้อมูลไม่ได้ ตราจะหายเมื่อปิดหน้า ลองออกจากโหมดไม่ระบุตัวตน
        </p>
      )}
      <div className="passHead">
        <p>แตะงานที่เคยไป แล้วรับตราประทับลงสมุด</p>
        {years.length > 1 && (
          <div className="shapeTabs" role="group" aria-label="ปี">
            {years.map((y) => (
              <button
                key={y}
                aria-pressed={y === year}
                onClick={() => setPicked(y)}
              >
                {y}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="passBook">
        {[...byMonth].map(([month, events]) => (
          <section key={month}>
            <h2>
              {monthName.format(new Date(month + "-01"))}
              <small>
                {events.filter((e) => book.stamps[String(e.id)]).length}/
                {events.length}
              </small>
            </h2>
            <ul>
              {events.map((e) => {
                const id = String(e.id),
                  stamped = !!book.stamps[id],
                  photo = photos.get(id);
                return (
                  <li key={id}>
                    <button
                      className="slot"
                      data-stamped={stamped}
                      aria-label={
                        stamped ? "เปิดบันทึก " + e.title : "เช็กอิน " + e.title
                      }
                      onClick={() => (stamped ? setOpen(e) : addStamp(e))}
                    >
                      <span className="slotInk" data-photo={!!photo}>
                        {stamped ? (
                          <>
                            {photo && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={photo.url} alt="" />
                            )}
                            <StampMark event={e} />
                          </>
                        ) : (
                          <span className="slotEmpty">
                            <b>{Number(e.date.slice(8))}</b>
                            แตะเพื่อประทับ
                          </span>
                        )}
                      </span>
                      <strong>{e.title}</strong>
                      <time dateTime={e.date}>{dateText(e, true)}</time>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {next && (
        <Link className="passNext" href="/schedule">
          <span>
            <small>ตราดวงถัดไป</small>
            {next.title} · {dateText(next, true)}
          </span>
          <ArrowRight size={18} aria-hidden />
        </Link>
      )}
      <Keep />
      {open && book.stamps[String(open.id)] && (
        <TripSheet event={open} close={() => setOpen(null)} />
      )}
      {sharing && (
        <Sheet label="แชร์สมุดของฉัน" close={() => setSharing(false)}>
          <h2>แชร์สมุดของฉัน</h2>
          <ShareCard draw={card} file={"my-passport-" + year} />
        </Sheet>
      )}
      {recap && (
        <Recap
          year={year}
          today={today}
          rows={rows}
          mine={mine}
          name={book.name}
          photos={photos}
          close={() => setRecap(false)}
        />
      )}
    </div>
  );
}
function TripSheet({ event, close }: { event: Station; close: () => void }) {
  const id = String(event.id);
  const { book, photos } = usePassport();
  const [sharing, setSharing] = useState(false);
  const [problem, setProblem] = useState("");
  const note = book.stamps[id]?.note ?? "";
  const photo = photos.get(id);
  const card = useMemo(
    () => tripCard(event, photo?.blob, note.trim()),
    [event, photo, note],
  );
  return (
    <Sheet label={event.title} close={close}>
      <h2>{event.title}</h2>
      <p className="sheetInfo">
        {dateText(event)} · {event.venue}
      </p>
      {sharing ? (
        <>
          <ShareCard draw={card} file={"trip-" + event.date} />
          <button className="lineButton" onClick={() => setSharing(false)}>
            กลับไปแก้บันทึก
          </button>
        </>
      ) : (
        <>
          <label className="photoDrop" data-photo={!!photo}>
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo.url} alt="รูปของคุณจากงานนี้" />
            ) : (
              <StampMark event={event} size={150} />
            )}
            <span>
              <Camera size={18} aria-hidden />
              {photo ? "เปลี่ยนรูป" : "ใส่รูปจากงานนี้"}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  await setPhoto(id, await shrink(file));
                  setProblem("");
                } catch {
                  setProblem("เปิดหรือบันทึกรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG");
                }
              }}
            />
          </label>
          {problem && <p role="alert">{problem}</p>}
          <label className="noteField">
            ความทรงจำสั้นๆ
            <textarea
              value={note}
              maxLength={60}
              rows={2}
              placeholder="เช่น แพรวโบกมือให้ด้วย"
              onChange={(e) => setNote(id, e.target.value.replace(/\n/g, " "))}
            />
          </label>
          <button className="inkButton" onClick={() => setSharing(true)}>
            <Share2 size={18} aria-hidden /> ทำการ์ดแชร์งานนี้
          </button>
          <div className="sheetRow">
            {photo && (
              <button
                className="plainButton"
                onClick={() => void setPhoto(id, null)}
              >
                เอารูปออก
              </button>
            )}
            <button
              className="plainButton"
              onClick={() => {
                if ((photo || note) && !confirm("ลบตรา รูป และโน้ตของงานนี้ใช่ไหม"))
                  return;
                removeStamp(id);
                close();
              }}
            >
              <Trash2 size={16} aria-hidden /> ลบตรานี้
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
function Keep() {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  return (
    <details className="passKeep">
      <summary>ข้อมูลเก็บไว้ในเครื่องนี้เท่านั้น · สำรองหรือย้ายเครื่อง</summary>
      <p>
        ชื่อ รูป และโน้ตไม่ถูกส่งออกไปไหน แต่จะหายถ้าล้างข้อมูลเบราว์เซอร์ บันทึกไฟล์สำรองไว้
        แล้วเปิดไฟล์นั้นในเครื่องใหม่ได้
      </p>
      <div className="sheetRow">
        <button
          className="lineButton"
          onClick={async () => {
            save(await backup(), "praew-passport.json");
            setMessage("บันทึกไฟล์สำรองแล้ว");
          }}
        >
          <Download size={17} aria-hidden /> บันทึกไฟล์สำรอง
        </button>
        <button className="lineButton" onClick={() => input.current?.click()}>
          <Upload size={17} aria-hidden /> เปิดไฟล์สำรอง
        </button>
      </div>
      <input
        ref={input}
        hidden
        type="file"
        accept="application/json,.json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            setMessage("นำเข้าแล้ว " + (await restore(file)) + " งาน");
          } catch {
            setMessage("เปิดไฟล์นี้ไม่ได้ ต้องเป็นไฟล์สำรองจากหน้านี้");
          }
        }}
      />
      {message && (
        <p role="status">
          <Check size={16} aria-hidden /> {message}
        </p>
      )}
    </details>
  );
}
