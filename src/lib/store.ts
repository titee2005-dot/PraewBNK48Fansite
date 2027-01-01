import { randomUUID } from "node:crypto";
import { cache } from "react";
import sharp from "sharp";
import { ownStories } from "@/content/stories";
import { emptyContent, type Content } from "./content";
import { storage, storageReady } from "./storage";
import {
  allStories,
  clipName,
  keptStories,
  type KeptStories,
  type Story,
} from "./stories";

// A file that the admin page and the readers of the announcements change.
function keep<T extends object>(file: string, empty: T) {
  // An unreadable file throws. Pages keep their last good copy, and a save cannot wipe the file.
  async function load() {
    const saved = storageReady ? await storage.read(file, true) : null;
    const value: T = saved
      ? { ...empty, ...JSON.parse(saved.data.toString("utf8")) }
      : empty;
    return { value, version: saved?.version };
  }
  // One change at a time on this server. A save from another server is noticed and built upon.
  let queue: Promise<unknown> = Promise.resolve();
  function change(change: (value: T) => T) {
    const run = queue.then(async () => {
      if (!storageReady) throw Error("No Blob store is connected");
      for (let attempt = 0; attempt < 5; attempt++) {
        const { value, version } = await load();
        const after = change(value);
        if (JSON.stringify(after) === JSON.stringify(value)) return false;
        const text = JSON.stringify(after, null, 2);
        if (await storage.replace(file, text, version)) return true;
      }
      throw Error(file + " kept changing while saving");
    });
    queue = run.catch(() => {});
    return run;
  }
  return { read: async () => (await load()).value, change };
}
const content = keep<Content>("content.json", emptyContent);
export const readContent = content.read;
export const changeContent = content.change;
// One read for the layout and the page inside it.
export const pageContent = cache(readContent);

// The stories have a file of their own, since the one above goes to the browser with every page.
const stories = keep<KeptStories>("stories.json", { stories: [], gone: [] });
export const readStories = async () =>
  allStories(ownStories, await stories.read());
export const changeStories = (change: (stories: Story[]) => Story[]) =>
  stories.change((now) =>
    keptStories(ownStories, change(allStories(ownStories, now))),
  );

export class BadImage extends Error {}
const uploadName = /^[a-z0-9-]+\.(webp|mp4)$/;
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
// Two sizes of one story: the whole screen of a phone, and a third of its width for the grid.
export async function saveStory(input: ArrayBuffer) {
  if (!storageReady) throw Error("No Blob store is connected");
  const picture = sharp(Buffer.from(input), { limitInputPixels: 60_000_000 })
    .rotate()
    .resize(1080, 1920, { fit: "inside", withoutEnlargement: true });
  const sizes = [
    picture.clone().webp({ quality: 82 }),
    picture.clone().resize(330, 586, { fit: "cover" }).webp({ quality: 78 }),
  ];
  const files = await Promise.all(sizes.map((size) => size.toBuffer())).catch(
    (error) => {
      throw new BadImage(String(error));
    },
  );
  const [image, thumb] = await Promise.all(
    files.map(async (data) => {
      const name = randomUUID() + ".webp";
      await storage.add("uploads/" + name, data);
      return "/uploads/" + name;
    }),
  );
  return { image, thumb, size: files[0].length + files[1].length };
}
export async function openClip(name: string) {
  return clipName.test(name) ? storage.open("uploads/" + name) : null;
}
export const sizeOfClip = (name: string) => storage.size("uploads/" + name);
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
