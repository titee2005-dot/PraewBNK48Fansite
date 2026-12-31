// Keeps one visitor, or a script, from filling the map. Phones on the same network share an
// address, so the limit for one address is generous.
const window = 10 * 60_000;
const perAddress = 20;
const everybody = 300;
let started = 0;
let total = 0;
const counts = new Map<string, number>();
export function tooMany(address: string) {
  const now = Date.now();
  if (now - started > window) {
    started = now;
    total = 0;
    counts.clear();
  }
  const count = (counts.get(address) ?? 0) + 1;
  counts.set(address, count);
  return count > perAddress || ++total > everybody;
}
