"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Coffee, Plus } from "lucide-react";
import {
  daysOf,
  endOf,
  isClosed,
  onlyParties,
  partyRounds,
  type PartyRound,
  type Planner,
} from "@/lib/planner";
import type { Party } from "@/party/party";
import { Closes } from "../planner/Closes";
import { DayBar } from "../planner/DayBar";
import { dayName, hours } from "../planner/days";
import { Face } from "../planner/Face";
import { PlanShell } from "../planner/PlanShell";
import { useFresh } from "../planner/useFresh";
import { useNow } from "../planner/useNow";
import { useKeys, useMe } from "./own";
import { PartyDialog } from "./PartyDialog";
import { PartyForm } from "./PartyForm";
import { useParties } from "./useParties";
import "../planner/planner.css";
import "./party.css";

// Fans who share a bill: three cups come from three members, so those who want one of them look for
// others who want the other two.
export function PartyPage({ planners }: { planners: Planner[] }) {
  const fresh = useFresh(planners);
  return (
    <PlanShell
      at="/hachicha"
      planners={useMemo(() => onlyParties(fresh), [fresh])}
      none={
        <div className="planWait">
          <Coffee size={34} aria-hidden />
          <h2>ยังไม่มีรอบ Hachi Cha</h2>
          <p>ตารางงานใหม่ออกเมื่อไหร่ รอบจะขึ้นที่หน้านี้</p>
        </div>
      }
    >
      {(event, planner, first) => (
        <Rounds
          key={planner.event}
          planner={planner}
          event={event.title}
          first={first}
        />
      )}
    </PlanShell>
  );
}

