import { randomUUID } from "node:crypto";
import { cache } from "react";
import sharp from "sharp";
import { emptyContent, type Content } from "./content";
import { storage, storageReady } from "./storage";

const contentFile = "content.json";
// An unreadable file throws. Pages keep their last good copy, and a save cannot wipe the file.
async function load() {
  const saved = storageReady ? await storage.read(contentFile, true) : null;
  const content: Content = saved
    ? { ...emptyContent, ...JSON.parse(saved.data.toString("utf8")) }
    : emptyContent;
  return { content, version: saved?.version };
}
export const readContent = async () => (await load()).content;
// One read for the layout and the page inside it.
export const pageContent = cache(readContent);

// One change at a time on this server. A save from another server is noticed and built upon.
let queue: Promise<unknown> = Promise.resolve();
export function changeContent(change: (content: Content) => Content) {
  const run = queue.then(async () => {
    if (!storageReady) throw Error("No Blob store is connected");
    for (let attempt = 0; attempt < 5; attempt++) {
      const { content, version } = await load();
      const after = change(content);
      if (JSON.stringify(after) === JSON.stringify(content)) return false;
      const text = JSON.stringify(after, null, 2);
      if (await storage.replace(contentFile, text, version)) return true;
    }
    throw Error(contentFile + " kept changing while saving");
  });
  queue = run.catch(() => {});
  return run;
}

export class BadImage extends Error {}
const uploadName = /^[a-z0-9-]+\.webp$/;
export async function saveImage(input: ArrayBuffer) {
  if (!storageReady) throw Error("No Blob store is connected");
  // Re-encoding drops anything that is not a picture, along with its location data.
  const { data, info } = await sharp(Buffer.from(input), {
    limitInputPixels: 60_000_000,
  })
    .rotate()
    .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer({ resolveWithObject: true })
    .catch((error) => {
      throw new BadImage(String(error));
    });
  const name = randomUUID() + ".webp";
  await storage.add("uploads/" + name, data);
  return { src: "/uploads/" + name, width: info.width, height: info.height };
}
export async function readUpload(name: string) {
  if (!uploadName.test(name)) return null;
  return (await storage.read("uploads/" + name))?.data ?? null;
}
export async function removeUpload(src?: string) {
  const name = src?.startsWith("/uploads/") ? src.slice(9) : "";
  if (!uploadName.test(name)) return;
  await storage.remove("uploads/" + name).catch((error) => {
    console.warn("[content] could not delete " + name + ":", String(error));
  });
}
