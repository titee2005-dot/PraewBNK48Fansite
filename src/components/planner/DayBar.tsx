import { dayName } from "./days";

// Which day, when there is more than one.
export function DayBar({
  days,
  day,
  choose,
}: {
  days: string[];
  day: string;
  choose: (day: string) => void;
}) {
  if (days.length < 2) return null;
  return (
    <div className="dayBar" role="group" aria-label="วัน">
      {days.map((d) => (
        <button key={d} aria-pressed={d === day} onClick={() => choose(d)}>
          {dayName(d)}
        </button>
      ))}
    </div>
  );
}
