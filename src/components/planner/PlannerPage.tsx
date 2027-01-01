"use client";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { ClipboardList, Radio, Table2 } from "lucide-react";
import type { Station } from "@/content/events";
import {
  daysOf,
  endOf,
  isHers,
  praew,
  slotsOf,
  timesOf,
  totalOf,
  type Picks,
  type Planner,
  type Slot,
} from "@/lib/planner";
import { dayName, money } from "./days";
import { Face } from "./Face";
import { MyPlan } from "./MyPlan";
import { Now } from "./Now";
import { PickDialog } from "./PickDialog";
import { PlanShell } from "./PlanShell";
import { PraewRounds } from "./PraewRounds";
import { setPicks, usePlans, useWatched } from "./store";
import { Timetable } from "./Timetable";
import { useNow } from "./useNow";
import "./planner.css";

// What every view needs to show a round and to open it.
export type Plan = {
  now: number;
  picks: Picks;
  chosen: Slot[];
  // Who a fan chose to look out for, as far as they are at this event.
  watched: string[];
  open: (key: string) => void;
};
type Tab = "now" | "all" | "hers" | "mine";
// Praew has her portrait for a sign.
const tabs: [Tab, string, typeof Table2 | undefined][] = [
  ["now", "Now", Radio],
  ["all", "ตาราง", Table2],
  ["hers", "แพรว", undefined],
  ["mine", "แผนของฉัน", ClipboardList],
];

export function PlannerPage({ planners }: { planners: Planner[] }) {
  return (
    <PlanShell planners={planners}>
      {(event, planner) =>
        isHers(planner) ? (
          <OnlyHers event={event} planner={planner} />
        ) : (
          <Tabs key={planner.event} event={event} planner={planner} />
        )
      }
    </PlanShell>
  );
}

// Nobody else's rounds are known, so hers are all there is to see.
function OnlyHers({ event, planner }: { event: Station; planner: Planner }) {
  const [now] = useNow();
  return (
    <PraewRounds
      planner={planner}
      event={event}
      slots={slotsOf(planner)}
      now={now}
    />
  );
}

// Which day, when there is more than one.
function Days({
  days,
  day,
  choose,
}: {
  days: string[];
  day: string;
  choose: (day: string) => void;
}) {
  if (days.length < 2) return null;
  return (
    <div className="dayBar" role="group" aria-label="วัน">
      {days.map((d) => (
        <button key={d} aria-pressed={d === day} onClick={() => choose(d)}>
          {dayName(d)}
        </button>
      ))}
    </div>
  );
}

function Tabs({ event, planner }: { event: Station; planner: Planner }) {
  const [now, refresh] = useNow();
  const slots = useMemo(() => slotsOf(planner), [planner]);
  const days = useMemo(() => daysOf(slots), [slots]);
  const saved = usePlans()[planner.event];
  const everywhere = useWatched();
  const today = days.find(
    (d) =>
      Date.parse(d + "T00:00:00+07:00") <= now &&
      slots.some((s) => s.day === d && endOf(s) > now),
  );
  const hers = slots.filter((s) => s.member === praew);
  const views = tabs.filter(([id]) => id !== "hers" || hers.length);
  // The view in the address, so a reload or a shared link opens the same one. Without one, what is
  // on comes first on the day itself.
  const wantedView = useSearchParams()?.get("view");
  const [tab, setTab] = useState<Tab>(
    views.find(([id]) => id === wantedView)?.[0] ?? (today ? "now" : "all"),
  );
  const [wantedDay, setDay] = useState<string>();
  const [opened, open] = useState<string>();
  const top = useRef<HTMLDivElement>(null);
  // Rounds that were taken off the site leave the plan as well.
  const picks = useMemo(() => {
    const known = new Set(slots.map((s) => s.key));
    return Object.fromEntries(
      Object.entries(saved ?? {}).filter(
        ([key, times]) => known.has(key) && timesOf(times),
      ),
    );
  }, [saved, slots]);
  const { chosen } = totalOf(slots, picks);
  const watched = useMemo(
    () => everywhere.filter((name) => slots.some((s) => s.member === name)),
    [everywhere, slots],
  );
  const plan: Plan = { now, picks, chosen, watched, open };
  const day = wantedDay ?? today ?? days[0];
  const slot = slots.find((s) => s.key === opened);
  const pick = (more: Picks) =>
    setPicks(
      planner.event,
      Object.fromEntries(
        Object.entries({ ...picks, ...more }).filter(([, t]) => timesOf(t)),
      ),
    );
  // A view starts at its top, not where the last one was left.
  function show(next: Tab) {
    setTab(next);
    const query = new URLSearchParams(window.location.search);
    query.set("view", next);
    window.history.replaceState(null, "", "?" + query);
    const at = top.current!.getBoundingClientRect().top;
    if (at < 0) top.current!.scrollIntoView({ block: "start" });
  }
  const add = (some: Slot[]) => {
    const { chosen, tickets, baht } = totalOf(some, picks, planner.price);
    return [
      chosen.length + " รอบ",
      tickets > 0 && money.format(tickets) + " ใบ",
      baht > 0 && money.format(baht) + " บาท",
    ]
      .filter(Boolean)
      .join(" · ");
  };
  const view = { planner, slots, plan };

  return (
    <div className="planTop" ref={top}>
      <div className="planTabs" role="group" aria-label="มุมมอง">
        {views.map(([id, name, Icon]) => (
          <button
            key={id}
            aria-pressed={tab === id}
            data-tab={id}
            data-live={id === "now" && Boolean(today)}
            onClick={() => show(id)}
          >
            {Icon ? (
              <Icon size={18} aria-hidden />
            ) : (
              <Face name={praew} size={26} />
            )}
            {name}
            {id === "mine" && chosen.length > 0 && <b>{chosen.length}</b>}
          </button>
        ))}
      </div>
      {tab === "now" && <Now {...view} refresh={refresh} />}
      {tab === "all" && (
        <>
          <Days days={days} day={day} choose={setDay} />
          <Timetable {...view} day={day} />
        </>
      )}
      {tab === "hers" && (
        <PraewRounds
          planner={planner}
          event={event}
          slots={slots}
          now={now}
          plan={{ picks, open, pick }}
        />
      )}
      {tab === "mine" && (
        <MyPlan
          planner={planner}
          plan={plan}
          event={event}
          total={add}
          clear={() => setPicks(planner.event, {})}
          find={() => show("all")}
        />
      )}
      {slot && (
        <PickDialog
          key={slot.key}
          planner={planner}
          slot={slot}
          picked={picks[slot.key]}
          now={now}
          set={(times) => pick({ [slot.key]: times })}
          close={() => open(undefined)}
        />
      )}
    </div>
  );
}
