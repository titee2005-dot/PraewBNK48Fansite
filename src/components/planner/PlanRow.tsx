"use client";
import { ChevronRight } from "lucide-react";
import {
  placeOf,
  stateOf,
  ticketsOf,
  timesOf,
  type Band,
  type Planner,
} from "@/lib/planner";
import { BandCloses } from "./Closes";
import { hours } from "./days";
import { Face } from "./Face";
import { lookOf } from "./look";
import type { Plan } from "./PlannerPage";

// A time in a fan's plan: said once on the left, with everybody picked for it beside it.
export function PlanRow({
  planner,
  band,
  plan,
}: {
  planner: Planner;
  band: Band;
  plan: Plan;
}) {
  const state = stateOf(band, plan.now);
  return (
    <li className="planRow" data-state={state}>
      <div className="herTime">
        <time dateTime={band.day + "T" + band.start + "+07:00"}>
          {hours(band)}
        </time>
        {state === "now" && <em>ตอนนี้</em>}
        {state === "past" ? (
          <small>จบแล้ว</small>
        ) : (
          <BandCloses slots={band.slots} now={plan.now} />
        )}
      </div>
      <ul>
        {band.slots.map((s) => {
          const { tone, Sign } = lookOf(planner, s.group);
          const picked = plan.picks[s.key];
          const times = timesOf(picked);
          const tickets = ticketsOf(s.group, picked);
          return (
            <li key={s.key}>
              <button data-tone={tone} onClick={() => plan.open(s.key)}>
                <Face name={s.member} size={40} />
                <span>
                  <strong>
                    {s.member} {times > 1 && <b>×{times}</b>}
                    {tickets > 0 && <small>{tickets} ใบ</small>}
                  </strong>
                  <em>
                    <Sign size={15} aria-hidden /> {placeOf(s)}
                  </em>
                </span>
                <ChevronRight size={17} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </li>
  );
}
