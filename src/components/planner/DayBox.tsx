import type { CSSProperties, ReactNode } from "react";
import { dayName, dayTone } from "./days";

// What is on one day, under a bar in the colour of the day.
export function DayBox({
  day,
  title = dayName(day),
  note,
  children,
}: {
  day: string;
  title?: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <section
      className="roundCard dayBox"
      style={{ "--day": dayTone(dayName(day)) } as CSSProperties}
    >
      <h3>
        {title} <span>{note}</span>
      </h3>
      <ul>{children}</ul>
    </section>
  );
}
