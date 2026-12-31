import type { Post } from "./map/town";
import { readOwn } from "./own";

export type Everything = { posts: Post[]; closed: boolean };
export async function fetchPosts(): Promise<Everything | null> {
  try {
    const answer = await fetch("/countdown2026/posts", { cache: "no-cache" });
    return answer.ok ? await answer.json() : null;
  } catch {
    return null;
  }
}
// Those who wrote something or added a picture, the newest first. One's own may not be on the list
// yet.
export function written(list: Post[]): Post[] {
  const own = readOwn();
  const mine = new Set(own.map((post) => post.id));
  return [...own, ...list.filter((post) => !mine.has(post.id))]
    .filter((post) => post.text || post.photo)
    .sort((a, b) => b.at - a.at);
}
