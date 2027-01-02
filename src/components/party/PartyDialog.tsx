"use client";
import { useState } from "react";
import { ArrowUpRight, Check, Pencil, Share2, Trash2 } from "lucide-react";
import { isClosed, type PartyRound } from "@/lib/planner";
import { channels, contactOf, linkOf, type Party } from "@/party/party";
import { Closes } from "../planner/Closes";
import { dayName, hours } from "../planner/days";
import { Face } from "../planner/Face";
import { Popup } from "../planner/Popup";
import type { Send } from "./useParties";

// One party: who takes what, and where to write to. Its writer marks here who was found.
export function PartyDialog({
  party,
  round,
  now,
  mine,
  send,
  edit,
  close,
}: {
  party: Party;
  // Missing when the round was taken off the timetable.
  round?: PartyRound;
  now: number;
  mine: boolean;
  send: Send;
  edit: (round: PartyRound) => void;
  close: () => void;
}) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  async function change(next: Party, remove = false) {
    setBusy(true);
    const { problem } = await send(next, remove);
    setBusy(false);
    setProblem(problem ?? "");
    if (remove && !problem) close();
  }
  // To X, LINE or wherever a phone can send it. Where there is no such menu the words are copied.
  async function share(round: PartyRound) {
    const query = new URLSearchParams({ event: party.event, party: party.id });
    const url = location.origin + "/hachicha?" + query;
    const text = [
      `หาตี้ ${round.group.sells?.name} ${dayName(round.day)} ${hours(round)}`,
      `หาเพื่อนเอา ${party.seek.join(", ")} · ${party.bills} บิล`,
    ].join("\n");
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(text + "\n" + url);
      setCopied(true);
    } catch (error) {
      // Closing the menu is not a failure.
      if ((error as Error).name !== "AbortError")
        setProblem("แชร์ไม่สำเร็จ ลองอีกครั้ง");
    }
  }
  const open = party.seek.length > 0;
  const sharing = round && open && (
    <button
      className={mine ? "planPrimary" : "partyShare"}
      aria-label="แชร์"
      onClick={() => share(round)}
    >
      <Share2 size={18} aria-hidden />
      {mine && "แชร์หาเพื่อน"}
    </button>
  );
  const found = (name: string) =>
    change(
      party.seek.includes(name)
        ? {
            ...party,
            seek: party.seek.filter((n) => n !== name),
            met: [...party.met, name],
          }
        : {
            ...party,
            seek: [...party.seek, name],
            met: party.met.filter((n) => n !== name),
          },
    );
  const names = round?.members ?? [...party.own, ...party.met, ...party.seek];
  return (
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
          const look = (
            <>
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
            </>
          );
          return mine && !own ? (
            <button
              key={name}
              data-wanted={wanted}
              aria-pressed={!wanted}
              disabled={busy}
              onClick={() => found(name)}
            >
              {look}
            </button>
          ) : (
            <div key={name} data-wanted={wanted}>
              {look}
            </div>
          );
        })}
      </div>
      {mine && (
        <p className="partyHint">
          {open ? "ได้เพื่อนแล้ว แตะที่รูปเมมเบอร์คนนั้น" : "ครบตี้แล้ว คนอื่นไม่เห็นประกาศนี้"}
        </p>
      )}
      <p className="partyNote">
        <b>{party.bills} บิล</b>
        {party.note && <span>{party.note}</span>}
      </p>
      {problem && (
        <p className="partyFailed" role="alert">
          {problem}
        </p>
      )}
      {copied && (
        <p className="partyHint" role="status">
          คัดลอกแล้ว วางส่งให้เพื่อนได้เลย
        </p>
      )}
      {mine && sharing}
      <div className="pickButtons">
        {mine ? (
          <>
            <button
              className="pickOut"
              disabled={busy}
              onClick={() => {
                if (confirm("ลบประกาศนี้?")) void change(party, true);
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
            {sharing}
          </>
        ) : (
          <p className="partyFull">ตี้นี้ครบแล้ว</p>
        )}
      </div>
    </Popup>
  );
}
