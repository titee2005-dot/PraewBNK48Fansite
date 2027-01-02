import { longestName, longestText } from "@/countdown/limits";
import { clean, isId, Refused } from "@/countdown/posts";
import { problemWith } from "@/countdown/words";
import { ledger, lockOf, opens, type Ledger } from "@/lib/ledger";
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
type Kept = Wish & { lock: string };
type Train = Ledger & { wishes: Kept[] };
const train = ledger<Train>(
  "praew19thbirthday.json",
  { wishes: [], writes: 0 },
  1200,
);
export const setClosed = (closed: boolean) => train.setClosed(closed);

export async function onTrain() {
  const now = await train.read();
  const posts = now.wishes.map(({ id, name, text, look, at }): Wish => ({
    id,
    name,
    text,
    look,
    at,
  }));
  return { posts, closed: train.isClosed(now) };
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
  train.change((now) => {
    if (train.isClosed(now))
      throw new Refused("ตอนนี้ปิดรับคำอวยพรแล้ว ขอบคุณที่มาอวยพรด้วยกันนะ");
    const before = now.wishes.find((w) => w.id === wish.id);
    if (!before) {
      if (old) throw new Refused("ตู้นี้ไม่ได้อยู่ในขบวนแล้ว โหลดหน้าใหม่แล้วต่อตู้อีกครั้ง");
      return {
        ...now,
        wishes: [...now.wishes, { ...wish, lock: lockOf(key) }],
      };
    }
    if (!opens(before.lock, key)) throw new Refused("แก้ได้เฉพาะตู้ของตัวเองนะ");
    const { name, text, look } = wish;
    if (before.name === name && before.text === text && before.look === look)
      return now;
    return {
      ...now,
      wishes: now.wishes.map((w) =>
        w === before ? { ...w, name, text, look } : w,
      ),
    };
  });
export const uncouple = (ids: string[]) =>
  train.change((now) => {
    const wishes = now.wishes.filter((w) => !ids.includes(w.id));
    return wishes.length < now.wishes.length ? { ...now, wishes } : now;
  });
