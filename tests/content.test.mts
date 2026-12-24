import assert from "node:assert/strict";
import { test } from "node:test";
import { keepFound, mergeEvents } from "../src/lib/content.ts";
import { hang } from "../src/lib/photoWall.ts";
import { eventFrom, InputError } from "../src/lib/adminInput.ts";

const event = (id: string | number, date: string, extra = {}) => ({
  id,
  date,
  title: "Event " + id,
  category: "Event",
  venue: "Bangkok",
  ...extra,
});
test("an edited event replaces the original and a hidden one stays off", () => {
  const edited = event(25, "2027-02-06", { title: "Edited" });
  const rows = mergeEvents(
    ["7"],
    [edited],
    [event(25, "2027-02-06"), event(7, "2027-01-01")],
  );
  assert.deepEqual(rows, [edited]);
});
test("found events stay after they pass and leave when cancelled", () => {
  const saved = [
    event("ota-1", "2026-12-20"),
    event("ota-2", "2027-01-05"),
    event("ota-3", "2027-01-08", { image: "/uploads/a.webp" }),
  ];
  const found = [event("ota-3", "2027-01-09", { image: "https://x.test/a" })];
  const rows = keepFound(saved, found, ["ota-3"], "2026-12-23");
  assert.deepEqual(
    rows.map((e) => [e.id, e.date]),
    [
      ["ota-3", "2027-01-09"],
      ["ota-1", "2026-12-20"],
    ],
  );
  assert.equal(rows[0].image, "/uploads/a.webp");
  // A failed read keeps everything.
  assert.deepEqual(keepFound(saved, [], [], "2026-12-23"), saved);
});
function form(values: Record<string, string>) {
  const data = new FormData();
  const base = {
    title: "Show",
    date: "2027-01-08",
    venue: "MBK",
    category: "Stage",
  };
  for (const [k, v] of Object.entries({ ...base, ...values })) data.set(k, v);
  return data;
}
test("admin events are checked", () => {
  const saved = eventFrom(
    form({ startTime: "10:30", endTime: "21:00", source: "https://a.test/p" }),
  );
  assert.equal(saved.hours, "10:30 – 21:00 น.");
  for (const bad of [
    { title: " " },
    { date: "2027-02-30" },
    { endDate: "2027-01-01" },
    { source: "javascript:alert(1)" },
    { startTime: "21:00", endTime: "10:00" },
  ])
    assert.throws(() => eventFrom(form(bad)), InputError);
});

test("the gallery wall has no holes and no prints over each other", () => {
  const photos = Array.from({ length: 90 }, (_, i) => ({
    src: "/" + i,
    name: "Day " + (i >> 2),
    credit: "Page " + (i % 5),
    width: i % 6 ? 1200 : 1800,
    height: i % 6 ? 1800 : 1200,
  }));
  for (const columns of [2, 3, 4, 5, 6]) {
    const wall = hang(photos, columns);
    assert.equal(wall.filter(Boolean).length, photos.length);
    for (let c = 0; c < columns; c++) {
      let end = 0;
      for (const { row, rows } of wall
        .filter((p) => p.column === c)
        .sort((a, b) => a.row - b.row)) {
        assert.equal(row, end);
        end += rows;
      }
    }
  }
  assert.deepEqual(hang([], 4), []);
});
