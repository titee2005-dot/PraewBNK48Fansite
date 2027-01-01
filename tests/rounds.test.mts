import assert from "node:assert/strict";
import { test } from "node:test";
import { hours } from "../src/components/planner/days.ts";
import { planners } from "../src/content/planners.ts";
import { isClosed, onlyPraew, placeOf, slotsOf } from "../src/lib/planner.ts";

const [hers, signing] = onlyPraew(planners).map(slotsOf);
test("Praew's rounds at Children's Day are those of the official sheets", () => {
  assert.deepEqual(
    hers.map((s) => `${s.day.slice(8)} ${hours(s)} ${s.group.activity}`),
    [
      "08 11:00 – 12:00 ชงชา Hachi Cha",
      "08 13:00 – 14:00 ฟิสิกส์ขวดกลิ้ง",
      "08 16:00 – 17:00 สหกรณ์โรงเรียน",
      "09 15:00 – 16:00 สหกรณ์โรงเรียน",
      "09 18:00 – 19:00 กาลเวลา 101",
      "10 12:00 – 13:00 ชงชา Hachi Cha",
      "10 13:00 – 14:00 การบินเบื้องต้น",
      "10 15:00 – 16:00 กาลเวลา 101",
    ],
  );
});
test("Praew's rounds at the sign event are those of the official sheet", () => {
  assert.deepEqual(
    signing.map((s) => `${s.day} ${hours(s)} ${placeOf(s)} ปิด ${s.closes}`),
    [
      "2027-02-06 11:00 – 12:00 แจกลายเซ็น เลน\u00a05 ปิด 11:45",
      "2027-02-07 18:00 – 19:00 แจกลายเซ็น เลน\u00a04 ปิด 18:45",
    ],
  );
});
test("the planners stand in the order of their events", () => {
  const starts = planners.map((p) => slotsOf(p)[0].day);
  assert.deepEqual(starts, starts.toSorted());
});
test("nobody else's rounds go to every page", () => {
  assert.ok([...hers, ...signing].every((s) => s.member === "Praew"));
  assert.ok(!JSON.stringify(onlyPraew(planners)).includes("Janry"));
});
test("a queue closes 15 minutes before the end of its round", () => {
  assert.equal(hers[0].closes, "11:45");
  const at = (time: string) => Date.parse(`2027-01-08T${time}:00+07:00`);
  assert.equal(isClosed(hers[0], at("11:44")), false);
  assert.equal(isClosed(hers[0], at("11:45")), true);
});
