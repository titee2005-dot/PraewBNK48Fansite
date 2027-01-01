"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { thaiDay } from "@/components/planner/days";
import { events as fixed, type Station } from "@/content/events";
import { letterKinds, type Letter } from "@/content/letters";
import { photos as fixedPhotos, type Photo } from "@/content/site";
import {
  day,
  eventFrom,
  InputError,
  link,
  plannerFrom,
  required,
  text,
} from "@/lib/adminInput";
import { letterKey } from "@/lib/content";
import { feedTag, syncFeed } from "@/lib/feed";
import { isAdmin, signIn, signOut } from "@/lib/session";
import { clipName, type Story } from "@/lib/stories";
import {
  BadImage,
  changeContent,
  changeStories,
  readContent,
  removeUpload,
  saveImage,
  saveStory,
  sizeOfClip,
} from "@/lib/store";

export type Result = { ok: boolean; message: string };
// Server actions are public endpoints, so every one that changes something checks the session.
async function guarded(work: () => Promise<string>): Promise<Result> {
  if (!(await isAdmin()))
    return { ok: false, message: "หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่" };
  try {
    const message = await work();
    revalidatePath("/", "layout");
    revalidatePath("/api/planners");
    return { ok: true, message };
  } catch (error) {
    if (error instanceof InputError)
      return { ok: false, message: error.message };
    console.error("[admin]", error);
    return { ok: false, message: "บันทึกไม่สำเร็จ ดูรายละเอียดใน log ของเซิร์ฟเวอร์" };
  }
}
async function uploaded<T>(
  form: FormData,
  save: (input: ArrayBuffer) => Promise<T>,
) {
  const file = form.get("image");
  if (!(file instanceof File) || !file.size) return null;
  try {
    return await save(await file.arrayBuffer());
  } catch (error) {
    if (!(error instanceof BadImage)) throw error;
    throw new InputError("เปิดไฟล์ภาพนี้ไม่ได้ ใช้ JPG, PNG หรือ WebP");
  }
}

export async function login(_: Result | null, form: FormData): Promise<Result> {
  const problem = await signIn(String(form.get("password") ?? ""));
  if (!problem) revalidatePath("/admin");
  return { ok: !problem, message: problem ?? "" };
}
export async function logout() {
  await signOut();
  revalidatePath("/admin");
}

