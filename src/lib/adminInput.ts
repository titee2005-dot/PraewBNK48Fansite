import type { Station } from "@/content/events";
import type { Planner, PlanRound } from "./planner";

// Checks for the admin forms. Each throws the message shown to the admin.
export class InputError extends Error {}
export function text(form: FormData, name: string, label: string, max = 160) {
  const value = String(form.get(name) ?? "").trim();
  if (value.length > max)
    throw new InputError(label + "ยาวเกิน " + max + " ตัวอักษร");
  return value;
}
export function required(
  form: FormData,
  name: string,
  label: string,
  max?: number,
) {
  const value = text(form, name, label, max);
  if (!value) throw new InputError("กรุณาใส่" + label);
  return value;
}
// Only https, so a pasted javascript: link never reaches a visitor.
export function link(form: FormData, name: string, label: string) {
  const value = text(form, name, label, 1000);
  if (!value) return undefined;
  let url: URL | null = null;
  try {
    url = new URL(value);
  } catch {}
  if (url?.protocol !== "https:")
    throw new InputError(label + "ต้องขึ้นต้นด้วย https://");
  return url.href;
}
export function day(form: FormData, name: string, label: string) {
  const value = text(form, name, label, 10);
  if (!value) return undefined;
  const time = Date.parse(value + "T00:00:00Z");
  if (
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== value
  )
    throw new InputError(label + "ไม่ถูกต้อง");
  return value;
}
function clock(form: FormData, name: string, label: string) {
  const value = text(form, name, label, 5);
  if (value && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    throw new InputError(label + "ไม่ถูกต้อง");
  return value || undefined;
}
export function eventFrom(form: FormData): Omit<Station, "id" | "image"> {
  const title = required(form, "title", "ชื่องาน");
  const date = day(form, "date", "วันที่เริ่ม");
  if (!date) throw new InputError("กรุณาใส่วันที่เริ่ม");
  const last = day(form, "endDate", "วันสุดท้าย");
  if (last && last < date) throw new InputError("วันสุดท้ายต้องไม่ก่อนวันที่เริ่ม");
  const start = clock(form, "startTime", "เวลาเริ่ม");
  const endTime = clock(form, "endTime", "เวลาจบ");
  if (start && endTime && endTime <= start)
    throw new InputError("เวลาจบต้องอยู่หลังเวลาเริ่ม");
  const hours = start
    ? endTime
      ? start + " – " + endTime + " น."
      : "เริ่ม " + start + " น."
    : endTime && "ถึง " + endTime + " น.";
  return {
    title,
    date,
    endDate: last === date ? undefined : last,
    endTime,
    hours: hours || undefined,
    venue: required(form, "venue", "สถานที่"),
    category: required(form, "category", "หมวด", 40),
    source: link(form, "source", "ลิงก์ประกาศ"),
  };
}

// Checks a planner from the admin page.
export function plannerFrom(input: string): Planner {
  let data: Partial<Planner>;
  try {
    data = JSON.parse(input) ?? {};
  } catch {
    data = {};
  }
  const broken = new InputError("ข้อมูลไม่ครบ ลองโหลดหน้าใหม่");
  if (typeof data.event !== "string" || !Array.isArray(data.groups))
    throw broken;
  if (data.groups.length > 40) throw new InputError("มีกิจกรรมมากเกินไป");
  const short = name(data.name, 40);
  return {
    event: data.event,
    ...(short && { name: short }),
    ...(typeof data.source === "string" &&
      /^https:\/\/\S+$/.test(data.source) && { source: data.source }),
    ...(typeof data.color === "string" &&
      /^#[0-9a-f]{6}$/i.test(data.color) && { color: data.color }),
    price: whole(data.price, "ราคาบัตร", 100000),
    closes: whole(data.closes, "เวลาปิดรับแถว", 120),
    ...(data.noPicture === true && { noPicture: true }),
    groups: data.groups.map((group) => {
      const { id, options, rounds, queue, tone } = group;
      const activity = name(group.activity);
      const note = name(group.note, 160);
      const short = name(group.short, 20);
      const sale = group.sells,
        sold = name(sale?.name, 40),
        like = name(sale?.like, 40);
      const cost = sold
        ? whole(sale?.price, "ราคา " + sold, 100000)
        : undefined;
      if (!activity) throw new InputError("กรุณาใส่ชื่อกิจกรรมให้ครบ");
      if (
        !/^[\w-]{1,40}$/.test(id) ||
        !Array.isArray(rounds) ||
        !Array.isArray(options)
      )
        throw broken;
      if (rounds.length > 200 || options.length > 6)
        throw new InputError(activity + ": มีรอบหรือแบบบัตรมากเกินไป");
      // Two rows of the same time are one round, unless each has a lane of its own.
      const byTime = new Map<string, PlanRound>();
      for (const { day, start, end, members, ...r } of rounds) {
        if (!/^\d{4}-\d\d-\d\d$/.test(day))
          throw new InputError(activity + ": กรุณาเลือกวันให้ครบทุกรอบ");
        if (!isTime(start))
          throw new InputError(activity + ": กรุณาใส่เวลาเริ่มให้ครบทุกรอบ");
        if (end && (!isTime(end) || end <= start))
          throw new InputError(activity + ": เวลาจบต้องอยู่หลังเวลาเริ่ม");
        if (!Array.isArray(members) || members.length > 80) throw broken;
        const lane = whole(r.lane, "เลน", 99);
        const time = day + start + (lane ?? "");
        const same = byTime.get(time);
        byTime.set(time, {
          day,
          start,
          end: same?.end ?? (end || undefined),
          ...(lane && { lane }),
          members: [
            ...new Set([
              ...(same?.members ?? []),
              ...members.map((m) => name(m, 30)).filter(Boolean),
            ]),
          ],
        });
      }
      return {
        id,
        activity,
        ...(short && { short }),
        options: options.flatMap((o) => {
          const tickets = whole(o?.tickets, "จำนวนบัตร", 99);
          return tickets
            ? [{ name: name(o.name, 40) || undefined, tickets }]
            : [];
        }),
        ...(sold && {
          sells: {
            name: sold,
            unit: name(sale?.unit, 20) || "แก้ว",
            ...(cost && { price: cost }),
            ...(like && { like }),
          },
        }),
        ...(note && { note }),
        ...(typeof queue === "boolean" && { queue }),
        ...(typeof tone === "number" &&
          /^[0-7]$/.test(String(tone)) && { tone }),
        rounds: [...byTime.values()]
          .filter((r) => r.members.length)
          .sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start)),
      };
    }),
  };
}
const isTime = (value: unknown) =>
  typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const name = (value: unknown, most = 60) =>
  typeof value === "string" ? value.trim().slice(0, most) : "";
function whole(value: unknown, label: string, max: number) {
  if (value === undefined || value === null || value === "") return undefined;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > max)
    throw new InputError(label + "ต้องเป็นจำนวนเต็ม 0–" + max);
  return number || undefined;
}
