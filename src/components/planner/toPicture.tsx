import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { Station } from "@/content/events";
import {
  bandsOf,
  closesOf,
  ticketsOf,
  daysOf,
  eventDays,
  placeOf,
  timesOf,
  type Picks,
  type PlanGroup,
  type Planner,
  type Slot,
} from "@/lib/planner";
import { dayName, daysName, money } from "./days";
import { faceOf } from "./Face";
import { lookOf } from "./look";
import type { PlanPicture } from "./picture";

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

// What goes on a picture of these rounds. With `picks` it is somebody's plan.
export function toPicture(
  {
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
  },
  page: Element,
): PlanPicture {
  const looks = new Map(
    [...new Set(slots.map((s) => s.group))].map((group) => [
      group,
      signOf(planner, group, page),
    ]),
  );
  const tickets =
    picks && slots.reduce((n, s) => n + ticketsOf(s.group, picks[s.key]), 0);
  return {
    title,
    event: event.title,
    when: picks ? "" : daysName(eventDays(event)),
    place: event.venue,
    days: daysOf(slots).map((day) => ({
      name: dayName(day),
      label: picks
        ? new Date(day).toLocaleDateString("th-TH", {
            weekday: "short",
            day: "numeric",
            month: "short",
            timeZone: "UTC",
          })
        : undefined,
      bands: bandsOf(slots.filter((s) => s.day === day)).map((band) => ({
        start: band.start,
        end: band.end,
        closes: picks ? "" : closesOf(band.slots),
        rows: band.slots.map((s) => ({
          name: picks ? s.member + " ×" + timesOf(picks[s.key]) : placeOf(s),
          ...looks.get(s.group)!,
          face: picks && faceOf(s.member),
          activity:
            (s.group.short ?? s.group.activity) +
            (s.lane ? " เลน " + s.lane : ""),
          note: picks
            ? placeOf(s)
            : s.group.options[0]
              ? s.group.options[0].tickets + " ใบต่อรอบ"
              : "",
        })),
      })),
    })),
    total,
    ticketLabel:
      tickets === undefined
        ? undefined
        : money.format(tickets) + (tickets === 1 ? " Ticket" : " Tickets"),
  };
}
