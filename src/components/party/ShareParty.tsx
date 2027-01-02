"use client";
import { useCallback, useState } from "react";
import { Check, Link2 } from "lucide-react";
import type { PartyRound } from "@/lib/planner";
import { channels, contactOf, type Party } from "@/party/party";
import { dayName, hours } from "../planner/days";
import { faceOf } from "../planner/Face";
import { ShareDialog } from "../planner/ShareDialog";
import { drawParty, looks, type LookName, type PartyPicture } from "./pictures";

const choices = Object.entries(looks).map(
  ([id, [name]]) => [id, name] as [LookName, string],
);

// A party as a picture to share, and its link for a post beside it.
export function ShareParty({
  party,
  round,
  event,
  mine,
  close,
}: {
  party: Party;
  round: PartyRound;
  // The name of the event.
  event: string;
  mine: boolean;
  close: () => void;
}) {
  // As it was when the window opened.
  const [picture] = useState<PartyPicture>(() => ({
    title: "หาตี้ " + round.group.sells?.name,
    event,
    day: dayName(round.day),
    start: round.start,
    end: round.end,
    closes: round.closes ?? "",
    cups: round.members.map((name) => ({
      name,
      face: faceOf(name),
      wanted: party.seek.includes(name),
    })),
    name: party.name,
    bills: party.bills + " บิล",
    note: party.note,
    // A picture stays when the party is gone, so how to reach somebody is only on their own.
    contact: mine
      ? `ทัก ${contactOf(party)} ใน ${channels[party.by].name}`
      : `ดูวิธีติดต่อที่ ${location.host}/hachicha`,
  }));
  const draw = useCallback(
    (look: LookName) => drawParty(look, picture),
    [picture],
  );
  const [copied, setCopied] = useState<boolean>();
  async function copy() {
    const query = new URLSearchParams({ event: party.event, party: party.id });
    const words = [
      `${picture.title} ${picture.day} ${hours(round)}`,
      `หาเพื่อนเอา ${party.seek.join(", ")} · ${picture.bills}`,
      location.origin + "/hachicha?" + query,
    ];
    await navigator.clipboard.writeText(words.join("\n")).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  }
  return (
    <ShareDialog
      title="แชร์หาตี้"
      looks={choices}
      draw={draw}
      file={["hachicha", round.day, round.start.replace(":", "")].join("-")}
      className="shareParty"
      more={
        <button className="shareLink" onClick={copy} aria-live="polite">
          {copied ? (
            <Check size={16} aria-hidden />
          ) : (
            <Link2 size={17} aria-hidden />
          )}
          {copied ? "คัดลอกแล้ว" : copied === false ? "คัดลอกไม่ได้" : "คัดลอกลิงก์"}
        </button>
      }
      close={close}
    />
  );
}
