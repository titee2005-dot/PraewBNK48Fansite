import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { ownStories } from "../src/content/stories.ts";
import {
  allStories,
  byDay,
  byMonth,
  clipName,
  dayOf,
  keptStories,
  length,
  monthName,
} from "../src/lib/stories.ts";

const story = (id: string, date: string) => ({
  id,
  date,
  image: "/uploads/" + id + ".webp",
  thumb: "/uploads/" + id + "-s.webp",
  size: 1,
});

test("the newest day comes first, and a day keeps the order of posting", () => {
  const days = byDay([
    story("a", "2026-12-31"),
    story("b", "2027-01-01"),
    story("c", "2026-12-31"),
    story("d", "2026-11-02"),
  ]);
  assert.deepEqual(
    days.map((d) => [d.date, d.stories.map((s) => s.id).join("")]),
    [
      ["2027-01-01", "b"],
      ["2026-12-31", "ac"],
      ["2026-11-02", "d"],
    ],
  );
  assert.deepEqual(
    byMonth(days).map((m) => [monthName(m.month), m.days.length, m.count]),
    [
      ["January 2027", 1, 1],
      ["December 2026", 1, 2],
      ["November 2026", 1, 1],
    ],
  );
});

test("stories of the site can be changed and deleted like the others", () => {
  const own = [story("a", "2026-08-05"), story("b", "2026-08-15")];
  const mine = story("c", "2027-01-01");
  const none = { stories: [], gone: [] };
  assert.deepEqual(allStories(own, none), own);
  assert.deepEqual(keptStories(own, allStories(own, none)), none);
  // Only what was added, changed or deleted is written down.
  const moved = { ...own[0], date: "2026-08-04" };
  const kept = keptStories(own, [moved, mine]);
  assert.deepEqual(kept, { stories: [moved, mine], gone: ["b"] });
  assert.deepEqual(allStories(own, kept), [moved, mine]);
  // One that joins the site later is shown as well.
  const later = [...own, story("d", "2026-12-25")];
  assert.deepEqual(allStories(later, kept), [moved, later[2], mine]);
});

test("every story of the site has its files and its day", () => {
  assert.equal(new Set(ownStories.map((s) => s.id)).size, ownStories.length);
  let before = "";
  for (const s of ownStories) {
    for (const file of [s.image, s.thumb, s.clip])
      if (file) assert.ok(existsSync("public" + file), file);
    assert.equal(!s.clip, !s.seconds);
    assert.ok(s.date + s.id > before, s.id + " is not in order");
    before = s.date + s.id;
    // The number of a post on X holds its time. A story is from that day or the one before.
    const [post] = s.id.split("-");
    if (post.length < 19) continue;
    const posted = Number((BigInt(post) >> 22n) + 1288834974657n);
    const late = (posted + 7 * 3600000 - Date.parse(s.date)) / 86400000;
    assert.ok(late >= 0 && late < 2, s.id + " " + s.date);
  }
});

test("the day is read from the name of a saved file", () => {
  const made = Date.parse("2026-12-30T20:00:00Z"),
    of = (name: string, at = made) => dayOf(name, at, "2027-01-01");
  assert.equal(of("Screenshot_20261225-203012_Instagram.jpg"), "2026-12-25");
  assert.equal(of("2026-12-24 20.30.12.png"), "2026-12-24");
  assert.equal(of("praew.bnk48.official_1798720212.mp4"), "2026-12-31");
  assert.equal(of("story-1798720212000.jpg"), "2026-12-31");
  // Without a date in the name it is the day it was made, in Thailand.
  assert.equal(of("IMG_4021.PNG"), "2026-12-31");
  assert.equal(of("471234567890123456_n.jpg"), "2026-12-31");
  assert.equal(of("20269999.jpg"), "2026-12-31");
  // A clock that is ahead does not make a day to come.
  assert.equal(of("x.jpg", Date.parse("2027-03-01")), "2027-01-01");
});

test("lengths and the names of clips", () => {
  assert.equal(length(6.97), "0:07");
  assert.equal(length(59.6), "1:00");
  assert.equal(length(61), "1:01");
  assert.ok(clipName.test("0f8fad5b-d9cb-469f-a165-70867728950e.mp4"));
  for (const name of ["../content.json", "a.mp4", "0f8fad5b.webp", ""])
    assert.ok(!clipName.test(name), name);
});
