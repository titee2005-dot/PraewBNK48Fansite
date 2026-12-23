"use client";
import { useRef, useState } from "react";
import { RotateCw, X } from "lucide-react";
import type { Station } from "@/content/events";
import type { Spot } from "./cards";
import { nameFrom } from "./sticker";
import { StickerMark } from "./StickerMark";

const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));
const fit = (s: Spot, height: number): Spot => ({
  x: clamp(s.x, 30, 1050),
  y: clamp(s.y, 30, height - 30),
  size: clamp(s.size, 110, 640),
  turn: ((((s.turn + 180) % 360) + 360) % 360) - 180,
});

// A stamp lying on the card. A finger moves it, and its corner sizes and turns it.
export function PlacedSticker({
  event,
  own,
  bare,
  spot,
  height,
  active,
  select,
  place,
  remove,
}: {
  event: Station;
  own?: string;
  bare: boolean;
  spot: Spot;
  height: number;
  active: boolean;
  select: () => void;
  place: (spot: Spot) => void;
  remove: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  // Only this moves while the finger is down. The card is drawn again when it lets go.
  const [live, setLive] = useState<Spot | null>(null);
  const grip = useRef<((e: React.PointerEvent) => Spot) | null>(null);
  const s = live ?? spot;
  function hold(e: React.PointerEvent, corner: boolean) {
    if (e.button) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    select();
    const stage = root.current!.parentElement!.getBoundingClientRect();
    const scale = 1080 / stage.width;
    const { clientX, clientY } = e;
    if (!corner) {
      grip.current = (m) => ({
        ...spot,
        x: spot.x + (m.clientX - clientX) * scale,
        y: spot.y + (m.clientY - clientY) * scale,
      });
      return;
    }
    const mx = stage.left + spot.x / scale,
      my = stage.top + spot.y / scale;
    const reach = Math.hypot(clientX - mx, clientY - my),
      from = Math.atan2(clientY - my, clientX - mx);
    grip.current = (m) => ({
      ...spot,
      size:
        (spot.size * Math.hypot(m.clientX - mx, m.clientY - my)) /
        Math.max(1, reach),
      turn:
        spot.turn +
        ((Math.atan2(m.clientY - my, m.clientX - mx) - from) * 180) / Math.PI,
    });
  }
  const holding = {
    onPointerMove: (e: React.PointerEvent) => {
      if (grip.current) setLive(fit(grip.current(e), height));
    },
    onPointerUp: () => {
      grip.current = null;
      if (live) place(live);
      setLive(null);
    },
    onPointerCancel: () => {
      grip.current = null;
      setLive(null);
    },
  };
  return (
    <div
      ref={root}
      className="placed"
      data-active={active}
      data-held={!!live}
      style={{
        left: (s.x / 1080) * 100 + "%",
        top: (s.y / height) * 100 + "%",
        width: ((s.size * 420) / 398 / 1080) * 100 + "%",
        rotate: s.turn + "deg",
      }}
    >
      <button
        className="placedMark"
        aria-label={"ตรา " + event.title}
        aria-pressed={active}
        onPointerDown={(e) => hold(e, false)}
        {...holding}
        onFocus={select}
        onKeyDown={(e) => {
          const step = {
            ArrowLeft: { x: spot.x - 14 },
            ArrowRight: { x: spot.x + 14 },
            ArrowUp: { y: spot.y - 14 },
            ArrowDown: { y: spot.y + 14 },
            "+": { size: spot.size * 1.08 },
            "=": { size: spot.size * 1.08 },
            "-": { size: spot.size / 1.08 },
            "[": { turn: spot.turn - 6 },
            "]": { turn: spot.turn + 6 },
          }[e.key];
          if (step) place(fit({ ...spot, ...step }, height));
          else if (e.key === "Delete" || e.key === "Backspace") remove();
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <StickerMark
          event={event}
          own={own}
          bare={bare}
          brief={s.size < nameFrom}
        />
      </button>
      {active && (
        <>
          <button
            className="placedOff"
            aria-label={"เอาตรา " + event.title + " ออก"}
            onClick={remove}
          >
            <X size={14} strokeWidth={3} aria-hidden />
          </button>
          <span
            className="placedTurn"
            aria-hidden
            onPointerDown={(e) => hold(e, true)}
            {...holding}
          >
            <RotateCw size={14} strokeWidth={3} />
          </span>
        </>
      )}
    </div>
  );
}
