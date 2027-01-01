"use client";
import { CalendarHeart, Trash2 } from "lucide-react";
import type { Station } from "@/content/events";
import { bandsOf, daysOf, type Planner, type Slot } from "@/lib/planner";
import { DayBox } from "./DayBox";
import { KeepPicture } from "./KeepPicture";
import type { Plan } from "./PlannerPage";
import { PlanRow } from "./PlanRow";

// The rounds a fan picked: a card for each day and in it a row for each time, with the tickets
// they take.
export function MyPlan({
  planner,
  event,
  total,
  plan,
  clear,
  find,
}: {
  planner: Planner;
  event: Station;
  total: (slots: Slot[]) => string;
  plan: Plan;
  clear: () => void;
  find: () => void;
}) {
  const { chosen } = plan;
  if (!chosen.length)
    return (
      <div className="planWait">
        <CalendarHeart size={32} aria-hidden />
        <h2>ยังไม่มีรอบในแผน</h2>
        <p>แตะชื่อเมมเบอร์ในตารางเพื่อเพิ่มลงแผน แผนจะเก็บไว้ในเครื่องนี้</p>
        <button className="planPrimary" onClick={find}>
          เปิดตาราง
        </button>
      </div>
    );
  const days = daysOf(chosen);
  return (
    <>
      <div className="dayBoxes">
        {days.map((day) => {
          const list = chosen.filter((s) => s.day === day);
          return (
            <DayBox key={day} day={day} note={total(list)}>
              {bandsOf(list).map((band) => (
                <PlanRow
                  key={band.start + band.end}
                  planner={planner}
                  band={band}
                  plan={plan}
                />
              ))}
            </DayBox>
          );
        })}
      </div>
      <div className="planBar">
        {/* A single day says it already. */}
        {days.length > 1 && (
          <span>
            รวมทุกวัน <strong>{total(chosen)}</strong>
          </span>
        )}
        <button
          className="planClear"
          onClick={() => {
            if (confirm("ล้างแผนทั้งหมด?")) clear();
          }}
        >
          <Trash2 size={16} aria-hidden /> ล้าง
        </button>
        <KeepPicture
          title={["แผน", "ของฉัน"]}
          planner={planner}
          event={event}
          slots={chosen}
          picks={plan.picks}
          total={"รวม " + total(chosen)}
        />
      </div>
    </>
  );
}
