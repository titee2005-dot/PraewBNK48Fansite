"use client";
import { useCallback, useState } from "react";
import { Share2 } from "lucide-react";
import type { Station } from "@/content/events";
import { timesOf, type Picks, type Planner, type Slot } from "@/lib/planner";
import type { PlanPicture } from "./picture";
import { drawPoster, looks, type LookName } from "./posters";
import { ShareDialog } from "./ShareDialog";
import { toPicture } from "./toPicture";

const choices = Object.entries(looks)
  .filter(([id]) => id !== "praew")
  .map(([id, [name]]) => [id, name] as [LookName, string]);

export function SharePlan(source: {
  planner: Planner;
  event: Station;
  slots: Slot[];
  picks: Picks;
}) {
  const [plan, setPlan] = useState<PlanPicture>();
  function prepare(page: Element) {
    const { slots, picks } = source;
    const count = slots.reduce((n, s) => n + timesOf(picks[s.key]), 0);
    const total = "รวม " + count + " รอบ";
    setPlan(toPicture({ ...source, title: ["My", "Plan"], total }, page));
  }
  const draw = useCallback((look: LookName) => drawPoster(look, plan!), [plan]);
  return (
    <>
      <button
        className="planKeep"
        aria-haspopup="dialog"
        onClick={(e) => prepare(e.currentTarget.closest(".planPage")!)}
      >
        <Share2 size={18} aria-hidden /> แชร์
      </button>
      {plan && (
        <ShareDialog
          title="แชร์แผนของฉัน"
          looks={choices}
          draw={draw}
          className="sharePlan"
          file={"my-plan-" + source.event.date}
          close={() => setPlan(undefined)}
        />
      )}
    </>
  );
}
