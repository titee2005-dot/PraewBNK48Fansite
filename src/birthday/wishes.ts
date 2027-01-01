import { createHash, timingSafeEqual } from "node:crypto";
import { longestName, longestText } from "@/countdown/limits";
import { clean, isId, Refused } from "@/countdown/posts";
import { problemWith } from "@/countdown/words";
import { storage, storageReady } from "@/lib/storage";
import { isLook } from "./looks";

// Server only. Every wish is a carriage of the birthday train. All of them are in one file of the
// site's own store, in the order they were coupled.
export type Wish = {
  id: string;
  name: string;
  text: string;
  look: string;
  at: number;
};
// Only the browser that sent a wish has its key, so only that one can change it. Kept as a hash.
type Kept = Wish & { lock: string };
type Train = {
  wishes: Kept[];
  // The team can stop taking new wishes.
  closed?: boolean;
  month?: string;
  // How often it was saved this month.
  writes: number;
};
const file = "praew19thbirthday.json";
// The free plan allows 2,000 saves a month for everything on the site, and closes the store for 30
// days after that. The train stops taking wishes well before, until the next month.
const mostWrites = 1200;

const monthNow = () =>
  new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
const writesOf = (train: Train) =>
  train.month === monthNow() ? train.writes : 0;
const isClosed = (train: Train) =>
  !!train.closed || writesOf(train) >= mostWrites;
const lockOf = (key: string) => createHash("sha256").update(key).digest("hex");
const opens = (wish: Kept, key: string) =>
  timingSafeEqual(Buffer.from(wish.lock), Buffer.from(lockOf(key)));

async function load() {
  const saved = storageReady ? await storage.read(file, true) : null;
  const train: Train = saved
    ? JSON.parse(saved.data.toString("utf8"))
    : { wishes: [], writes: 0 };
  return { train, version: saved?.version };
}
export async function onTrain() {
  const { train } = await load();
  const posts = train.wishes.map(({ id, name, text, look, at }): Wish => ({
    id,
    name,
    text,
    look,
    at,
  }));
  return { posts, closed: isClosed(train) };
}

// Changes that arrive close together are saved together, and one save follows the other. A save
// from another server is noticed and built upon. A change that is refused leaves the rest alone.
type Change = {
  edit: (train: Train) => Train;
  done: () => void;
  failed: (error: unknown) => void;
};
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
let waiting: Change[] = [];
let busy = false;
function change(edit: Change["edit"]) {
  return new Promise<void>((done, failed) => {
    waiting.push({ edit, done, failed });
    if (!busy) void work();
  });
}
async function work() {
  busy = true;
  while (waiting.length) {
    await pause(300);
    const group = waiting;
    waiting = [];
    try {
      await save(group);
    } catch (error) {
      for (const one of group) one.failed(error);
    }
  }
  busy = false;
}
async function save(group: Change[]) {
  if (!storageReady) throw Error("No Blob store is connected");
  for (let attempt = 0; attempt < 6; attempt++) {
    const { train, version } = await load();
    const good: Change[] = [];
    const refused: [Change, unknown][] = [];
    let after = train;
    for (const one of group)
      try {
        after = one.edit(after);
        good.push(one);
      } catch (error) {
        refused.push([one, error]);
      }
    const saved =
      after === train ||
      (await storage.replace(
        file,
        JSON.stringify({
          ...after,
          month: monthNow(),
          writes: writesOf(train) + 1,
        }),
        version,
      ));
    if (saved) {
      for (const one of good) one.done();
      for (const [one, error] of refused) one.failed(error);
      return;
    }
    await pause(60 + Math.random() * 200);
  }
  throw Error("The train kept changing while saving");
}

export function wishFrom(sent: Record<string, unknown>) {
  const id = String(sent.id ?? "");
  const key = String(sent.key ?? "");
  const look = String(sent.look ?? "");
  const name = clean(sent.name, longestName);
  const text = clean(sent.text, longestText, true);
  if (!isId(id) || !isId(key) || !isLook(look))
    throw new Refused("เกิดข้อผิดพลาด โหลดหน้าใหม่แล้วลองอีกครั้ง");
  if (!name) throw new Refused("ใส่ชื่อบนตู้ก่อนนะ");
  if (!text) throw new Refused("เขียนคำอวยพรก่อนนะ");
  const problem = problemWith(name, "ขบวน") ?? problemWith(text, "ขบวน");
  if (problem) throw new Refused(problem);
  return { wish: { id, name, text, look, at: Date.now() }, key };
}
// A new wish goes to the end of the train. One that is there already is changed in its place, which
// is also what happens when the same wish is sent twice. `old` is set for a wish that should be there.
export const couple = (wish: Wish, key: string, old: boolean) =>
  change((train) => {
    if (isClosed(train))
      throw new Refused("ตอนนี้ปิดรับคำอวยพรแล้ว ขอบคุณที่มาอวยพรด้วยกันนะ");
    const before = train.wishes.find((w) => w.id === wish.id);
    if (!before) {
      if (old) throw new Refused("ตู้นี้ไม่ได้อยู่ในขบวนแล้ว โหลดหน้าใหม่แล้วต่อตู้อีกครั้ง");
      return {
        ...train,
        wishes: [...train.wishes, { ...wish, lock: lockOf(key) }],
      };
    }
    if (!opens(before, key)) throw new Refused("แก้ได้เฉพาะตู้ของตัวเองนะ");
    const { name, text, look } = wish;
    if (before.name === name && before.text === text && before.look === look)
      return train;
    return {
      ...train,
      wishes: train.wishes.map((w) =>
        w === before ? { ...w, name, text, look } : w,
      ),
    };
  });
export const uncouple = (ids: string[]) =>
  change((train) => {
    const wishes = train.wishes.filter((w) => !ids.includes(w.id));
    return wishes.length < train.wishes.length ? { ...train, wishes } : train;
  });
export const setClosed = (closed: boolean) =>
  change((train) => (!!train.closed === closed ? train : { ...train, closed }));
