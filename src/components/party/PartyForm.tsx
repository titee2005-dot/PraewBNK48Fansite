"use client";
import { useState, type FormEvent } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { longestName } from "@/countdown/limits";
import type { PartyRound } from "@/lib/planner";
import {
  channels,
  handleFrom,
  longestNote,
  mostBills,
  type Channel,
  type Party,
} from "@/party/party";
import { dayName, hours } from "../planner/days";
import { Face } from "../planner/Face";
import { Popup } from "../planner/Popup";
import { keepMe, type Me } from "./own";
import type { Send } from "./useParties";

// A new party for a round, or one of this visitor's own to change.
export function PartyForm({
  event,
  me,
  round,
  party,
  send,
  done,
  close,
}: {
  event: string;
  me: Me;
  round: PartyRound;
  party?: Party;
  send: Send;
  // Called with the party once it is up.
  done: (id: string) => void;
  close: () => void;
}) {
  // Members who came into the round since then are looked for.
  const [own, setOwn] = useState(
    () => party?.own.filter((name) => round.members.includes(name)) ?? [],
  );
  // Who was found already, as marked on the party or here.
  const [met, setMet] = useState(
    () => party?.met.filter((name) => round.members.includes(name)) ?? [],
  );
  // A tap takes a member or leaves them. Where a party is changed, those who are looked for are
  // found first, as that is what most come for.
  function tap(name: string) {
    const without = (list: string[]) => list.filter((n) => n !== name);
    const isOurs = own.includes(name);
    const isMet = met.includes(name);
    setOwn(isOurs || (party && !isMet) ? without(own) : [...own, name]);
    setMet(party && !isOurs && !isMet ? [...met, name] : without(met));
  }
  const [bills, setBills] = useState(party?.bills ?? 1);
  const [name, setName] = useState(party?.name ?? me.name);
  const [by, setBy] = useState<Channel>(party?.by ?? me.by);
  const [contact, setContact] = useState(party?.contact ?? me.contact);
  const [note, setNote] = useState(party?.note ?? "");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const handle = handleFrom(by, contact);
    const wrong = !own.length
      ? "แตะเมมเบอร์ที่เราจะเอาก่อนนะ"
      : own.length === round.members.length
        ? "เหลือเมมเบอร์ที่อยากหาเพื่อนไว้อย่างน้อย 1 คนนะ"
        : !name.trim()
          ? "ใส่ชื่อก่อนนะ"
          : !handle
            ? `ใส่ชื่อ ${channels[by].name} ให้ถูกก่อนนะ`
            : "";
    setProblem(wrong);
    if (wrong) return;
    setBusy(true);
    const rest = round.members.filter((n) => !own.includes(n));
    const { problem, id } = await send({
      ...{ id: party?.id, event, round: round.key, bills, note, by },
      ...{ own, met, seek: rest.filter((n) => !met.includes(n)) },
      ...{ name: name.trim(), contact: handle },
    });
    setBusy(false);
    if (problem) return setProblem(problem);
    keepMe({ name: name.trim(), by, contact: handle });
    done(id);
  }
  return (
    <Popup
      name="ลงประกาศหาตี้"
      tone={round.group.tone}
      className="partyDialog"
      close={close}
    >
      <form onSubmit={submit} noValidate>
        <div>
          <h2>{party ? "แก้ประกาศ" : "หาตี้"}</h2>
          <p className="partyWhen">
            {dayName(round.day)} · {hours(round)}
          </p>
        </div>
        <fieldset>
          <legend>
            {party ? "แตะเพื่อเปลี่ยนว่าใครได้แล้ว" : "แตะเมมเบอร์ที่เราจะเอา"}
          </legend>
          <div className="partyCups">
            {round.members.map((member) => {
              const ours = own.includes(member);
              const found = met.includes(member);
              return (
                <button
                  type="button"
                  key={member}
                  aria-pressed={ours || found}
                  data-wanted={own.length > 0 && !ours && !found}
                  onClick={() => tap(member)}
                >
                  <Face name={member} size={64} />
                  <b>{member}</b>
                  <small>
                    {(ours || found) && <Check size={14} aria-hidden />}
                    {ours
                      ? "ของเรา"
                      : found
                        ? "มีแล้ว"
                        : own.length
                          ? "หาเพื่อน"
                          : "–"}
                  </small>
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="pickTimes">
          <span>จำนวนบิล</span>
          <button
            type="button"
            aria-label="ลดจำนวนบิล"
            disabled={bills === 1}
            onClick={() => setBills(bills - 1)}
          >
            <Minus size={18} />
          </button>
          <output aria-label="จำนวนบิล">{bills}</output>
          <button
            type="button"
            aria-label="เพิ่มจำนวนบิล"
            disabled={bills === mostBills}
            onClick={() => setBills(bills + 1)}
          >
            <Plus size={18} />
          </button>
        </div>
        <input
          className="partyField"
          aria-label="ชื่อ"
          placeholder="ชื่อเล่น"
          maxLength={longestName}
          autoComplete="nickname"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="partyContact">
          <div role="group" aria-label="ช่องทางติดต่อ">
            {(Object.keys(channels) as Channel[]).map((id) => (
              <button
                type="button"
                key={id}
                aria-pressed={id === by}
                onClick={() => setBy(id)}
              >
                {channels[id].name}
              </button>
            ))}
          </div>
          <label>
            {by !== "line" && <span aria-hidden>@</span>}
            <input
              aria-label={"ชื่อ " + channels[by].name}
              placeholder={
                by === "line" ? "LINE ID" : "ชื่อ " + channels[by].name
              }
              maxLength={200}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
          </label>
        </div>
        <input
          className="partyField"
          aria-label="หมายเหตุ"
          placeholder="หมายเหตุ (ไม่ใส่ก็ได้)"
          maxLength={longestNote}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {problem && (
          <p className="partyFailed" role="alert">
            {problem}
          </p>
        )}
        <div className="pickButtons">
          <button className="planPrimary" disabled={busy}>
            {busy ? "กำลังส่ง…" : party ? "บันทึก" : "ลงประกาศ"}
          </button>
        </div>
        <p className="partyTip">ทุกคนเห็นชื่อและช่องทางติดต่อ จนกว่าจะจบรอบ</p>
      </form>
    </Popup>
  );
}