export async function saveEvent(form: FormData) {
  return guarded(async () => {
    const details = eventFrom(form);
    const id = text(form, "id", "รหัส");
    const { events, auto } = await readContent();
    const old = id
      ? [...events, ...auto, ...fixed].find((e) => String(e.id) === id)
      : undefined;
    if (id && !old) throw new InputError("ไม่พบงานนี้แล้ว ลองโหลดหน้าใหม่");
    const image = await uploaded(form, saveImage);
    if (!image && !old) throw new InputError("กรุณาเลือกโปสเตอร์");
    const event: Station = {
      ...details,
      id: old?.id ?? "add-" + randomUUID().slice(0, 8),
      image: image?.src ?? old?.image,
    };
    await changeContent((now) => ({
      ...now,
      events: [event, ...now.events.filter((e) => e.id !== event.id)],
    }));
    if (image) await dropUnused(old?.image);
    return old ? "แก้ไขแล้ว" : "เพิ่มงานแล้ว";
  });
}
// An edited copy can share its poster with the automatic entry behind it.
async function dropUnused(src?: string) {
  const { events, auto, photos } = await readContent();
  if (
    ![...events, ...auto].some((e) => e.image === src) &&
    !photos.some((p) => p.src === src)
  )
    await removeUpload(src);
}
export async function deleteEvent(id: string) {
  return guarded(async () => {
    const old = (await readContent()).events.find((e) => String(e.id) === id);
    const gone = id.startsWith("add-");
    await changeContent((now) => ({
      ...now,
      events: now.events.filter((e) => String(e.id) !== id),
      planners: now.planners.filter((p) => !gone || p.event !== id),
    }));
    await dropUnused(old?.image);
    return gone ? "ลบงานแล้ว" : "คืนข้อมูลเดิมแล้ว";
  });
}
export async function setHidden(id: string, hide: boolean) {
  return guarded(async () => {
    const { events, auto, photos, letters } = await readContent();
    const known =
      [...events, ...auto, ...fixed].some((e) => String(e.id) === id) ||
      [...photos, ...fixedPhotos].some((p) => p.src === id) ||
      letters.some((l) => letterKey(l.id) === id);
    if (hide && !known) throw new InputError("ไม่พบรายการนี้แล้ว");
    await changeContent((now) => ({
      ...now,
      hidden: [...now.hidden.filter((x) => x !== id), ...(hide ? [id] : [])],
    }));
    return hide ? "ซ่อนแล้ว" : "แสดงบนเว็บแล้ว";
  });
}
export async function saveLetter(form: FormData) {
  return guarded(async () => {
    const id = Number(text(form, "id", "รหัส"));
    const kind = text(form, "kind", "หมวด") as Letter["kind"];
    if (!Object.hasOwn(letterKinds, kind)) throw new InputError("กรุณาเลือกหมวด");
    const details = {
      kind,
      title: required(form, "title", "ชื่อเรื่อง", 80),
      posted: required(form, "posted", "วันที่โพสต์", 40),
      // A form sends its line breaks as \r\n.
      text: text(form, "text", "ข้อความ", 20000).replace(/\r\n/g, "\n"),
    };
    if (!(await readContent()).letters.some((l) => l.id === id))
      throw new InputError("ไม่พบโพสต์นี้แล้ว ลองโหลดหน้าใหม่");
    await changeContent((now) => ({
      ...now,
      letters: now.letters.map((l) => (l.id === id ? { ...l, ...details } : l)),
    }));
    return "แก้ไขแล้ว";
  });
}
export async function savePlanner(input: string) {
  return guarded(async () => {
    const planner = plannerFrom(input);
    const { events, auto } = await readContent();
    const known = [...events, ...auto, ...fixed].map((e) => String(e.id));
    await changeContent((now) => {
      const others = now.planners.filter((p) => p.event !== planner.event);
      // One that is saved already may outlive the id of its event, see plannerFor.
      const saved = others.length < now.planners.length;
      if (!saved && !known.includes(planner.event))
        throw new InputError("ไม่พบงานนี้แล้ว ลองโหลดหน้าใหม่");
      return { ...now, planners: [planner, ...others] };
    });
    return "บันทึกขึ้นเว็บแล้ว";
  });
}
export async function deletePlanner(event: string) {
  return guarded(async () => {
    await changeContent((now) => ({
      ...now,
      planners: now.planners.filter((p) => p.event !== event),
    }));
    return "ลบ Planner ของงานนี้แล้ว";
  });
}
export async function fetchEvents() {
  return guarded(async () => {
    updateTag(feedTag);
    const { extra } = await syncFeed();
    if (!extra) throw new InputError("ดึงข้อมูลไม่ได้ตอนนี้ ลองใหม่อีกครั้ง");
    return "ตรวจแล้ว มีงานอัตโนมัติ " + extra.length + " งาน";
  });
}

