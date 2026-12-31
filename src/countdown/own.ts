import { isLook } from "./map/looks";
import type { Post } from "./map/town";

// What this visitor sent, remembered by their own browser, so the map can show which one is theirs.
export type Own = Post & { picture: string };
// One's own picture may still be here. All others come from the site.
export const pictureOf = (post: Post & { picture?: string }) =>
  post.picture || (post.photo ? "/countdown2026/photo/" + post.id : "");
const key = "praew-2026-own";
// Pictures take much of the little room a page gets, so only the newest keep theirs here.
const most = 12;
const pictures = 3;

export function readOwn(): Own[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) ?? "[]") as Own[];
    return list.filter((own) => isLook(own.look));
  } catch {
    return [];
  }
}
// What was taken down is forgotten here too, and what was changed since then gets its new words. A
// list asked for just before sending may not have the newest one yet, so that one gets a minute.
export function keepOwn(all: Post[]) {
  const words = new Map(all.map((post) => [post.id, post.text]));
  const list = readOwn();
  const kept = list
    .filter((own) => words.has(own.id) || Date.now() - own.at < 60_000)
    .map((own) => ({ ...own, text: words.get(own.id) ?? own.text }));
  if (
    kept.length === list.length &&
    kept.every((own, i) => own.text === list[i].text)
  )
    return;
  try {
    localStorage.setItem(key, JSON.stringify(kept));
  } catch {}
}
export function saveOwn(own: Own) {
  const list = [own, ...readOwn().filter((o) => o.id !== own.id)]
    .slice(0, most)
    .map((o, i) => (i < pictures ? o : { ...o, picture: "" }));
  // When the room is full the pictures come from the site instead.
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    try {
      localStorage.setItem(
        key,
        JSON.stringify(list.map((o) => ({ ...o, picture: "" }))),
      );
    } catch {}
  }
}
