"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Download,
  ImagePlus,
  Share2,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import type { Station } from "@/content/events";
import { photos as sitePhotos } from "@/content/site";
import {
  cardOf,
  cutsOf,
  isBare,
  spotsOf,
  stick,
  type CardInfo,
  type Picture,
  type Spot,
  type Style,
} from "./cards";
import { loadFonts, type Draw } from "./draw";
import { PlacedSticker } from "./PlacedSticker";
import { StickerMark } from "./StickerMark";
import {
  addExtra,
  extrasOf,
  setPhoto,
  shrink,
  usePassport,
  type Snap,
} from "./store";

const shapes = [
  ["story", "สตอรี่", 1920],
  ["post", "โพสต์", 1350],
] as const;
const styles: [Style, string][] = [
  ["book", "สมุดภาพ"],
  ["spread", "สมุด 2 หน้า"],
  ["photocard", "โฟโต้การ์ด"],
  ["ticket", "ตั๋วรถไฟ"],
  ["booth", "โฟโต้บูธ"],
];
// Upright portraits, sharp enough to fill a story.
const portraits = (
  [
    ["train-smile", 0.38],
    ["sunlight", 0.27],
    ["birthday-smile", 0.27],
    ["own-garden", 0.36],
    ["train-window", 0.33],
    // Cut closer than in the gallery, where her face is small and low.
    ["own-beret", 0.42, "own-beret-close"],
    ["own-trophy", 0.27],
    ["birthday-star", 0.22],
  ] as const
).flatMap(([name, face, closer]) => {
  const photo = sitePhotos.find(
    (p) => p.src === "/images/praew/" + name + ".webp",
  );
  if (!photo) return [];
  return [{ src: closer ? `/images/praew/${closer}.webp` : photo.src, face }];
});
type Layout = {
  worn: string[] | null;
  moved: Record<string, Record<string, Spot>>;
};
export function save(blob: Blob, file: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
// The picture is ready before the button is pressed. Phones only open their share sheet
// straight from a tap.
export function ShareCard({
  info,
  own = [],
  first = info.trip ? "photocard" : "book",
  file,
}: {
  info: CardInfo;
  own?: Snap[];
  first?: Style;
  file: string;
}) {
  const [style, setStyle] = useState<Style>(first);
  const [shape, setShape] = useState<(typeof shapes)[number]>(shapes[0]);
  const { photos } = usePassport();
  const [picked, setPicked] = useState("");
  // The four cuts of the photo booth, and the open one: pictures go into it.
  const [cuts, setCuts] = useState(["", "", "", ""]);
  const [turn, setTurn] = useState(0);
  const [trouble, setTrouble] = useState("");
  // What the tools show. A phone has room for one tray at a time and starts with the
  // styles, a wide screen always shows those.
  const [tool, setTool] = useState<"style" | "photo" | "stamp">(() =>
    matchMedia("(max-width: 859px)").matches ? "style" : "photo",
  );
  // Which stamps are on, all of them until the fan picks, and where they were put by
  // hand, for every style and shape apart. The earlier ones are kept to go back to.
  const [past, setPast] = useState<Layout[]>([{ worn: null, moved: {} }]);
  const { worn, moved } = past.at(-1)!;
  const change = (next: Partial<Layout>) =>
    setPast([...past.slice(-60), { worn, moved, ...next }]);
  const [active, setActive] = useState("");
  // The card without its stamps, and the finished file with them.
  const [base, setBase] = useState<{
    canvas: HTMLCanvasElement;
    draw: Draw;
    style: Style;
  } | null>(null);
  const [card, setCard] = useState<{ blob: Blob; made: unknown } | null>(null);
  const [problem, setProblem] = useState(false);
  const stage = useRef<HTMLCanvasElement>(null);
  const pictures = useMemo<(Picture & { id?: string; label: string })[]>(
    () => [
      ...own.map(({ url }, i) => ({ src: url, label: "รูปของคุณ " + (i + 1) })),
      ...extrasOf(photos).map(({ id, url }, i) => ({
        id,
        src: url,
        label: "รูปที่เพิ่มเอง " + (i + 1),
      })),
      ...portraits.map((p, i) => ({ ...p, label: "รูปแพรว " + (i + 1) })),
    ],
    [own, photos],
  );
  const at = Math.max(
    0,
    pictures.findIndex((p) => p.src === picked),
  );
  const booth = style === "booth";
  const chosen = useMemo(() => {
    if (!booth) return [pictures[at]];
    // A cut nobody has picked for yet, or whose picture is gone, takes the next free one.
    const kept = cuts.map((src) => pictures.find((p) => p.src === src));
    const free = pictures.filter((p) => !kept.includes(p));
    return kept.map((p) => p ?? free.shift()!);
  }, [booth, cuts, pictures, at]);
  const [name, , height] = shape;
  const key = style + name;
  const events = info.events;
  const on = useMemo(
    () =>
      worn
        ? worn.flatMap((id) => events.find((e) => String(e.id) === id) ?? [])
        : events,
    [worn, events],
  );
  const hand = moved[key];
  const draw = useMemo(
    () => cardOf(style, info, chosen),
    [style, info, chosen],
  );
  function pick(src: string) {
    if (!booth) return setPicked(src);
    // The open cut takes the picture, and one from another cut changes places with it.
    const next = chosen.map((p) => p.src);
    const from = next.indexOf(src);
    if (from >= 0) next[from] = next[turn];
    next[turn] = src;
    setCuts(next);
  }
  async function add(files: File[]) {
    setTrouble("");
    const added: string[] = [];
    for (const file of files)
      try {
        added.push(await addExtra(await shrink(file)));
      } catch {
        setTrouble("เปิดหรือบันทึกรูปนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG");
      }
    if (!added.length) return;
    if (!booth) return setPicked(added.at(-1)!);
    const next = chosen.map((p) => p.src);
    added.slice(0, 4).forEach((src, i) => (next[(turn + i) % 4] = src));
    setCuts(next);
  }
  const placed = useMemo(() => {
    const auto = spotsOf(style, height, !!info.trip, on.length);
    return on.map((event, i) => ({
      event,
      spot: hand
        ? // One put on after the others were moved starts in the middle.
          (hand[String(event.id)] ?? {
            x: 420 + ((i * 83) % 240),
            y: height / 2 + ((i * 61) % 160) - 80,
            size: 230,
            turn: -5,
          })
        : auto[i],
    }));
  }, [on, style, height, info.trip, hand]);
  // Moving one keeps the rest where they are.
  const put = (id: string, spot: Spot) =>
    change({
      moved: {
        ...moved,
        [key]: {
          ...hand,
          ...Object.fromEntries(
            placed.map((p) => [String(p.event.id), p.spot]),
          ),
          [id]: spot,
        },
      },
    });
  function wear(id: string) {
    const ids = on.map((e) => String(e.id));
    const off = ids.includes(id);
    change({ worn: off ? ids.filter((other) => other !== id) : [...ids, id] });
    setActive(off ? "" : id);
  }
  useEffect(() => {
    let gone = false;
    (async () => {
      await loadFonts();
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = height;
      await draw(canvas.getContext("2d")!, 1080, height);
      if (gone) return;
      setProblem(false);
      setBase({ canvas, draw, style });
    })().catch(() => !gone && setProblem(true));
    return () => {
      gone = true;
    };
  }, [draw, height, style]);
  useEffect(() => {
    if (base && stage.current)
      stage.current.getContext("2d")!.drawImage(base.canvas, 0, 0);
  }, [base]);
  // The file follows a moment after the last change.
  const made = useMemo(() => ({ base, placed }), [base, placed]);
  useEffect(() => {
    const { base, placed } = made;
    if (!base) return;
    let gone = false;
    const timer = setTimeout(() => {
      (async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1080;
        canvas.height = base.canvas.height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(base.canvas, 0, 0);
        await stick(ctx, placed, info.own, isBare(base.style, !!info.trip));
        const blob = await new Promise<Blob | null>((done) =>
          canvas.toBlob(done, "image/jpeg", 0.94),
        );
        if (!blob) throw Error();
        if (!gone) setCard({ blob, made });
      })().catch(() => !gone && setProblem(true));
    }, 150);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [made, info.own, info.trip]);
  const ready =
    !!card &&
    card.made === made &&
    base?.draw === draw &&
    base.canvas.height === height;
  const image =
    card &&
    new File([card.blob], `${file}-${style}-${name}.jpg`, {
      type: "image/jpeg",
    });
  const canShare = !!image && !!navigator.canShare?.({ files: [image] });
  return (
    <div className="shareCard" data-tool={tool}>
      <div
        className="sharePreview"
        data-shape={name}
        aria-busy={!ready && !problem}
        onPointerDown={(e) => {
          if (!(e.target as Element).closest(".placed")) setActive("");
        }}
      >
        <div className="shapeTabs shareShape" role="group" aria-label="ขนาดภาพ">
          {shapes.map((s) => (
            <button
              key={s[0]}
              aria-pressed={s === shape}
              onClick={() => setShape(s)}
            >
              <i data-shape={s[0]} aria-hidden />
              {s[1]}
            </button>
          ))}
        </div>
        {base && (
          <div
            className="shareStage"
            // While its photos are picked the stamps on the booth let the fingers through.
            data-picking={booth && tool !== "stamp"}
            style={
              { "--ratio": 1080 / base.canvas.height } as React.CSSProperties
            }
          >
            <canvas
              ref={stage}
              key={base.canvas.height}
              width={1080}
              height={base.canvas.height}
              role="img"
              aria-label="ตัวอย่างภาพแชร์"
            />
            {booth &&
              tool === "photo" &&
              base.style === style &&
              base.canvas.height === height &&
              cutsOf(height).cuts.map((c, i) => (
                <button
                  key={i}
                  className="cutSpot"
                  aria-label={"เปลี่ยนรูปช่องที่ " + (i + 1)}
                  aria-pressed={i === turn}
                  style={{
                    left: (c.x / 1080) * 100 + "%",
                    top: (c.y / height) * 100 + "%",
                    width: (c.w / 1080) * 100 + "%",
                    height: (c.h / height) * 100 + "%",
                  }}
                  onClick={() => setTurn(i)}
                >
                  {i === turn && (
                    <span aria-hidden>
                      <ImagePlus size={13} /> ช่องนี้
                    </span>
                  )}
                </button>
              ))}
            {base.canvas.height === height &&
              base.style === style &&
              placed.map(({ event, spot }) => {
                const id = String(event.id);
                return (
                  <PlacedSticker
                    key={id}
                    event={event}
                    own={info.own?.[id]}
                    bare={isBare(style, !!info.trip)}
                    spot={spot}
                    height={height}
                    active={active === id}
                    select={() => {
                      setActive(id);
                      setTool("stamp");
                    }}
                    place={(next) => put(id, next)}
                    remove={() => wear(id)}
                  />
                );
              })}
          </div>
        )}
        {problem && <p role="alert">สร้างภาพไม่สำเร็จ ลองเลือกรูปอื่นหรือเปิดหน้านี้ใหม่</p>}
      </div>
      <div className="shareTools">
        <div className="shareStyles" role="group" aria-label="แบบของภาพแชร์">
          {styles
            .filter(([id]) => !info.trip || (id !== "book" && id !== "spread"))
            .map(([id, label]) => (
              <button
                key={id}
                aria-pressed={id === style}
                onClick={() => setStyle(id)}
              >
                <i data-style={id} aria-hidden />
                {label}
              </button>
            ))}
        </div>
        <div className="shareTool">
          <div className="shapeTabs" role="group" aria-label="ปรับภาพแชร์">
            <button
              className="styleTab"
              aria-pressed={tool === "style"}
              onClick={() => {
                setTool("style");
                setActive("");
              }}
            >
              แบบ
            </button>
            <button
              aria-pressed={tool === "photo"}
              onClick={() => {
                setTool("photo");
                setActive("");
              }}
            >
              รูป
            </button>
            <button
              aria-pressed={tool === "stamp"}
              onClick={() => setTool("stamp")}
            >
              ตรา
            </button>
          </div>
          {tool === "stamp" ? (
            <div>
              <button
                className="tidy"
                aria-label="ย้อนกลับ"
                disabled={past.length < 2}
                onClick={() => {
                  setPast(past.slice(0, -1));
                  setActive("");
                }}
              >
                <Undo2 size={17} aria-hidden /> <span>ย้อนกลับ</span>
              </button>
              <button
                className="tidy"
                aria-label="จัดอัตโนมัติ"
                disabled={!hand}
                onClick={() => {
                  const rest = { ...moved };
                  delete rest[key];
                  change({ moved: rest });
                  setActive("");
                }}
              >
                <Sparkles size={17} aria-hidden /> <span>จัดอัตโนมัติ</span>
              </button>
            </div>
          ) : (
            booth && <p>แตะช่องบนภาพ แล้วเลือกรูป</p>
          )}
        </div>
        {tool === "stamp" && (
          <>
            <p className="stampHint">ลากตราบนภาพเพื่อย้าย ดึงมุมเพื่อย่อ ขยาย หรือหมุน</p>
            <ul className="sharePhotos" aria-label="ตราบนภาพแชร์">
              {[...events].reverse().map((e) => {
                const id = String(e.id);
                const on = placed.some((p) => p.event === e);
                return (
                  <li key={id}>
                    <button
                      className="pickStamp"
                      aria-pressed={on}
                      aria-label={"ใส่ตรา " + e.title}
                      onClick={() => wear(id)}
                    >
                      <StickerMark event={e} own={info.own?.[id]} brief />
                      {on && <Check size={15} strokeWidth={3} aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {tool !== "stamp" && (
          <ul className="sharePhotos" aria-label="รูปบนภาพแชร์">
            <li>
              <label className="addPhoto">
                <ImagePlus size={20} aria-hidden />
                เพิ่มรูป
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  aria-label="เพิ่มรูปของฉัน"
                  onChange={(e) => {
                    const files = [...(e.target.files ?? [])];
                    e.target.value = "";
                    void add(files);
                  }}
                />
              </label>
            </li>
            {pictures.map((p) => {
              const cut = chosen.indexOf(p);
              return (
                <li key={p.id ?? p.src}>
                  <button
                    aria-pressed={booth ? cut === turn : cut >= 0}
                    data-used={cut >= 0}
                    aria-label={p.label}
                    onClick={() => pick(p.src)}
                  >
                    {p.src.startsWith("blob:") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.src} alt="" />
                    ) : (
                      <Image
                        src={p.src}
                        width={96}
                        height={120}
                        sizes="90px"
                        alt=""
                      />
                    )}
                    {cut >= 0 && (
                      <Check size={15} strokeWidth={3} aria-hidden />
                    )}
                  </button>
                  {p.id && cut >= 0 && (
                    <button
                      className="dropPhoto"
                      aria-label={"เอา" + p.label + "ออก"}
                      onClick={() => void setPhoto(p.id!, null)}
                    >
                      <X size={14} strokeWidth={3} aria-hidden />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {trouble && (
          <p className="shareTrouble" role="alert">
            {trouble}
          </p>
        )}
        <div className="shareButtons">
          <button
            className={canShare ? "lineButton" : "inkButton"}
            aria-label="บันทึกภาพ"
            disabled={!image || !ready}
            onClick={() => image && save(image, image.name)}
          >
            <Download size={18} aria-hidden />
            <span data-always={!canShare}>บันทึกภาพ</span>
          </button>
          {canShare && (
            <button
              className="inkButton"
              disabled={!ready}
              onClick={() =>
                navigator
                  .share({ files: [image], text: "#PraewBNK48 #สายรุ้งในใจ" })
                  .catch(() => {})
              }
            >
              <Share2 size={18} aria-hidden /> แชร์
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
const most = <T,>(values: T[]) => {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  // The later one wins a tie.
  return [...counts].sort((a, b) => a[1] - b[1]).at(-1);
};
const kinds: Record<string, string> = {
  Roadshow: "สายโรดโชว์",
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
export const monthOf = (m: number, month: "long" | "short") =>
  new Intl.DateTimeFormat("th-TH", { month, timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, m, 1)),
  );
export function profile(events: Station[]) {
  const kind = most(events.map((e) => e.category));
  const month = most(events.map((e) => Number(e.date.slice(5, 7)) - 1));
  return kind && month
    ? { kind, month, title: kinds[kind[0]] ?? "สายเดินทาง" }
    : undefined;
}
export function yearInfo(
  name: string,
  year: string,
  mine: Station[],
  total: number,
): CardInfo {
  const p = profile(mine);
  return {
    name,
    year,
    events: mine,
    total,
    facts: p
      ? [
          ["เดือนที่ไปบ่อยสุด", monthOf(p.month[0], "long")],
          ["ตัวตนของคุณ", p.title],
        ]
      : [],
  };
}

export function Sheet({
  label,
  close,
  className = "",
  children,
}: {
  label: string;
  close: () => void;
  className?: string;
  // Given a function, it gets the way to slide the sheet away.
  children: React.ReactNode | ((leave: () => void) => React.ReactNode);
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  // It slides away before it goes.
  useEffect(() => {
    if (!leaving) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(close, still ? 0 : 240);
    return () => clearTimeout(timer);
  }, [leaving, close]);
  return (
    <dialog
      ref={ref}
      className={"passSheet " + className}
      aria-label={label}
      data-lenis-prevent
      data-leaving={leaving}
      onCancel={(e) => {
        // A file picker inside sends its own cancel up here.
        if (e.target !== ref.current) return;
        e.preventDefault();
        setLeaving(true);
      }}
      onClick={(e) => {
        if (e.target === ref.current) setLeaving(true);
      }}
    >
      <div>
        <button
          className="sheetClose"
          onClick={() => setLeaving(true)}
          aria-label="ปิด"
        >
          <X size={20} />
        </button>
        {typeof children === "function"
          ? children(() => setLeaving(true))
          : children}
      </div>
    </dialog>
  );
}
