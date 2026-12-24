"use client";
import { useEffect, useMemo, useState } from "react";
import { events as fixed, type Station } from "@/content/events";
import { mergeEvents } from "@/lib/content";
import { useSiteContent } from "./SiteContent";
import { usePraew } from "./usePraew";

function cutoff(e: Station) {
  const date = e.endDate ?? e.date;
  return (
    Date.parse(date + "T" + (e.endTime ?? "00:00") + ":00+07:00") +
    (e.endTime ? 0 : 86400000)
  );
}
export function useSchedule() {
  const { extra } = usePraew();
  const { events: added, auto, hidden } = useSiteContent();
  const events = useMemo(
    () => mergeEvents(hidden, added, extra, auto, fixed),
    [hidden, added, extra, auto],
  );
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let timer: number;
    const update = () => {
      clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      const remaining = events
        .map(cutoff)
        .filter((t) => t > time)
        .map((t) => t - time);
      timer = window.setTimeout(update, Math.min(60000, ...remaining));
    };
    update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
    };
  }, [events]);
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  return {
    events,
    ready: now !== null,
    next: sorted.filter((e) => now !== null && cutoff(e) > now),
    past: events
      .filter((e) => now !== null && cutoff(e) <= now)
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}
function formatter(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Bangkok",
    ...options,
  });
}
const full = formatter({ year: "numeric" });
const short = formatter({});
// The dates of an event in one line, whatever parts the format shows.
export function datesIn(format: Intl.DateTimeFormat, e: Station) {
  const from = new Date(e.date);
  if (e.days)
    return format
      .formatToParts(from)
      .map((part) => (part.type === "day" ? e.days : part.value))
      .join("");
  return e.endDate && e.endDate !== e.date
    ? format.formatRange(from, new Date(e.endDate))
    : format.format(from);
}
export const dateText = (e: Station, brief = false) =>
  datesIn(brief ? short : full, e);
