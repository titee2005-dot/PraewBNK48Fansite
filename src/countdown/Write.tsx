import { useEffect, useRef, useState } from "react";
import { pic, stroll } from "./map/live";
import {
  cells,
  dressed,
  facesUrl,
  kinds,
  mapArt,
  pickUrl,
  sheetUrl,
  wears,
} from "./map/looks";
import world from "./map/world.json";
import { longestName, longestText } from "./limits";
import { Back, Cross, Picture } from "./icons";
import type { Own } from "./own";
import { shrink } from "./shrink";

// randomUUID only exists on https pages. This one also works while testing on the home network.
function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

type Draft = {
  kind: string;
  coat: string;
  wear: number;
  name: string;
  text: string;
};
type Photo = Awaited<ReturnType<typeof shrink>>;
const key = "praew-2026-draft";
// Phones sometimes close a page in the background. What was typed is still there afterwards.
function readDraft(): Draft {
  const start = { kind: "alpaca", coat: "cream", wear: 1, name: "", text: "" };
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "{}");
    const draft = { ...start, ...saved } as Draft;
    const kind = kinds.find((k) => k.id === draft.kind);
    return kind?.coats.some((c) => c.id === draft.coat) && wears[draft.wear]
      ? draft
      : { ...start, name: String(draft.name), text: String(draft.text) };
  } catch {
    return start;
  }
}

