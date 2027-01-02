"use client";
import { useState } from "react";
import { Search, Star } from "lucide-react";
import { teamsOf } from "@/content/members";
import { Face } from "./Face";
import type { Plan } from "./PlannerPage";
import { Popup } from "./Popup";
import { setWatched, watch } from "./store";

// Who stands out in the timetable: everybody at the event by group and generation, on or off with
// a tap.
export function MemberPicker({
  people,
  watched,
  close,
}: {
  people: string[];
  watched: Plan["watched"];
  close: () => void;
}) {
  const [find, setFind] = useState("");
  const [only, setOnly] = useState("");
  const [gen, setGen] = useState(0);
  const teams = teamsOf(people);
  const team = teams.find((t) => t.team === only) ?? teams[0];
  // A name is looked for in every group.
  const word = find.trim().toLowerCase();
  const shown = (word ? teams : [team]).flatMap(({ team, gens }) =>
    gens
      .filter((g) => word || !gen || g.gen === gen)
      .map((g) => ({
        title: g.gen ? `${team} Gen ${g.gen}` : team,
        names: g.names.filter((name) => name.toLowerCase().includes(word)),
      }))
      .filter(({ names }) => names.length),
  );
  return (
    <Popup name="เลือกเมมเบอร์" className="whoDialog" close={close}>
      <h2>เลือกเมมเบอร์</h2>
      <div className="whoTools">
        <label>
          <Search size={18} aria-hidden />
          <input
            type="search"
            name="member"
            autoComplete="off"
            spellCheck={false}
            aria-label="ค้นหาเมมเบอร์"
            placeholder="ค้นหาชื่อ"
            value={find}
            onChange={(e) => setFind(e.target.value)}
          />
        </label>
        {!word && teams.length > 1 && (
          <div className="dayBar" role="group" aria-label="วง">
            {teams.map((t) => (
              <button
                key={t.team}
                aria-pressed={t === team}
                onClick={() => {
                  setOnly(t.team);
                  setGen(0);
                }}
              >
                {t.team}
              </button>
            ))}
          </div>
        )}
        {!word && team.gens.length > 1 && (
          <div className="dayBar" role="group" aria-label="รุ่น">
            {[0, ...team.gens.map((g) => g.gen)].map((g) => (
              <button
                key={g}
                aria-pressed={g === gen}
                onClick={() => setGen(g)}
              >
                {g ? `Gen ${g}` : "ทุกรุ่น"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="whoList">
        {shown.map(({ title, names }) => (
          <section key={title} aria-label={title}>
            <h3>{title}</h3>
            <ul>
              {names.map((name) => {
                const on = watched.has(name);
                return (
                  <li key={name}>
                    <button
                      aria-pressed={on}
                      data-who={watched.get(name)}
                      onClick={() => watch(name)}
                    >
                      <Face name={name} size={52} />
                      {on && <Star aria-hidden />}
                      {name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {!shown.length && <p>ไม่พบชื่อนี้ในตาราง</p>}
      </div>
      <div className="whoDone">
        {watched.size > 0 && (
          <button className="planClear" onClick={() => setWatched([])}>
            ล้าง
          </button>
        )}
        <button className="planPrimary" onClick={close}>
          {watched.size ? `ดูในตาราง (${watched.size} คน)` : "ดูในตาราง"}
        </button>
      </div>
    </Popup>
  );
}
