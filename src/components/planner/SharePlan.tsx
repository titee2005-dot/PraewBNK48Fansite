"use client";
import { useCallback, useState } from "react";
import { Share2 } from "lucide-react";
import type { Station } from "@/content/events";
import type { Picks, Planner, Slot } from "@/lib/planner";
import type { PlanPicture } from "./picture";
import { drawPoster, looks, type LookName } from "./posters";
import { ShareDialog } from "./ShareDialog";
import { toPicture } from "./toPicture";

const choices = Object.entries(looks).map(
  ([id, [name]]) => [id, name] as [LookName, string],
);

// A plan as a picture to share.
export function SharePlan(source: {
  title: [string, string];
  planner: Planner;
  event: Station;
  slots: Slot[];
  picks: Picks;
  total: string;
}) {
  const [plan, setPlan] = useState<PlanPicture>();
  const draw = useCallback((look: LookName) => drawPoster(look, plan!), [plan]);
  return (
    <>
      <button
        className="planKeep"
        aria-haspopup="dialog"
        onClick={(e) =>
          setPlan(toPicture(source, e.currentTarget.closest(".planPage")!))
        }
      >
        <Share2 size={18} aria-hidden /> แชร์
      </button>
      {plan && (
        <ShareDialog
          title="แชร์แผนของฉัน"
          looks={choices}
          draw={draw}
          file={"my-plan-" + source.event.date}
          close={() => setPlan(undefined)}
        />
      )}
    </>
  );
}
