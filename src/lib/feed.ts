import { events, overrides, type Station } from "@/content/events";
import { channels } from "@/content/archive";
import {
  parseIndex,
  parsePosts,
  parseProfile,
  thaiToday,
  type PagePost,
} from "./praewFeed";
import { keepFound } from "./content";
import { storageReady } from "./storage";
import { changeContent, readContent, saveImage } from "./store";

const refresh = 1800;
export const feedTag = "praew-feed";
const index = "https://bnk48ota.com/artist/praew/";
async function load(url: string) {
  const res = await fetch(url, {
    next: { revalidate: refresh, tags: [feedTag] },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw Error("Feed unavailable");
  return res.text();
}
async function profile() {
  return parseProfile(await load(channels.app));
}
// Only follow event pages on the public Praew index. Verify the roster again on each announcement.
async function announcements(known: Station[], today: string) {
  const rows = parseIndex(await load(index), known, today);
  const results = await Promise.allSettled(
    rows.slice(0, 20).map(async (row): Promise<Station | null> => {
      const detail = await load(row.url);
      if (!detail.includes('/artist/praew/">Praew</a>')) return null;
      const post = detail.match(
        /href="(https:\/\/www\.facebook\.com\/bnk48official\/posts\/[a-z0-9]+)/i,
      )?.[1];
      const image = detail.match(
        /src="(https:\/\/bnk48ota\.com\/wp-content\/uploads\/[^"]+)" class="attachment-full/,
      )?.[1];
      if (!image && !post) return null;
      const { id, title, date, endDate, venue } = row;
      return {
        id,
        title,
        date,
        endDate,
        venue,
        source: post ?? image,
        image: image ?? "/images/praew/roadshow-white.webp",
        category: "Event",
        ...overrides[row.url.split("/").at(-2) ?? ""],
      };
    }),
  );
  const found: Station[] = [];
  for (const r of results)
    if (
      r.status === "fulfilled" &&
      r.value &&
      !found.some(
        (e) => e.source === r.value?.source && e.date === r.value?.date,
      )
    )
      found.push(r.value);
  return { found, listed: rows.map((row) => row.id) };
}
// Meta credentials stay server-side.
async function pagePosts(known: Station[], today: string): Promise<Station[]> {
  const token = process.env.BNK48_PAGE_ACCESS_TOKEN;
  if (!token) return [];
  const result = await fetch(
    "https://graph.facebook.com/v27.0/bnk48official/posts?fields=id,message,permalink_url,full_picture&limit=60",
    {
      headers: { Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(7000),
      next: { revalidate: refresh, tags: [feedTag] },
    },
  );
  if (!result.ok) throw Error("Page feed unavailable");
  const { data }: { data?: PagePost[] } = await result.json();
  return parsePosts(data ?? [], known, today);
}
function report(source: string) {
  return (error: unknown) => {
    console.warn("[praew] " + source + " failed:", String(error));
    return null;
  };
}

// Posters are copied here because Facebook image addresses expire.
async function keepPoster(event: Station): Promise<Station> {
  if (!storageReady || !event.image?.startsWith("https://")) return event;
  try {
    const res = await fetch(event.image, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw Error("status " + res.status);
    return { ...event, image: (await saveImage(await res.arrayBuffer())).src };
  } catch (error) {
    report("poster")(error);
    return event;
  }
}

async function readFeed() {
  const today = thaiToday();
  const content = await readContent().catch(report("saved content"));
  const known = [...(content?.events ?? []), ...events];
  const [stats, indexed, posts] = await Promise.all([
    profile().catch(report("profile")),
    announcements(known, today).catch(report("announcements")),
    pagePosts(known, today).catch(report("page posts")),
  ]);
  const direct = posts ?? [];
  const found = [
    ...direct,
    ...(indexed?.found ?? []).filter(
      (r) =>
        !direct.some(
          (d) =>
            d.source === r.source ||
            (d.date === r.date && d.title.includes(r.title)),
        ),
    ),
  ];
  const ok = !!indexed || direct.length > 0;
  if (!content || !storageReady)
    return { stats, extra: ok ? found : null, changed: false };
  const listed = indexed?.listed ?? [];
  const saved = await Promise.all(
    found.map((event) => {
      const old = content.auto.find((item) => item.id === event.id);
      return old?.image?.startsWith("/uploads/") ? event : keepPoster(event);
    }),
  );
  const extra = keepFound(content.auto, saved, listed, today);
  // A failed save still shows what was just read.
  const changed = await changeContent((now) => ({
    ...now,
    auto: keepFound(now.auto, saved, listed, today),
  })).catch(report("saving events"));
  return { stats, extra: ok ? extra : content.auto, changed: !!changed };
}
// Visitors who arrive together share one read, so a new poster is copied once.
let running: ReturnType<typeof readFeed> | null = null;
export function syncFeed() {
  running ??= readFeed().finally(() => {
    running = null;
  });
  return running;
}
