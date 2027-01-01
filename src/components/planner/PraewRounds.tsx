"use client";
import type { CSSProperties } from "react";
import { Check, ListPlus, Plus } from "lucide-react";
import type { Station } from "@/content/events";
import {
  coming,
  daysOf,
  endOf,
  isClosed,
  placeOf,
  praew,
  startOf,
  stateOf,
  timesOf,
  type Picks,
  type Planner,
  type Slot,
} from "@/lib/planner";
import { Closes } from "./Closes";
import { dayName, dayTone, hours, until } from "./days";
import { Face } from "./Face";
import { KeepPicture } from "./KeepPicture";
import { lookOf } from "./look";

type HerPlan = {
  picks: Picks;
  open: (key: string) => void;
  pick: (more: Picks) => void;
};

// Praew's rounds alone: a card for each day, a row for each round. The one that is on, or the next
// one, stands out and is said once more on top. Without a plan to add them to, they are only read.
export function PraewRounds({
  planner,
  event,
  slots,
  now,
  plan,
}: {
  planner: Planner;
  event: Station;
  slots: Slot[];
  now: number;
  plan?: HerPlan;
}) {
  const hers = slots.filter((s) => s.member === praew);
  const ahead = coming(hers, now);
  const first = ahead[0];
  const left = ahead.filter((s) => !plan?.picks[s.key]);
  const live = first && startOf(first) <= now;
  return (
    <>
      <section className="herNow">
        <Face name={praew} size={56} />
        {first ? (
          <div>
            <p>
              {live
                ? `ตอนนี้แพรวอยู่ที่ · เหลืออีก ${until(now, endOf(first))}`
                : `รอบถัดไปของแพรว · อีก ${until(now, startOf(first))}`}
            </p>
            <h2>{placeOf(first)}</h2>
          </div>
        ) : (
          <h2>ครบทุกรอบแล้ว</h2>
        )}
      </section>
      <div className="herDays">
        {daysOf(hers).map((day) => {
          const list = hers.filter((s) => s.day === day);
          const name = dayName(day);
          return (
            <section
              className="roundCard"
              key={day}
              style={{ "--day": dayTone(name) } as CSSProperties}
            >
              <h3>
                {name} <span>{list.length} รอบ</span>
              </h3>
              <ul>
                {list.map((s) => (
                  <li key={s.key}>
                    <HerRound
                      planner={planner}
                      slot={s}
                      now={now}
                      plan={plan}
                      next={s === first}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {(plan || !planner.noPicture) && (
        <div className="planActions">
          {plan && first && (
            <button
              className="planPrimary"
              disabled={!left.length}
              onClick={() =>
                plan.pick(
                  Object.fromEntries(
                    left.map((s) => [
                      s.key,
                      s.group.options.length
                        ? s.group.options.map((_, i) => (i ? 0 : 1))
                        : [1],
                    ]),
                  ),
                )
              }
            >
              {left.length ? (
                <>
                  <ListPlus size={18} aria-hidden /> เพิ่มทุกรอบลงแผน
                </>
              ) : (
                <>
                  <Check size={18} aria-hidden /> อยู่ในแผนครบแล้ว
                </>
              )}
            </button>
          )}
          {!planner.noPicture && (
            <KeepPicture
              title={["รอบของ", "แพรว"]}
              planner={planner}
              event={event}
              slots={hers}
              total={`รวม ${hers.length} รอบ`}
            />
          )}
        </div>
      )}
    </>
  );
}

function HerRound({
  planner,
  slot: s,
  now,
  plan,
  next,
}: {
  planner: Planner;
  slot: Slot;
  now: number;
  plan?: HerPlan;
  next: boolean;
}) {
  const { tone, Sign } = lookOf(planner, s.group);
  const state = stateOf(s, now);
  const times = timesOf(plan?.picks[s.key]);
  const look = {
    className: "herRound",
    "data-tone": tone,
    "data-state": state,
    "data-next": next,
  };
  const round = (
    <>
      <span className="herTime">
        <time dateTime={s.day + "T" + s.start + "+07:00"}>{hours(s)}</time>
        {state === "past" ? (
          <small>จบแล้ว</small>
        ) : (
          <Closes at={s.closes} over={isClosed(s, now)} />
        )}
      </span>
      <span className="slotSign" aria-hidden>
        <Sign size={19} />
      </span>
      <strong>
        {placeOf(s)}
        {next && <em>{state === "now" ? "ตอนนี้" : "รอบถัดไป"}</em>}
      </strong>
    </>
  );
  if (!plan) return <div {...look}>{round}</div>;
  return (
    <button {...look} data-picked={times > 0} onClick={() => plan.open(s.key)}>
      {round}
      <i role="img" aria-label={times ? "อยู่ในแผน" : "เพิ่มลงแผน"}>
        {times > 1 ? "×" + times : times ? <Check /> : <Plus />}
      </i>
    </button>
  );
}
