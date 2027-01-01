"use client";
import { useEffect, useState } from "react";
import type { Planner } from "@/lib/planner";
import { thaiDay } from "./days";

const pause = 120000;

// The rounds as they are now: a page that stays open gets what the admin page changes. It asks
// every other minute on the days of an event, and otherwise when somebody comes back to it.
export function useFresh(planners: Planner[]) {
  const [fresh, setFresh] = useState<Planner[]>();
  useEffect(() => {
    let last = Date.now();
    let gone = false;
    const shown = fresh ?? planners;
    const today = () =>
      shown.some((p) =>
        p.groups.some((g) =>
          g.rounds.some((r) => r.day === thaiDay(Date.now())),
        ),
      );
    async function ask() {
      if (document.hidden || Date.now() - last < pause / 2) return;
      last = Date.now();
      try {
        const answer = await fetch("/api/planners", { cache: "no-cache" });
        if (!answer.ok) return;
        const next: Planner[] = await answer.json();
        if (!gone && JSON.stringify(next) !== JSON.stringify(shown))
          setFresh(next);
      } catch {
        // No signal in the hall. What is on the page stays until the next time.
      }
    }
    const timer = setInterval(() => today() && ask(), pause);
    document.addEventListener("visibilitychange", ask);
    return () => {
      gone = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ask);
    };
  }, [fresh, planners]);
  return fresh ?? planners;
}
