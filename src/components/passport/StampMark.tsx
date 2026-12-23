"use client";
import { useEffect, useRef } from "react";
import type { Station } from "@/content/events";
import { drawStamp, loadFonts } from "./draw";

export function StampMark({
  event,
  size = 132,
}: {
  event: Station;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let gone = false;
    void loadFonts().then(() => {
      const canvas = ref.current;
      if (gone || !canvas) return;
      const px = size * 2;
      canvas.width = canvas.height = px;
      drawStamp(canvas.getContext("2d")!, event, px / 2, px / 2, px * 0.92);
    });
    return () => {
      gone = true;
    };
  }, [event, size]);
  return <canvas ref={ref} className="stampMark" aria-hidden />;
}
