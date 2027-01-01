import { events } from "@/content/events";
import { letters } from "@/content/letters";
import { planners } from "@/content/planners";
import { photos } from "@/content/site";
import {
  letterKey,
  mergeEvents,
  mergeLetters,
  mergePlanners,
} from "@/lib/content";
import { adminReady, isAdmin, minimumPassword } from "@/lib/session";
import { storageReady } from "@/lib/storage";
import { byDay } from "@/lib/stories";
import { readContent, readStories } from "@/lib/store";
import { AdminPanel, LoginForm } from "./AdminPanel";
import "../subpages.css";
import "./admin.css";

export const metadata = {
  title: "จัดการเว็บ",
  robots: { index: false, follow: false },
};
export default async function Admin() {
  // Reading the cookie first keeps this page out of the static build.
  const signedIn = await isAdmin();
  if (!signedIn)
    return (
      <div className="inner admin">
        <section className="adminCard adminDoor">
          <h1>จัดการเว็บ</h1>
          {adminReady() ? (
            <LoginForm />
          ) : (
            <p>
              ยังไม่ได้ตั้งรหัสผ่าน เพิ่มบรรทัด <code>ADMIN_PASSWORD=รหัสของคุณ</code>{" "}
              (อย่างน้อย {minimumPassword} ตัวอักษร) ใน Environment Variables ของ
              Vercel หรือไฟล์ <code>.env.local</code> แล้ว Redeploy
              หรือเปิดเซิร์ฟเวอร์ใหม่
            </p>
          )}
        </section>
      </div>
    );
  if (!storageReady)
    return (
      <div className="inner admin">
        <section className="adminCard adminDoor">
          <h1>ยังไม่มีที่เก็บข้อมูล</h1>
          <p>
            ใน Vercel เปิดโปรเจกต์นี้ ไปที่ Storage สร้าง Blob แบบ Private
            แล้วเชื่อมกับโปรเจกต์ จากนั้น Redeploy
          </p>
        </section>
      </div>
    );
  const [content, stories] = await Promise.all([readContent(), readStories()]);
  const added = new Set(content.events.map((e) => String(e.id)));
  const automatic = new Set(content.auto.map((e) => String(e.id)));
  const rows = mergeEvents([], content.events, content.auto, events)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((event) => {
      const id = String(event.id);
      return {
        event,
        origin: id.startsWith("add-")
          ? ("added" as const)
          : automatic.has(id)
            ? ("auto" as const)
            : ("built" as const),
        edited: added.has(id),
        hidden: content.hidden.includes(id),
      };
    });
  return (
    <div className="inner admin">
      <AdminPanel
        rows={rows}
        photos={[
          ...content.photos.map((photo) => ({ photo, added: true })),
          ...photos.map((photo) => ({ photo, added: false })),
        ].map((row) => ({
          ...row,
          hidden: content.hidden.includes(row.photo.src),
        }))}
        planners={mergePlanners(planners, content.planners)}
        letters={mergeLetters([], content.letters, [])
          .filter(({ id }) => !letters.some((l) => l.id === id))
          .map((letter) => ({
            letter,
            hidden: content.hidden.includes(letterKey(letter.id)),
          }))}
        stories={byDay(stories).flatMap((day) => day.stories)}
      />
    </div>
  );
}
