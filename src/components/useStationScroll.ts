import { useEffect, useEffectEvent, type RefObject } from "react";
// The mouse wheel steps through the stations. A finger always scrolls the page.
export function useStationScroll(
  root: RefObject<HTMLDivElement | null>,
  active: number,
  count: number,
  select: (i: number) => void,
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
    window.addEventListener("wheel", wheel, { passive: false, capture: true });
    return () => window.removeEventListener("wheel", wheel, true);
  }, [root]);
}
