"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { Station } from "@/content/events";
import { eventDays, type Planner } from "@/lib/planner";
import { useSchedule } from "../useSchedule";
import { daysName } from "./days";
import { selectPlanner, usePlannerSelection } from "./location";
import { usePlanners } from "./usePlanners";
import "./rounds.css";

// The event on top, the next one with rounds unless the address names another, and its rounds below.
export function PlanShell({
  planners,
  at = "/planner",
  none,
  children,
}: {
  planners?: Planner[];
  // The page this is on, and what it shows when no event has rounds for it.
  at?: string;
  none?: ReactNode;
  // The last one says whether the address may leave this event out.
  children: (event: Station, planner: Planner, first: boolean) => ReactNode;
}) {
  const { ready, next, past } = useSchedule();
  const plannerOf = usePlanners(planners);
  const queryEvent = useSearchParams()?.get("event");
  const selection = usePlannerSelection();
  const wanted = at === "/planner" ? selection.event : queryEvent;
  const still = useReducedMotion();
  if (!ready) return <div className="eventLoading" aria-busy="true" />;
  const has = (e: Station) =>
    Boolean(plannerOf(e)?.groups.some((g) => g.rounds.length));
  const coming = next.filter((e) => !e.promo);
  const planned = coming.filter(has);
  const event =
    [...coming, ...past].find((e) => String(e.id) === wanted) ??
    planned[0] ??
    coming[0];
  if (none && !(event && has(event))) return <>{none}</>;
  if (!event)
    return (
      <div className="planWait">
        <CalendarDays size={34} aria-hidden />
        <h2>ยังไม่มีงานถัดไปของแพรว</h2>
        <p>ประกาศงานใหม่เมื่อไหร่ ตารางจะขึ้นที่นี่</p>
      </div>
    );
  const choices = planned.includes(event) ? planned : [event, ...planned];
  const planner = plannerOf(event);
  const source = planner?.source ?? event.source;
  return (
    <div className="planPage">
      {choices.length > 1 && (
        <nav className="planEvents" aria-label="เลือกงาน">
          {choices.map((e) => (
            <Link
              key={e.id}
              href={
                at === "/planner"
                  ? at
                  : at + "?event=" + encodeURIComponent(String(e.id))
              }
              onNavigate={
                at === "/planner"
                  ? (navigation) => {
                      navigation.preventDefault();
                      selectPlanner({ event: String(e.id) });
                    }
                  : undefined
              }
              replace
              scroll={false}
              aria-current={e === event ? "page" : undefined}
            >
              {e === event && (
                <motion.i
                  layoutId="planEvent"
                  transition={
                    still
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 36 }
                  }
                  aria-hidden
                />
              )}
              <span>{plannerOf(e)?.name ?? e.title}</span>
            </Link>
          ))}
        </nav>
      )}
      <div className="planEvent">
        <Image
          src={event.image ?? "/events/" + event.id + ".webp"}
          width={640}
          height={640}
          sizes="120px"
          alt=""
        />
        <div>
          <h2>{event.title}</h2>
          <p>
            <CalendarDays size={16} aria-hidden /> {daysName(eventDays(event))}
          </p>
          <p>
            <MapPin size={16} aria-hidden /> <span>{event.venue}</span>
          </p>
        </div>
        {source && (
          <a href={source} target="_blank" rel="noopener noreferrer">
            <span>ดูประกาศ</span> <ArrowUpRight size={15} aria-hidden />
          </a>
        )}
      </div>
      {planner && has(event) ? (
        children(event, planner, event === planned[0])
      ) : (
        <div className="planWait">
          <h2>ยังไม่ประกาศตาราง</h2>
          <p>ตารางออกเมื่อไหร่ รอบของแพรวจะขึ้นที่หน้านี้</p>
          <Link className="btn" href="/schedule">
            ดูตารางงานทั้งหมด
          </Link>
        </div>
      )}
    </div>
  );
}
