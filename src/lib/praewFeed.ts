import type { Station } from "@/content/events";

export type Announcement = {
  id: string;
  url: string;
  date: string;
  endDate?: string;
  venue: string;
  title: string;
};
export type PagePost = {
  id: string;
  message?: string;
  permalink_url?: string;
  full_picture?: string;
};
type Known = Pick<Station, "date" | "endDate" | "title">;

export const thaiToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(now);

export function clean(text: string) {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:#038|amp);/g, "&")
    .replace(/&nbsp;/g, " ")
    .trim();
}

// Order on the page is gift, likes, oshi, kami. The site shows oshi, kami, gift, likes.
export function parseProfile(html: string) {
  const values = [
    ...html.matchAll(/class="(?:text|count) socialFormat" data-value="(\d+)"/g),
  ]
    .slice(0, 4)
    .map((m) => Number(m[1]));
  if (values.length !== 4 || !html.includes('class="displayName">Praew')) {
    console.warn("[praew] profile markup changed, values:", values.length);
    return null;
  }
  const [gift, likes, oshi, kami] = values;
  return [oshi, kami, gift, likes];
}

const oneDay = 86400000;
// The index can list each day of one event on its own. Days that follow one
// another under the same title and venue become one event, with the first id.
function joinDays(rows: Announcement[]) {
  const joined: Announcement[] = [];
  for (const row of rows.toSorted((a, b) => a.date.localeCompare(b.date))) {
    const first = joined.find(
      (e) =>
        e.title === row.title &&
        e.venue === row.venue &&
        Date.parse(row.date) - Date.parse(e.endDate ?? e.date) === oneDay,
    );
    if (first) first.endDate = row.date;
    else joined.push({ ...row });
  }
  return joined;
}

export function parseIndex(
  html: string,
  known: Known[],
  today: string,
): Announcement[] {
  const parsed = html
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
      if (!url || !venue || !title || !/^\d{4}-\d\d-\d\d$/.test(date))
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
  // An empty agenda still lists past events, so zero rows means the markup changed.
  if (!parsed.length)
    console.warn("[praew] no events parsed from the announcement index");
  // Compare the last day so an event that is already running stays listed.
  return joinDays(parsed).filter(
    (row) =>
      (row.endDate ?? row.date) >= today &&
      !/cancelled|ยกเลิก/i.test(row.title) &&
      !known.some(
        (e) =>
          row.date >= e.date &&
          row.date <= (e.endDate ?? e.date) &&
          row.title.toLowerCase().includes(e.title.toLowerCase()),
      ),
  );
}

export function isFacebookImage(url?: string) {
  if (!url) return false;
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && hostname.endsWith(".fbcdn.net");
  } catch {
    return false;
  }
}

const months = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
// Ambiguous dates and posts without a named roster are skipped.
export function parsePosts(
  posts: PagePost[],
  known: Known[],
  today: string,
): Station[] {
  const output: Station[] = [];
  for (const post of posts) {
    const text = String(post.message || "");
    if (
      !/(?:\bPraew\b|#PraewBNK48|แพรว(?:\s|$))/i.test(text) ||
      /cancelled|ยกเลิก|เลื่อนกิจกรรม/i.test(text)
    )
      continue;
    const dates = [
      ...text.matchAll(
        /(?:🗓|📅|Date\s*:)[\s\uFE0F]*(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\s+([a-z]{3})[a-z]*\s+(\d{4})/gi,
      ),
    ];
    const source = post.permalink_url;
    if (
      dates.length !== 1 ||
      !source ||
      !/^https:\/\/(?:www\.)?facebook\.com\//.test(source)
    )
      continue;
    const [, from, to, month, year] = dates[0];
    const m = months.indexOf(month.toUpperCase()) + 1;
    if (!m) continue;
    const day = (d: string) =>
      year + "-" + String(m).padStart(2, "0") + "-" + d.padStart(2, "0");
    const date = day(from),
      endDate = day(to || from);
    // Compare the end date so an event that is already running stays listed.
    if (
      endDate < today ||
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
    if (!title || !venue || !isFacebookImage(post.full_picture)) continue;
    if (
      known.some(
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
      source,
      image: post.full_picture,
    });
  }
  return output;
}
