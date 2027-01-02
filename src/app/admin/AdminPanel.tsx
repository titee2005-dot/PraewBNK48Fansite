"use client";
import Image from "next/image";
import {
  useActionState,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import {
  CalendarPlus,
  Eye,
  EyeOff,
  ImagePlus,
  LogOut,
  Mail,
  Pencil,
  RefreshCw,
  Trash2,
  Undo2,
} from "lucide-react";
import { dateText } from "@/components/useSchedule";
import type { Station } from "@/content/events";
import {
  letterKinds,
  letterLink,
  letterThumb,
  type Letter,
} from "@/content/letters";
import { photoCategories, type Photo } from "@/content/site";
import { letterKey } from "@/lib/content";
import type { Planner } from "@/lib/planner";
import type { Story } from "@/lib/stories";
import * as actions from "./actions";
import type { Result } from "./actions";
import { mayLeave, PlannerEditor } from "./PlannerEditor";
import { largest, shrink } from "./shrink";
import { StoryAdmin } from "./StoryAdmin";
import { ask } from "@/components/ask";
import { useParties } from "@/components/party/useParties";
import { channels, contactOf, type Party } from "@/party/party";

type EventRow = {
  event: Station;
  origin: "added" | "auto" | "built";
  edited: boolean;
  hidden: boolean;
};
type PhotoRow = { photo: Photo; added: boolean; hidden: boolean };
type LetterRow = { letter: Letter; hidden: boolean };
const origins = { added: "เพิ่มเอง", auto: "ดึงอัตโนมัติ", built: "มากับเว็บ" };
export const imageTypes = "image/jpeg,image/png,image/webp,image/avif";

export const tooLarge = (file: File): Result => ({
  ok: false,
  message: file.name + " ใหญ่เกินไป บันทึกเป็น JPG หรือ PNG แล้วลองใหม่",
});

export function LoginForm() {
  const [result, submit, busy] = useActionState(actions.login, null);
  return (
    <form action={submit}>
      <label>
        รหัสผ่าน
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </label>
      <button className="btn" disabled={busy}>
        {busy ? "กำลังตรวจ…" : "เข้าสู่ระบบ"}
      </button>
      <p role="alert">{result?.message}</p>
    </form>
  );
}

function useRunner() {
  const [busy, start] = useTransition();
  const [result, setResult] = useState<Result | null>(null);
  function run(work: () => Promise<Result>, done?: () => void) {
    start(async () => {
      let next: Result;
      try {
        next = await work();
      } catch {
        next = { ok: false, message: "ส่งข้อมูลไม่สำเร็จ ตรวจอินเทอร์เน็ตหรือขนาดภาพ" };
      }
      setResult(next);
      if (next.ok) done?.();
    });
  }
  return { busy, result, run };
}
export type Runner = ReturnType<typeof useRunner>;

function EventForm({
  editing,
  categories,
  runner,
  close,
}: {
  editing?: Station;
  categories: string[];
  runner: Runner;
  close: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const start = editing?.hours?.match(/^(?:เริ่ม )?(\d\d:\d\d)/)?.[1];
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const file = data.get("image");
    runner.run(
      async () => {
        if (file instanceof File && file.size) {
          const small = await shrink(file);
          if (small.size > largest) return tooLarge(file);
          data.set("image", small);
        }
        return actions.saveEvent(data);
      },
      () => {
        form.current?.reset();
        close();
      },
    );
  }
  return (
    <form className="adminCard adminForm" onSubmit={submit} ref={form}>
      <h2>
        <CalendarPlus aria-hidden />
        {editing ? "แก้ไขงาน" : "เพิ่มงาน"}
      </h2>
      <input
        type="hidden"
        name="id"
        value={editing ? String(editing.id) : ""}
      />
      <label className="wide">
        ชื่องาน
        <input
          name="title"
          required
          maxLength={160}
          defaultValue={editing?.title}
        />
      </label>
      <label>
        วันที่เริ่ม
        <input type="date" name="date" required defaultValue={editing?.date} />
      </label>
      <label>
        วันสุดท้าย (ถ้ามีหลายวัน)
        <input type="date" name="endDate" defaultValue={editing?.endDate} />
      </label>
      <label>
        เวลาเริ่ม
        <input type="time" name="startTime" defaultValue={start} />
      </label>
      <label>
        เวลาจบ
        <input type="time" name="endTime" defaultValue={editing?.endTime} />
      </label>
      <label>
        สถานที่
        <input
          name="venue"
          required
          maxLength={160}
          defaultValue={editing?.venue}
        />
      </label>
      <label>
        หมวด
        <input
          name="category"
          required
          maxLength={40}
          list="event-categories"
          defaultValue={editing?.category}
        />
        <datalist id="event-categories">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <label className="wide">
        ลิงก์ประกาศ
        <input
          type="url"
          name="source"
          placeholder="https://"
          defaultValue={editing?.source}
        />
      </label>
      <label className="wide">
        โปสเตอร์ {editing && "(ไม่เลือก = ใช้ภาพเดิม)"}
        <input
          type="file"
          name="image"
          accept={imageTypes}
          required={!editing}
        />
      </label>
      <div className="adminButtons wide">
        <button className="btn" disabled={runner.busy}>
          {runner.busy ? "กำลังบันทึก…" : "บันทึก"}
        </button>
        {editing && (
          <button type="button" className="btn pale" onClick={close}>
            ยกเลิก
          </button>
        )}
      </div>
    </form>
  );
}

function PhotoForm({
  editing,
  categories,
  runner,
  close,
}: {
  editing?: Photo;
  categories: string[];
  runner: Runner;
  close: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [progress, setProgress] = useState("");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const files = data.getAll("image") as File[];
    runner.run(
      async () => {
        if (editing) return actions.editPhoto(data);
        // One picture per request. The last chosen goes first so the wall keeps their order.
        for (const [i, file] of [...files].reverse().entries()) {
          setProgress(i + 1 + "/" + files.length);
          const small = await shrink(file);
          data.set("image", small);
          const result =
            small.size > largest
              ? tooLarge(file)
              : await actions.addPhoto(data);
          if (!result.ok)
            return {
              ok: false,
              message:
                file.name +
                ": " +
                result.message +
                (i ? ` (เพิ่มแล้ว ${i} ภาพ)` : ""),
            };
        }
        return { ok: true, message: "เพิ่มแล้ว " + files.length + " ภาพ" };
      },
      () => {
        form.current?.reset();
        close();
      },
    );
  }
  return (
    <form className="adminCard adminForm" onSubmit={submit} ref={form}>
      <h2>
        <ImagePlus aria-hidden />
        {editing ? "แก้ไขข้อมูลภาพ" : "เพิ่มภาพในแกลเลอรี"}
      </h2>
      {editing ? (
        <input type="hidden" name="src" value={editing.src} />
      ) : (
        <label className="wide">
          ภาพ (เลือกได้หลายภาพจากโพสต์เดียวกัน)
          <input
            type="file"
            name="image"
            accept={imageTypes}
            multiple
            required
          />
        </label>
      )}
      <label>
        ชื่อภาพ
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={editing?.name}
        />
      </label>
      <label>
        วันที่ถ่าย
        <input type="date" name="date" defaultValue={editing?.date} />
      </label>
      <label>
        เครดิต (ชื่อเพจ)
        <input
          name="credit"
          required
          maxLength={80}
          defaultValue={editing?.credit}
        />
      </label>
      <label>
        ลิงก์โพสต์
        <input
          type="url"
          name="source"
          required
          placeholder="https://"
          defaultValue={editing?.source}
        />
      </label>
      <label>
        หมวดในแกลเลอรี
        <input
          name="category"
          maxLength={40}
          list="photo-categories"
          placeholder="เลือกหรือพิมพ์หมวดใหม่"
          defaultValue={editing?.category}
        />
        <datalist id="photo-categories">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <label className="adminCheck">
        <input
          type="checkbox"
          name="cover"
          defaultChecked={Boolean(editing?.cover)}
        />
        ใช้สุ่มขึ้นหน้าปกได้ (ภาพแนวนอน)
      </label>
      <label className="wide">
        คำบรรยายภาพ (ไม่ใส่ก็ได้)
        <input name="alt" maxLength={240} defaultValue={editing?.alt} />
      </label>
      <div className="adminButtons wide">
        <button className="btn" disabled={runner.busy}>
          {runner.busy ? "กำลังบันทึก… " + progress : "บันทึก"}
        </button>
        {editing && (
          <button type="button" className="btn pale" onClick={close}>
            ยกเลิก
          </button>
        )}
      </div>
    </form>
  );
}

function LetterForm({
  editing,
  runner,
  close,
}: {
  editing: Letter;
  runner: Runner;
  close: () => void;
}) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    runner.run(() => actions.saveLetter(data), close);
  }
  return (
    <form className="adminCard adminForm" onSubmit={submit}>
      <h2>
        <Mail aria-hidden /> แก้ไขจดหมาย
      </h2>
      <input type="hidden" name="id" value={editing.id} />
      <label className="wide">
        ชื่อเรื่อง
        <input
          name="title"
          required
          maxLength={80}
          defaultValue={editing.title}
        />
      </label>
      <label>
        หมวด
        <select name="kind" defaultValue={editing.kind}>
          {Object.entries(letterKinds).map(([kind, name]) => (
            <option key={kind} value={kind}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        วันที่โพสต์
        <input
          name="posted"
          required
          maxLength={40}
          defaultValue={editing.posted}
        />
      </label>
      <label className="wide">
        ข้อความ (โพสต์ที่เป็นภาพตัวหนังสือต้องพิมพ์เอง)
        <textarea
          name="text"
          rows={12}
          maxLength={20000}
          defaultValue={editing.text}
        />
      </label>
      <p className="wide">
        <a href={letterLink(editing)} target="_blank" rel="noopener noreferrer">
          เปิดต้นทางใน iAM48
        </a>
      </p>
      <div className="adminButtons wide">
        <button className="btn" disabled={runner.busy}>
          {runner.busy ? "กำลังบันทึก…" : "บันทึก"}
        </button>
        <button type="button" className="btn pale" onClick={close}>
          ยกเลิก
        </button>
      </div>
    </form>
  );
}

function HideButton({
  id,
  name,
  hidden,
  runner,
}: {
  id: string;
  name: string;
  hidden: boolean;
  runner: Runner;
}) {
  return (
    <button
      disabled={runner.busy}
      aria-label={(hidden ? "แสดง " : "ซ่อน ") + name}
      title={hidden ? "แสดงบนเว็บ" : "ซ่อนจากเว็บ"}
      onClick={() => runner.run(() => actions.setHidden(id, !hidden))}
    >
      {hidden ? <EyeOff /> : <Eye />}
    </button>
  );
}

export function AdminPanel({
  rows,
  photos,
  letters,
  planners,
  stories,
}: {
  rows: EventRow[];
  photos: PhotoRow[];
  letters: LetterRow[];
  planners: Planner[];
  stories: Story[];
}) {
  const [tab, openTab] = useState<
    "events" | "planner" | "hachicha" | "photos" | "stories" | "letters"
  >("events");
  const [unsaved, setUnsaved] = useState(false);
  async function setTab(next: typeof tab) {
    if (next === tab || !(await mayLeave(unsaved))) return;
    setUnsaved(false);
    openTab(next);
  }
  const [event, setEvent] = useState<Station>();
  const [photo, setPhoto] = useState<Photo>();
  const [letter, setLetter] = useState<Letter>();
  const runner = useRunner();
  const { busy, result, run } = runner;
  const toForm = () =>
    document.querySelector(".adminTabs")?.scrollIntoView({ block: "start" });
  return (
    <>
      <div className="adminHead">
        <h1>จัดการเว็บ</h1>
        <form action={actions.logout}>
          <button>
            <LogOut size={17} aria-hidden /> ออกจากระบบ
          </button>
        </form>
      </div>
      <div className="adminTabs">
        <button
          aria-pressed={tab === "events"}
          onClick={() => setTab("events")}
        >
          กิจกรรม
        </button>
        <button
          aria-pressed={tab === "planner"}
          onClick={() => setTab("planner")}
        >
          Planner
        </button>
        <button
          aria-pressed={tab === "hachicha"}
          onClick={() => setTab("hachicha")}
        >
          Hachicha
        </button>
        <button
          aria-pressed={tab === "photos"}
          onClick={() => setTab("photos")}
        >
          รูปภาพ
        </button>
        <button
          aria-pressed={tab === "stories"}
          onClick={() => setTab("stories")}
        >
          สตอรี่
        </button>
        <button
          aria-pressed={tab === "letters"}
          onClick={() => setTab("letters")}
        >
          จดหมาย
        </button>
      </div>
      {/* The planner is long and shows this beside its save button. */}
      <p className="adminStatus" role="status" data-ok={result?.ok}>
        {tab !== "planner" && tab !== "hachicha" && result?.message}
      </p>
      {tab === "events" ? (
        <>
          <EventForm
            key={event ? String(event.id) : "new"}
            editing={event}
            categories={[...new Set(rows.map((r) => r.event.category))].sort()}
            runner={runner}
            close={() => setEvent(undefined)}
          />
          <div className="adminListHead">
            <h2>งานทั้งหมด {rows.length}</h2>
            <button
              className="btn pale"
              disabled={busy}
              onClick={() => run(actions.fetchEvents)}
            >
              <RefreshCw size={17} aria-hidden /> ดึงงานใหม่ตอนนี้
            </button>
          </div>
          <ul className="adminList">
            {rows.map(({ event: e, origin, edited, hidden }) => {
              const id = String(e.id);
              return (
                <li key={id} data-hidden={hidden}>
                  <Image
                    src={e.image ?? "/events/" + id + ".webp"}
                    alt=""
                    width={64}
                    height={80}
                  />
                  <div>
                    <strong>{e.title}</strong>
                    <span>
                      {dateText(e)} · {e.venue}
                    </span>
                    <small data-origin={origin}>
                      {origins[origin]}
                      {edited && origin !== "added" && " · แก้ไขแล้ว"}
                      {hidden && " · ซ่อนอยู่"}
                    </small>
                  </div>
                  <div className="adminTools">
                    <button
                      disabled={busy}
                      aria-label={"แก้ไข " + e.title}
                      title="แก้ไข"
                      onClick={() => {
                        setEvent(e);
                        toForm();
                      }}
                    >
                      <Pencil />
                    </button>
                    <HideButton
                      id={id}
                      name={e.title}
                      hidden={hidden}
                      runner={runner}
                    />
                    {edited && (
                      <button
                        disabled={busy}
                        aria-label={
                          (origin === "added" ? "ลบ " : "คืนข้อมูลเดิม ") + e.title
                        }
                        title={origin === "added" ? "ลบ" : "คืนข้อมูลเดิม"}
                        onClick={async () => {
                          const sure =
                            origin === "added"
                              ? await ask(`ลบ “${e.title}” ถาวร?`, "ลบ")
                              : await ask(
                                  `คืนข้อมูลเดิมของ “${e.title}”?`,
                                  "คืนข้อมูลเดิม",
                                );
                          if (sure)
                            run(
                              () => actions.deleteEvent(id),
                              () => setEvent(undefined),
                            );
                        }}
                      >
                        {origin === "added" ? <Trash2 /> : <Undo2 />}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : tab === "planner" ? (
        <PlannerEditor
          events={rows.map((r) => r.event)}
          planners={planners}
          runner={runner}
          unsaved={unsaved}
          setUnsaved={setUnsaved}
        />
      ) : tab === "hachicha" ? (
        <HachichaAdmin rows={rows} />
      ) : tab === "stories" ? (
        <StoryAdmin stories={stories} runner={runner} />
      ) : tab === "letters" ? (
        <>
          {letter && (
            <LetterForm
              key={letter.id}
              editing={letter}
              runner={runner}
              close={() => setLetter(undefined)}
            />
          )}
          <div className="adminListHead">
            <h2>จดหมายที่ดึงมา {letters.length}</h2>
          </div>
          {!letters.length && <p>ยังไม่มีโพสต์ใหม่จาก iAM48</p>}
          <ul className="adminList">
            {letters.map(({ letter: l, hidden }) => (
              <li key={l.id} data-hidden={hidden}>
                <Image src={letterThumb(l)} alt="" width={64} height={80} />
                <div>
                  <strong>{l.title}</strong>
                  <span>
                    {letterKinds[l.kind]} · {l.posted}
                  </span>
                  <small data-origin="auto">
                    {origins.auto}
                    {hidden && " · ซ่อนอยู่"}
                  </small>
                </div>
                <div className="adminTools">
                  <button
                    disabled={busy}
                    aria-label={"แก้ไข " + l.title}
                    title="แก้ไข"
                    onClick={() => {
                      setLetter(l);
                      toForm();
                    }}
                  >
                    <Pencil />
                  </button>
                  <HideButton
                    id={letterKey(l.id)}
                    name={l.title}
                    hidden={hidden}
                    runner={runner}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <PhotoForm
            key={photo?.src ?? "new"}
            editing={photo}
            categories={[
              ...new Set([
                ...photoCategories,
                ...photos.flatMap((r) => r.photo.category ?? []),
              ]),
            ]}
            runner={runner}
            close={() => setPhoto(undefined)}
          />
          <div className="adminListHead">
            <h2>ภาพทั้งหมด {photos.length}</h2>
          </div>
          <ul className="adminList">
            {photos.map(({ photo: p, added, hidden }) => (
              <li key={p.src} data-hidden={hidden}>
                <Image src={p.src} alt="" width={64} height={80} />
                <div>
                  <strong>{p.name}</strong>
                  <span>
                    {p.category ?? "ไม่มีหมวด"} · © {p.credit}
                  </span>
                  <small data-origin={added ? "added" : "built"}>
                    {origins[added ? "added" : "built"]}
                    {p.cover && " · ขึ้นปกได้"}
                    {hidden && " · ซ่อนอยู่"}
                  </small>
                </div>
                <div className="adminTools">
                  {added && (
                    <button
                      disabled={busy}
                      aria-label={"แก้ไข " + p.name}
                      title="แก้ไข"
                      onClick={() => {
                        setPhoto(p);
                        toForm();
                      }}
                    >
                      <Pencil />
                    </button>
                  )}
                  <HideButton
                    id={p.src}
                    name={p.name}
                    hidden={hidden}
                    runner={runner}
                  />
                  {added && (
                    <button
                      disabled={busy}
                      aria-label={"ลบ " + p.name}
                      title="ลบ"
                      onClick={async () => {
                        if (await ask(`ลบภาพ “${p.name}” ถาวร?`, "ลบ"))
                          run(
                            () => actions.deletePhoto(p.src),
                            () => setPhoto(undefined),
                          );
                      }}
                    >
                      <Trash2 />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function HachichaAdmin({ rows }: { rows: EventRow[] }) {
  const { parties, ready, failed } = useParties();
  const [removed, setRemoved] = useState<string[]>([]);
  const [pending, setPending] = useState<string>();
  const [problem, setProblem] = useState("");
  const posts = parties.filter((p) => !removed.includes(p.id)).reverse();

  async function remove(post: Party, round: string) {
    if (!(await ask(`ลบประกาศของ ${post.name} รอบ ${round} ถาวร?`, "ลบถาวร")))
      return;
    setPending(post.id);
    setProblem("");
    try {
      const response = await fetch("/hachicha/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ remove: [post.id] }),
      });
      const result = await response.json();
      if (!response.ok || result.problem !== null) {
        setProblem(result.problem || "ลบไม่สำเร็จ ลองอีกครั้ง");
        return;
      }
      setRemoved((ids) => [...ids, post.id]);
    } catch {
      setProblem("ลบไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง");
    } finally {
      setPending(undefined);
    }
  }

  return (
    <section className="adminParties">
      <h2>ประกาศหาตี้ Hachicha {ready && `(${posts.length})`}</h2>
      <p role="status">
        {failed
          ? "โหลดประกาศไม่สำเร็จ กรุณาลองใหม่"
          : !ready
            ? "กำลังโหลดประกาศ…"
            : pending
              ? "กำลังลบประกาศ…"
              : !posts.length
                ? "ยังไม่มีประกาศ"
                : removed.length > 0 && "ลบประกาศแล้ว"}
      </p>
      {problem && <p role="alert">{problem}</p>}
      <ul className="adminList">
        {posts.map((post) => {
          const round = post.round.split(" ").slice(1).join(" ");
          const event = rows.find((r) => String(r.event.id) === post.event);
          return (
            <li key={post.id}>
              <div>
                <small>
                  {event?.event.title ?? post.event} · {round}
                </small>
                <strong>
                  {post.name} · {channels[post.by].name} {contactOf(post)}
                </strong>
                <span>
                  {post.seek.length ? "หา " + post.seek.join(", ") : "ครบแล้ว"}
                </span>
                {post.note && <span>{post.note}</span>}
              </div>
              <div className="adminTools">
                <button
                  disabled={!!pending}
                  aria-label={`ลบประกาศของ ${post.name} รอบ ${round}`}
                  title="ลบประกาศ"
                  onClick={() => remove(post, round)}
                >
                  <Trash2 aria-hidden />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
