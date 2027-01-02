import type { Station } from "@/content/events";
import type { Letter } from "@/content/letters";
import type { Photo } from "@/content/site";
import type { Planner } from "./planner";

// Everything the admin page can change. Saved as content.json by store.ts.
export type Content = {
  // Added or edited by hand. An entry with the id of a built-in or automatic event replaces it.
  events: Station[];
  // Found by the announcement reader and kept, so they stay in the history once they pass.
  auto: Station[];
  photos: Photo[];
  // Praew's posts found by lib/letters.ts, with any changes made by hand.
  letters: Letter[];
  // Who is where and when at an event, for the planner page.
  planners: Planner[];
  // Event ids, photo paths and letter keys taken off the site.
  hidden: string[];
};
export const emptyContent: Content = {
  events: [],
  auto: [],
  photos: [],
  letters: [],
  planners: [],
  hidden: [],
};

export const letterKey = (id: number) => "letter-" + id;
// A planner saved on the admin page replaces the one of the same event that is built in.
// The admin page knows nothing of shows, so those that came with the site stay.
export const mergePlanners = (fixed: Planner[], saved: Planner[]) => [
  ...saved.map((s) => {
    const shows = fixed.find((p) => p.event === s.event)?.shows;
    return shows ? { ...s, shows } : s;
  }),
  ...fixed.filter((p) => !saved.some((s) => s.event === p.event)),
];
// Newest first. A letter built into the site wins over the same one found later.
export function mergeLetters(
  fixed: Letter[],
  found: Letter[],
  hidden: string[],
) {
  return [
    ...fixed,
    ...found.filter(
      ({ id }) =>
        !hidden.includes(letterKey(id)) && !fixed.some((l) => l.id === id),
    ),
  ].sort((a, b) => b.id - a.id);
}

// Earlier lists win when two share an id.
export function mergeEvents(hidden: string[], ...lists: Station[][]) {
  const seen = new Set(hidden);
  return lists.flat().filter((event) => {
    const id = String(event.id);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

// `listed` holds every id on the index right now. An upcoming event that left the index was
// cancelled or replaced. An empty index means the reader failed, so nothing is dropped.
export function keepFound(
  saved: Station[],
  found: Station[],
  listed: string[],
  today: string,
) {
  const kept = saved.filter(
    (old) =>
      !found.some((event) => event.id === old.id) &&
      (!listed.length ||
        !String(old.id).startsWith("ota-") ||
        old.date < today ||
        listed.includes(String(old.id))),
  );
  const fresh = found.map((event) => {
    const old = saved.find((item) => item.id === event.id);
    // The poster was already copied here. The remote address may have expired.
    return old?.image?.startsWith("/uploads/")
      ? { ...event, image: old.image }
      : event;
  });
  return [...fresh, ...kept];
}
