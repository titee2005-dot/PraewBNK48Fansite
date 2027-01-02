"use client";
import { useState } from "react";
import { ChevronRight, Star } from "lucide-react";
import { Face } from "./Face";
import { MemberPicker } from "./MemberPicker";
import type { Plan } from "./PlannerPage";

// As many faces as fit beside each other on a phone.
const room = 7;

// Who a fan chose, each in a ring of the colour that they have in the table. A face opens the rounds
// of that member alone, another tap goes back to everybody.
export function WhoBar({
  people,
  watched,
  alone,
  show,
}: {
  people: string[];
  watched: Plan["watched"];
  alone?: string;
  show: (name?: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const [every, setEvery] = useState(false);
  const chosen = [...watched];
  const more = every || chosen.length <= room ? 0 : chosen.length - (room - 1);
  return (
    <>
      {chosen.length ? (
        <div className="whoPick">
          <div
            className="whoFaces"
            role="group"
            aria-label="ดูรอบของคนเดียว"
            data-alone={Boolean(alone)}
          >
            {chosen.slice(0, chosen.length - more).map(([name, hue]) => (
              <button
                key={name}
                data-who={hue}
                aria-label={"รอบของ " + name}
                aria-pressed={name === alone}
                onClick={() => show(name === alone ? undefined : name)}
              >
                <Face name={name} size={26} />
              </button>
            ))}
            {more > 0 && (
              <button
                aria-label={`แสดงอีก ${more} คน`}
                onClick={() => setEvery(true)}
              >
                +{more}
              </button>
            )}
          </div>
          <button
            className="whoEdit"
            onClick={() => (alone ? show() : setPicking(true))}
          >
            {alone ? (
              "ตารางรวม"
            ) : (
              <>
                แก้ไข <ChevronRight size={18} aria-hidden />
              </>
            )}
          </button>
        </div>
      ) : (
        <button className="whoPick" onClick={() => setPicking(true)}>
          <Star size={18} aria-hidden />
          <strong>เลือกเมมเบอร์ที่อยากดู</strong>
          <ChevronRight size={18} aria-hidden />
        </button>
      )}
      {picking && (
        <MemberPicker
          people={people}
          watched={watched}
          close={() => setPicking(false)}
        />
      )}
    </>
  );
}
