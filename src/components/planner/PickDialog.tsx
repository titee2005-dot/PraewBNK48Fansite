"use client";
import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, Trash2, UsersRound } from "lucide-react";
import {
  endOf,
  isClosed,
  partyRounds,
  placeOf,
  ticketsOf,
  timesOf,
  type Planner,
  type Slot,
} from "@/lib/planner";
import { fromPlanner } from "../party/BackToPlanner";
import { dayName, hours, money } from "./days";
import { Closes } from "./Closes";
import { Face } from "./Face";
import { lookOf } from "./look";
import { Popup } from "./Popup";

// A tap on a name: how many times, and what it costs.
export function PickDialog({
  planner,
  slot,
  picked,
  now,
  set,
  close,
}: {
  planner: Planner;
  slot: Slot;
  picked?: number[];
  now: number;
  set: (times: number[]) => void;
  close: () => void;
}) {
  const { group } = slot;
  const { tone, Sign } = lookOf(planner, group);
  const { sells } = group;
  const kinds = group.options.length
    ? group.options.map((o) => ({
        name: o.name || "จำนวนรอบ",
        about: o.tickets + " ใบต่อรอบ",
      }))
    : sells
      ? [
          {
            name: "จำนวน" + sells.unit,
            about:
              sells.price &&
              `${sells.like ? "เริ่มต้น " : ""}${money.format(sells.price)} บาท/${sells.unit}`,
          },
        ]
      : [];
  // One time of the first kind is what most people want.
  const [times, setTimes] = useState(() =>
    kinds.length
      ? kinds.map((_, i) => picked?.[i] ?? (picked || i ? 0 : 1))
      : [1],
  );
  const tickets = ticketsOf(group, times);
  const party = partyRounds(planner).find(
    (r) =>
      r.group === group &&
      r.day === slot.day &&
      r.start === slot.start &&
      endOf(r) > now,
  );
  return (
    <Popup name={slot.member + " " + group.activity} tone={tone} close={close}>
      <div className="pickHead">
        <Face name={slot.member} size={92} />
        <div>
          <h2>{slot.member}</h2>
          <p className="pickActivity">
            <Sign size={18} aria-hidden /> {placeOf(slot)}
          </p>
          <p>
            {dayName(slot.day)} · {hours(slot)}
          </p>
          <Closes at={slot.closes} over={isClosed(slot, now)} />
        </div>
      </div>
      {group.note && <p className="pickNote">{group.note}</p>}
      {party && (
        <Link
          className="pickParty"
          href={{
            pathname: "/hachicha",
            query: { event: planner.event, round: party.key },
          }}
          onClick={fromPlanner}
        >
          <UsersRound size={18} aria-hidden /> หาตี้รอบนี้
        </Link>
      )}
      {kinds.map(({ name, about }, i) => {
        const step = (by: number) =>
          setTimes((times) =>
            times.map((n, j) =>
              j === i ? Math.min(99, Math.max(0, n + by)) : n,
            ),
          );
        return (
          <div className="pickTimes" key={i}>
            <span>
              {name}
              {about && <small>{about}</small>}
            </span>
            <button
              aria-label={"ลด " + name}
              disabled={!times[i]}
              onClick={() => step(-1)}
            >
              <Minus size={18} />
            </button>
            <output aria-label={name}>{times[i]}</output>
            <button aria-label={"เพิ่ม " + name} onClick={() => step(1)}>
              <Plus size={18} />
            </button>
          </div>
        );
      })}
      {group.options.length > 0 && (
        <p className="pickSum" aria-live="polite">
          ใช้ <b>{tickets} ใบ</b>
          {planner.price && ` (${money.format(tickets * planner.price)} บาท)`}
        </p>
      )}
      <div className="pickButtons">
        {picked && (
          <button
            className="pickOut"
            onClick={() => {
              set([]);
              close();
            }}
          >
            <Trash2 size={17} aria-hidden /> เอาออก
          </button>
        )}
        {(!picked || kinds.length > 0) && (
          <button
            className="planPrimary"
            disabled={!timesOf(times)}
            onClick={() => {
              set(times);
              close();
            }}
          >
            {picked ? "บันทึก" : "เพิ่มลงแผน"}
          </button>
        )}
      </div>
    </Popup>
  );
}
