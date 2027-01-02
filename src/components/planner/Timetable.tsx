"use client";
import { useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import {
  bandsOf,
  endOf,
  stateOf,
  timesOf,
  type Planner,
  type Slot,
} from "@/lib/planner";
import { BandCloses } from "./Closes";
import { hours } from "./days";
import { Face } from "./Face";
import { lookOf } from "./look";
import type { Plan } from "./PlannerPage";

// Everybody's rounds of one day: a row for each time and, in it, every activity with who is there.
// The names of the activities on top show one of them alone. The members a fan chose come first,
// each in a colour of their own, and the others step back.
export function Timetable({
  planner,
  slots,
  day,
  plan,
}: {
  planner: Planner;
  slots: Slot[];
  day: string;
  plan: Plan;
}) {
  const [only, setOnly] = useState("");
  const [past, setPast] = useState(false);
  const { watched } = plan;
  const today = slots.filter((s) => s.day === day);
  const groups = planner.groups.filter((g) =>
    g.rounds.some((r) => r.day === day),
  );
  const one =
    groups.length === 1 ? groups[0] : groups.find((g) => g.id === only);
  const shown = one ? [one] : groups;
  const bands = bandsOf(today.filter((s) => shown.includes(s.group)));
  const left = bands.filter((b) => endOf(b) > plan.now);
  const over = left.length ? bands.length - left.length : 0;
  return (
    <>
      <section
        className="roundCard dayCard"
        style={{ "--count": shown.length } as CSSProperties}
      >
        {groups.length > 1 && (
          <div className="dayHead" role="group" aria-label="กิจกรรม">
            <button aria-pressed={!one} onClick={() => setOnly("")}>
              ทั้งหมด
            </button>
            {groups.map((g) => {
              const { tone, Sign } = lookOf(planner, g);
              return (
                <button
                  key={g.id}
                  data-tone={tone}
                  aria-pressed={g === one}
                  onClick={() => setOnly(g.id)}
                >
                  <Sign size={17} aria-hidden />
                  {/* A name in Latin letters stays on one line. */}
                  <span>
                    {g.activity.replace(/([a-z]) (?=[a-z])/gi, "$1\u00a0")}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {one?.note && <p className="dayTip">{one.note}</p>}
        {(over > 0 || !plan.chosen.length) && (
          <div className="dayTip">
            {!plan.chosen.length &&
              (watched.size
                ? "แตะชื่อเพิ่มลงแผน · แตะรูปดูรอบรายคน"
                : "แตะชื่อเพื่อเพิ่มลงแผน")}
            {over > 0 && (
              <button aria-expanded={past} onClick={() => setPast(!past)}>
                {past ? "ซ่อน" : "ดู"}รอบที่ผ่านแล้ว {over} รอบ
              </button>
            )}
          </div>
        )}
        <ol>
          {(over && !past ? left : bands).map((band) => {
            const state = stateOf(band, plan.now);
            return (
              <li
                key={band.start + band.end}
                className="dayRow"
                data-state={state}
              >
                <div className="dayTime">
                  <time dateTime={band.day + "T" + band.start + "+07:00"}>
                    {hours(band)}
                  </time>
                  {state === "now" && <em>ตอนนี้</em>}
                  <BandCloses slots={band.slots} now={plan.now} />
                </div>
                <ul>
                  {shown.map((g) => {
                    const { tone, Sign } = lookOf(planner, g);
                    const rank = (s: Slot) => watched.get(s.member) ?? 99;
                    const here = band.slots
                      .filter((s) => s.group === g)
                      .sort((a, b) => rank(a) - rank(b));
                    return (
                      <li key={g.id} data-tone={tone} data-empty={!here.length}>
                        <p className="dayWhat">
                          <Sign size={15} aria-hidden />
                          <span>{g.short ?? g.activity}</span>
                        </p>
                        {here.map((s) => {
                          const times = timesOf(plan.picks[s.key]);
                          const who = watched.get(s.member);
                          const faint =
                            watched.size > 0 && !times && who === undefined;
                          return (
                            <button
                              key={s.key}
                              aria-label={`${s.member} ${g.activity} ${s.start}${times ? " อยู่ในแผน" : ""}`}
                              data-who={who}
                              data-faint={faint}
                              onClick={() => plan.open(s.key)}
                            >
                              {!faint && <Face name={s.member} size={28} />}
                              {times > 0 && (
                                <i aria-hidden>
                                  {times > 1 ? "×" + times : <Check />}
                                </i>
                              )}
                              <span>{s.member}</span>
                            </button>
                          );
                        })}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
