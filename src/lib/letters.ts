import sharp from "sharp";
import type { Picture } from "@/content/letters";
import { letterKey } from "./content";
import {
  letterFrom,
  parsePost,
  walk,
  type Post,
  type PostKind,
  type Walk,
} from "./iamPosts";
import { storage, storageReady } from "./storage";
import { changeContent } from "./store";

// Server only. Walks the post numbers of iAM48, with their permission, at most one page a second.
const walkFile = "iam.json";
const pace = 1000;
const longest = 240000;
// Two hours between runs, or one until the newest number is reached.
const hour = 3600000;
// Everything before this number is in content/letters.ts already.
const start: Walk = {
  next: 865870,
  top: 865869,
  topAt: "2026-12-28T12:00:00.000Z",
  ahead: 865870,
  ranAt: "",
};
// A copy on a computer or a preview would only read the same pages again.
const active = () =>
  storageReady &&
  (process.env.VERCEL_ENV === "production" || process.env.IAM_WALK === "1");

const paths = { timeline: "timeline", thanks: "batch-thankyou" };
let last = 0;
async function read(id: number, kind: PostKind) {
  const wait = last + pace - Date.now();
  if (wait > 0) await new Promise((done) => setTimeout(done, wait));
  last = Date.now();
  const res = await fetch(
    `https://app.bnk48.com/timeline/content-member-${paths[kind]}/${id}`,
    { cache: "no-store", signal: AbortSignal.timeout(10000) },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw Error("status " + res.status);
  return parsePost(await res.text(), id, kind);
}
async function measure(file: string): Promise<Picture[]> {
  try {
    const res = await fetch("https://img.bnk48cdn.net/content/" + file, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw Error("status " + res.status);
    const { autoOrient } = await sharp(await res.arrayBuffer()).metadata();
    return [[file, autoOrient.width, autoOrient.height]];
  } catch (error) {
    console.warn("[letters] photo " + file + " failed:", String(error));
    return [];
  }
}
async function keep(post: Post, near: Date) {
  const photos = (await Promise.all(post.photos.map(measure))).flat();
  const letter = letterFrom(post, photos, post.at ?? near);
  await changeContent((now) =>
    now.letters.some((l) => l.id === letter.id)
      ? now
      : {
          ...now,
          letters: [letter, ...now.letters],
          // iAM48 shows these in its app alone. Someone decides on the admin page.
          hidden: post.appOnly
            ? [...now.hidden, letterKey(letter.id)]
            : now.hidden,
        },
  );
}

// Returns whether a letter was added. Each run saves twice, as Blob counts every save.
async function run() {
  const saved = await storage.read(walkFile, true);
  const state: Walk = saved ? JSON.parse(saved.data.toString("utf8")) : start;
  const now = new Date();
  if (+now - Date.parse(state.ranAt) < (state.behind ? 1 : 2) * hour)
    return false;
  state.ranAt = now.toISOString();
  // Another server that read the same file fails here, so only one of them walks.
  const save = (walk: Walk, version?: string) =>
    storage.replace(walkFile, JSON.stringify(walk), version);
  if (!(await save(state, saved?.version))) return false;
  const mine = (await storage.read(walkFile, true))?.version;
  let added = false;
  const after = await walk(
    state,
    read,
    async (post, near) => {
      await keep(post, near);
      added = true;
    },
    () => Date.now() - +now < longest,
    now,
  );
  await save(after, mine);
  console.log(
    `[letters] settled to ${after.next - 1}, highest post ${after.top}`,
  );
  return added;
}
let running: Promise<boolean> | null = null;
export async function findLetters() {
  if (!active()) return false;
  running ??= run()
    .catch((error) => {
      console.warn("[letters] run failed:", String(error));
      return false;
    })
    .finally(() => {
      running = null;
    });
  return running;
}
