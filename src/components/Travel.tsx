"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Stamp, Trash2 } from "lucide-react";
import { siteName } from "@/content/site";
import { Dropdown } from "./Dropdown";
import { useToday } from "./useToday";
function useSaved<T>(key: string) {
  const [items, setItems] = useState<T[]>([]),
    [error, setError] = useState(false);
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(data)) queueMicrotask(() => setItems(data));
    } catch {
      queueMicrotask(() => setError(true));
    }
  }, [key]);
  function save(data: T[]) {
    setItems(data);
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      setError(true);
    }
  }
  return [
    items,
    save,
    error ? (
      <p key="error" role="alert">
        เบราว์เซอร์นี้บันทึกข้อมูลไม่ได้ กรุณาส่งออกก่อนออกจากหน้า
      </p>
    ) : null,
  ] as const;
}
function download(url: string, file: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = file;
  a.click();
}
type Memory = { name: string; date: string };
const themes = [
  ["Day", "#e3f1fb", "#163850"],
  ["Night", "#172d42", "#fff5e5"],
  ["Peach", "#ffdfd5", "#7e3941"],
];
export function Souvenir({
  mode,
}: {
  mode: "ticket" | "passport" | "guestbook";
}) {
  const day = useToday();
  const [stamps, save, error] = useSaved<Memory>("praew-passport");
  const [name, setName] = useState(""),
    [message, write] = useState(""),
    [theme, pick] = useState(0),
    [design, change] = useState("Coast");
  const canvas = useRef<HTMLCanvasElement>(null),
    book = mode === "passport",
    card = mode === "guestbook";
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d")!;
    c.width = 1200;
    c.height = book
      ? Math.max(650, 320 + stamps.length * 108)
      : card
        ? 780
        : 540;
    const [, paper, ink] = themes[theme];
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 1144, c.height - 56);
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 4;
    if (design === "Coast") {
      for (let y = 0; y < 4; y++) {
        ctx.beginPath();
        ctx.moveTo(32, c.height - 48 - y * 13);
        for (let x = 32; x < 1140; x += 80)
          ctx.bezierCurveTo(
            x + 20,
            c.height - 74 - y * 13,
            x + 50,
            c.height - 24 - y * 13,
            x + 80,
            c.height - 48 - y * 13,
          );
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < 15; i++) {
        const x = 80 + i * 72,
          y = 58 + (i % 3) * 85;
        ctx.beginPath();
        ctx.moveTo(x - 13, y);
        ctx.lineTo(x + 13, y);
        ctx.moveTo(x, y - 13);
        ctx.lineTo(x, y + 13);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(32, c.height - 60);
      ctx.quadraticCurveTo(420, c.height - 175, 1160, c.height - 55);
      ctx.stroke();
    }
    ctx.restore();
    function text(s: string, x: number, y: number, size: number, w = 1040) {
      ctx.fillStyle = ink;
      ctx.font = size + "px Georgia, Tahoma, sans-serif";
      ctx.fillText(s, x, y, w);
    }
    text("P R A E W    /    B N K 4 8", 70, 100, 26);
    text(
      book ? "My Passport" : card ? "Dear Praew," : siteName,
      70,
      202,
      74,
      750,
    );
    ctx.save();
    ctx.translate(1004, 150);
    ctx.rotate(-0.16);
    for (const r of [89, 100]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 7);
      ctx.stroke();
    }
    text(design.toUpperCase(), -56, -10, 26, 112);
    text("P  /  48", -47, 40, 27);
    ctx.restore();
    ctx.setLineDash([9, 9]);
    ctx.beginPath();
    ctx.moveTo(32, 275);
    ctx.lineTo(1168, 275);
    ctx.stroke();
    ctx.setLineDash([]);
    if (book) {
      stamps.forEach((s, i) => {
        text(s.date, 72, 354 + i * 108, 30);
        text(s.name, 320, 354 + i * 108, 34, 630);
        ctx.beginPath();
        ctx.arc(1060, 342 + i * 108, 41, 0, 7);
        ctx.stroke();
        text(String(i + 1).padStart(2, "0"), 1041, 352 + i * 108, 30, 40);
      });
      if (!stamps.length) text("0 stamps", 70, 380, 44);
    } else if (card) {
      const chars = Array.from(
        new Intl.Segmenter("th", { granularity: "grapheme" }).segment(message),
        (s) => s.segment,
      );
      for (let i = 0; i < chars.length; i += 32)
        text(chars.slice(i, i + 32).join(""), 70, 348 + (i / 32) * 52, 33);
      text("From  " + name, 670, 710, 36, 440);
    } else {
      text("PASSENGER", 70, 348, 23);
      text(name || "Your name", 70, 440, 62, 680);
      text(design === "Coast" ? "SEA  /  01" : "SKY  /  02", 826, 397, 39);
      for (let i = 0; i < 64; i++)
        ctx.fillRect(830 + i * 4, 422, (i % 3) + 1, 42);
    }
  }, [name, message, theme, design, stamps, book, card]);
  return (
    <div className="souvenir">
      <canvas ref={canvas} aria-label="ตัวอย่างก่อนส่งออก" />
      <div>
        <p>
          {book
            ? "บันทึกส่วนตัวในเครื่อง ไม่ยืนยันการเข้าร่วมงาน"
            : card
              ? "ตัวอย่างในเครื่องเท่านั้น ข้อความจะไม่ถูกส่งหรือเผยแพร่"
              : "ตั๋วที่ระลึก ใช้เข้างานไม่ได้"}
        </p>
        {book ? (
          <>
            {error}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = e.currentTarget,
                  d = new FormData(f);
                if (String(d.get("event")).trim())
                  save([
                    ...stamps,
                    {
                      name: String(d.get("event")),
                      date: String(d.get("date")),
                    },
                  ]);
                f.reset();
              }}
            >
              <label>
                งานที่ไป
                <input required name="event" maxLength={60} />
              </label>
              <label>
                วันที่
                <input
                  required
                  name="date"
                  type="date"
                  key={day}
                  defaultValue={day}
                  max={day}
                />
              </label>
              <button className="btn">
                <Stamp />
                เพิ่มตราประทับ
              </button>
            </form>
            <h3>{stamps.length} stamps</h3>
            {stamps.map((s, i) => (
              <div className="entry" key={i}>
                <svg
                  className="postmark"
                  viewBox="0 0 64 64"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.7"
                  aria-hidden
                >
                  <circle cx="32" cy="32" r="30" strokeDasharray="3 2" />
                  <circle cx="32" cy="32" r="26" />
                  <path d="M12 30L23 18L32 27L40 16L52 30M11 35H53M15 39H49" />
                  <text
                    x="32"
                    y="51"
                    textAnchor="middle"
                    fill="currentColor"
                    stroke="none"
                    fontSize="11"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </text>
                </svg>
                {s.name} · {s.date}
                <button
                  aria-label={"ลบ " + s.name}
                  onClick={() => save(stamps.filter((_, k) => i !== k))}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </>
        ) : (
          <label>
            ชื่อเล่น
            <input
              maxLength={32}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        {card && (
          <label>
            ข้อความ
            <textarea
              rows={4}
              maxLength={192}
              value={message}
              onChange={(e) => write(e.target.value)}
            />
          </label>
        )}
        <div className="souvenirDesign">
          แบบ
          <Dropdown
            label="แบบ"
            value={design}
            options={["Coast", "Sky"]}
            change={change}
          />
        </div>
        <div className="filters">
          {themes.map(([t], i) => (
            <button key={t} aria-pressed={theme === i} onClick={() => pick(i)}>
              {t}
            </button>
          ))}
        </div>
        <button
          className="btn"
          onClick={() => download(canvas.current!.toDataURL(), mode + ".png")}
        >
          <Download />
          Save PNG
        </button>
      </div>
    </div>
  );
}
