"use client";
import { events as fixed, type Station } from "@/content/events";
import { plannerFor, type Planner } from "@/lib/planner";
import { useSiteContent } from "../SiteContent";

// Finds the planner of an event. The site content has Praew's rounds only, see onlyPraew.
export function usePlanners(full?: Planner[]) {
  const { planners, events, auto, hidden } = useSiteContent();
  return (event: Station) =>
    plannerFor(event, full ?? planners, [...events, ...auto, ...fixed], hidden);
}
