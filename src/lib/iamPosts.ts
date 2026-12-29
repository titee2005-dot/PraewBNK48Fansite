import type { Letter, Picture } from "@/content/letters";

// iAM48 lists its posts nowhere. Every post of every member has the next number of one shared
// count, so new ones are found by trying the numbers in turn. Only Praew's are kept.
export type PostKind = "timeline" | "thanks";
export type Post = {
  id: number;
  kind: PostKind;
  praew: boolean;
  text: string;
  photos: string[];
  // Worked out from "3 hours ago", which is rounded down, so this is the middle of that hour. A post for the app alone does not say when it was posted.
  at?: Date;
  appOnly: boolean;
};

const named: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  nbsp: " ",
};
const decode = (html: string) =>
  html.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi, (all, hex, dec, name) =>
    hex || dec
      ? String.fromCodePoint(parseInt(hex ?? dec, hex ? 16 : 10))
      : (named[name] ?? all),
  );
const seconds: Record<string, number> = {
  second: 1,
  minute: 60,
  hour: 3600,
  day: 86400,
  week: 7 * 86400,
  month: 30 * 86400,
  year: 365 * 86400,
};

const praewId = "156";
export function parsePost(
  html: string,
  id: number,
  kind: PostKind,
  now = new Date(),
): Post {
  const meta = (name: string) =>
    decode(
      html.match(new RegExp(`property="og:${name}" content="([^"]*)"`))?.[1] ??
        "",
    );
  // Any other page, such as a notice that the site is closed, says nothing about this number.
  if (!meta("url").endsWith("/" + id)) throw Error("not a post page: " + id);
  const age = html.match(
    /post-card-duration">[^<\d]*(\d+)\s+(second|minute|hour|day|week|month|year)/,
  );
  const files = html.matchAll(
    /<img src="https:\/\/img\.bnk48cdn\.net\/content\/(\d+\/[\w.-]+)"/g,
  );
  return {
    id,
    kind,
    praew:
      html.match(/bnk48cdn\.net\/member\/(\d+)\//)?.[1] === praewId ||
      meta("title").startsWith("Praew BNK48 "),
    text: meta("description").trim(),
    photos: [...new Set([...files].map((m) => m[1]))],
    at: age
      ? new Date(+now - (Number(age[1]) + 0.5) * seconds[age[2]] * 1000)
      : undefined,
    appOnly: !html.includes('class="post-card '),
  };
}

const zone = "Asia/Bangkok";
export const thaiDate = (at: Date) =>
  new Intl.DateTimeFormat("th-TH-u-ca-gregory-nu-latn", {
    timeZone: zone,
    day: "numeric",
    month: "short",
    year: "numeric",
  })
    .format(at)
    .replace(/\s*ค\.ศ\.\s*/, " ");

const titleLength = 36;
// The title is a guess from her first line, until someone writes a better one on the admin page.
export function letterFrom(post: Post, photos: Picture[], at: Date): Letter {
  const line = post.text.split("\n")[0].trim();
  // Cut between characters, so a vowel never loses its consonant.
  const letters = [...new Intl.Segmenter("th").segment(line)];
  const short =
    letters.length > titleLength
      ? letters
          .slice(0, titleLength)
          .map((s) => s.segment)
          .join("")
          .trim() + "…"
      : line;
  return {
    id: post.id,
    kind: post.kind === "thanks" ? "thanks" : "story",
    title: short || "โพสต์จากแพรว",
    posted: thaiDate(at),
    text: post.text,
    ...(photos.length && { photos }),
    found: true,
  };
}

export type Walk = {
  // The first number not settled yet. All below were read after they were given out.
  next: number;
  // The highest number known to be a post, and when it was posted.
  top: number;
  topAt: string;
  // The next number to try in search of a higher one.
  ahead: number;
  ranAt: string;
  // The last run ended with numbers left to try.
  behind?: boolean;
  // The number the last read failed at, and how often.
  failed?: { id: number; times: number };
};
// The count rises by some 15 an hour. The search stops well past where it can have got to.
const slack = 20;
const hourly = 30;
const tries = 5;

// A missing number has either not been given out yet or belongs to something else. The two look
// the same, so a number is settled only once a higher one is known to be a post.
export async function walk(
  from: Walk,
  read: (id: number, kind: PostKind) => Promise<Post | null>,
  keep: (post: Post, near: Date) => Promise<void>,
  more: () => boolean,
  now = new Date(),
) {
  const state = { ...from, behind: false };
  while (true) {
    if (!more()) {
      state.behind = true;
      break;
    }
    const settling = state.next <= state.top;
    if (!settling) {
      state.ahead = Math.max(state.ahead, state.top + 1);
      const hours = Math.max(0, +now - Date.parse(state.topAt)) / 3600000;
      if (state.ahead > state.top + slack + hourly * hours) {
        state.ahead = state.top + 1;
        break;
      }
    }
    const id = settling ? state.next : state.ahead;
    let failed = false;
    try {
      const post = await read(id, "timeline");
      if (settling) {
        const found = post ?? (await read(id, "thanks"));
        if (found?.praew) await keep(found, new Date(state.topAt));
      } else if (post) {
        state.top = id;
        if (post.at) state.topAt = post.at.toISOString();
      }
      delete state.failed;
    } catch (error) {
      failed = true;
      const times = state.failed?.id === id ? state.failed.times + 1 : 1;
      console.warn(`[letters] ${id} failed (${times}):`, String(error));
      state.failed = { id, times };
      // iAM48 may be down, so the rest waits for the next run.
      if (times < tries) break;
      // One page that never opens is passed in the end.
      delete state.failed;
    }
    if (settling) state.next++;
    else state.ahead++;
    if (failed) break;
  }
  return state;
}
