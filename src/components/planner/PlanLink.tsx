"use client";
import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Station } from "@/content/events";
import { praew, slotsOf } from "@/lib/planner";
import { useToday } from "../useToday";
import { Face } from "./Face";
import { selectPlanner } from "./location";
import { usePlanners } from "./usePlanners";
import "./planLink.css";

// Under a ticket once Praew's rounds are known, until the event is over.
export function PlanLink({ event }: { event: Station }) {
  const today = useToday();
  const planner = usePlanners()(event);
  const count = planner ? slotsOf(planner).length : 0;
  if (!count || !today || (event.endDate ?? event.date) < today) return null;
  return (
    <Link
      className="planLink"
      style={{ "--event": planner?.color } as CSSProperties}
      href="/planner"
      onNavigate={() => selectPlanner({ event: String(event.id) })}
    >
      <Face name={praew} size={30} />
      <strong lang="en">Praew’s Schedule</strong>
      <span>{count} รอบ</span>
      <ArrowRight size={17} aria-hidden />
    </Link>
  );
}
