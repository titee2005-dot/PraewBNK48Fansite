"use client";
import { useEffect, useRef } from "react";
import type { Station } from "@/content/events";
import { loadFonts } from "./draw";
import { drawMark, drawSticker, picture, stickerSource } from "./sticker";

export function StickerMark({
  event,
  own,
  brief = false,
  bare = false,
  mark = false,
  className = "",
}: {
  event: Station;
  own?: string;
  // The date without the name, for a small one.
  brief?: boolean;
  // The drawing alone.
  bare?: boolean;
  // A white postmark, for on top of a photo.
  mark?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const src = stickerSource(event, own);
  useEffect(() => {
    let gone = false;
    void Promise.all([picture(src), loadFonts()]).then(([image]) => {
      const canvas = ref.current;
      if (gone || !canvas) return;
      canvas.width = canvas.height = 420;
      const ctx = canvas.getContext("2d")!;
      if (mark) drawMark(ctx, event, 420);
      else drawSticker(ctx, event, image, 210, 206, 398, 0, brief, bare);
      canvas.dataset.ready = "true";
    });
    return () => {
      gone = true;
    };
  }, [event, src, brief, bare, mark]);
  return (
    <canvas
      ref={ref}
      width="420"
      height="420"
      className={"stickerMark " + className}
      aria-hidden
    />
  );
}
