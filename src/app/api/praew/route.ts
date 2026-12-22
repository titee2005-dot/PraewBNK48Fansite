import { events, type Station } from "@/content/events";
import { channels } from "@/content/archive";

const refresh = 1800;
const index = "https://bnk48ota.com/artist/praew/";
async function load(url: string) {
  const res = await fetch(url, {
    next: { revalidate: refresh },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw Error("Feed unavailable");
  return res.text();
}
function clean(s: string) {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:#038|amp);/g, "&")
    .replace(/&nbsp;/g, " ")
    .trim();
}
async function profile() {
  const html = await load(channels.app);
  const values = [
    ...html.matchAll(/class="(?:text|count) socialFormat" data-value="(\d+)"/g),
  ]
    .slice(0, 4)
    .map((m) => Number(m[1]));
  if (values.length !== 4 || !html.includes('class="displayName">Praew'))
    return null;
  const [gift, likes, oshi, kami] = values;
  return [oshi, kami, gift, likes];
}
// Only follow event pages on the public Praew index. Verify the roster again on each announcement.
async function announcements() {
  const html = await load(index);
  const rows = html
    .split('<li id="post-')
    .filter(
      (s) =>
        s.includes("type-event") &&
        !s.includes("events-category-online-program"),
    )
    .flatMap((s) => {
      const url = s.match(
        /href="(https:\/\/bnk48ota\.com\/event\/[^"?#]+\/)" class="event-link"/,
      )?.[1];
      const date = [...s.matchAll(/var event_[ymd] = '(\d+)'/g)]
        .slice(0, 3)
        .map((m) => m[1].padStart(2, "0"))
        .join("-");
      const [venue, title] = [
        ...s.matchAll(/class="event-line-node medium">([^<]*)/g),
      ].map((m) => clean(m[1]));
      if (
        !url ||
        !venue ||
        !title ||
        !/^\d{4}-\d\d-\d\d$/.test(date) ||
        date < "2026-12-23" ||
        /cancelled|ยกเลิก/i.test(title)
      )
        return [];
      if (
        events.some(
          (e) =>
            date >= e.date &&
            date <= (e.endDate ?? e.date) &&
            title.toLowerCase().includes(e.title.toLowerCase()),
        )
      )
        return [];
      return [
        {
          id: "ota-" + s.split('"')[0],
          url,
          date,
          venue: venue.replace(/^Thailand, /, ""),
          title,
        },
      ];
    });
  const results = await Promise.allSettled(
    rows.slice(0, 20).map(async (row) => {
      const detail = await load(row.url);
      if (!detail.includes('/artist/praew/">Praew</a>')) return null;
      const post = detail.match(
        /href="(https:\/\/www\.facebook\.com\/bnk48official\/posts\/[a-z0-9]+)/i,
      )?.[1];
      const image = detail.match(
        /src="(https:\/\/bnk48ota\.com\/wp-content\/uploads\/[^"]+)" class="attachment-full/,
      )?.[1];
      if (!image && !post) return null;
      const { id, title, date, venue } = row;
      return {
        id,
        title,
        date,
        venue,
        source: post ?? image,
        image: image ?? "/images/praew/roadshow.jpg",
        category: "Event",
        ...(row.url.endsWith("/bnk48-childrens-day-event-2027/")
          ? { endDate: "2027-01-10", title: "BNK48 Children’s Day" }
          : {}),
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
  return found;
}

export async function GET() {
  const [stats, indexed, direct] = await Promise.all([
    profile().catch(() => null),
    announcements().catch(() => null),
    pagePosts().catch(() => []),
  ]);
  const extra =
    indexed || direct.length
      ? [
          ...direct,
          ...(indexed ?? []).filter(
            (r) =>
              !direct.some(
                (d) =>
                  d.source === r.source ||
                  (d.date === r.date && d.title.includes(r.title)),
              ),
          ),
        ]
      : null;
  return Response.json(
    { stats, extra },
    {
      headers: {
        "Cache-Control":
          "public, max-age=120, s-maxage=1800, stale-while-revalidate=600",
      },
    },
  );
}
// Meta credentials stay server-side. Ambiguous dates and posts without a named roster are skipped.
async function pagePosts(): Promise<Station[]> {
  const token = process.env.BNK48_PAGE_ACCESS_TOKEN;
  if (!token) return [];
  const result = await fetch(
    "https://graph.facebook.com/v27.0/bnk48official/posts?fields=id,message,permalink_url,full_picture&limit=60",
    {
      headers: { Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(7000),
      next: { revalidate: refresh },
    },
  );
  if (!result.ok) throw Error("Page feed unavailable");
  const { data } = await result.json();
  const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
  const output: Station[] = [];
  for (const post of data) {
    const text = String(post.message || "");
    if (
      !/(?:\bPraew\b|#PraewBNK48|แพรว(?:\s|$))/i.test(text) ||
      /cancelled|ยกเลิก|เลื่อนกิจกรรม/i.test(text)
    )
      continue;
    const dates = [
      ...text.matchAll(
        /(?:🗓|📅|Date\s*:)[\s️]*(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\s+([a-z]{3})[a-z]*\s+(\d{4})/gi,
      ),
    ];
    if (
      dates.length !== 1 ||
      !/^https:\/\/(?:www\.)?facebook\.com\//.test(post.permalink_url)
    )
      continue;
    const [, from, to, month, year] = dates[0];
    const m = months.indexOf(month.toUpperCase()) + 1;
    if (!m) continue;
    const day = (d: string) =>
      year + "-" + String(m).padStart(2, "0") + "-" + d.padStart(2, "0");
    const date = day(from),
      endDate = day(to || from);
    if (
      date < "2026-12-23" ||
      endDate < date ||
      !Number.isFinite(Date.parse(endDate)) ||
      !Number.isFinite(Date.parse(date))
    )
      continue;
    const venue = text.match(/📍\s*([^\n]+)/)?.[1]?.trim();
    const title = text
      .split("\n")
      .map((l) => l.trim())
      .find(
        (l) =>
          l.length > 5 &&
          !l.startsWith("#") &&
          !l.startsWith("[") &&
          l.length < 120,
      );
    if (!title || !venue || !post.full_picture?.startsWith("https://"))
      continue;
    if (
      events.some(
        (e) =>
          e.date === date && text.toLowerCase().includes(e.title.toLowerCase()),
      )
    )
      continue;
    output.push({
      id: "fb-" + post.id,
      title,
      venue,
      date,
      endDate,
      category: "Event",
      source: post.permalink_url,
      image: post.full_picture,
    });
  }
  return output;
}
