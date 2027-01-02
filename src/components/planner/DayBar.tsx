import { dayName } from "./days";

// Which day, when there is more than one. `count` tells how much is on a day.
export function DayBar({
  days,
  day,
  choose,
  count,
}: {
  days: string[];
  day: string;
  choose: (day: string) => void;
  count?: (day: string) => number;
}) {
  if (days.length < 2) return null;
  return (
    <div className="dayBar" role="group" aria-label="วัน">
      {days.map((d) => {
        const n = count?.(d);
        return (
          <button key={d} aria-pressed={d === day} onClick={() => choose(d)}>
            {dayName(d)}
            {!!n && <b aria-label={n + " ประกาศ"}>{n}</b>}
          </button>
        );
      })}
    </div>
  );
}
