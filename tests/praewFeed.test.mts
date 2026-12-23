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
