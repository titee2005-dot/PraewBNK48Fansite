import { longestName } from "@/countdown/limits";
import { clean, isId, Refused } from "@/countdown/posts";
import { problemWith } from "@/countdown/words";
import { ledger, lockOf, opens, type Ledger } from "@/lib/ledger";
import { endOf, partyRounds, type Planner } from "@/lib/planner";
import {
  handleFrom,
  isChannel,
  longestNote,
  mostBills,
  type Party,
} from "./party";

// Server only. Everybody who looks for others to share a bill with is in one file of the site's
// own store. It has names and contacts in it, so a party is deleted once its round is over.
type Kept = Party & { lock: string };
type Board = Ledger & { parties: Kept[] };
const board = ledger<Board>("hachicha.json", { parties: [], writes: 0 }, 600);
export const setClosed = (closed: boolean) => board.setClosed(closed);

const isOver = (party: Party) => party.till <= Date.now();
export async function onBoard() {
  const now = await board.read();
  const posts = now.parties
    .filter((p) => !isOver(p))
    .map(({ lock, ...party }): Party => {
      void lock;
      return party;
    });
  return { posts, closed: board.isClosed(now) };
}

const wrong = () => new Refused("เกิดข้อผิดพลาด โหลดหน้าใหม่แล้วลองอีกครั้ง");
export function keysFrom(sent: Record<string, unknown>) {
  const id = String(sent.id ?? "");
  const key = String(sent.key ?? "");
  if (!isId(id) || !isId(key)) throw wrong();
  return { id, key };
}
export function partyFrom(
  id: string,
  sent: Record<string, unknown>,
  planners: Planner[],
): Party {
  const planner = planners.find((p) => p.event === sent.event);
  const round =
    planner && partyRounds(planner).find((r) => r.key === sent.round);
  if (!planner || !round)
    throw new Refused("รอบนี้ไม่มีในตารางแล้ว โหลดหน้าใหม่แล้วเลือกรอบอีกครั้ง");
  const till = endOf(round);
  if (till <= Date.now()) throw new Refused("รอบนี้จบแล้ว");
  const list = (names: unknown) =>
    Array.isArray(names) ? names.map(String) : [];
  const own = list(sent.own);
  const met = list(sent.met);
  const seek = list(sent.seek);
  const all = [...own, ...met, ...seek];
  // Everybody at the round is in one of the three, once.
  if (
    all.length !== round.members.length ||
    !round.members.every((name) => all.includes(name))
  )
    throw wrong();
  if (!own.length) throw new Refused("แตะเมมเบอร์ที่เราจะเอาก่อนนะ");
  if (!seek.length && !met.length)
    throw new Refused("เหลือเมมเบอร์ที่อยากหาเพื่อนไว้อย่างน้อย 1 คนนะ");
  const bills = Number(sent.bills);
  const by = String(sent.by ?? "");
  if (!Number.isInteger(bills) || bills < 1 || bills > mostBills) throw wrong();
  if (!isChannel(by)) throw wrong();
  const name = clean(sent.name, longestName);
  const contact = handleFrom(by, String(sent.contact ?? "").slice(0, 200));
  const note = clean(sent.note, longestNote);
  if (!name) throw new Refused("ใส่ชื่อก่อนนะ");
  if (!contact) throw new Refused("ช่องทางติดต่อไม่ถูกต้อง ลองดูอีกครั้งนะ");
  const problem = problemWith(name, "หน้านี้") ?? problemWith(note, "หน้านี้");
  if (problem) throw new Refused(problem);
  const { event } = planner;
  const at = Date.now();
  return {
    ...{ id, event, round: round.key, own, met, seek },
    ...{ bills, name, by, contact, note, at, till },
  };
}

// A new party, or the same one changed. `old` is set for a party that should be there.
export const putUp = (party: Party, key: string, old: boolean) =>
  board.change((now) => {
    if (board.isClosed(now)) throw new Refused("ตอนนี้ปิดรับประกาศแล้ว");
    const before = now.parties.find((p) => p.id === party.id);
    if (!before && old) throw new Refused("ประกาศนี้ไม่อยู่แล้ว ลงใหม่ได้เลยนะ");
    if (before && !opens(before.lock, key))
      throw new Refused("แก้ได้เฉพาะประกาศของตัวเองนะ");
    const kept = {
      ...party,
      at: before?.at ?? party.at,
      lock: before?.lock ?? lockOf(key),
    };
    if (JSON.stringify(kept) === JSON.stringify(before)) return now;
    const parties = before
      ? now.parties.map((p) => (p === before ? kept : p))
      : [...now.parties, kept];
    return { ...now, parties: parties.filter((p) => !isOver(p)) };
  });
// Taken down by the one who wrote it.
export const leave = (id: string, key: string) =>
  board.change((now) => {
    const party = now.parties.find((p) => p.id === id);
    if (!party) return now;
    if (!opens(party.lock, key)) throw new Refused("ลบได้เฉพาะประกาศของตัวเองนะ");
    return { ...now, parties: now.parties.filter((p) => p !== party) };
  });
export const takeDown = (ids: string[]) =>
  board.change((now) =>
    now.parties.some((p) => ids.includes(p.id))
      ? { ...now, parties: now.parties.filter((p) => !ids.includes(p.id)) }
      : now,
  );
// Returns whether there was something to delete.
export async function clearParties() {
  if (!(await board.read()).parties.some(isOver)) return false;
  await board.change((now) => ({
    ...now,
    parties: now.parties.filter((p) => !isOver(p)),
  }));
  return true;
}
