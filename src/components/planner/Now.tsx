"use client";
import { CalendarCheck, Check, ChevronRight, Ticket } from "lucide-react";
import {
  bandsOf,
  coming,
  endOf,
  isClosed,
  slotsIn,
  startOf,
  stateOf,
  timesOf,
  type PlanGroup,
  type Planner,
  type PlanRound,
  type Slot,
} from "@/lib/planner";
import { dayName, hours, thaiDay, until } from "./days";
import { Clock } from "./Clock";
import { BandCloses, Closes } from "./Closes";
import { Face } from "./Face";
import { lookOf } from "./look";
import type { Plan } from "./PlannerPage";

// Every activity with who is there now and who comes next.
export function Now({
  openPlan,
  planner,
  slots,
  plan,
}: {
  openPlan: () => void;
  planner: Planner;
  slots: Slot[];
  plan: Plan;
}) {
  const { now } = plan;
  const left = coming(slots, now);
  if (!left.length)
    return (
      <div className="planWait">
        <CalendarCheck size={32} aria-hidden />
        <h2>งานนี้จบแล้ว</h2>
      </div>
    );
  const mine = bandsOf(coming(plan.chosen, now))[0];
  const names = [...new Set(mine?.slots.map((s) => s.member))];
  const first = left[0];
  return (
    <>
      <div className="nowHead" data-live={startOf(first) <= now}>
        <h2 lang="en">Happening Now</h2>
        {startOf(first) > now && (
          <p>
            รอบแรกเริ่มในอีก <b>{until(now, startOf(first))}</b>{" "}
            {dayName(first.day)} {first.start}
          </p>
        )}
        <p className="nowNote">เช็กรอบและเมมเบอร์ที่หน้างานอีกครั้งก่อนต่อแถว</p>
        <p className="nowClock">
          อัปเดตอัตโนมัติ · <Clock />
        </p>
      </div>
      {mine && mine.day === thaiDay(now) && (
        <button type="button" className="nowQueue" onClick={openPlan}>
          <Ticket size={21} aria-hidden />
          <span>
            <strong>
              {startOf(mine) <= now ? "คิวตอนนี้" : "คิวถัดไป"} ·{" "}
              {names.slice(0, 2).join(" และ ")}
              {names.length > 2 && ` +${names.length - 2}`}
            </strong>
            <span>
              {hours(mine)}
              <BandCloses slots={mine.slots} now={now} />
            </span>
          </span>
          <ChevronRight size={18} aria-label="เปิดแผนของฉัน" />
        </button>
      )}
      <div className="nowGroups">
        {planner.groups
          .filter((g) => g.rounds.length)
          .map((group) => (
            <NowTable
              key={group.id}
              planner={planner}
              group={group}
              plan={plan}
            />
          ))}
      </div>
    </>
  );
}

function NowTable({
  planner,
  group,
  plan,
}: {
  planner: Planner;
  group: PlanGroup;
  plan: Plan;
}) {
  const rounds = [...group.rounds].sort((a, b) => startOf(a) - startOf(b));
  const live = rounds.filter((r) => stateOf(r, plan.now) === "now");
  const next = rounds.find((r) => startOf(r) > plan.now);
  const row = { planner, group, plan };
  const { tone, Sign } = lookOf(planner, group);
  return (
    <section className="roundCard nowTable" data-tone={tone}>
      <h3>
        <Sign size={18} aria-hidden /> {group.activity}
      </h3>
      <ul>
        {live.map((r) => (
          <NowRow key={r.start} {...row} round={r} live />
        ))}
        {!live.length && <NowRow {...row} live />}
        <NowRow {...row} round={next} />
      </ul>
    </section>
  );
}

function NowRow({
  planner,
  group,
  round,
  plan,
  live = false,
}: {
  planner: Planner;
  group: PlanGroup;
  round?: PlanRound;
  plan: Plan;
  live?: boolean;
}) {
  const { now } = plan;
  const here = round ? slotsIn(planner, group, round) : [];
  return (
    <li className="nowRow" data-live={live}>
      <div>
        <p>
          <strong lang="en">{live ? "NOW" : "Next"}</strong>
          {round && (
            <>
              {" : "}
              <time>{hours(round)}</time>
            </>
          )}
        </p>
        {live &&
          round &&
          (here[0]?.closes ? (
            <Closes at={here[0].closes} over={isClosed(here[0], now)} />
          ) : (
            <small>เหลือ {until(now, endOf(round))}</small>
          ))}
      </div>
      {here.length ? (
        <div className="nowWho">
          {here.map((s) => {
            const times = timesOf(plan.picks[s.key]);
            return (
              <button
                key={s.key}
                aria-label={`${s.member} ${group.activity} ${s.start}${times ? " อยู่ในแผน" : ""}`}
                data-who={plan.watched.get(s.member)}
                onClick={() => plan.open(s.key)}
              >
                <Face name={s.member} size={live ? 42 : 32} />
                {times > 0 && (
                  <i aria-hidden>{times > 1 ? "×" + times : <Check />}</i>
                )}
                <span>{s.member}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <p>{live ? "ตอนนี้ไม่มีรอบ" : "ไม่มีรอบถัดไปแล้ว"}</p>
      )}
    </li>
  );
}
