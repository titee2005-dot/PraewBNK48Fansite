"use client";
import { useSyncExternalStore } from "react";
import type { Picks } from "@/lib/planner";

// What a fan chose. It stays in this browser and is the same in every tab.
function keep<T>(key: string, blank: T, clean: (saved: unknown) => T) {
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

// The members a fan looks out for, at every event.
const watched = keep<string[]>("praew-watched", [], (saved) =>
  Array.isArray(saved) ? saved.filter((name) => typeof name === "string") : [],
);
export const useWatched = () =>
  useSyncExternalStore(watched.subscribe, watched.get, watched.first);
export const setWatched = watched.set;
export function watch(name: string) {
  const others = watched.get().filter((other) => other !== name);
  watched.set(
    others.length < watched.get().length ? others : [...others, name],
  );
}
