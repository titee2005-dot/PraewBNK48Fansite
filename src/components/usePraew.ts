"use client";
import { useSyncExternalStore } from "react";
import type { Station } from "@/content/events";
type Feed = { stats: number[]; extra: Station[] };
const fallback: Feed = { stats: [13151, 1878, 5249830, 26570], extra: [] };
let feed = fallback;
const subscribers = new Set<() => void>();
let timer: number;
let last = 0;
async function update() {
  if (document.hidden || Date.now() - last < 1800000) return;
  last = Date.now();
  try {
    const response = await fetch("/api/praew");
    if (!response.ok) throw Error();
    const { stats, extra } = await response.json();
    feed = { stats: stats ?? feed.stats, extra: extra ?? feed.extra };
    subscribers.forEach((fn) => fn());
  } catch {
    last = 0;
  }
}
function subscribe(listener: () => void) {
  subscribers.add(listener);
  if (subscribers.size === 1) {
    void update();
    timer = window.setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
  }
  return () => {
    subscribers.delete(listener);
    if (!subscribers.size) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    }
  };
}
export function usePraew() {
  return useSyncExternalStore(
    subscribe,
    () => feed,
    () => fallback,
  );
}
