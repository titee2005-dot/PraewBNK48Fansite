"use client";
import { useMemo, useSyncExternalStore } from "react";
import { cannotVisit, type Station } from "@/content/events";
import { useSchedule } from "../useSchedule";
import { useToday } from "../useToday";

// The passport lives in this browser only: names and notes in localStorage, photos in IndexedDB.
// Nothing here is ever sent to a server.
export type Stamp = {
  at: string;
  note?: string;
  // Kept so a stamp survives its event leaving the site.
  event: Station;
};
type Book = { name: string; stamps: Record<string, Stamp> };
export type Snap = { blob: Blob; url: string };
type State = { book: Book; photos: ReadonlyMap<string, Snap>; failed: boolean };

const key = "praew-stamps";
const blank: State = {
  book: { name: "", stamps: {} },
  photos: new Map(),
  failed: false,
};
let state = blank;
let started = false;
const listeners = new Set<() => void>();
function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}
function clean(data: unknown): Book {
  const { name, stamps } = (data ?? {}) as Partial<Book>;
  return {
    name: typeof name === "string" ? name.slice(0, 40) : "",
    stamps: Object.fromEntries(
      Object.entries(stamps ?? {}).filter(
        ([, s]) =>
          typeof s?.event?.title === "string" &&
          typeof s.event.category === "string" &&
          typeof s.event.venue === "string" &&
          /^\d{4}-\d\d-\d\d$/.test(s.event.date),
      ),
    ),
  };
}
function read() {
  try {
    return clean(JSON.parse(localStorage.getItem(key) || "{}"));
  } catch {
    return blank.book;
  }
}
function write(book: Book) {
  let failed = false;
  try {
    localStorage.setItem(key, JSON.stringify(book));
  } catch {
    failed = true;
  }
  set({ book, failed });
}

let opened: Promise<IDBDatabase> | undefined;
function database() {
  return (opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("praew-passport", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("photos");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
}
async function photoStore<T>(
  mode: IDBTransactionMode,
  use: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await database();
  return new Promise<T>((resolve, reject) => {
    const task = db.transaction("photos", mode);
    const request = use(task.objectStore("photos"));
    task.oncomplete = () => resolve(request.result);
    task.onerror = task.onabort = () => reject(task.error);
  });
}
async function loadPhotos() {
  try {
    const [ids, blobs] = await Promise.all([
      photoStore("readonly", (s) => s.getAllKeys()),
      photoStore<Blob[]>("readonly", (s) => s.getAll()),
    ]);
    const photos = new Map(state.photos);
    ids.forEach((id, i) => {
      if (!photos.has(String(id)))
        photos.set(String(id), {
          blob: blobs[i],
          url: URL.createObjectURL(blobs[i]),
        });
    });
    set({ photos });
  } catch {
    // Private windows may have no database. Stamps still work.
  }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    queueMicrotask(() => set({ book: read() }));
    void loadPhotos();
    // Another tab changed the book.
    window.addEventListener("storage", (e) => {
      if (e.key === key) set({ book: read() });
    });
  }
  return () => {
    listeners.delete(listener);
  };
}
export const usePassport = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => blank,
  );

export function setName(name: string) {
  write({ ...state.book, name: name.slice(0, 40) });
}
export function addStamp(event: Station) {
  const id = String(event.id);
  if (state.book.stamps[id]) return;
  write({
    ...state.book,
    stamps: {
      ...state.book.stamps,
      [id]: { at: new Date().toISOString(), event },
    },
  });
  // Asks the browser not to clear the book when it runs short of space.
  void navigator.storage?.persist?.().catch(() => {});
}
export function removeStamp(id: string) {
  const stamps = { ...state.book.stamps };
  delete stamps[id];
  write({ ...state.book, stamps });
  void setPhoto(id, null).catch(() => {});
}
export function setNote(id: string, note: string) {
  const stamp = state.book.stamps[id];
  if (stamp)
    write({
      ...state.book,
      stamps: { ...state.book.stamps, [id]: { ...stamp, note } },
    });
}
export async function setPhoto(id: string, blob: Blob | null) {
  if (blob) await photoStore("readwrite", (s) => s.put(blob, id));
  else await photoStore<undefined>("readwrite", (s) => s.delete(id));
  const photos = new Map(state.photos);
  const old = photos.get(id);
  if (blob) photos.set(id, { blob, url: URL.createObjectURL(blob) });
  else photos.delete(id);
  set({ photos });
  if (old) URL.revokeObjectURL(old.url);
}
// Camera files are far larger than a card needs.
export async function shrink(file: Blob) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject()), "image/jpeg", 0.86),
  );
}

const asText = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
export async function backup() {
  const photos: Record<string, string> = {};
  for (const [id, { blob }] of state.photos) photos[id] = await asText(blob);
  return new Blob([JSON.stringify({ ...state.book, photos })], {
    type: "application/json",
  });
}
// Adds what the file has to what is here. Nothing already in the book is lost.
export async function restore(file: Blob) {
  const data = JSON.parse(await file.text());
  const book = clean(data);
  if (!data?.stamps) throw Error("not a passport");
  write({
    name: state.book.name || book.name,
    stamps: { ...book.stamps, ...state.book.stamps },
  });
  for (const [id, text] of Object.entries(data.photos ?? {})) {
    if (!state.book.stamps[id] || state.photos.has(id)) continue;
    const bytes = Uint8Array.from(atob(String(text)), (c) => c.charCodeAt(0));
    // Redrawing the photo also proves that it is one.
    await setPhoto(id, await shrink(new Blob([bytes])));
  }
  return Object.keys(book.stamps).length;
}

export const canVisit = (event: Station, today: string) =>
  !!today && event.date <= today && !cannotVisit.has(event.id);
// Everything a fan could have been at up to today, oldest first.
export function useTrips() {
  const { events, next } = useSchedule();
  const today = useToday();
  const { book } = usePassport();
  const trips = useMemo(() => {
    const ids = new Set(events.map((e) => String(e.id)));
    return [
      ...events,
      ...Object.entries(book.stamps)
        .filter(([id]) => !ids.has(id))
        .map(([, s]) => s.event),
    ]
      .filter((e) => canVisit(e, today))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events, book, today]);
  return { trips, today, next: next.find((e) => e.date > today) };
}
