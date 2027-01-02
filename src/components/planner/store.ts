"use client";
import { useSyncExternalStore } from "react";
import type { Picks } from "@/lib/planner";

// What a fan chose. It stays in this browser and is the same in every tab.
export function keep<T>(key: string, blank: T, clean: (saved: unknown) => T) {
  let value = blank;
  let started = false;
  const listeners = new Set<() => void>();
  function tell(next: T) {
    value = next;
    listeners.forEach((fn) => fn());
  }
  function read() {
    try {
      return clean(JSON.parse(localStorage.getItem(key) || "null"));
    } catch {
      return blank;
    }
  }
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!started) {
        started = true;
        queueMicrotask(() => tell(read()));
        window.addEventListener("storage", (e) => {
          if (e.key === key) tell(read());
        });
      }
      return () => {
        listeners.delete(listener);
      };
    },
    get: () => value,
    first: () => blank,
    set(next: T) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // A private window without storage. It lasts until the page closes.
      }
      tell(next);
    },
  };
}

// The rounds a fan picked, by event.
type Plans = Record<string, Picks>;
const plans = keep<Plans>("praew-rounds", {}, (saved) =>
  Object.fromEntries(
    Object.entries(saved ?? {}).map(([event, picks]) => [
      event,
      Object.fromEntries(
        Object.entries((picks ?? {}) as Picks).filter(
          ([, times]) =>
            Array.isArray(times) &&
            times.length > 0 &&
            times.every((n) => Number.isInteger(n) && n >= 0 && n <= 99),
        ),
      ),
    ]),
  ),
);
export const usePlans = () =>
  useSyncExternalStore(plans.subscribe, plans.get, plans.first);
export function setPicks(event: string, picks: Picks) {
  const next = { ...plans.get(), [event]: picks };
  if (!Object.keys(picks).length) delete next[event];
  plans.set(next);
}

// Whether rounds that are over are left out.
const past = keep("praew-hide-past", true, (saved) => saved !== false);
export const useHidesPast = () =>
  useSyncExternalStore(past.subscribe, past.get, past.first);
export const setHidesPast = past.set;

// The members a fan looks out for, at every event. The place in the list is the colour of a member,
// so one who leaves it leaves a gap for the next one and nobody else changes colour.
const watched = keep<string[]>("praew-watched", [], (saved) =>
  Array.isArray(saved) ? saved.filter((name) => typeof name === "string") : [],
);
export const useWatched = () =>
  useSyncExternalStore(watched.subscribe, watched.get, watched.first);
export const setWatched = watched.set;
export function watch(name: string) {
  const list = [...watched.get()];
  const at = list.indexOf(name);
  const free = list.indexOf("");
  if (at >= 0) list[at] = "";
  else list[free < 0 ? list.length : free] = name;
  watched.set(list);
}
