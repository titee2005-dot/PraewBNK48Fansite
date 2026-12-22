import { useEffect, useEffectEvent, type RefObject } from "react";
export function useStationScroll(
  root: RefObject<HTMLDivElement | null>,
  active: number,
  count: number,
  select: (i: number) => void,
  swipe = false,
) {
  const canStep = useEffectEvent(
    (direction: number) =>
      active + direction >= 0 && active + direction < count,
  );
  const step = useEffectEvent((direction: number) =>
    select(active + direction),
  );
  useEffect(() => {
    const card = root.current;
    if (!card) return;
    let lastWheel = -Infinity,
      lastStep = -Infinity,
      direction = 0,
      sum = 0;
    let outside = false;
    // Keep a trackpad gesture that started on the page scrolling the page,
    // even as the card moves underneath the pointer.
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY))
        return;
      const sign = Math.sign(event.deltaY);
      const now = event.timeStamp;
      const inside = event.composedPath().includes(card!);
      if (!inside || now - lastWheel > 160 || sign !== direction) {
        outside = !inside;
        sum = 0;
        lastStep = -Infinity;
      }
      direction = sign;
      lastWheel = now;
      if (
        outside ||
        !event.cancelable ||
        document.querySelector("dialog[open],.pswp")
      )
        return;
      if (!canStep(sign)) {
        outside = true;
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (now - lastStep < 420) return;
      sum +=
        Math.abs(event.deltaY) *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
      if (sum >= 48) {
        step(sign);
        lastStep = now;
        sum = 0;
      }
    }
    let start: Touch | undefined;
    function begin(event: TouchEvent) {
      start =
        event.touches.length === 1 &&
        !(event.target as Element).closest("dialog")
          ? event.touches[0]
          : undefined;
    }
    function swipeDelta(finger: Touch) {
      if (!start) return 0;
      const dx = start.clientX - finger.clientX;
      const dy = start.clientY - finger.clientY;
      return Math.abs(dx) > Math.abs(dy) ? dx : dy;
    }
    function drag(event: TouchEvent) {
      if (event.touches.length !== 1) {
        start = undefined;
        return;
      }
      if (!start || !event.cancelable) return;
      const sign = Math.sign(swipeDelta(event.touches[0]));
      if (!sign) return;
      if (!canStep(sign)) {
        start = undefined;
        return;
      }
      event.preventDefault();
    }
    // Keep the touched thumbnail mounted until the finger lifts.
    function end(event: TouchEvent) {
      const delta = swipeDelta(event.changedTouches[0]);
      start = undefined;
      if (Math.abs(delta) >= 36 && canStep(Math.sign(delta)))
        step(Math.sign(delta));
    }
    window.addEventListener("wheel", wheel, { passive: false, capture: true });
    if (!swipe) return () => window.removeEventListener("wheel", wheel, true);
    card.addEventListener("touchstart", begin, { passive: true });
    card.addEventListener("touchmove", drag, { passive: false });
    card.addEventListener("touchend", end, { passive: true });
    return () => {
      window.removeEventListener("wheel", wheel, true);
      card.removeEventListener("touchstart", begin);
      card.removeEventListener("touchmove", drag);
      card.removeEventListener("touchend", end);
    };
  }, [count, root, swipe]);
}
