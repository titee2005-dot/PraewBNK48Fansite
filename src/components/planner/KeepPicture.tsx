"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import type { Station } from "@/content/events";
import {
  daysOf,
  eventDays,
  ticketsOf,
  timesOf,
  type Picks,
  type Slot,
} from "@/lib/planner";
import { save } from "../passport/draw";
import { dayName, daysName } from "./days";
import { faceOf } from "./Face";
import { drawPlan } from "./picture";

// Rounds as a picture to keep on a phone. With `picks` it is somebody's plan.
export function KeepPicture({
  title,
  event,
  slots,
  picks,
  total,
}: {
  title: string;
  event: Station;
  slots: Slot[];
  picks?: Picks;
  total: string;
}) {
  const [state, setState] = useState<"busy" | "failed">();
  async function keep() {
    setState("busy");
    try {
      const blob = await drawPlan({
        title,
        event: event.title,
        place: daysName(eventDays(event)) + " · " + event.venue,
        days: daysOf(slots).map((day) => ({
          name: dayName(day),
          rows: slots
            .filter((s) => s.day === day)
            .map((s) => ({
              start: s.start,
              end: s.end,
              name: picks ? s.member : s.group.activity,
              face: picks && faceOf(s.member),
              note: [
                picks && s.group.activity,
                picks
                  ? ticketsOf(s.group, picks[s.key]) > 0 &&
                    ticketsOf(s.group, picks[s.key]) + " ใบ"
                  : s.group.options[0] &&
                    s.group.options[0].tickets + " ใบต่อรอบ",
                s.closes && "ปิดรอบ " + s.closes,
              ]
                .filter(Boolean)
                .join(" · "),
              times: picks ? timesOf(picks[s.key]) : 0,
            })),
        })),
        total,
      });
      const file = new File([blob], `planner-${event.date}.png`, {
        type: "image/png",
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
    <button className="planKeep" disabled={state === "busy"} onClick={keep}>
      <Download size={18} aria-hidden />
      {state === "failed" ? "ไม่สำเร็จ ลองอีกครั้ง" : "บันทึกเป็นภาพ"}
    </button>
  );
}
