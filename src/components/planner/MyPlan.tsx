"use client";
import { CalendarHeart, Trash2 } from "lucide-react";
import type { Station } from "@/content/events";
import { bandsOf, costsOf, daysOf, type Planner } from "@/lib/planner";
import { Costs } from "./Costs";
import { DayBox } from "./DayBox";
import { money } from "./days";
import { KeepPicture } from "./KeepPicture";
import type { Plan } from "./PlannerPage";
import { PlanRow } from "./PlanRow";

// The rounds a fan picked: a card for each day and in it a row for each time. What they cost is
// added up below.
export function MyPlan({
  planner,
  event,
  plan,
  clear,
  find,
}: {
  planner: Planner;
  event: Station;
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
  const sums = costsOf(planner, chosen, plan.picks);
  return (
    <>
      <div className="dayBoxes">
        {daysOf(chosen).map((day) => {
          const list = chosen.filter((s) => s.day === day);
          return (
            <DayBox key={day} day={day} note={list.length + " รอบ"}>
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
      <Costs planner={planner} slots={chosen} picks={plan.picks} />
      <div className="planBar">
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
          total={[
            `รวม ${chosen.length} รอบ`,
            sums.tickets && money.format(sums.tickets) + " ใบ",
            ...sums.extras.map(({ sale, count }) =>
              [sale.name, money.format(count), sale.unit].join(" "),
            ),
          ]
            .filter(Boolean)
            .join(" · ")}
          cost={
            sums.total > 0
              ? `${sums.about ? "ประมาณ " : ""}${money.format(sums.total)} บาท`
              : undefined
          }
        />
      </div>
    </>
  );
}
