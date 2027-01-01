"use client";
import { useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Download } from "lucide-react";
import type { Station } from "@/content/events";
import {
  bandsOf,
  closesOf,
  daysOf,
  eventDays,
  placeOf,
  ticketsOf,
  timesOf,
  type Picks,
  type Planner,
  type PlanGroup,
  type Slot,
} from "@/lib/planner";
import { save } from "../passport/draw";
import { dayName, daysName } from "./days";
import { faceOf } from "./Face";
import { lookOf } from "./look";
import { drawPlan } from "./picture";

// The colour and the sign of an activity as the page shows them, for the canvas.
function signOf(planner: Planner, group: PlanGroup, page: Element) {
  const { tone, Sign } = lookOf(planner, group);
  const host = document.createElement("span");
  host.hidden = true;
  host.dataset.tone = String(tone);
  page.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(<Sign size={76} color="#fff" />));
  const look = {
    color: getComputedStyle(host).getPropertyValue("--act").trim(),
    sign: "data:image/svg+xml," + encodeURIComponent(host.innerHTML),
  };
  root.unmount();
  host.remove();
  return look;
}

// Rounds as a picture to keep on a phone. With `picks` it is somebody's plan.
export function KeepPicture({
  title,
  planner,
  event,
  slots,
  picks,
  total,
}: {
  title: [string, string];
  planner: Planner;
  event: Station;
  slots: Slot[];
  picks?: Picks;
  total: string;
}) {
  const [state, setState] = useState<"busy" | "failed">();
  async function keep(page: Element) {
    setState("busy");
    try {
      const looks = new Map(
        [...new Set(slots.map((s) => s.group))].map((group) => [
          group,
          signOf(planner, group, page),
        ]),
      );
      const blob = await drawPlan({
        title,
        event: event.title,
        when: daysName(eventDays(event)),
        place: event.venue,
        days: daysOf(slots).map((day) => ({
          name: dayName(day),
          bands: bandsOf(slots.filter((s) => s.day === day)).map((band) => ({
            start: band.start,
            end: band.end,
            closes: closesOf(band.slots),
            rows: band.slots.map((s) => ({
              name: picks ? s.member : placeOf(s),
              ...looks.get(s.group)!,
              face: picks && faceOf(s.member),
              note: [
                picks && placeOf(s),
                picks
                  ? ticketsOf(s.group, picks[s.key]) > 0 &&
                    ticketsOf(s.group, picks[s.key]) + " ใบ"
                  : s.group.options[0] &&
                    s.group.options[0].tickets + " ใบต่อรอบ",
              ]
                .filter(Boolean)
                .join(" · "),
              times: picks ? timesOf(picks[s.key]) : 0,
            })),
          })),
        })),
        total,
      });
      const file = new File([blob], `planner-${event.date}.jpg`, {
        type: blob.type,
      });
      const phone = matchMedia("(pointer: coarse)").matches;
      if (phone && navigator.canShare?.({ files: [file] }))
        await navigator.share({ files: [file] }).catch((error: Error) => {
          // Closing the share sheet is not a failure.
          if (error.name !== "AbortError") save(blob, file.name);
        });
      else save(blob, file.name);
      setState(undefined);
    } catch {
      setState("failed");
    }
  }
  return (
    <button
      className="planKeep"
      disabled={state === "busy"}
      onClick={(e) => keep(e.currentTarget.closest(".planPage")!)}
    >
      <Download size={18} aria-hidden />
      {state === "failed" ? "ไม่สำเร็จ ลองอีกครั้ง" : "บันทึกเป็นภาพ"}
    </button>
  );
}
