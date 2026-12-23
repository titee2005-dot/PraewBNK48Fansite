"use client";
import { useSyncExternalStore } from "react";
import type { Station } from "@/content/events";
// `updated` is the day the numbers were read. `live` turns true after the first successful read.
type Feed = {
  stats: number[];
  extra: Station[];
  updated: string;
  live: boolean;
};
const fallback: Feed = {
  stats: [13151, 1878, 5249830, 26570],
  extra: [],
  updated: "2026-12-23",
  live: false,
};
const refresh = 30 * 60000;
const retry = 5 * 60000;
let feed = fallback;
const subscribers = new Set<() => void>();
let timer: number | undefined;
let due = 0;
let loading = false;
function plan() {
  clearTimeout(timer);
  timer = window.setTimeout(update, Math.max(1000, due - Date.now()));
}
async function update() {
  // A hidden page waits for visibilitychange instead of polling.
  if (loading || document.hidden) return;
  if (Date.now() < due) return plan();
  loading = true;
  try {
    const response = await fetch("/api/praew");
    if (!response.ok) throw Error();
    const { stats, extra } = await response.json();
    feed = {
      stats: stats ?? feed.stats,
      extra: extra ?? feed.extra,
      updated: stats ? new Date().toISOString() : feed.updated,
      live: feed.live || !!stats,
    };
    due = Date.now() + (stats && extra ? refresh : retry);
    subscribers.forEach((fn) => fn());
  } catch {
    due = Date.now() + retry;
  } finally {
    loading = false;
  }
  if (subscribers.size) plan();
}
function subscribe(listener: () => void) {
  subscribers.add(listener);
  if (subscribers.size === 1) {
    void update();
    document.addEventListener("visibilitychange", update);
  }
  return () => {
    subscribers.delete(listener);
    if (!subscribers.size) {
      clearTimeout(timer);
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
