import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mock, test } from "node:test";
import {
  isFacebookImage,
  parseIndex,
  parsePosts,
  parseProfile,
  thaiToday,
} from "../src/lib/praewFeed.ts";

const html = readFileSync(
  new URL("fixtures/index.html", import.meta.url),
  "utf8",
);
const known = [
  { date: "2026-12-25", endDate: "2026-12-27", title: "Santy Factory" },
];
const today = "2026-12-23";
function warnings(run: () => void) {
  const warn = mock.method(console, "warn", () => {});
  run();
  const count = warn.mock.callCount();
  warn.mock.restore();
  return count;
}

test("today follows Bangkok, not UTC", () => {
  assert.equal(thaiToday(new Date("2026-12-23T16:59:00Z")), "2026-12-23");
  assert.equal(thaiToday(new Date("2026-12-23T17:00:00Z")), "2026-12-24");
});
test("index drops known, past, cancelled and online events", () => {
  assert.deepEqual(parseIndex(html, known, today), [
    {
      id: "ota-101",
      url: "https://bnk48ota.com/event/bnk48-childrens-day-event-2027/",
      date: "2027-01-08",
      venue: "Paradise Park",
      title: "Children&s Day",
    },
  ]);
});
test("days listed one by one become one event, also while it runs", () => {
  const row = (id: number, day: number, venue = "Paradise Park") =>
    `<li id="post-${id}" class="type-event"><script>var event_y = '2027'; var event_m = '1'; var event_d = '${day}';</script><a href="https://bnk48ota.com/event/day-${id}/" class="event-link"><span class="event-line-node medium">${venue}</span><span class="event-line-node medium">Children</span></a></li>`;
  // The newest day comes first on the page. Day 12 does not follow day 10.
  const days = row(4, 12) + row(3, 10) + row(2, 9) + row(1, 8);
  const found = (page: string, now: string) =>
    parseIndex(page, [], now).map((e) => [e.id, e.date, e.endDate]);
  const joined = ["ota-1", "2027-01-08", "2027-01-10"];
  const alone = ["ota-4", "2027-01-12", undefined];
  assert.deepEqual(found(days, today), [joined, alone]);
  assert.deepEqual(found(days, "2027-01-10"), [joined, alone]);
  assert.deepEqual(found(days, "2027-01-11"), [alone]);
  assert.equal(found(row(1, 8) + row(2, 9, "MBK"), today).length, 2);
});
test("index warns when the markup changes, not when nothing is upcoming", () => {
  assert.equal(
    warnings(() => parseIndex("<html></html>", [], today)),
    1,
  );
  assert.equal(
    warnings(() => parseIndex(html, [], "2030-01-01")),
    0,
  );
});
test("profile reorders the four counts and warns when one is missing", () => {
  const count = (n: number) =>
    `<b class="count socialFormat" data-value="${n}"></b>`;
  const name = '<p class="displayName">Praew</p>';
  assert.deepEqual(
    parseProfile(name + [1, 2, 3, 4].map(count).join("")),
    [3, 4, 1, 2],
  );
  assert.equal(
    warnings(() => parseProfile(name + count(1))),
    1,
  );
});
test("only https fbcdn.net images are accepted", () => {
  assert.ok(isFacebookImage("https://scontent.fbkk1-1.fna.fbcdn.net/a.jpg"));
  assert.ok(!isFacebookImage("https://fbcdn.net.example.com/a.jpg"));
  assert.ok(!isFacebookImage("https://evilfbcdn.net/a.jpg"));
  assert.ok(!isFacebookImage("http://a.fbcdn.net/a.jpg"));
  assert.ok(!isFacebookImage("nope"));
  assert.ok(!isFacebookImage(undefined));
});
test("posts need one date, a venue, a roster and a Facebook image", () => {
  const post = {
    id: "1",
    message: "Winter Stage\n🗓️ 22–24 DEC 2026\n📍 Siam\n#PraewBNK48",
    permalink_url: "https://www.facebook.com/bnk48official/posts/1",
    full_picture: "https://a.fbcdn.net/a.jpg",
  };
  const [event] = parsePosts([post], known, today);
  assert.equal(event.title, "Winter Stage");
  assert.equal(event.date, "2026-12-22");
  assert.equal(event.endDate, "2026-12-24");
  assert.equal(event.venue, "Siam");
  assert.equal(parsePosts([post], known, "2026-12-25").length, 0);
  for (const change of [
    { full_picture: undefined },
    { message: undefined },
    { permalink_url: undefined },
    { message: post.message + "\n📅 1 JAN 2027" },
  ])
    assert.equal(parsePosts([{ ...post, ...change }], known, today).length, 0);
});
