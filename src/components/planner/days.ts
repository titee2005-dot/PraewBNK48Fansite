const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options });
const parts = [
  format({ weekday: "short" }),
  format({ day: "numeric" }),
  format({ month: "short" }),
];
// A date as the timetables at the event write it: FRI 8 JAN.
export const dayName = (day: string) =>
  parts
    .map((part) => part.format(new Date(day)))
    .join(" ")
    .toUpperCase();
// The colours that the days of the week have in Thailand, dark enough for white letters.
const dayTones: Record<string, string> = {
  MON: "#946a00",
  TUE: "#c63d6b",
  WED: "#2a7c52",
  THU: "#b8500f",
  FRI: "#1a74b8",
  SAT: "#7a4491",
  SUN: "#c8324a",
};
// By the name that dayName gives.
export const dayTone = (name: string) => dayTones[name.slice(0, 3)];
// The days of an event, which may leave some out in between.
export function daysName(days: string[]) {
  const [first, last] = [days[0], days[days.length - 1]];
  const length = (Date.parse(last) - Date.parse(first)) / 86400000 + 1;
  if (days.length === 1 || days.length !== length)
    return days.map(dayName).join(", ");
  const from = dayName(first);
  // The month is said once.
  const same = first.slice(0, 7) === last.slice(0, 7);
  return (same ? from.slice(0, -4) : from) + " – " + dayName(last);
}
// When a round is on: 13:00 – 14:00.
export const hours = ({ start, end }: { start: string; end?: string }) =>
  end ? start + " – " + end : start;
export const money = new Intl.NumberFormat("th-TH");
const clock = new Intl.DateTimeFormat("en-GB", {
  timeStyle: "medium",
  timeZone: "Asia/Bangkok",
});
export const moment = (at: number) =>
  dayName(thaiDay(at)) + " " + clock.format(at);
// The date in Thailand, written as in a timetable.
export const thaiDay = (at: number) =>
  new Date(at + 7 * 3600000).toISOString().slice(0, 10);

// How long from one moment to another. From a day on, the days are counted as on a calendar.
export function until(from: number, to: number) {
  const minutes = Math.max(1, Math.ceil((to - from) / 60000));
  if (minutes < 60) return minutes + " นาที";
  const hours = Math.floor(minutes / 60);
  if (hours < 24)
    return hours + " ชม." + (minutes % 60 ? ` ${minutes % 60} นาที` : "");
  const days = Date.parse(thaiDay(to)) - Date.parse(thaiDay(from));
  return days / 86400000 + " วัน";
}
