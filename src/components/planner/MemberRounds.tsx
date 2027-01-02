"use client";
import { Check, ListPlus, Plus } from "lucide-react";
import type { Station } from "@/content/events";
import {
  coming,
  daysOf,
  endOf,
  isClosed,
  isShow,
  placeOf,
  praew,
  showsOf,
  startOf,
  stateOf,
  timesOf,
  type Picks,
  type Planner,
  type Slot,
} from "@/lib/planner";
import { Closes } from "./Closes";
import { DayBox } from "./DayBox";
import { hours, until } from "./days";
import { Face } from "./Face";
import { usePastRounds } from "./HidePast";
import { KeepPicture } from "./KeepPicture";
import { lookOf } from "./look";

type OnesPlan = {
  picks: Picks;
  open: (key: string) => void;
  pick: (more: Picks) => void;
};

// The rounds of one member, Praew unless somebody else is named: a card for each day, a row for each
// round. The one that is on, or the next
// one, stands out and is said once more on top. Without a plan to add them to, they are only read.
export function MemberRounds({
  member = praew,
  hue,
  planner,
  event,
  slots,
  now,
  plan,
}: {
  member?: string;
  // The colour that the member has in the table.
  hue?: number;
  planner: Planner;
  event: Station;
  slots: Slot[];
  now: number;
  plan?: OnesPlan;
}) {
  // Praew goes by her name in Thai here. A name in Latin letters stands apart from the words.
  const name = member === praew ? "แพรว" : ` ${member} `;
  // The picture to keep has Praew on it.
  const picture = member === praew && !planner.noPicture;
  const rounds = slots.filter((s) => s.member === member);
  const hers = [...rounds, ...(member === praew ? showsOf(planner) : [])].sort(
    (a, b) => startOf(a) - startOf(b),
  );
  const ahead = coming(hers, now);
  const open = ahead.filter((s) => !isShow(s));
  const first = ahead[0];
  const left = open.filter((s) => !plan?.picks[s.key]);
  const { collapsed, controls } = usePastRounds(
    `${planner.event}:${member}`,
    hers.length - ahead.length,
  );
  const shown = collapsed ? ahead : hers;
  const live = first && startOf(first) <= now;
  return (
    <>
      <section className="herNow" data-who={hue}>
        <Face name={member} size={56} />
        {first ? (
          <div>
            <p>
              {live ? `ตอนนี้${name}อยู่ที่ · ` : `รอบถัดไปของ${name.trimEnd()} · `}
              <span>
                {live
                  ? "เหลืออีก " + until(now, endOf(first))
                  : "อีก " + until(now, startOf(first))}
              </span>
            </p>
            <h2>{placeOf(first)}</h2>
          </div>
        ) : (
          <h2>{name.trim()} ครบทุกรอบแล้ว</h2>
        )}
      </section>
      {controls}
      <div className="dayBoxes">
        {daysOf(shown).map((day) => {
          const list = shown.filter((s) => s.day === day);
          const shows = list.filter(isShow).length;
          const note = [
            shows < list.length && list.length - shows + " รอบ",
            shows && shows + " โชว์",
          ];
          return (
            <DayBox key={day} day={day} note={note.filter(Boolean).join(" · ")}>
              {list.map((s) => (
                <li key={s.key}>
                  <HerRound
                    planner={planner}
                    slot={s}
                    now={now}
                    plan={isShow(s) ? undefined : plan}
                    next={s === first}
                  />
                </li>
              ))}
            </DayBox>
          );
        })}
      </div>
      {(plan || picture) && (
        <div className="planActions">
          {plan && open.length > 0 && (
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
          {picture && (
            <KeepPicture
              title={["รอบของ", "แพรว"]}
              planner={planner}
              event={event}
              slots={rounds}
              total={`รวม ${rounds.length} รอบ`}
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
  plan?: OnesPlan;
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
