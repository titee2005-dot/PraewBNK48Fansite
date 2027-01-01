import { closesOf, isClosed, type Slot } from "@/lib/planner";

// When a round takes nobody more: the time a fan must not miss, so it looks the same in every view.
export function Closes({ at, over }: { at?: string; over: boolean }) {
  if (!at) return null;
  return (
    <span className="closes" data-over={over}>
      {over ? (
        "ปิดรอบแล้ว"
      ) : (
        <>
          ปิดรอบ <b>{at}</b>
        </>
      )}
    </span>
  );
}
// The same for everybody of one time.
export const BandCloses = ({ slots, now }: { slots: Slot[]; now: number }) => (
  <Closes
    at={closesOf(slots)}
    over={slots.every((s) => !s.closes || isClosed(s, now))}
  />
);
