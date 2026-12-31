import { useCallback, useEffect, useState, type FormEvent } from "react";
import { cells, pickUrl, wears } from "./map/looks";
import type { Post } from "./map/town";

// Everything on the map in one list, so the team can take a message down or stop new ones.
const failed = "บันทึกไม่สำเร็จ เน็ตอาจสะดุด ลองอีกครั้ง";
async function send(to: string, body: object): Promise<string | null> {
  try {
    const answer = await fetch("/countdown2026/" + to, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const { problem } = await answer.json();
    return problem ?? (answer.ok ? null : failed);
  } catch {
    return failed;
  }
}
async function load(from: string) {
  const answer = await fetch("/countdown2026/" + from, { cache: "no-store" });
  if (!answer.ok) throw Error(String(answer.status));
  return answer.json();
}

const clock = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});
function Face({ look }: { look: string }) {
  const [kind, coat, wear] = look.split("-");
  const cell = cells[kind];
  const row = wears.findIndex((w) => w.id === wear);
  return (
    <span
      className="who"
      aria-hidden="true"
      style={{
        width: cell.w,
        height: cell.h,
        background: `url(${pickUrl(kind, coat)}) ${-8 * cell.w}px ${-row * cell.h}px no-repeat`,
      }}
    />
  );
}

export function Team() {
  const [door, setDoor] = useState<"" | "closed" | "open" | "unready">("");
  const [problem, setProblem] = useState("");
  useEffect(() => {
    load("door").then(
      ({ signedIn, ready }) =>
        setDoor(!ready ? "unready" : signedIn ? "open" : "closed"),
      () => setProblem("เปิดหน้านี้ไม่สำเร็จ ลองโหลดใหม่"),
    );
  }, []);
  if (door === "open") return <Messages />;
  return (
    <div className="team door">
      <h1>ทีมงาน</h1>
      {door === "closed" && <SignIn onOpen={() => setDoor("open")} />}
      {door === "unready" && (
        <p>ยังไม่ได้ตั้งรหัสหรือที่เก็บข้อมูลของเว็บ ตั้งแล้วเปิดหน้านี้ใหม่</p>
      )}
      {problem && <p className="problem">{problem}</p>}
    </div>
  );
}

function SignIn({ onOpen }: { onOpen: () => void }) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setBusy(true);
    const answer = await send("door", { password });
    setBusy(false);
    if (answer) setProblem(answer);
    else onOpen();
  }
  return (
    <form onSubmit={enter}>
      <label>
        รหัส (รหัสเดียวกับหน้า admin)
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </label>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      <button type="submit" className="main" disabled={busy}>
        <span>{busy ? "กำลังเข้า…" : "เข้าสู่ระบบ"}</span>
      </button>
    </form>
  );
}

function Messages() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [closed, setClosed] = useState(false);
  const [sure, setSure] = useState("");
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");

  const refresh = useCallback(
    () =>
      load("posts").then(
        (all: { posts: Post[]; closed: boolean }) => {
          setPosts(all.posts);
          setClosed(all.closed);
        },
        () => setProblem("โหลดข้อความไม่สำเร็จ ลองอีกครั้ง"),
      ),
    [],
  );
  useEffect(() => {
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 45_000);
    return () => clearInterval(timer);
  }, [refresh]);

  async function change(what: string, body: object) {
    setBusy(what);
    const answer = await send("manage", body);
    setProblem(answer ?? "");
    if (!answer) await refresh();
    setBusy("");
    setSure("");
  }

  return (
    <div className="team">
      <header>
        <h1>บนแผนที่ {posts?.length ?? ""}</h1>
        <button type="button" onClick={() => refresh()}>
          โหลดใหม่
        </button>
      </header>
      <div className="gate">
        <p>{closed ? "ปิดรับข้อความอยู่" : "เปิดรับข้อความอยู่"}</p>
        <button
          type="button"
          disabled={!!busy}
          onClick={() => change("gate", { closed: !closed })}
        >
          {closed ? "เปิดรับอีกครั้ง" : "ปิดรับข้อความ"}
        </button>
      </div>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      {posts?.length ? (
        <ul>
          {posts.map((post) => (
            <li key={post.id}>
              <div className="wrote">
                <Face look={post.look} />
                <div>
                  <h2>{post.name}</h2>
                  <time dateTime={new Date(post.at).toISOString()}>
                    {clock.format(post.at)}
                  </time>
                  {post.text && <p>{post.text}</p>}
                </div>
              </div>
              {post.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={"/countdown2026/photo/" + post.id}
                  width={post.photo[0]}
                  height={post.photo[1]}
                  alt={"ภาพจาก " + post.name}
                  loading="lazy"
                />
              )}
              <div className="pick">
                {sure === post.id ? (
                  <button
                    type="button"
                    className="no sure"
                    disabled={!!busy}
                    onClick={() => change(post.id, { remove: [post.id] })}
                  >
                    {busy === post.id ? "กำลังลบ…" : "ลบถาวร แน่ใจไหม"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="no"
                    onClick={() => setSure(post.id)}
                  >
                    ลบออกจากแผนที่
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">{posts ? "ยังไม่มีข้อความบนแผนที่" : "กำลังโหลด…"}</p>
      )}
    </div>
  );
}
