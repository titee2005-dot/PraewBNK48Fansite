import type { Station } from "@/content/events";
import type { Photo } from "@/content/site";

// Everything the admin page can change. Saved as content.json by store.ts.
export type Content = {
  // Added or edited by hand. An entry with the id of a built-in or automatic event replaces it.
  events: Station[];
  // Found by the announcement reader and kept, so they stay in the history once they pass.
  auto: Station[];
  photos: Photo[];
  // Event ids and photo paths taken off the site.
  hidden: string[];
};
export const emptyContent: Content = {
  events: [],
  auto: [],
  photos: [],
  hidden: [],
};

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
