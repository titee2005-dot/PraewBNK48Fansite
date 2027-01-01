// What Praew showed in her Instagram stories, kept after their 24 hours are over.
export type Story = {
  id: string;
  // The day she posted it, like 2027-01-01.
  date: string;
  // Whose it is, if it is not her own story but one with her in it. Its id is the post of Beside
  // Praew that showed it.
  by?: string;
  // The picture, a small copy of it for the grid, and the clip if it is one.
  image: string;
  thumb: string;
  clip?: string;
  seconds?: number;
  // All its files together, in bytes.
  size: number;
};
export type StoryDay = { date: string; stories: Story[] };
// What /admin saves: stories of its own, changed ones that come with the site, and the ids of
// those that were deleted.
export type KeptStories = { stories: Story[]; gone: string[] };

export function allStories(own: Story[], { stories, gone }: KeptStories) {
  return [
    ...own
      .filter((o) => !gone.includes(o.id))
      .map((o) => stories.find((s) => s.id === o.id) ?? o),
    ...stories.filter((s) => !own.some((o) => o.id === s.id)),
  ];
}
// The other way round. A story that was not touched is still the same object.
export function keptStories(own: Story[], all: Story[]): KeptStories {
  return {
    stories: all.filter((s) => !own.includes(s)),
    gone: own.map((o) => o.id).filter((id) => !all.some((s) => s.id === id)),
  };
}

// The newest day first. The stories of one day stay in the order they were posted in.
export function byDay(stories: Story[]): StoryDay[] {
  const days = new Map<string, Story[]>();
  for (const story of stories)
    days.set(story.date, [...(days.get(story.date) ?? []), story]);
  return [...days]
    .map(([date, stories]) => ({ date, stories }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
export function byMonth(days: StoryDay[]) {
  const months = new Map<string, StoryDay[]>();
  for (const day of days) {
    const month = day.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), day]);
  }
  return [...months].map(([month, days]) => ({
    month,
    days,
    count: days.reduce((sum, day) => sum + day.stories.length, 0),
  }));
}
const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
export const monthName = (month: string) =>
  monthFormat.format(new Date(month + "-01"));
// 0:07
export function length(seconds: number) {
  const whole = Math.max(1, Math.round(seconds));
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
}

// The day a saved file is from. Phones and story savers write it into the name, like
// Screenshot_20261231-203012.jpg, or the time in seconds, like praew_1798720212.mp4.
// Without one it is the day the file was made, and never a day to come.
export function dayOf(name: string, made: number, today: string) {
  const [, y, m, d] =
    name.match(/(?:^|\D)(20\d\d)[-_.]?([01]\d)[-_.]?([0-3]\d)/) ?? [];
  const seconds = name.match(/(?:^|\D)([12]\d{9})(?:\d{3})?(?:\D|$)/)?.[1];
  const thai = (at: number) =>
    new Date(at + 7 * 3600000).toISOString().slice(0, 10);
  const day =
    y && Date.parse(`${y}-${m}-${d}T00:00:00Z`)
      ? `${y}-${m}-${d}`
      : seconds
        ? thai(Number(seconds) * 1000)
        : thai(made);
  return day > today ? today : day;
}

// Clips go to the browser whole, so that the copy near the visitor can be used again.
export const largestClip = 15 * 1024 * 1024;
export const clipName = /^[0-9a-f-]{36}\.mp4$/;
