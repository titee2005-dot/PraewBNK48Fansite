"use client";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { CirclePlus, Pencil, Trash2, X } from "lucide-react";
import { dayName, thaiDay } from "@/components/planner/days";
import { dayOf, largestClip, length, type Story } from "@/lib/stories";
import * as actions from "./actions";
import type { Runner } from "./AdminPanel";
import { largest, shrink } from "./shrink";
import { ask } from "@/components/ask";

const types =
  "image/jpeg,image/png,image/webp,image/avif,video/mp4,video/quicktime";
const megabytes = (size: number) =>
  size < 1e6
    ? Math.round(size / 1000) + " KB"
    : (size / 1048576).toFixed(1) + " MB";
const fullDay = (date: string) => dayName(date) + " " + date.slice(0, 4);

// `look` is what is seen of a file before it is sent: the picture, or the first moment of a clip.
type Chosen = {
  key: string;
  file: File;
  date: string;
  look?: string;
  still?: File;
  seconds?: number;
  problem?: string;
};

// A phone may film in HEVC, which many browsers cannot play. The name of the format is in the
// list of contents, at one end of the file.
async function isHevc(file: File) {
  const ends = [file.slice(0, 2e6), file.slice(Math.max(0, file.size - 2e6))];
  const texts = await Promise.all(
    ends.map(async (end) =>
      new TextDecoder("latin1").decode(await end.arrayBuffer()),
    ),
  );
  return texts.some((text) => /hvc1|hev1/.test(text));
}
async function readClip(file: File) {
  const video = document.createElement("video");
  video.muted = video.playsInline = true;
  video.src = URL.createObjectURL(file);
  try {
    // An iPhone loads nothing before the clip plays.
    await video.play();
    video.pause();
    await new Promise((done, fail) => {
      video.onseeked = done;
      video.onerror = fail;
      video.currentTime = Math.min(0.4, video.duration / 2);
    });
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const pen = canvas.getContext("2d")!;
    // The picture can come a moment after the seek is over. Until then nothing is drawn.
    for (let tries = 0; tries < 30; tries++) {
      pen.drawImage(video, 0, 0);
      if (pen.getImageData(0, 0, 1, 1).data[3]) break;
      await new Promise((done) => setTimeout(done, 100));
    }
    const still = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/jpeg", 0.9),
    );
    return {
      still: new File([still!], "still.jpg", { type: "image/jpeg" }),
      seconds: video.duration,
    };
  } finally {
    URL.revokeObjectURL(video.src);
  }
}
async function prepare(file: File): Promise<Chosen> {
  const chosen: Chosen = {
    key: crypto.randomUUID(),
    file,
    date: dayOf(file.name, file.lastModified, thaiDay(Date.now())),
  };
  if (!file.type.startsWith("video/"))
    return { ...chosen, look: URL.createObjectURL(file) };
  try {
    const clip = await readClip(file);
    return {
      ...chosen,
      ...clip,
      look: URL.createObjectURL(clip.still),
      problem:
        file.size > largestClip
          ? `คลิป ${megabytes(file.size)} ใหญ่เกิน ${largestClip / 1048576} MB`
          : (await isHevc(file))
            ? "คลิปเป็น HEVC บางเครื่องเปิดไม่ได้ บันทึกเป็น H.264 ก่อน"
            : undefined,
    };
  } catch {
    return { ...chosen, problem: "เปิดคลิปนี้ไม่ได้ ใช้ MP4 (H.264)" };
  }
}
async function sendClip(file: File) {
  const name = crypto.randomUUID() + ".mp4";
  const answer = await fetch("/admin/clip?name=" + name, { method: "POST" });
  if (!answer.ok) throw Error("clip: " + answer.status);
  const { url } = await answer.json();
  // A film from an iPhone is called .mov, but is made the same way.
  const clip = new Blob([file], { type: "video/mp4" });
  const sent = await fetch(url, { method: "PUT", body: clip });
  if (!sent.ok) throw Error("clip: " + sent.status);
  return name;
}

