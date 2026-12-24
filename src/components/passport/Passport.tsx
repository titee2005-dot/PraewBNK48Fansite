"use client";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Camera,
  Heart,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Play,
  Share2,
  Stamp as StampIcon,
  Trash2,
} from "lucide-react";
import { eventPhotos, type Station } from "@/content/events";
import { facePosition } from "@/content/faces";
import { Dropdown } from "../Dropdown";
import { LocalTrain } from "../TrainArt";
import { dateText } from "../useSchedule";
import { StickerMark } from "./StickerMark";
import { monthOf, ShareCard, Sheet, yearInfo } from "./ShareSheet";
import { Recap } from "./Recap";
import {
  addStamp,
  removeStamp,
  setName,
  setNote,
  setPhoto,
  shrink,
  usePassport,
  useTrips,
} from "./store";
import "./passport.css";

const perPage = 6;
const poster = (e: Station) => e.image ?? "/events/" + e.id + ".webp";
function pagesOf(
  trips: Station[],
  picked: string,
  stamps: Record<string, unknown>,
) {
  // Newest first.
  const years = [...new Set(trips.map((e) => e.date.slice(0, 4)))].reverse();
  const year = years.includes(picked) ? picked : (years[0] ?? "");
  const rows = trips.filter((e) => e.date.startsWith(year));
  const latest = [...rows].reverse();
  const sheets = Array.from(
    { length: Math.ceil(latest.length / perPage) },
    (_, i) => latest.slice(i * perPage, (i + 1) * perPage),
  );
  const mine = rows.filter((e) => stamps[String(e.id)]);
  return {
    years,
    year,
    rows,
    sheets,
    mine,
    // Those with a photo make the nicest stickers.
    stickers: [...mine]
      .reverse()
      .sort((a, b) => Number(!!eventPhotos[b.id]) - Number(!!eventPhotos[a.id]))
      .slice(0, 5),
  };
}
function monthsOf(events: Station[]) {
  const [first, last] = [events.at(-1)!, events[0]].map((e) =>
    monthOf(Number(e.date.slice(5, 7)) - 1, "short"),
  );
  return first === last ? first : first + " – " + last;
}
const daysTo = (date: string, today: string) =>
  Math.round((Date.parse(date) - Date.parse(today)) / 864e5);
const wideScreen = "(min-width: 761px)";
const useWide = () =>
  useSyncExternalStore(
    (tell) => {
      const media = matchMedia(wideScreen);
      media.addEventListener("change", tell);
      return () => media.removeEventListener("change", tell);
    },
    () => matchMedia(wideScreen).matches,
    () => true,
  );
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const Tape = ({ at }: { at: string }) => (
  <i className="tape" data-at={at} aria-hidden />
);

type Page = {
  id: string;
  tab: string;
  events?: Station[];
  body: React.ReactNode;
};

