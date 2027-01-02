import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { endOf, partyRounds, type Planner } from "@/lib/planner";
import { fromPlanner } from "../party/BackToPlanner";
import { lookOf } from "./look";

// To the page where fans find others to share a bill with, as long as there is a round left for it.
export function PartyLink({ planner, now }: { planner: Planner; now: number }) {
  const round = partyRounds(planner).find((r) => endOf(r) > now);
  if (!round) return null;
  const { tone, Sign } = lookOf(planner, round.group);
  return (
    <Link
      className="partyLink"
      data-tone={tone}
      href={{ pathname: "/hachicha", query: { event: planner.event } }}
      onClick={fromPlanner}
    >
      <Sign size={19} aria-hidden /> หาตี้ {round.group.sells!.name}
      <ChevronRight size={18} aria-hidden />
    </Link>
  );
}