export function Write({
  kind: light,
  onClose,
  onSent,
}: {
  kind: "n" | "m";
  onClose: () => void;
  onSent: (own: Own) => void;
}) {
  const [draft, setDraft] = useState(readDraft);
  const [step, setStep] = useState(1);
  const [typing, setTyping] = useState(false);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [state, setState] = useState<"" | "opening" | "sending">("");
  const [problem, setProblem] = useState("");
  const scene = useRef<HTMLCanvasElement>(null);
  const walk = useRef<ReturnType<typeof stroll> | null>(null);
  const chosen = useRef(draft);
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<{ id: string; what: unknown[] }>(null);

  const kind = kinds.find((k) => k.id === draft.kind)!;
  const cell = cells[draft.kind];
  useEffect(() => {
    chosen.current = draft;
    try {
      sessionStorage.setItem(key, JSON.stringify(draft));
    } catch {}
  }, [draft]);
  useEffect(() => {
    walk.current = stroll(scene.current!, {
      world: world[light],
      kind: light,
      art: mapArt,
      head: 46,
      x: 690,
      look: () => {
        const { kind, coat, wear } = chosen.current;
        return dressed(kind, coat, wear);
      },
    });
    return () => walk.current?.stop();
  }, [light]);
  useEffect(() => {
    // The other colours load while the first one is being looked at.
    const later = setTimeout(() => {
      for (const c of kind.coats) pic(pickUrl(kind.id, c.id));
    }, 900);
    return () => clearTimeout(later);
  }, [kind]);
  useEffect(() => {
    box.current?.scrollTo(0, 0);
  }, [step]);

  const choose = (change: Partial<Draft>) => {
    setDraft((now) => ({ ...now, ...change }));
    walk.current?.show();
  };
  const look = `${draft.kind}-${draft.coat}-${wears[draft.wear].id}`;
  const next = () => {
    setStep(2);
    walk.current?.show(1e9);
    // The full set of movements, ready for the moment the animal lands on the map.
    pic(sheetUrl(look));
  };
  const back = () => {
    setProblem("");
    setTyping(false);
    if (step === 1) onClose();
    else {
      setStep(1);
      walk.current?.show();
    }
  };
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key === "Escape" && state !== "sending") onClose();
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [onClose, state]);

  async function attach(list: FileList | null) {
    const picked = list?.[0];
    if (file.current) file.current.value = "";
    if (!picked) return;
    setProblem("");
    setState("opening");
    try {
      setPhoto(await shrink(picked));
    } catch {
      setProblem("เปิดภาพนี้ไม่ได้ ลองเลือกภาพอื่น");
    }
    setState("");
  }

  async function send() {
    const name = draft.name.trim();
    const text = draft.text.trim();
    if (!name) {
      setProblem("ใส่ชื่อก่อนส่งนะ");
      box.current?.querySelector<HTMLElement>("input[type=text]")?.focus();
      return;
    }
    setProblem("");
    setState("sending");
    // The same message keeps the same number, so sending it again never makes two of them.
    const what = [name, text, look, photo];
    if (!last.current?.what.every((part, i) => part === what[i]))
      last.current = { id: newId(), what };
    const { id } = last.current;
    const form = new FormData();
    form.set("id", id);
    form.set("name", name);
    form.set("text", text);
    form.set("look", look);
    if (photo) form.set("photo", photo.blob, "photo.jpg");
    try {
      const answer = await fetch("/countdown2026/send", {
        method: "POST",
        body: form,
        // (iPhones before iOS 16 have no such timer)
        signal: AbortSignal.timeout?.(45_000),
      });
      const result = await answer.json().catch(() => null);
      if (!answer.ok) {
        setProblem(result?.problem ?? "ส่งไม่สำเร็จ กดส่งอีกครั้งได้เลย");
        setState("");
        return;
      }
      try {
        sessionStorage.setItem(
          key,
          JSON.stringify({ ...draft, text: "" } satisfies Draft),
        );
      } catch {}
      onSent({
        id,
        name,
        text,
        look,
        at: Date.now(),
        picture: photo?.src ?? "",
        ...(photo && { photo: photo.size }),
      });
    } catch {
      setProblem("ส่งไม่ไป เน็ตอาจสะดุด ที่กรอกไว้ยังอยู่ กดส่งอีกครั้งได้เลย");
      setState("");
    }
  }

  const title = step === 1 ? "เลือกตัวละคร" : "เขียนถึงปี 2026";
  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`write step${step}${typing ? " typing" : ""}`}
    >
      <div className="scene">
        <canvas ref={scene} aria-hidden="true" />
        <header>
          <button
            type="button"
            className="small framed"
            aria-label="ย้อนกลับ"
            disabled={state === "sending"}
            onClick={back}
          >
            <Back />
          </button>
          <h2>{title}</h2>
        </header>
      </div>
      <div className="choices" ref={box}>
        {step === 1 ? (
          <>
            <div className="kinds" role="group" aria-label="เลือกสัตว์">
              {kinds.map((k, i) => (
                <button
                  key={k.id}
                  type="button"
                  aria-pressed={k.id === draft.kind}
                  onClick={() => choose({ kind: k.id, coat: k.coats[0].id })}
                >
                  <span
                    aria-hidden="true"
                    className="face"
                    style={{
                      backgroundImage: `url(${facesUrl})`,
                      backgroundPosition: `${-i * 66}px ${Math.min(0, cells[k.id].h - 99)}px`,
                    }}
                  />
                  {k.name}
                </button>
              ))}
            </div>
            <div className="coats" role="group" aria-label="เลือกสี">
              {kind.coats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.name}
                  title={c.name}
                  aria-pressed={c.id === draft.coat}
                  onClick={() => choose({ coat: c.id })}
                >
                  <span
                    style={{
                      background: `linear-gradient(135deg, ${c.from} 50%, ${c.to} 50%)`,
                    }}
                  />
                </button>
              ))}
            </div>
            <div className="wears" role="group" aria-label="เลือกชุด">
              {wears.map((w, i) => (
                <button
                  key={w.id}
                  type="button"
                  aria-label={w.name}
                  title={w.name}
                  aria-pressed={i === draft.wear}
                  onClick={() => choose({ wear: i })}
                >
                  <span
                    style={{
                      width: cell.w,
                      height: cell.h,
                      background: `url(${pickUrl(draft.kind, draft.coat)}) ${-8 * cell.w}px ${-i * cell.h}px no-repeat`,
                    }}
                  />
                </button>
              ))}
            </div>
            <div className="go">
              <button type="button" className="main" onClick={next}>
                <span>ต่อไป</span>
              </button>
            </div>
          </>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (!state) send();
            }}
          >
            <label>
              ชื่อ
              <input
                type="text"
                name="name"
                autoComplete="nickname"
                maxLength={longestName}
                value={draft.name}
                onFocus={() => setTyping(true)}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
              />
            </label>
            <label>
              <span className="count">
                <span>
                  ข้อความ <small>ไม่เขียนก็ได้</small>
                </span>
                <small>
                  {draft.text.length}/{longestText}
                </small>
              </span>
              <textarea
                name="text"
                maxLength={longestText}
                value={draft.text}
                onFocus={() => setTyping(true)}
                onChange={(event) =>
                  setDraft({ ...draft, text: event.target.value })
                }
              />
            </label>
            <input
              ref={file}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => attach(event.target.files)}
            />
            {photo ? (
              <div className="attached">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.src} alt="ภาพที่เลือก" />
                <span>แนบภาพแล้ว</span>
                <button
                  type="button"
                  className="small"
                  aria-label="เอาภาพออก"
                  onClick={() => setPhoto(null)}
                >
                  <Cross />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="attach"
                disabled={!!state}
                onClick={() => file.current?.click()}
              >
                <Picture />
                {state === "opening" ? "กำลังเปิดภาพ…" : "แนบภาพ 1 ภาพ"}
              </button>
            )}
            <div className="go">
              {problem && (
                <p className="problem" role="alert">
                  {problem}
                </p>
              )}
              <button type="submit" className="main" disabled={!!state}>
                <span>{state === "sending" ? "กำลังส่ง…" : "ส่งขึ้นแผนที่"}</span>
              </button>
              <p className="note">ส่งแล้วทุกคนจะเห็นชื่อ ข้อความ และภาพนี้ทันที</p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