export function Passport() {
  const { trips, today, next } = useTrips();
  const { book, photos, failed } = usePassport();
  const [picked, setPicked] = useState("");
  const [open, setOpen] = useState<Station | null>(null);
  const [sharing, setSharing] = useState(false);
  const [recap, setRecap] = useState(false);
  // A wide screen shows two pages at a time, a phone one.
  const wide = useWide();
  const span = wide ? 2 : 1;
  const [view, setView] = useState(0);
  // The photo that was stamped just now.
  const [fresh, setFresh] = useState("");
  const strip = useRef<HTMLDivElement>(null);
  // The page a button is turning to. Those passed on the way do not light their tabs.
  const aim = useRef<number | null>(null);
  const { years, year, rows, sheets, mine, stickers } = useMemo(
    () => pagesOf(trips, picked, book.stamps),
    [trips, picked, book.stamps],
  );
  const info = useMemo(
    () => ({
      ...yearInfo(book.name, year, mine, rows.length),
      own: Object.fromEntries([...photos].map(([id, { url }]) => [id, url])),
    }),
    [book.name, year, mine, rows, photos],
  );
  const own = useMemo(
    () =>
      mine
        .map((e) => photos.get(String(e.id)))
        .filter((s) => !!s)
        .reverse(),
    [mine, photos],
  );
  const closeTrip = useCallback(() => setOpen(null), []);
  const closeShare = useCallback(() => setSharing(false), []);
  if (!today || !year) return <div className="eventLoading" aria-busy="true" />;

  function press(e: Station) {
    const id = String(e.id);
    addStamp(e);
    setFresh(id);
    setTimeout(() => setFresh((now) => (now === id ? "" : now)), 1300);
    if (!calm()) navigator.vibrate?.(28);
  }
  function pickYear(y: string) {
    setPicked(y);
    strip.current?.scrollTo({ left: 0 });
  }

  const print = (
    <figure className="praewPrint">
      <Image
        src="/images/praew/train-smile.webp"
        alt="แพรวยิ้มริมหน้าต่างรถไฟ"
        width={600}
        height={700}
        sizes="(max-width: 760px) 50vw, 300px"
        priority
      />
      <figcaption lang="en">Praew</figcaption>
      <Tape at="left" />
      <Tape at="right" />
    </figure>
  );
  const count = (
    <div className="countNote">
      <Tape at="top" />
      <p>{year === today.slice(0, 4) ? "ปีนี้" : "ปี " + year} ไปหาแพรวมา</p>
      <p className="passCount" role="status">
        <strong key={year + mine.length}>{mine.length}</strong>
        <span>จาก {rows.length} งาน</span>
      </p>
    </div>
  );
  const nameLabel = (
    <label className="nameLabel">
      <b lang="en" aria-hidden>
        MY PASSPORT
      </b>
      <small>สมุดเล่มนี้เป็นของ</small>
      <span>
        <Heart size={16} fill="currentColor" aria-hidden />
        <input
          value={book.name}
          maxLength={40}
          autoComplete="nickname"
          aria-label="ชื่อเจ้าของสมุด"
          placeholder="เขียนชื่อตรงนี้"
          onChange={(e) => setName(e.target.value)}
        />
        <Heart size={16} fill="currentColor" aria-hidden />
      </span>
    </label>
  );
  const heartCard = (
    <div className="heartCard">
      <p>
        {mine.length < rows.length ? (
          <>
            อีก <b>{rows.length - mine.length}</b> งาน ครบทั้งปี
          </>
        ) : (
          "ครบทุกงาน ไม่พลาดแม้แต่ขบวนเดียว"
        )}
      </p>
      <div
        style={
          {
            "--cols": rows.length > 40 ? 20 : rows.length > 20 ? 15 : 10,
          } as React.CSSProperties
        }
        aria-hidden
      >
        {rows.map((e, i) => (
          <i key={e.id} data-full={i < mine.length} />
        ))}
      </div>
    </div>
  );
  const stuck = (from: number, to: number) =>
    [0, 1, 2, 3, 4].slice(from, to).map((i) => {
      const e = stickers[i];
      return (
        <span key={i} className="stuck" data-at={i} aria-hidden>
          {e ? (
            <StickerMark
              event={e}
              own={photos.get(String(e.id))?.url}
              brief={!wide}
            />
          ) : (
            <i />
          )}
        </span>
      );
    });
  const slots = (events: Station[], turn: number) => (
    <>
      <div className="sheetTop">
        <h2 data-turn={turn % 4}>{monthsOf(events)}</h2>
        <p>
          <LocalTrain />
          <b>{events.filter((e) => book.stamps[String(e.id)]).length}</b>/
          {events.length} งาน
        </p>
      </div>
      <ul className="slots" data-turn={turn % 2}>
        {events.map((e) => {
          const id = String(e.id),
            stamped = !!book.stamps[id],
            photo = photos.get(id),
            src = eventPhotos[id] ?? poster(e);
          return (
            <li key={id}>
              <button
                className="slot"
                data-stamped={stamped}
                data-fresh={fresh === id}
                data-poster={!photo && !eventPhotos[id]}
                aria-label={stamped ? "เปิดบันทึก " + e.title : "เช็กอิน " + e.title}
                onClick={() => (stamped ? setOpen(e) : press(e))}
              >
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo.url} alt="" />
                ) : (
                  <Image
                    src={src}
                    fill
                    sizes="(max-width: 760px) 46vw, 260px"
                    alt=""
                    style={{ objectPosition: facePosition(src) }}
                  />
                )}
                <span className="slotText">
                  <strong data-word={!e.title.includes(" ")}>
                    {/* Both parts of a name stay in sight, each on its line. */}
                    {e.title.includes(" · ")
                      ? e.title
                          .split(" · ")
                          .map((part) => <span key={part}>{part}</span>)
                      : e.title}
                  </strong>
                  <time dateTime={e.date}>{dateText(e, true)}</time>
                </span>
                <span className="slotMark">
                  {stamped ? (
                    <StickerMark event={e} mark className="stampMark" />
                  ) : (
                    <StampIcon aria-hidden />
                  )}
                </span>
                {fresh === id && (
                  <span className="slotHearts" aria-hidden>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <i key={i} />
                    ))}
                  </span>
                )}
              </button>
            </li>
          );
        })}
        {events.length < 5 && (
          <li className="slotsEnd" data-rows={events.length > 2 ? 1 : 2}>
            <LocalTrain />
            ต้นทางของปี {year}
          </li>
        )}
      </ul>
    </>
  );
  const pages: Page[] = [
    ...(wide
      ? [
          {
            id: "me",
            tab: "ข้อมูลของฉัน",
            body: (
              <>
                {print}
                {stuck(0, 3)}
                {nameLabel}
              </>
            ),
          },
          {
            id: "sum",
            tab: "",
            body: (
              <>
                {years.length > 1 && (
                  <div className="shapeTabs" role="group" aria-label="ปี">
                    {years.map((y) => (
                      <button
                        key={y}
                        aria-pressed={y === year}
                        onClick={() => pickYear(y)}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                )}
                {stuck(3, 5)}
                {count}
                {heartCard}
                <span className="cardTrain">
                  <LocalTrain />
                </span>
              </>
            ),
          },
        ]
      : [
          {
            id: "all",
            tab: "ของฉัน",
            body: (
              <>
                <div className="collage">
                  {print}
                  {count}
                </div>
                <div className="stickerRow">{stuck(0, 5)}</div>
                {nameLabel}
                {heartCard}
              </>
            ),
          },
        ]),
    ...sheets.map((events, i) => ({
      id: "sheet" + i,
      tab: monthsOf(events),
      events,
      body: slots(events, i),
    })),
    {
      id: "next",
      tab: "งานถัดไป",
      body: next ? (
        <>
          <div className="nextPoster">
            <Image
              src={poster(next)}
              width={400}
              height={500}
              sizes="(max-width: 760px) 60vw, 300px"
              alt=""
            />
            <Tape at="left" />
            <Tape at="right" />
            <b>
              {daysTo(next.date, today) === 1
                ? "พรุ่งนี้"
                : `อีก ${daysTo(next.date, today)} วัน`}
            </b>
          </div>
          <h2>{next.title}</h2>
          <p>{dateText(next)}</p>
          <Link href="/schedule">ดูตารางงาน</Link>
        </>
      ) : (
        <h2>แล้วเจอกันที่สถานีถัดไป</h2>
      ),
    },
  ];
  // The book ends on a full spread.
  if (wide && pages.length % 2)
    pages.push({
      id: "last",
      tab: "",
      body: (
        <>
          <figure className="praewPrint">
            <Image
              src="/images/praew/sunlight.webp"
              alt="แพรวยิ้มกลางแสงแดด"
              width={600}
              height={700}
              sizes="300px"
            />
            <Tape at="left" />
            <Tape at="right" />
          </figure>
          <p lang="en">
            All the way
            <br />
            Beside Praew
          </p>
        </>
      ),
    });
  const views = Array.from({ length: Math.ceil(pages.length / span) }, (_, i) =>
    pages.slice(i * span, (i + 1) * span),
  );
  const now = Math.min(view, views.length - 1);
  const turn = (to: number) => {
    const pages = strip.current;
    if (!pages) return;
    aim.current = to;
    setView(to);
    pages.scrollTo({
      left: to * pages.clientWidth,
      behavior: calm() ? "auto" : "smooth",
    });
  };
  const letGo = () => {
    aim.current = null;
  };
  // The first page that still has a trip to stamp.
  const waiting = views.findIndex((shown) =>
    shown.some((p) => p.events?.some((e) => !book.stamps[String(e.id)])),
  );
  const firstSheet = views.findIndex((shown) => shown.some((p) => p.events));
  return (
    <div className="passport">
      {!wide && years.length > 1 && (
        <Dropdown
          label="ปี"
          className="passYear"
          align="right"
          value={year}
          options={years}
          change={pickYear}
        />
      )}
      <div className="bookWrap">
        <div
          className="bookTabs"
          role="group"
          aria-label="หน้าในสมุด"
          data-lenis-prevent-touch
        >
          {views.map((shown, i) => {
            const events = shown.flatMap((p) => p.events ?? []);
            return (
              <button
                key={shown[0].id}
                aria-current={i === now ? "page" : undefined}
                // The open tab stays in sight when there are more than fit.
                ref={(tab) => {
                  const bar = tab?.parentElement;
                  if (tab && bar && i === now)
                    bar.scrollTo({
                      left:
                        tab.offsetLeft -
                        (bar.clientWidth - tab.offsetWidth) / 2,
                      behavior: calm() ? "auto" : "smooth",
                    });
                }}
                onClick={() => turn(i)}
              >
                {events.length ? monthsOf(events) : shown[0].tab}
              </button>
            );
          })}
        </div>
        <div className="book">
          <div
            ref={strip}
            className="bookPages"
            tabIndex={0}
            role="region"
            aria-label={"สมุดปี " + year}
            onPointerDown={letGo}
            onWheel={letGo}
            onKeyDown={letGo}
            onScroll={(e) => {
              const { scrollLeft, clientWidth } = e.currentTarget;
              const at = scrollLeft / clientWidth;
              if (aim.current !== null && Math.abs(at - aim.current) > 0.02)
                return;
              letGo();
              setView(Math.round(at));
            }}
            onScrollEnd={(e) => {
              letGo();
              setView(
                Math.round(
                  e.currentTarget.scrollLeft / e.currentTarget.clientWidth,
                ),
              );
            }}
          >
            {pages.map(({ id, body }, i) => (
              <div
                key={id}
                className="bookPage"
                data-page={id.replace(/\d+$/, "")}
                data-side={wide && i % 2 ? "right" : "left"}
              >
                {body}
              </div>
            ))}
          </div>
          <button
            className="bookTurn"
            data-side="back"
            aria-label="หน้าก่อน"
            disabled={!now}
            onClick={() => turn(now - 1)}
          >
            <ChevronLeft size={24} />
          </button>
          <button
            className="bookTurn"
            data-side="next"
            aria-label="หน้าถัดไป"
            disabled={now === views.length - 1}
            onClick={() => turn(now + 1)}
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
      <div className="passActions">
        <button onClick={() => turn(waiting < 0 ? firstSheet : waiting)}>
          <StampIcon size={20} aria-hidden /> <span>ประทับตรา</span>
        </button>
        <button onClick={() => setRecap(true)}>
          <Play size={17} fill="currentColor" aria-hidden /> ดู Recap {year}
        </button>
        <button disabled={!mine.length} onClick={() => setSharing(true)}>
          <Share2 size={19} aria-hidden /> <span>แชร์</span>
        </button>
      </div>
      {failed && (
        <p className="passNote" role="alert">
          เบราว์เซอร์นี้บันทึกข้อมูลไม่ได้ ตราจะหายเมื่อปิดหน้า ลองออกจากโหมดไม่ระบุตัวตน
        </p>
      )}
      {open && book.stamps[String(open.id)] && (
        <TripSheet event={open} close={closeTrip} />
      )}
      {sharing && (
        <Sheet label="แชร์" className="shareSheet" close={closeShare}>
          <h2>แชร์</h2>
          <ShareCard info={info} own={own} file={"my-passport-" + year} />
        </Sheet>
      )}
      {recap && (
        <Recap
          year={year}
          rows={rows}
          mine={mine}
          next={next}
          today={today}
          name={book.name}
          photos={photos}
          share={() => {
            setRecap(false);
            setSharing(true);
          }}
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
  const [asking, setAsking] = useState(false);
  const [problem, setProblem] = useState("");
  const note = book.stamps[id]?.note ?? "";
  const photo = photos.get(id);
  // What goes away together with the stamp.
  const lost = [photo && "รูป", note.trim() && "โน้ต"]
    .filter(Boolean)
    .join("และ");
  const info = useMemo(
    () => ({
      name: book.name,
      year: event.date.slice(0, 4),
      events: [event],
      trip: event,
      note: note.trim(),
      total: 1,
      facts: [],
      own: photo ? { [id]: photo.url } : undefined,
    }),
    [book.name, event, note, id, photo],
  );
  const own = useMemo(() => (photo ? [photo] : []), [photo]);
  if (sharing)
    return (
      <Sheet
        key="share"
        label={"แชร์ " + event.title}
        className="shareSheet"
        close={close}
      >
        <h2>{event.title}</h2>
        <ShareCard info={info} own={own} file={"trip-" + event.date} />
      </Sheet>
    );
  return (
    <Sheet key="trip" label={event.title} className="tripSheet" close={close}>
      <h2>{event.title}</h2>
      <p className="sheetInfo">
        {dateText(event)} · {event.venue}
      </p>
      <div className="polaroidPad">
        <label className="photoDrop" data-photo={!!photo}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={photo.url} src={photo.url} alt="รูปของคุณจากงานนี้" />
          ) : (
            <span className="photoEmpty">
              <Camera size={30} aria-hidden />
              ใส่รูปจากงานนี้
            </span>
          )}
          <input
            type="file"
            accept="image/*"
            aria-label={photo ? "เปลี่ยนรูป" : "ใส่รูปจากงานนี้"}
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
        <textarea
          value={note}
          maxLength={60}
          rows={2}
          aria-label="ความทรงจำสั้นๆ"
          placeholder="เขียนความทรงจำสั้นๆ"
          onChange={(e) => setNote(id, e.target.value.replace(/\n/g, " "))}
        />
        <StickerMark event={event} own={photo?.url} className="stampMark" />
      </div>
      {problem && <p role="alert">{problem}</p>}
      <button className="inkButton" onClick={() => setSharing(true)}>
        <Share2 size={18} aria-hidden /> แชร์งานนี้
      </button>
      <div className="sheetRow">
        {photo && (
          <button
            className="plainButton"
            onClick={() => void setPhoto(id, null)}
          >
            <ImageOff size={16} aria-hidden /> เอารูปออก
          </button>
        )}
        <button className="plainButton" onClick={() => setAsking(true)}>
          <Trash2 size={16} aria-hidden /> ลบตรานี้
        </button>
      </div>
      {asking && (
        <Sheet
          label="ลบตรานี้ไหม"
          className="askSheet"
          close={() => setAsking(false)}
        >
          {(leave) => (
            <>
              <StickerMark
                event={event}
                own={photo?.url}
                className="stampMark"
              />
              <h2>ลบตรานี้ไหม</h2>
              <p>
                <b>{event.title}</b>
                <br />
                {lost ? lost + "จะหายไปด้วย เอากลับมาไม่ได้" : "ประทับใหม่ได้ทุกเมื่อ"}
              </p>
              <div className="askRow">
                <button className="lineButton" onClick={leave}>
                  เก็บไว้
                </button>
                <button
                  className="inkButton"
                  onClick={() => {
                    removeStamp(id);
                    close();
                  }}
                >
                  <Trash2 size={17} aria-hidden /> ลบตรา
                </button>
              </div>
            </>
          )}
        </Sheet>
      )}
    </Sheet>
  );
}
