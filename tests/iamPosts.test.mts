import assert from "node:assert/strict";
import { test } from "node:test";
import {
  letterFrom,
  parsePost,
  thaiDate,
  walk,
  type Post,
  type Walk,
} from "../src/lib/iamPosts.ts";
import { letterKey, mergeLetters } from "../src/lib/content.ts";

const now = new Date("2026-12-30T00:00:00Z");
const page = ({ id = 7, member = 156, card = true, path = "timeline" } = {}) =>
  `<meta property="og:url" content="https://app.bnk48.com/timeline/content-member-${path}/${id}">
  <meta property="og:title" content="Someone BNK48 added a new photo.">
  <meta property="og:description" content="&#xE02;&#xE2D;&#xE1A;&#xE04;&#xE38;&#xE13; &amp; &quot;hi&quot;&#xA;&#xA;22nd&#x2B50;">
  ${
    card
      ? `<div class="post-card col-12"><img src="https://img.bnk48cdn.net/member/${member}/profile-a.jpg">
  <span class="post-card-duration"> ● 1 days ago </span>
  <img src="https://img.bnk48cdn.net/content/${id}/image-a.jpg" width="100%">
  <img src="https://img.bnk48cdn.net/content/${id}/image-b.jpg" width="100%">
  <img src="https://img.bnk48cdn.net/user/9/120x120/profile-c.jpg"></div>`
      : ""
  }<img src="https://img.bnk48cdn.net/member/${member}/profile-a.jpg">`;

test("a post page is read whole", () => {
  assert.deepEqual(parsePost(page(), 7, "timeline", now), {
    id: 7,
    kind: "timeline",
    praew: true,
    text: 'ขอบคุณ & "hi"\n\n22nd⭐',
    photos: ["7/image-a.jpg", "7/image-b.jpg"],
    at: new Date("2026-12-28T12:00:00Z"),
    appOnly: false,
  });
  assert.equal(parsePost(page({ member: 15 }), 7, "timeline").praew, false);
  assert.equal(parsePost(page({ card: false }), 7, "timeline").appOnly, true);
  // A page about something else must not count as an answer.
  assert.throws(() => parsePost("<h1>Maintenance</h1>", 7, "timeline"));
  assert.throws(() => parsePost(page({ id: 17 }), 7, "timeline"));
});
test("a letter gets a short title and a Thai date", () => {
  const post = parsePost(page(), 7, "thanks", now);
  const letter = letterFrom(post, [["7/image-a.jpg", 3, 4]], now);
  assert.equal(letter.title, 'ขอบคุณ & "hi"');
  assert.equal(letter.kind, "thanks");
  assert.equal(letter.posted, "30 ธ.ค. 2026");
  // Past midnight in Bangkok is already the next day.
  assert.equal(thaiDate(new Date("2026-12-31T17:30:00Z")), "1 ม.ค. 2027");
  const long = letterFrom({ ...post, text: "ก".repeat(90) }, [], now);
  assert.equal(long.title, "ก".repeat(36) + "…");
  assert.equal("photos" in long, false);
});

const start: Walk = {
  next: 101,
  top: 100,
  topAt: now.toISOString(),
  ahead: 101,
  ranAt: "",
};
// Stands in for iAM48. `posts` can change while the walk goes on, as it does there.
function site(posts: Record<number, Partial<Post>>) {
  const asked: string[] = [];
  const kept: number[] = [];
  return {
    asked,
    kept,
    go: (from: Walk, steps = 1000) =>
      walk(
        from,
        async (id, kind) => {
          asked.push(kind + id);
          const post = posts[id];
          return post && (post.kind ?? "timeline") === kind
            ? ({ id, kind, praew: false, at: now, ...post } as Post)
            : null;
        },
        async (post) => void kept.push(post.id),
        () => steps-- > 0,
        now,
      ),
  };
}
test("the walk keeps only Praew's posts, of both kinds", async () => {
  const iam = site({
    104: {},
    106: { praew: true },
    108: { praew: true, kind: "thanks" },
    110: {},
  });
  const after = await iam.go(start);
  assert.deepEqual(iam.kept, [106, 108]);
  assert.equal(after.top, 110);
  assert.equal(after.behind, false);
  assert.equal(after.next, 111);
});
test("a number tried too early is tried again", async () => {
  const posts: Record<number, Partial<Post>> = {};
  const iam = site(posts);
  const first = await iam.go(start);
  assert.equal(first.next, 101);
  // Nothing new, so the search ends after a short stretch.
  assert.equal(iam.asked.length, 20);
  posts[103] = { praew: true };
  posts[105] = {};
  await iam.go(first);
  assert.deepEqual(iam.kept, [103]);
});
test("a walk cut short goes on where it stopped", async () => {
  const iam = site({ 103: { praew: true }, 109: { praew: true }, 112: {} });
  let state = start;
  state = await iam.go(state, 3);
  assert.equal(state.behind, true);
  for (let i = 0; i < 40; i++) state = await iam.go(state, 3);
  assert.deepEqual(iam.kept, [103, 109]);
  assert.equal(state.next, 113);
});
test("a wide gap is crossed once enough time has passed", async () => {
  const iam = site({ 300: { praew: true } });
  const late = { ...start, topAt: "2026-12-29T14:00:00Z" };
  assert.equal((await iam.go(late)).next, 301);
});
test("a failed page waits, and is passed after five runs", async (t) => {
  t.mock.method(console, "warn", () => {});
  let state: Walk = { ...start, top: 102 };
  const run = async () => {
    state = await walk(
      state,
      async (id) => {
        if (id === 101) throw Error("status 500");
        return null;
      },
      async () => {},
      () => true,
      now,
    );
  };
  for (let i = 0; i < 4; i++) await run();
  assert.equal(state.next, 101);
  await run();
  assert.equal(state.next, 102);
  await run();
  assert.equal(state.next, 103);
});
test("hidden letters stay off and the newest comes first", () => {
  const letter = (id: number, title = "") => ({
    id,
    title,
    kind: "event" as const,
    posted: "",
    text: "",
  });
  const rows = mergeLetters(
    [letter(5, "built"), letter(3)],
    [letter(9), letter(8), letter(5, "found")],
    [letterKey(8)],
  );
  assert.deepEqual(
    rows.map((l) => l.id),
    [9, 5, 3],
  );
  assert.equal(rows[1].title, "built");
});