function StoryForm({ runner, today }: { runner: Runner; today: string }) {
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [progress, setProgress] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const good = chosen.filter((c) => !c.problem);
  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    // In the order they were saved in, which is the order she posted them in.
    files.sort((a, b) => a.lastModified - b.lastModified);
    for (const file of files) {
      const one = await prepare(file);
      setChosen((now) => [...now, one]);
    }
  }
  const drop = (key: string) =>
    setChosen((now) => now.filter((c) => c.key !== key));
  function submit(e: FormEvent) {
    e.preventDefault();
    runner.run(async () => {
      // One at a time. Those that are kept leave the list, so the rest can be tried again.
      for (const [i, one] of good.entries()) {
        setProgress(i + 1 + "/" + good.length);
        const data = new FormData();
        const picture = await shrink(one.still ?? one.file);
        if (picture.size > largest)
          return { ok: false, message: one.file.name + " ใหญ่เกินไป" };
        data.set("image", picture);
        data.set("date", one.date);
        if (one.still) {
          data.set("clip", await sendClip(one.file));
          data.set("seconds", String(one.seconds));
        }
        const result = await actions.addStory(data);
        if (!result.ok)
          return { ...result, message: one.file.name + ": " + result.message };
        drop(one.key);
      }
      return { ok: true, message: `เก็บสตอรี่แล้ว ${good.length} รายการ` };
    });
  }
  return (
    <form className="adminCard adminForm" onSubmit={submit}>
      <h2>
        <CirclePlus aria-hidden /> เก็บสตอรี่ไอจี
      </h2>
      <div className="wide storyChoose">
        <input
          ref={input}
          type="file"
          hidden
          multiple
          accept={types}
          onChange={choose}
        />
        <button
          type="button"
          className={chosen.length ? "btn pale" : "btn"}
          disabled={runner.busy}
          onClick={() => input.current?.click()}
        >
          เลือกรูปหรือคลิป
        </button>
        <span>เลือกได้หลายไฟล์ คลิปไม่เกิน {largestClip / 1048576} MB</span>
      </div>
      {chosen.length > 0 && (
        <ul className="storyPicks wide">
          {chosen.map((c) => (
            <li key={c.key} data-problem={!!c.problem}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a file that is still here */}
              {c.look ? <img src={c.look} alt="" /> : <i />}
              <label>
                วันที่ลงสตอรี่
                <input
                  type="date"
                  required
                  max={today}
                  value={c.date}
                  disabled={runner.busy}
                  onChange={(e) =>
                    setChosen((now) =>
                      now.map((x) =>
                        x.key === c.key ? { ...x, date: e.target.value } : x,
                      ),
                    )
                  }
                />
                <small>
                  {c.problem ??
                    (c.seconds
                      ? `คลิป ${length(c.seconds)} · ${megabytes(c.file.size)}`
                      : "รูป")}
                </small>
              </label>
              <button
                type="button"
                aria-label={"เอา " + c.file.name + " ออก"}
                disabled={runner.busy}
                onClick={() => drop(c.key)}
              >
                <X aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {good.length > 0 && (
        <div className="adminButtons wide">
          <button className="btn" disabled={runner.busy}>
            {runner.busy ? "กำลังเก็บ… " + progress : `เก็บ ${good.length} รายการ`}
          </button>
        </div>
      )}
    </form>
  );
}

export function StoryAdmin({
  stories,
  runner,
}: {
  stories: Story[];
  runner: Runner;
}) {
  const [moving, setMoving] = useState("");
  const [shown, setShown] = useState(30);
  const [today] = useState(() => thaiDay(Date.now()));
  const { busy, run } = runner;
  return (
    <>
      <StoryForm runner={runner} today={today} />
      <div className="adminListHead">
        <h2>สตอรี่ที่เก็บไว้ {stories.length}</h2>
        {stories.length > 0 && (
          <span>
            ใช้พื้นที่ {megabytes(stories.reduce((sum, s) => sum + s.size, 0))}
          </span>
        )}
      </div>
      <ul className="adminList storyKept">
        {stories.slice(0, shown).map((s) => {
          const name = "สตอรี่ " + fullDay(s.date);
          return (
            <li key={s.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- made for a small size */}
              <img src={s.thumb} alt="" loading="lazy" />
              <div>
                {moving === s.id ? (
                  <input
                    type="date"
                    aria-label="วันที่ลงสตอรี่"
                    autoFocus
                    max={today}
                    defaultValue={s.date}
                    disabled={busy}
                    onChange={(e) => {
                      const date = e.target.value;
                      if (date)
                        run(
                          () => actions.moveStory(s.id, date),
                          () => setMoving(""),
                        );
                    }}
                  />
                ) : (
                  <strong lang="en">{fullDay(s.date)}</strong>
                )}
                <span>
                  {s.clip ? "คลิป " + length(s.seconds ?? 0) : "รูป"}
                  {s.by && " · " + s.by}
                  {s.size > 0 && " · " + megabytes(s.size)}
                </span>
              </div>
              <div className="adminTools">
                <button
                  disabled={busy}
                  aria-label={"แก้วันที่ " + name}
                  title="แก้วันที่"
                  aria-pressed={moving === s.id}
                  onClick={() => setMoving(moving === s.id ? "" : s.id)}
                >
                  <Pencil />
                </button>
                <button
                  disabled={busy}
                  aria-label={"ลบ " + name}
                  title="ลบ"
                  onClick={async () => {
                    if (await ask(`ลบ${name} ถาวร?`, "ลบ"))
                      run(() => actions.deleteStory(s.id));
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {stories.length > shown && (
        <div className="storyMore">
          <button className="btn pale" onClick={() => setShown(shown + 60)}>
            ดูเพิ่มอีก {stories.length - shown}
          </button>
        </div>
      )}
    </>
  );
}
