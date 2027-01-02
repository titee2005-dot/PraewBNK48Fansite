"use client";
import { useState } from "react";
import { ArrowUpRight, Check, Pencil, Share2, Trash2 } from "lucide-react";
import { isClosed, type PartyRound } from "@/lib/planner";
import { channels, contactOf, linkOf, type Party } from "@/party/party";
import { Closes } from "../planner/Closes";
import { dayName, hours } from "../planner/days";
import { Face } from "../planner/Face";
import { Popup } from "../planner/Popup";
import { ShareParty } from "./ShareParty";
import type { Send } from "./useParties";
import { ask } from "../ask";

// One party: who takes what, and where to write to. Its writer changes that in the form only, so
// nobody is marked as found by a stray tap.
export function PartyDialog({
  party,
  round,
  event,
  now,
  mine,
  send,
  edit,
  close,
}: {
  party: Party;
  // Missing when the round was taken off the timetable.
  round?: PartyRound;
  // The name of the event.
  event: string;
  now: number;
  mine: boolean;
  send: Send;
  edit: (round: PartyRound) => void;
  close: () => void;
}) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [sharing, share] = useState(false);
  async function change(next: Party, remove = false) {
    setBusy(true);
    const { problem } = await send(next, remove);
    setBusy(false);
    setProblem(problem ?? "");
    if (remove && !problem) close();
  }
  const open = party.seek.length > 0;
  const shareButton = round && open && (
    <button
      className={mine ? "planPrimary" : "partyShare"}
      aria-label="แชร์"
      aria-haspopup="dialog"
      onClick={() => share(true)}
    >
      <Share2 size={18} aria-hidden />
      {mine && "แชร์หาเพื่อน"}
    </button>
  );
  const names = round?.members ?? [...party.own, ...party.met, ...party.seek];
  return (
    <>
      <Popup
        name={"ประกาศของ " + party.name}
        tone={round?.group.tone}
        className="partyDialog"
        close={close}
      >
        <div>
          <h2>{party.name}</h2>
          {round && (
            <p className="partyWhen">
              {dayName(round.day)} · {hours(round)}
              <Closes at={round.closes} over={isClosed(round, now)} />
            </p>
          )}
        </div>
        <div className="partyCups">
          {names.map((name) => {
            const wanted = party.seek.includes(name);
            const own = party.own.includes(name);
            return (
              <div key={name} data-wanted={wanted}>
                <Face name={name} size={64} />
                <b>{name}</b>
                <small>
                  {wanted ? (
                    "หาเพื่อน"
                  ) : (
                    <>
                      <Check size={14} aria-hidden />
                      {own && mine ? "ของเรา" : "มีแล้ว"}
                    </>
                  )}
                </small>
              </div>
            );
          })}
        </div>
        {mine && !open && <p className="partyHint">ครบตี้แล้ว คนอื่นไม่เห็นประกาศนี้</p>}
        <p className="partyNote">
          <b>{party.bills} บิล</b>
          {party.note && <span>{party.note}</span>}
        </p>
        {problem && (
          <p className="partyFailed" role="alert">
            {problem}
          </p>
        )}
        {mine && shareButton}
        <div className="pickButtons">
          {mine ? (
            <>
              <button
                className="pickOut"
                disabled={busy}
                onClick={async () => {
                  if (await ask("ลบประกาศนี้?", "ลบ")) void change(party, true);
                }}
              >
                <Trash2 size={17} aria-hidden /> ลบ
              </button>
              {round && (
                <button
                  className="pickOut"
                  disabled={busy}
                  onClick={() => edit(round)}
                >
                  <Pencil size={17} aria-hidden /> แก้ไข
                </button>
              )}
            </>
          ) : open ? (
            <>
              <a
                className="planPrimary"
                href={linkOf(party)}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                <span>
                  ทัก {contactOf(party)} ใน {channels[party.by].name}
                </span>
                <ArrowUpRight size={18} aria-hidden />
              </a>
              {shareButton}
            </>
          ) : (
            <p className="partyFull">ตี้นี้ครบแล้ว</p>
          )}
        </div>
      </Popup>
      {sharing && round && (
        <ShareParty
          party={party}
          round={round}
          event={event}
          close={() => share(false)}
        />
      )}
    </>
  );
}