function Rounds({
  planner,
  event,
  first,
}: {
  planner: Planner;
  event: string;
  first: boolean;
}) {
  const now = useNow();
  const { parties, ready, closed, failed, send } = useParties();
  const keys = useKeys();
  const me = useMe();
  const rounds = partyRounds(planner).filter((r) => endOf(r) > now);
  const days = daysOf(rounds);
  // A link from the planner names a round, and one that a fan shared names a party.
  // Both are read once. Then the address is as short as it can be, except for a shared party, which
  // has to be there after a reload as well.
  const address = useSearchParams();
  const [wanted] = useState(() => address?.get("round"));
  const [shared] = useState(() => address?.get("party") ?? undefined);
  useEffect(() => {
    if (first && !shared && location.search)
      window.history.replaceState(null, "", location.pathname);
  }, [first, shared]);
  // The party that is open, and the round or the party that is being written.
  const [opened, open] = useState(shared);
  const [form, write] = useState<{ round: PartyRound; party?: Party }>();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (wanted)
      list.current
        ?.querySelector(`[data-round="${CSS.escape(wanted)}"]`)
        ?.scrollIntoView({ block: "center" });
  }, [wanted]);

  const here = parties.filter((p) => p.event === planner.event && p.till > now);
  // The next round first.
  const mine = here
    .filter((p) => keys[p.id])
    .sort((a, b) => a.till - b.till || a.at - b.at);
  // Those who found everybody are of no use to others.
  const shown = here.filter((p) => p.seek.length > 0 || keys[p.id]);
  const party = here.find((p) => p.id === opened);
  const roundOf = (p?: Party) => rounds.find((r) => r.key === p?.round);
  const asked =
    rounds.find((r) => r.key === wanted) ??
    roundOf(here.find((p) => p.id === shared));
  const [chosen, setDay] = useState<string>();
  const day =
    chosen && days.includes(chosen) ? chosen : (asked?.day ?? days[0]);
  if (!rounds.length)
    return (
      <div className="planWait">
        <Coffee size={34} aria-hidden />
        <h2>จบครบทุกรอบแล้ว</h2>
      </div>
    );
  return (
    <div className="planTop" ref={list}>
      {mine.length > 0 && (
        <div className="partyMine" data-many={mine.length > 1}>
          <strong>
            ประกาศของฉัน{mine.length > 1 && " (" + mine.length + ")"}
          </strong>
          <div data-lenis-prevent>
            {mine.map((p) => {
              const [, date, start] = p.round.split(" ");
              return (
                <button key={p.id} onClick={() => open(p.id)}>
                  <span className="partyFaces">
                    {p.own.map((name) => (
                      <Face key={name} name={name} size={34} />
                    ))}
                  </span>
                  <span>
                    {dayName(date).slice(0, 3)} {start}
                    <small data-full={!p.seek.length}>
                      {p.seek.length ? (
                        "ขาด " + p.seek.length
                      ) : (
                        <>
                          <Check size={13} aria-hidden /> ครบ
                        </>
                      )}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <DayBar
        days={days}
        day={day}
        choose={setDay}
        count={(d) => shown.filter((p) => roundOf(p)?.day === d).length}
      />
      {ready && opened && !party && opened === shared && (
        <p className="partyGone">ประกาศที่แชร์มาปิดไปแล้ว ดูของคนอื่นได้เลย</p>
      )}
      {failed && (
        <p className="partyFailed" role="alert">
          โหลดประกาศไม่สำเร็จ จะลองใหม่ให้อีกครั้ง
        </p>
      )}
      <div className="partyRounds">
        {rounds
          .filter((r) => r.day === day)
          .map((round) => (
            <RoundCard
              key={round.key}
              round={round}
              now={now}
              parties={shown.filter((p) => p.round === round.key)}
              isMine={(p) => !!keys[p.id]}
              open={open}
              add={closed ? undefined : () => write({ round })}
            />
          ))}
      </div>
      <p className="partyTip">
        {closed
          ? "ตอนนี้ปิดรับประกาศแล้ว"
          : "ทักหาและนัดกันเองนะ ประกาศจะหายเองเมื่อจบรอบ"}
      </p>
      {party && !form && (
        <PartyDialog
          key={party.id}
          party={party}
          round={roundOf(party)}
          event={event}
          now={now}
          mine={!!keys[party.id]}
          send={send}
          edit={(round) => write({ round, party })}
          close={() => {
            // The day stays, as the address may have named it.
            setDay(day);
            open(undefined);
          }}
        />
      )}
      {form && (
        <PartyForm
          key={form.round.key}
          event={planner.event}
          me={me}
          {...form}
          send={send}
          done={(id) => {
            write(undefined);
            open(id);
          }}
          close={() => write(undefined)}
        />
      )}
    </div>
  );
}

// How many parties of a round show before the visitor asks for the rest.
const few = 3;
// A round: the members on top, and under each of them who still looks for somebody to take theirs.
function RoundCard({
  round,
  now,
  parties,
  isMine,
  open,
  add,
}: {
  round: PartyRound;
  now: number;
  parties: Party[];
  isMine: (party: Party) => boolean;
  open: (id: string) => void;
  add?: () => void;
}) {
  const over = isClosed(round, now);
  // A few are enough to see that somebody is there, one's own first.
  const [all, showAll] = useState(false);
  const sorted = [...parties].sort((a, b) => +isMine(b) - +isMine(a));
  const shown =
    all || parties.length <= few + 1 ? sorted : sorted.slice(0, few);
  return (
    <section
      className="roundCard partyRound"
      data-tone={round.group.tone}
      data-round={round.key}
      data-busy={parties.length > 0}
      style={{ "--count": round.members.length } as React.CSSProperties}
    >
      <div className="partyHead">
        <div>
          <time dateTime={round.day + "T" + round.start + "+07:00"}>
            {hours(round)}
          </time>
          <Closes at={round.closes} over={over} />
          {parties.length > 0 && (
            <b className="partyCount">{parties.length} ประกาศ</b>
          )}
        </div>
        {round.members.map((name) => (
          <span key={name}>
            <Face name={name} size={44} />
            {name}
          </span>
        ))}
      </div>
      {parties.length > 0 && (
        <ul>
          {shown.map((p) => (
            <li key={p.id}>
              <button data-mine={isMine(p)} onClick={() => open(p.id)}>
                <span>
                  <strong>{p.name}</strong>
                  <small>
                    {isMine(p) ? "ของฉัน · " : ""}
                    {p.bills} บิล
                  </small>
                </span>
                {round.members.map((name) => (
                  <Cup key={name} name={name} wanted={p.seek.includes(name)} />
                ))}
              </button>
            </li>
          ))}
        </ul>
      )}
      {shown.length < parties.length && (
        <button className="partyMore" onClick={() => showAll(true)}>
          ดูอีก {parties.length - shown.length} ประกาศ
          <ChevronDown size={16} aria-hidden />
        </button>
      )}
      {add && !over && (
        <button className="partyAdd" onClick={add}>
          <Plus size={17} aria-hidden /> ลงประกาศ
        </button>
      )}
    </section>
  );
}

// A cup that somebody is looked for, or one that is taken.
export function Cup({ name, wanted }: { name: string; wanted: boolean }) {
  return (
    <i
      className="cup"
      data-wanted={wanted}
      role="img"
      aria-label={(wanted ? "หาเพื่อนเอา " : "มีคนเอาแล้ว ") + name}
    >
      {wanted ? "หา" : <Check aria-hidden />}
    </i>
  );
}
