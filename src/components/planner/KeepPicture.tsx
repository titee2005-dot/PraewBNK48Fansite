"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import type { Station } from "@/content/events";
import type { Planner, Slot } from "@/lib/planner";
import { save } from "../passport/draw";
import { asFile, drawPlan } from "./picture";
import { toPicture } from "./toPicture";

// Praew's rounds as a picture to keep on a phone.
export function KeepPicture(source: {
  title: [string, string];
  planner: Planner;
  event: Station;
  slots: Slot[];
  total: string;
}) {
  const [state, setState] = useState<"busy" | "failed">();
  async function keep(page: Element) {
    setState("busy");
    try {
      const blob = await asFile(await drawPlan(toPicture(source, page)));
      const file = new File([blob], `planner-${source.event.date}.jpg`, {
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
