"use client";
import { useStationScroll } from "./useStationScroll";
import { useRef, useId, type KeyboardEvent } from "react";

import { ArrowLeft, ArrowRight, Heart, Ticket } from "lucide-react";
import type { Clip } from "@/content/archive";
import { Player } from "./Media";

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const number = (n: number) => String(n).padStart(2, "0");

function Coast() {
  return (
    <svg
      className="railCoast"
      viewBox="0 0 1120 160"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <circle cx="870" cy="54" r="38" fill="#ffe5a5" />
      <g fill="#fff" opacity=".83" className="coastClouds">
        <path d="M85 58q0-14 20-13c0-33 54-38 58-4q22-9 29 7 21-4 22 10Z" />
        <path d="M636 42q4-10 17-9c6-21 36-20 41 1q16-6 24 8Z" />
        <path d="M931 71q0-13 18-12c2-26 42-26 49-7q24-6 28 9 24-1 25 10Z" />
      </g>
      <g fill="none" stroke="#598aad" strokeWidth="2.4" strokeLinecap="round">
        <path d="M361 50q8-2 13 5 5-8 13-10M400 33q5-2 10 3 3-6 9-6M753 68q5-1 9 4 5-6 10-6" />
      </g>
      <path
        d="M0 68Q67 52 156 91Q218 53 270 75T409 98Q501 66 575 93Q699 121 795 91T970 95L1120 64V160H0Z"
        fill="#bbd9ed"
      />
      <path
        d="M0 120Q128 73 203 105T358 107Q466 88 544 119L1120 105V160H0Z"
        fill="#90c1de"
      />
      <path d="M0 110H1120V160H0Z" fill="#84cde5" />
      <path
        d="M0 93Q98 69 175 112Q203 126 305 132L0 145ZM1120 72Q1050 70 995 102T842 128L1120 139Z"
        fill="#78afab"
      />
      <path
        d="M0 108Q52 85 125 127L219 143H0ZM1120 95Q1062 91 997 126L912 147H1120Z"
        fill="#a0cfab"
      />
      <g stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85">
        <path d="M249 117h48m8 0h9m15 14h57m14 0h7m68-13h47m30 18h57m18-16h26m57 11h56m28-11h34m-11 14h31m-395 0h11" />
      </g>
      <g fill="#fffaf0">
        <path d="M590 95v29h-20Z M594 104v20h11Z" />
        <path d="M566 127h42l-7 6h-29Z" fill="#ec99a7" />
      </g>
      <path d="M0 143H1120V160H0Z" fill="#e3e5cd" />
      <path d="M0 145H1120M0 155H1120" stroke="#668da8" strokeWidth="3" />
      <path
        d="M0 150H1120"
        stroke="#93a5ac"
        strokeDasharray="5 13"
        strokeWidth="8"
      />
    </svg>
  );
}
function LocalTrain() {
  return (
    <svg
      className="littleTrain"
      viewBox="0 0 156 66"
      aria-hidden="true"
      stroke="#315f84"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    >
      <path d="M48 19 65 4h19M87 20 68 4" fill="none" />
      <path
        d="M7 17Q9 9 22 9h108q13 0 16 12l7 23q3 13-10 13H10q-7 0-7-7Z"
        fill="#fff8e6"
      />
      <path d="M4 39h147l2 9q2 9-13 9H10q-7 0-7-7Z" fill="#5d9fd2" />
      <path d="M5 43h146" stroke="#ffafbf" strokeWidth="4" />
      {[13, 36, 59, 82, 105].map((x) => (
        <rect
          key={x}
          x={x}
          y="19"
          rx="4"
          width="16"
          height="14"
          fill="#bce7ff"
        />
      ))}
      <path d="M130 18h15l5 16h-20Z" fill="#8fc1df" />
      <path d="M136 50h8" stroke="#fff1ad" strokeWidth="4" />
      {[21, 38, 112, 129].map((x) => (
        <circle key={x} cx={x} cy="59" r="5" fill="#355574" />
      ))}
    </svg>
  );
}
export function Express({
  list,
  active,
  select,
}: {
  list: Clip[];
  active: number;
  select: (i: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null),
    panel = useId();
  const current = list[active];
  useStationScroll(root, active, list.length, select, true);
  if (!current) return <p>ยังไม่มีบันทึกในปีนี้</p>;
  const location = ((active + 0.5) * 100) / list.length + "%";
  function move(next: number, focus = false) {
    const i = Math.max(0, Math.min(list.length - 1, next));
    if (i !== active) select(i);
    if (focus)
      root.current
        ?.querySelectorAll<HTMLButtonElement>(".stopButton")
        [i]?.focus({ preventScroll: true });
  }
  function keys(e: KeyboardEvent) {
    const keys: Record<string, number> = {
      ArrowRight: active + 1,
      ArrowLeft: active - 1,
      Home: 0,
      End: list.length - 1,
    };
    if (Object.hasOwn(keys, e.key)) {
      e.preventDefault();
      move(keys[e.key], true);
    }
  }
  return (
    <div className="express" ref={root}>
      <div className="mapSky">
        <Coast />
        <div className="trainPosition" style={{ left: location }}>
          <LocalTrain />
        </div>
      </div>
      <div
        className="stopButtons"
        role="group"
        aria-label="เลือกสถานีความทรงจำ"
        onKeyDown={keys}
      >
        <div className="progressLine" style={{ width: location }} />
        {list.map((clip, i) => (
          <button
            className="stopButton"
            key={clip.id}
            aria-pressed={active === i}
            aria-controls={panel}
            aria-label={"สถานี " + (i + 1) + " " + clip.title + " " + clip.date}
            onClick={() => move(i)}
          >
            <span className="stationDot">
              {active === i ? (
                <Heart size={14} fill="currentColor" />
              ) : (
                number(i + 1)
              )}
            </span>
            <time dateTime={clip.date}>
              {shortDate.format(new Date(clip.date))}
              <span>{clip.date.slice(0, 4)}</span>
            </time>
          </button>
        ))}
      </div>
      <div className="memoryPanel" id={panel}>
        <div className="ticketBar">
          <div className="stationNumber" aria-live="polite" aria-atomic="true">
            <Ticket size={21} /> Station {number(active + 1)}{" "}
            <span>/ {number(list.length)}</span>
            <span className="sr-only">{current.title}</span>
          </div>
          <div className="stationControls">
            <button
              disabled={!active}
              onClick={() => move(active - 1)}
              aria-label="สถานีก่อนหน้า"
            >
              <ArrowLeft size={19} />
            </button>
            <button
              disabled={active === list.length - 1}
              onClick={() => move(active + 1)}
              aria-label="สถานีถัดไป"
            >
              <ArrowRight size={19} />
            </button>
          </div>
        </div>
        <div className="storyDeck">
          {list.map((clip, i) => (
            <div key={clip.id} inert={i !== active} className="stationStory">
              <Player clip={clip} key={i === active ? "active" : "preview"} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
