import type { Station } from "@/content/events";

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
