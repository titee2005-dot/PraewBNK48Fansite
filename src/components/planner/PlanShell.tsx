"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import type { Station } from "@/content/events";
import { eventDays, type Planner } from "@/lib/planner";
import { Dropdown } from "../Dropdown";
import { useSchedule } from "../useSchedule";
import { daysName } from "./days";
import { usePlanners } from "./usePlanners";
import "./rounds.css";

// The event on top, the next one with rounds unless the address names another, and its rounds below.
export function PlanShell({
  planners,
  children,
}: {
  planners?: Planner[];
  children: (event: Station, planner: Planner) => ReactNode;
}) {
  const { ready, next, past } = useSchedule();
  const plannerOf = usePlanners(planners);
  const router = useRouter();
  const wanted = useSearchParams()?.get("event");
  if (!ready) return <div className="eventLoading" aria-busy="true" />;
  const has = (e: Station) =>
    Boolean(plannerOf(e)?.groups.some((g) => g.rounds.length));
  const coming = next.filter((e) => !e.promo);
  const planned = coming.filter(has);
  const event =
    [...coming, ...past].find((e) => String(e.id) === wanted) ??
    planned[0] ??
    coming[0];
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
        <Dropdown
          label="งาน"
          className="planEvents"
          name={(id) => choices.find((e) => String(e.id) === id)?.title ?? id}
          value={String(event.id)}
          options={choices.map((e) => String(e.id))}
          change={(id) =>
            router.replace("/planner?event=" + encodeURIComponent(id), {
              scroll: false,
            })
          }
        />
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
            ดูประกาศ <ArrowUpRight size={15} aria-hidden />
          </a>
        )}
      </div>
      {planner && has(event) ? (
        children(event, planner)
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
