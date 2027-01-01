import sharp from "sharp";
import { storage, storageReady } from "@/lib/storage";
import { edits } from "./edits";
import { longestName, longestText } from "./limits";
import { isLook } from "./map/looks";
import type { Post } from "./map/town";
import { problemWith } from "./words";

// Server only. The messages of the New Year map are in one file of the site's own store, and every
// picture is a file next to it. A message is on the map as soon as it is sent.
type Index = {
  posts: Post[];
  // How often something was saved for the map.
  writes: number;
  // The team can stop taking new messages.
  closed?: boolean;
};
const indexFile = "countdown2026.json";
const pictureFile = (id: string) => `countdown2026/${id}.webp`;
// The free plan allows 2,000 saves a month for everything on the site, and closes the store for 30
// days after that. The map stops taking messages well before.
const mostWrites = 1400;

export const isId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
    id,
  );
export class Refused extends Error {}
// Invisible and direction-changing characters can break the page or hide words.
const hidden = /[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu;
export function clean(value: unknown, longest: number, lines = false) {
  const text = String(value ?? "")
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) =>
      line.replace(hidden, (c) => (c === "\u200d" ? c : "")).trim(),
    )
    .join(lines ? "\n" : " ")
    // A letter carries at most a few marks. More of them would climb over the whole card.
    .replace(/(\p{M}{4})\p{M}+/gu, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.length > longest ? text.slice(0, longest).trim() : text;
}

export async function postFrom(form: FormData) {
  const id = String(form.get("id") ?? "");
  const look = String(form.get("look") ?? "");
  const name = clean(form.get("name"), longestName);
  const text = clean(form.get("text"), longestText, true);
  if (!isId(id) || !isLook(look))
    throw new Refused("เกิดข้อผิดพลาด โหลดหน้าใหม่แล้วลองอีกครั้ง");
  if (!name) throw new Refused("ใส่ชื่อก่อนส่งนะ");
  const problem = problemWith(name) ?? problemWith(text);
  if (problem) throw new Refused(problem);
  const post: Post = { id, name, text, look, at: Date.now() };
  const file = form.get("photo");
  if (!(file instanceof File) || !file.size) return { post };
  // Written again as WebP: only a real picture survives, and nothing hidden inside it.
  const { data, info } = await sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 40_000_000,
  })
    .rotate()
    .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true })
    .catch(() => {
      throw new Refused("เปิดภาพนี้ไม่ได้ ลองเลือกภาพอื่น");
    });
  post.photo = [info.width, info.height];
  return { post, picture: data };
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
let latest: Index | null = null;
async function load() {
  const saved = storageReady ? await storage.read(indexFile, true) : null;
  latest = saved
    ? (JSON.parse(saved.data.toString("utf8")) as Index)
    : { posts: [], writes: 0 };
  return { index: latest, version: saved?.version };
}
const isClosed = (index: Index) => !!index.closed || index.writes >= mostWrites;
export async function onMap() {
  const { index } = await load();
  const posts = index.posts.map((post) => {
    const [before, now] = edits[post.id] ?? [];
    return now && post.text === before ? { ...post, text: now } : post;
  });
  return { posts, closed: isClosed(index) };
}

// One change at a time on this server. A save from another server is noticed and built upon.
let line: Promise<unknown> = Promise.resolve();
function change(edit: (index: Index) => Index) {
  const run = line.then(async () => {
    if (!storageReady) throw Error("No Blob store is connected");
    for (let attempt = 0; attempt < 6; attempt++) {
      const { index, version } = await load();
      const after = edit(index);
      if (after === index) return;
      after.writes++;
      if (await storage.replace(indexFile, JSON.stringify(after), version)) {
        latest = after;
        return;
      }
      await pause(60 + Math.random() * 200);
    }
    throw Error("The map kept changing while saving");
  });
  line = run.catch(() => {});
  return run;
}

const sorry = () => new Refused("ตอนนี้ปิดรับข้อความแล้ว ขอบคุณที่มาเขียนด้วยกันนะ");
// Messages that arrive close together are saved together.
let arrived: Post[] = [];
let group: Promise<void> | null = null;
export async function putUp(post: Post, picture?: Buffer) {
  if (isClosed(latest ?? (await load()).index)) throw sorry();
  if (picture)
    await storage.add(pictureFile(post.id), picture).catch(async (error) => {
      // The same message sent a second time already has its picture here.
      if (!(await storage.read(pictureFile(post.id)))) throw error;
    });
  arrived.push(post);
  await (group ??= line
    .then(() => pause(300))
    .then(() => {
      const fresh = arrived;
      arrived = [];
      group = null;
      return change((index) => {
        if (isClosed(index)) throw sorry();
        const known = new Set(index.posts.map((p) => p.id));
        const added: Post[] = [];
        for (const p of fresh)
          if (!known.has(p.id)) {
            known.add(p.id);
            // The newest comes first.
            added.unshift(p);
          }
        if (!added.length) return index;
        const pictures = added.filter((p) => p.photo).length;
        return {
          ...index,
          posts: [...added, ...index.posts],
          writes: index.writes + pictures,
        };
      });
    }));
}

export async function readPicture(id: string) {
  if (!isId(id)) return null;
  return (await storage.read(pictureFile(id)))?.data ?? null;
}
export async function takeDown(ids: string[]) {
  const gone = new Set(ids.filter(isId));
  await change((index) => {
    const posts = index.posts.filter((post) => !gone.has(post.id));
    return posts.length < index.posts.length ? { ...index, posts } : index;
  });
  for (const id of gone) await storage.remove(pictureFile(id));
}
export const setClosed = (closed: boolean) =>
  change((index) => (!!index.closed === closed ? index : { ...index, closed }));
