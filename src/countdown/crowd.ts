// Keeps one visitor, or a script, from filling the map. Phones on the same network share an
// address, so the limit for one address is generous.
const window = 10 * 60_000;
const perAddress = 20;
const everybody = 300;
let started = 0;
let total = 0;
const counts = new Map<string, number>();
export function tooMany(address: string, most = perAddress) {
  const now = Date.now();
  if (now - started > window) {
    started = now;
    total = 0;
    counts.clear();
  }
  const count = (counts.get(address) ?? 0) + 1;
  counts.set(address, count);
  return count > most || ++total > everybody;
}

// Only a page of this site may send something, and nothing large. Null when a request is fine. What
// is sent to one `place` does not count at another.
export function turnAway(request: Request, place: string, most?: number) {
  const answer = (problem: string, status: number) =>
    Response.json({ problem }, { status });
  const from = request.headers.get("origin");
  if (from && from.replace(/^https?:\/\//, "") !== request.headers.get("host"))
    return answer("ส่งจากหน้านี้ไม่ได้", 403);
  if (Number(request.headers.get("content-length")) > 10_000)
    return answer("ข้อความยาวเกินไป", 413);
  const visitor =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  return tooMany(place + " " + visitor, most)
    ? answer("ตอนนี้คนส่งเยอะมาก รอสักครู่แล้วกดส่งอีกครั้ง", 429)
    : null;
}
