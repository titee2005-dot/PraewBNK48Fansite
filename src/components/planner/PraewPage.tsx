"use client";
import { slotsOf } from "@/lib/planner";
import { PlanShell } from "./PlanShell";
import { PraewRounds } from "./PraewRounds";
import { useNow } from "./useNow";

// Praew's rounds at an event and nothing else.
export function PraewPage() {
  const [now] = useNow();
  return (
    <PlanShell>
      {(event, planner) => (
        <PraewRounds
          planner={planner}
          event={event}
          slots={slotsOf(planner)}
          now={now}
        />
      )}
    </PlanShell>
  );
}
