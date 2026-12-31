import { isLook } from "./map/looks";
import type { Post } from "./map/town";

// What this visitor sent, kept on their own device so they can always see it on the map.
export type Own = Post & { picture: string };
const key = "praew-2026-own";
const week = 7 * 86400_000;

export function readOwn(): Own[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]") as Own[];
    return list.filter((own) => isLook(own.look) && Date.now() - own.at < week);
  } catch {
    return [];
  }
}
export function saveOwn(own: Own) {
  const list = [own, ...readOwn().filter((o) => o.id !== own.id)].slice(0, 3);
  // A full or closed storage only means the visitor will not see it after a reload.
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    try {
      localStorage.setItem(key, JSON.stringify([{ ...own, picture: "" }]));
    } catch {}
  }
}
