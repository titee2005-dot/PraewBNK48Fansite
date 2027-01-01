"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { ArrowRight, Play } from "lucide-react";
import { siInstagram } from "simple-icons";
import { byMonth, length, monthName, type StoryDay } from "@/lib/stories";
import { BrandMark } from "./BrandMark";
import { dayName } from "./planner/days";
import { StoryView } from "./StoryView";
import "./stories.css";

function useViewer(days: StoryDay[]) {
  const [open, setOpen] = useState("");
  const close = useCallback(() => setOpen(""), []);
  const viewer = open && <StoryView days={days} start={open} close={close} />;
  return [viewer, setOpen] as const;
}

/** Everything that was kept, month by month. */
export function Stories({ days }: { days: StoryDay[] }) {
  const [viewer, open] = useViewer(days);
  if (!days.length) return <p className="storyNone">ยังไม่มีสตอรี่ที่เก็บไว้</p>;
  return (
    <>
      {byMonth(days).map(({ month, days, count }) => (
        <section
          key={month}
          className="storyMonth"
          aria-label={monthName(month)}
        >
          <h2 lang="en">
            {monthName(month)} <small>{count}</small>
          </h2>
          <div className="storyGrid">
            {days.flatMap(({ date, stories }) =>
              stories.map((story, i) => (
                <button
                  key={story.id}
                  className="storyTile"
                  aria-label={`สตอรี่ ${dayName(date)} ${i + 1} จาก ${stories.length}${story.by ? " ของ " + story.by : ""}`}
                  onClick={() => open(story.id)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- made for this size */}
                  <img src={story.thumb} alt="" loading="lazy" />
                  {!i && <b lang="en">{dayName(date)}</b>}
                  {story.by && <em lang="en">{story.by}</em>}
                  {story.clip && (
                    <span>
                      <Play size={11} fill="currentColor" aria-hidden />
                      {length(story.seconds ?? 0)}
                    </span>
                  )}
                </button>
              )),
            )}
          </div>
        </section>
      ))}
      {viewer}
    </>
  );
}

/** The latest days as rings, above her channels on the home page. */
export function StoryRings({
  days,
  count,
}: {
  days: StoryDay[];
  count: number;
}) {
  const [viewer, open] = useViewer(days);
  return (
    <section className="storyRow" aria-labelledby="story-row">
      <div>
        <h3 id="story-row">
          <BrandMark path={siInstagram.path} /> สตอรี่
        </h3>
        <Link href="/stories">
          ดูทั้งหมด {count} <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
      <div className="storyRings">
        {days.map(({ date, stories }) => (
          <button
            key={date}
            aria-label={`สตอรี่ ${dayName(date)} ${stories.length} รายการ`}
            onClick={() => open(stories[0].id)}
          >
            <span>
              {/* eslint-disable-next-line @next/next/no-img-element -- made for this size */}
              <img src={stories[0].thumb} alt="" loading="lazy" />
            </span>
            <small lang="en">{dayName(date)}</small>
          </button>
        ))}
      </div>
      {viewer}
    </section>
  );
}