function photoDetails(form: FormData) {
  const source = link(form, "source", "ลิงก์โพสต์");
  if (!source) throw new InputError("กรุณาใส่ลิงก์โพสต์");
  const name = required(form, "name", "ชื่อภาพ", 80);
  const taken = day(form, "date", "วันที่ถ่าย");
  return {
    name,
    alt: text(form, "alt", "คำบรรยาย", 240) || name,
    credit: required(form, "credit", "ชื่อเพจ", 80),
    source,
    date: taken,
    category: text(form, "category", "หมวด", 40) || undefined,
    cover: form.get("cover") ? { focus: "50% 20%" } : undefined,
  };
}
// The cover is wide, and an upright photo would lose the face.
function checkCover(photo: Omit<Photo, "src">) {
  if (photo.cover && photo.width < photo.height * 1.3)
    throw new InputError("ภาพขึ้นปกต้องเป็นแนวนอน (กว้างกว่าสูงอย่างน้อย 1.3 เท่า)");
}
export async function addPhoto(form: FormData) {
  return guarded(async () => {
    const details = photoDetails(form);
    const image = await uploaded(form, saveImage);
    if (!image) throw new InputError("กรุณาเลือกภาพ");
    try {
      checkCover({ ...image, ...details });
    } catch (error) {
      await removeUpload(image.src);
      throw error;
    }
    await changeContent((now) => ({
      ...now,
      photos: [{ ...image, ...details }, ...now.photos],
    }));
    return "เพิ่มภาพแล้ว";
  });
}
export async function editPhoto(form: FormData) {
  return guarded(async () => {
    const src = text(form, "src", "ภาพ");
    const details = photoDetails(form);
    const old = (await readContent()).photos.find((p) => p.src === src);
    if (!old) throw new InputError("ไม่พบภาพนี้แล้ว ลองโหลดหน้าใหม่");
    checkCover({ ...old, ...details });
    await changeContent((now) => ({
      ...now,
      photos: now.photos.map((p) => (p.src === src ? { ...p, ...details } : p)),
    }));
    return "แก้ไขแล้ว";
  });
}
export async function deletePhoto(src: string) {
  return guarded(async () => {
    await changeContent((now) => ({
      ...now,
      photos: now.photos.filter((p) => p.src !== src),
      hidden: now.hidden.filter((x) => x !== src),
    }));
    await dropUnused(src);
    return "ลบภาพแล้ว";
  });
}

function storyDay(value: string) {
  const form = new FormData();
  form.set("date", value);
  const date = day(form, "date", "วันที่ลงสตอรี่");
  if (!date) throw new InputError("กรุณาใส่วันที่ลงสตอรี่");
  if (date > thaiDay(Date.now())) throw new InputError("วันที่ลงสตอรี่ยังมาไม่ถึง");
  return date;
}
// A clip is in the store already when this is called. See clip/route.ts.
export async function addStory(form: FormData) {
  return guarded(async () => {
    const date = storyDay(String(form.get("date") ?? ""));
    const clip = text(form, "clip", "คลิป", 50);
    const seconds = Number(form.get("seconds"));
    const clipSize = clip && clipName.test(clip) ? await sizeOfClip(clip) : 0;
    if (clip && !clipSize) throw new InputError("ส่งคลิปไม่สำเร็จ ลองใหม่อีกครั้ง");
    const picture = await uploaded(form, saveStory);
    if (!picture) throw new InputError("กรุณาเลือกรูปหรือคลิป");
    const story: Story = {
      ...picture,
      id: randomUUID().slice(0, 8),
      date,
      size: picture.size + clipSize,
      ...(clip && {
        clip: "/uploads/" + clip,
        seconds: seconds > 0 ? Math.round(seconds * 10) / 10 : undefined,
      }),
    };
    await changeStories((now) => [...now, story]);
    return "เก็บสตอรี่แล้ว";
  });
}
export async function moveStory(id: string, to: string) {
  return guarded(async () => {
    const date = storyDay(to);
    await changeStories((now) =>
      now.map((s) => (s.id === id ? { ...s, date } : s)),
    );
    return "แก้วันที่แล้ว";
  });
}
export async function deleteStory(id: string) {
  return guarded(async () => {
    let gone: Story | undefined;
    await changeStories((now) => {
      gone = now.find((s) => s.id === id);
      return now.filter((s) => s.id !== id);
    });
    await Promise.all(
      [gone?.image, gone?.thumb, gone?.clip].map((src) => removeUpload(src)),
    );
    return "ลบสตอรี่แล้ว";
  });
}
