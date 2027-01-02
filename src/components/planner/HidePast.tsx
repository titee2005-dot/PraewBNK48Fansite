import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { setHidesPast, useHidesPast } from "./store";

// The checkbox is shared. Opening a past list only affects this view.
export function usePastRounds(scope: string, count: number) {
  const hides = useHidesPast();
  const [opened, setOpened] = useState<string>();
  const expanded = opened === scope;
  return {
    collapsed: hides && !expanded,
    controls: (
      <div className="pastControls">
        <label className="hidePast">
          <input
            type="checkbox"
            checked={hides}
            onChange={(e) => {
              setOpened(undefined);
              setHidesPast(e.target.checked);
            }}
          />
          ซ่อนรอบที่ผ่านแล้ว
        </label>
        {hides && count > 0 && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setOpened(expanded ? undefined : scope)}
          >
            {expanded ? "ซ่อนรอบที่ผ่านมา" : "ดูรอบที่ผ่านมา"} ({count})
            <ChevronDown size={16} aria-hidden />
          </button>
        )}
      </div>
    ),
  };
}
