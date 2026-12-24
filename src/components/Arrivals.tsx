"use client";
import { useEffect } from "react";

// What rolls in as the reader reaches each station. Events have their own entrance.
const items = [
  ".stopTitle",
  ".memberPass > figure",
  ".memberPass > div > *",
  ".expressTools",
  ".express",
  ".musicLibrary > *",
  ".studentCard",
  ".seriesShelf",
  ".polaroids figure",
  ".leadFilm",
  ".videoGrid > *",
  ".letters > *",
  ".socialGrid > *",
  ".allLink",
]
  .map((name) => ".chapterBand " + name)
  .join();

// Only what is still below the screen waits, so nothing on show ever blinks,
// and without JavaScript the page is simply all there.
export function Arrivals() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const groups = new Map<Element, HTMLElement[]>();
    for (const item of document.querySelectorAll<HTMLElement>(items)) {
      if (item.getBoundingClientRect().top < innerHeight) continue;
      // Cards in a sideways strip arrive together, also the ones out of sight.
      const strip = item.parentElement!;
      const trigger = strip.scrollWidth > strip.clientWidth + 1 ? strip : item;
      groups.set(trigger, [...(groups.get(trigger) ?? []), item]);
      item.dataset.arrive = "wait";
    }
    const watch = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          for (const item of groups.get(target) ?? []) {
            item.style.setProperty("--wait", Math.min(order++, 6) * 80 + "ms");
            item.dataset.arrive = "in";
          }
          done(target);
        }
        // A jump down the page passes some without showing them.
        for (const [trigger, passed] of [...groups]) {
          if (trigger.getBoundingClientRect().bottom > 0) continue;
          for (const item of passed) delete item.dataset.arrive;
          done(trigger);
        }
      },
      { rootMargin: "0px 0px -9% 0px" },
    );
    function done(trigger: Element) {
      watch.unobserve(trigger);
      groups.delete(trigger);
    }
    for (const trigger of groups.keys()) watch.observe(trigger);
    return () => {
      watch.disconnect();
      for (const item of [...groups.values()].flat())
        delete item.dataset.arrive;
    };
  }, []);
  return null;
}
