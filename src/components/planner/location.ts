"use client";
import { useEffect, useSyncExternalStore } from "react";

type Selection = { event?: string; view?: string; day?: string; of?: string };
const key = "praew-planner-view";
const listeners = new Set<() => void>();
let current: Selection | undefined;

function read(): Selection {
  if (!current) {
    try {
      const value = JSON.parse(sessionStorage.getItem(key) || "null");
      if (value && typeof value === "object") current = value;
    } catch {
      // Private browsing may block storage.
    }
  }
  return (current ??= {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function selectPlanner(selection: Selection) {
  current = selection;
  try {
    sessionStorage.setItem(key, JSON.stringify(selection));
  } catch {
    // The selection still works in memory.
  }
  listeners.forEach((listener) => listener());
}

const empty: Selection = {};
export function usePlannerSelection() {
  const selection = useSyncExternalStore(subscribe, read, () => empty);
  useEffect(() => {
    // Keep old bookmarks working without putting new selections in the URL.
    if (location.pathname !== "/planner" || !location.search) return;
    const query = new URLSearchParams(location.search);
    selectPlanner({
      event: query.get("event") ?? undefined,
      view: query.get("view") ?? undefined,
      day: query.get("day") ?? undefined,
      of: query.get("of") ?? undefined,
    });
    window.history.replaceState(null, "", "/planner");
  }, []);
  return selection;
}
