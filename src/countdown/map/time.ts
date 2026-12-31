// Midnight in Bangkok, the first moment of 2027.
export const newYear = Date.UTC(2026, 11, 31, 17);
const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
export type Phase = "count" | "ten" | "party" | "after" | "day" | "night";

export function phaseAt(now: number): Phase {
  const left = newYear - now;
  if (left > 10 * second) return "count";
  if (left > 0) return "ten";
  if (left > -75 * second) return "party";
  const bangkok = new Date(now + 7 * hour).getUTCHours();
  if (bangkok >= 6 && bangkok < 18) return "day";
  // The fireworks go on until the first morning.
  return left > -12 * hour ? "after" : "night";
}
export const firstDay = (now: number) =>
  now >= newYear && now < newYear + 24 * hour;

// How the town feels: who celebrates, how often fireworks go up, how far the camera looks up.
export function moodAt(now: number) {
  const phase = phaseAt(now);
  const since = now - newYear;
  return {
    gaze: phase === "ten",
    party: since >= 0 && since < 5 * minute,
    y27: since >= 0,
    tilt: phase === "ten" || phase === "party" ? 70 : 0,
    fire:
      phase === "party"
        ? 1
        : phase !== "after"
          ? 0
          : since < 10 * minute
            ? 0.55
            : since < hour
              ? 0.22
              : 0.09,
  };
}
export const secondsLeft = (now: number) =>
  Math.max(0, Math.ceil((newYear - now) / second));
export function digits(now: number) {
  const left = secondsLeft(now);
  const two = (n: number) => String(n).padStart(2, "0");
  return [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
    .map(two)
    .join(":");
}
