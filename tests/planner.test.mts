import assert from "node:assert/strict";
import { test } from "node:test";
import { InputError, plannerFrom } from "../src/lib/adminInput.ts";
import { members, roster, teamsOf } from "../src/content/members.ts";
import { planners } from "../src/content/planners.ts";
import { existsSync } from "node:fs";
import { dayName, daysName, until } from "../src/components/planner/days.ts";
import {
  amountOf,
  bandsOf,
  chosenOf,
  closesOf,
  costsOf,
  endOf,
  eventDays,
  isHers,
  onlyPraew,
  plannerFor,
  slotsOf,
  startOf,
} from "../src/lib/planner.ts";
import {
  memberIn,
  onlyLetters,
  sameActivity,
  timetable,
  type Word,
} from "../src/lib/timetable.ts";

const days = ["2027-01-08", "2027-01-09", "2027-01-10"];
// Words as the reader returns them: one box each, wherever they are on the picture.
function put(text: string, x: number, y: number, height = 20): Word[] {
  let at = x;
  return text.split(" ").map((part) => {
    const width = part.length * height * 0.6;
    const word = { text: part, x0: at, y0: y, x1: at + width, y1: y + height };
    at += width + height * 0.4;
    return { ...word, confidence: 90 };
  });
}
const all = (words: Word[], on = days) =>
  timetable(words, on)
    .names(roster)
    .map((r) =>
      [
        r.day?.slice(8),
        r.start,
        r.end,
        r.activity,
        r.name + (r.unsure ? "?" : ""),
      ]
        .filter(Boolean)
        .join(" "),
    );
// The rounds of Praew only.
const short = (words: Word[], on = days) =>
  all(words, on)
    .filter((r) => /Praew\??$/.test(r))
    .map((r) => r.replace(/ ?Praew\??$/, ""));

test("rounds side by side under a bar for each day", () => {
  const slots = ["10:30-11:30", "11:30-12:30", "12:30-13:30"];
  const block = (day: string, y: number, names: string[][]) => [
    ...put(day, 220, y),
    ...slots.flatMap((s, i) => put("ROUND " + (i + 1), 20 + i * 200, y + 50)),
    ...slots.flatMap((s, i) => put(s, 20 + i * 200, y + 80)),
    ...names.flatMap((row, r) =>
      row.flatMap((name, i) => put(name, 40 + i * 200, y + 130 + r * 50)),
    ),
  ];
  const words = [
    ...put("8 - 10 JAN 2027", 40, 20),
    ...put("MEMBERS SCHEDULE", 300, 20, 40),
    ...put("Snap & Smile!", 300, 90, 34),
    ...block("FRIDAY 8 JANUARY 2027", 200, [
      ["PRAE", "WAWA", "PRAEW"],
      ["PRAIFA", "MAIL", "NANA"],
    ]),
    ...block("SATURDAY 9 JANUARY 2027", 500, [["NANA", "PRAE", "MAIL"]]),
    ...block("SUNDAY 10 JANUARY 2027", 800, [["PRAEW", "PRAIFA", "PRAE"]]),
  ];
  assert.deepEqual(short(words), ["08 12:30 13:30", "10 10:30 11:30"]);
  assert.deepEqual(all(words).slice(0, 9), [
    "08 10:30 11:30 Prae",
    "08 11:30 12:30 Wawa",
    "08 12:30 13:30 Praew",
    "08 10:30 11:30 Praifa",
    "08 11:30 12:30 Mail",
    "08 12:30 13:30 Nana",
    "09 10:30 11:30 Nana",
    "09 11:30 12:30 Prae",
    "09 12:30 13:30 Mail",
  ]);
  const table = timetable(words, days);
  assert.equal(table.title(), "Snap & Smile!");
  // A tap on a name that was not read.
  assert.deepEqual(table.spotAt(270, 640), {
    day: "2027-01-09",
    start: "11:30",
    end: "12:30",
    activity: undefined,
  });
});
test("a time that was not read comes from a day with the same rounds", () => {
  const block = (day: string, y: number, slots: string[]) => [
    ...put(day, 220, y),
    ...slots.flatMap((s, i) => (s ? put(s, 20 + i * 200, y + 40) : [])),
    ...put("PRAEW", 440, y + 90),
  ];
  const first = block("FRIDAY 8 JANUARY", 100, [
    "10:30-11:30",
    "11:30-12:30",
    "",
  ]);
  const next = (slots: string[]) => block("SATURDAY 9 JANUARY", 300, slots);
  assert.deepEqual(
    short([...first, ...next(["10:30-11:30", "11:30-12:30", "13:00-14:00"])]),
    ["08 13:00 14:00", "09 13:00 14:00"],
  );
  // Another day with other rounds says nothing about this one.
  assert.deepEqual(
    short([...first, ...next(["10:00-11:00", "11:00-12:00", "13:00-14:00"])]),
    ["08", "09 13:00 14:00"],
  );
});
test("a date that was not read is the day after the one above", () => {
  const sheet = (dates: string[]) =>
    dates.flatMap((date, i) => [
      ...put(date, 300, 100 + i * 200),
      ...put("10:30-11:30", 100, 140 + i * 200),
      ...put("11:30-12:30", 400, 140 + i * 200),
      ...put(["PRAEW", "WAWA", "MAIL"][i], 120, 180 + i * 200),
      ...put(["EMMA", "NANA", "PRAEW"][i], 420, 180 + i * 200),
    ]);
  const found = (dates: string[]) =>
    // The dates of the whole event stand on top, and one of them may be read alone.
    timetable([...put("10 JANUARY 2027", 300, 20), ...sheet(dates)], days)
      .names(roster)
      .map((n) => `${n.day?.slice(8)} ${n.start} ${n.name}`);
  const all = [
    "08 10:30 Praew",
    "08 11:30 Emma",
    "09 10:30 Wawa",
    "09 11:30 Nana",
    "10 10:30 Mail",
    "10 11:30 Praew",
  ];
  const [fri, sat, sun] = ["8 JANUARY", "9 JANUARY", "10 JANUARY"];
  assert.deepEqual(found([fri, sat, sun]), all);
  assert.deepEqual(found([fri, sat, "2027"]), all);
  assert.deepEqual(found([fri, "JANVRV", sun]), all);
});
test("the name of the event and its place are not an activity", () => {
  const words = [
    ...put("PARADISE PARK", 700, 20, 60),
    ...put("Snap & Smile", 300, 120, 30),
    ...put("8 JANUARY", 300, 200),
    ...put("10:30-11:30", 100, 240),
    ...put("11:30-12:30", 400, 240),
  ];
  assert.equal(timetable(words, days).title(), "Snap & Smile");
  const paradise = words.filter((w) => !/Snap|&|Smile/.test(w.text));
  const alone = paradise.filter((w) => w.text !== "PARK");
  assert.equal(timetable(alone, days, "Hall, Paradise Park").title(), "");
});
test("a cell that was not read is kept and marked", () => {
  const slots = ["10:30-11:30", "11:30-12:30", "12:30-13:30", "13:30-14:30"];
  const words = [
    ...put("FRIDAY 8 JANUARY", 300, 100),
    ...slots.flatMap((t, i) => put(t, 20 + i * 200, 160)),
    // A misread name, a guest nobody knows, a gap and a lone L.
    ...put("MAVYIJI", 40, 220),
    ...put("HANAKO", 240, 220),
    ...put("L", 700, 220),
    ...["PRAEW", "EMMA", "JEW", "NISHA"].flatMap((n, i) =>
      put(n, 40 + i * 200, 270),
    ),
    ...["WAWA", "PATT", "", "TARA"].flatMap((n, i) =>
      n ? put(n, 40 + i * 200, 320) : [],
    ),
  ];
  assert.deepEqual(all(words), [
    "08 10:30 11:30 Mayji?",
    "08 11:30 12:30 Hanako?",
    "08 12:30 13:30 ?",
    "08 13:30 14:30 L",
    "08 10:30 11:30 Praew",
    "08 11:30 12:30 Emma",
    "08 12:30 13:30 Jew",
    "08 13:30 14:30 Nisha",
    "08 10:30 11:30 Wawa",
    "08 11:30 12:30 Patt",
    "08 12:30 13:30 ?",
    "08 13:30 14:30 Tara",
  ]);
});
test("times down the side, a booth in each column", () => {
  const words = [
    ...put("SAT 9 JAN", 20, 20),
    ...put("Photo Booth", 300, 100),
    ...put("Games", 560, 100),
    ...["11.00 - 12.00", "13.00 - 14.00", "15.00 - 16.00"].flatMap((t, i) =>
      put(t, 20, 160 + i * 90),
    ),
    ...put("WAWA PRAEW", 300, 160),
    ...put("Praew", 570, 340),
  ];
  assert.deepEqual(short(words), [
    "09 11:00 12:00 Photo Booth",
    "09 15:00 16:00 Games",
  ]);
});
test("a list of times with the names below", () => {
  const words = [
    ...put("10 มกราคม 2570", 100, 20),
    ...put("13:00 - 13:30", 100, 80),
    ...put("NANA MAIL", 100, 130),
    ...put("14:00 - 14:30", 100, 200),
    ...put("WAWA", 100, 250),
    ...put("PRAEW", 100, 300),
  ];
  assert.deepEqual(short(words), ["10 14:00 14:30"]);
});
test("a picture without a date or a time still gives the round", () => {
  assert.deepEqual(short(put("PRAEW", 10, 10)), [""]);
  assert.deepEqual(short(put("PRAEW", 10, 10), ["2027-01-08"]), ["08"]);
});
test("a misread name is still that member, and close ones stay apart", () => {
  assert.equal(new Set(roster).size, roster.length);
  assert.ok(members.BNK48.includes("Praew") && members.CGM48.includes("Prae"));
  for (const name of roster)
    assert.deepEqual(memberIn(name.toUpperCase(), roster), {
      name,
      sure: true,
    });
  for (const [text, name] of [
    ["PRAFW", "Praew"],
    ["KHOWIJOW", "Khowjow"],
    ["MAYIJI", "Mayji"],
    ["SATANGPOUNO", "Satangpound"],
  ])
    assert.deepEqual(memberIn(text, roster), { name, sure: false }, text);
  assert.deepEqual(memberIn("(PRAEVV)", roster), { name: "Praew", sure: true });
  for (const text of ["ROUND", "DECEMBER", "PARTY", "X", "NAA", "2026"])
    assert.equal(memberIn(text, roster, 1), undefined, text);
});
test("a new sheet of the same activity is told from another one", () => {
  assert.ok(sameActivity("Tap Tap Boom!", "TAP TAP BEEM"));
  assert.ok(!sameActivity("Snap & Smile!", "Snowball Go!"));
  assert.ok(!sameActivity("", ""));
});
test("light and dark letters both come out dark, frames go", () => {
  const [w, h] = [200, 200];
  const picture = new Uint8Array(w * h * 4).fill(255);
  const fill = (
    x: number,
    y: number,
    wide: number,
    high: number,
    c: number,
  ) => {
    for (let v = y; v < y + high; v++)
      for (let u = x; u < x + wide; u++)
        picture.fill(c, (v * w + u) * 4, (v * w + u) * 4 + 3);
  };
  fill(0, 0, 200, 100, 40);
  fill(50, 50, 2, 6, 250);
  fill(50, 150, 2, 6, 10);
  const out = onlyLetters(picture, w, h);
  assert.ok(out[53 * w + 50] < 60 && out[153 * w + 50] < 60, "letters");
  assert.equal(out[99 * w + 120], 255, "the edge between two grounds");
  assert.equal(out[20 * w + 20], 255, "the ground");
});

const event = {
  id: "ota-1",
  title: "",
  category: "",
  venue: "",
  date: days[0],
};
const group = {
  id: "a",
  activity: "Snap",
  options: [{ name: "Print", tickets: 3 }, { tickets: 5 }],
  rounds: [
    { day: days[1], start: "10:30", end: "11:30", members: ["Praew", "Wawa"] },
    { day: days[0], start: "16:30", end: "17:30", members: ["Emma"] },
  ],
};
test("the days of an event", () => {
  assert.deepEqual(eventDays({ ...event, endDate: days[2] }), days);
  assert.deepEqual(eventDays(event), [days[0]]);
  assert.deepEqual(eventDays({ ...event, days: "8, 10" }), [days[0], days[2]]);
});
test("a planner follows its event when the announcement gets another id", () => {
  const planner = { event: "ota-1", groups: [group] };
  const again = { ...event, id: "ota-2", endDate: days[2] };
  const other = { ...again, id: "ota-3", endDate: days[0] };
  const find = (e: typeof event, known: (typeof event)[], hidden?: string[]) =>
    plannerFor(e, [planner], known, hidden);
  assert.equal(find(event, [event]), planner);
  assert.equal(find(again, [again]), planner);
  assert.equal(find(again, [again, event]), undefined);
  assert.equal(find(again, [again], ["ota-1"]), undefined);
  // Its rounds are on days this event does not have.
  assert.equal(find(other, [other]), undefined);
});
test("a plan counts rounds, members, tickets and baht", () => {
  const free = {
    ...group,
    id: "b",
    options: [],
    rounds: [{ day: days[0], start: "10:30", members: ["Praew"] }],
  };
  const planner = {
    event: "ota-1",
    closes: 15,
    price: 250,
    groups: [group, free],
  };
  const slots = slotsOf(planner);
  assert.deepEqual(
    slots.map((s) => [s.key, s.closes]),
    [
      ["b 2027-01-08 10:30 Praew", undefined],
      ["a 2027-01-08 16:30 Emma", "17:15"],
      ["a 2027-01-09 10:30 Praew", "11:15"],
      ["a 2027-01-09 10:30 Wawa", "11:15"],
    ],
  );
  const picks = {
    [slots[0].key]: [1],
    [slots[2].key]: [2, 1],
    [slots[3].key]: [0, 0],
    gone: [4],
  };
  assert.deepEqual(chosenOf(slots, picks), [slots[0], slots[2]]);
  assert.deepEqual(costsOf({ ...planner, price: 250 }, slots, picks), {
    tickets: 11,
    ticketBaht: 2750,
    extras: [],
    total: 2750,
    about: false,
  });
  // What every page of the site gets.
  assert.deepEqual(
    slotsOf(onlyPraew([planner])[0]).map((s) => s.key),
    [slots[0].key, slots[2].key],
  );
});
test("tea is counted in cups, apart from the tickets", () => {
  const [planner] = planners;
  const slots = slotsOf(planner).filter((s) => s.member === "Praew");
  const at = (id: string) => slots.filter((s) => s.group.id === id);
  const tea = at("tea"),
    time = at("time");
  const picks = {
    [tea[0].key]: [1],
    [tea[1].key]: [2],
    [time[0].key]: [3],
    [at("shop")[0].key]: [1],
  };
  const { extras, ...sums } = costsOf(planner, slots, picks);
  assert.deepEqual(sums, {
    tickets: 3,
    ticketBaht: 750,
    total: 1185,
    about: true,
  });
  assert.deepEqual(
    extras.map((e) => [e.sale.name, e.count, e.baht]),
    [["Hachi Cha", 3, 435]],
  );
  assert.equal(amountOf(tea[1].group, [2]), "2 แก้ว");
  assert.equal(amountOf(time[0].group, [3]), "3 ใบ");
  assert.equal(amountOf(at("shop")[0].group, [1]), "");
});
test("everybody of one time stands together", () => {
  const day = "2027-01-08";
  const planner = {
    event: "a",
    closes: 15,
    groups: [
      {
        id: "g1",
        activity: "Snap",
        options: [],
        rounds: [
          { day, start: "10:30", end: "11:30", members: ["Praew", "Mail"] },
          { day, start: "11:30", end: "12:30", members: ["Wawa"] },
        ],
      },
      {
        id: "g2",
        activity: "Stamp",
        options: [],
        queue: true,
        rounds: [
          { day, start: "10:30", end: "11:30", members: ["Emma"] },
          { day, start: "11:00", end: "11:45", members: ["Nana"] },
        ],
      },
    ],
  };
  const slots = slotsOf(planner);
  // Whatever the activity, and with one time to be there. Snap never closes early.
  assert.deepEqual(
    bandsOf(slots).map((b) => [
      b.start,
      closesOf(b.slots),
      b.slots.map((s) => s.member),
    ]),
    [
      ["10:30", "11:15", ["Praew", "Mail", "Emma"]],
      ["11:00", "11:30", ["Nana"]],
      ["11:30", "", ["Wawa"]],
    ],
  );
});
test("an event with Praew's rounds alone has nothing to plan", () => {
  assert.deepEqual(planners.map(isHers), [false, true]);
  assert.ok(onlyPraew(planners).every(isHers));
  // The menu has a link to everybody's rounds where there are any.
  assert.deepEqual(
    onlyPraew(planners).map((p) => p.others),
    [true, false],
  );
});
test("how long until a round", () => {
  const at = (time: string) => Date.parse(time + ":00+07:00");
  const start = at("2027-01-08T10:30");
  assert.equal(until(at("2027-01-08T10:29"), start), "1 นาที");
  assert.equal(until(at("2027-01-08T09:30"), start), "1 ชม.");
  assert.equal(until(at("2027-01-08T08:15"), start), "2 ชม. 15 นาที");
  assert.equal(until(at("2027-01-07T09:00"), start), "1 วัน");
  assert.equal(until(at("2026-12-30T23:00"), start), "9 วัน");
});
test("days are named the same everywhere", () => {
  assert.equal(dayName(days[0]), "FRI 8 JAN");
  assert.equal(daysName([days[0]]), "FRI 8 JAN");
  assert.equal(daysName(days), "FRI 8 – SUN 10 JAN");
  assert.equal(
    daysName(["2027-01-31", "2027-02-01"]),
    "SUN 31 JAN – MON 1 FEB",
  );
  // A day in between without rounds is not part of it.
  assert.equal(daysName([days[0], days[2]]), "FRI 8 JAN, SUN 10 JAN");
});
test("every member has a portrait", () => {
  for (const name of roster)
    assert.ok(
      ["members", "portraits"].every((f) =>
        existsSync(`public/images/${f}/${name.toLowerCase()}.webp`),
      ),
      name,
    );
});
test("members are found by group and generation", () => {
  const everybody = teamsOf(["Guest", ...roster]);
  assert.deepEqual(
    everybody.map((t) => t.team),
    ["BNK48", "CGM48", "อื่นๆ"],
  );
  // Nobody is missing, and nobody is in two generations.
  const all = everybody.flatMap((t) => t.gens.flatMap((g) => g.names));
  assert.deepEqual(all.toSorted(), ["Guest", ...roster].toSorted());
  // Only the groups and generations that are at the event.
  assert.deepEqual(teamsOf(["Praew", "Emmy"]), [
    {
      team: "BNK48",
      gens: [
        { gen: 4, names: ["Emmy"] },
        { gen: 6, names: ["Praew"] },
      ],
    },
  ]);
});
test("the timetables that come with the site hold together", () => {
  for (const planner of planners) {
    const slots = slotsOf(planner);
    for (const { member } of slots) assert.ok(roster.includes(member), member);
    // Nobody is in two places at once, which a slip of the pen would show.
    for (const s of slots)
      assert.deepEqual(
        slots.filter(
          (o) =>
            o !== s &&
            o.member === s.member &&
            startOf(o) < endOf(s) &&
            startOf(s) < endOf(o),
        ),
        [],
      );
    // The admin page would save the same.
    const text = JSON.stringify(planner);
    assert.deepEqual(
      JSON.parse(JSON.stringify(plannerFrom(text))),
      JSON.parse(text),
    );
  }
  const hers = slotsOf(planners[0]).filter((s) => s.member === "Praew");
  assert.deepEqual(
    hers.map((s) => `${s.day.slice(8)} ${s.start} ${s.group.id} ${s.closes}`),
    [
      "08 11:00 tea 11:45",
      "08 13:00 physics 13:45",
      "08 16:00 shop 16:45",
      "09 15:00 shop 15:45",
      "09 18:00 time 18:45",
      "10 12:00 tea 12:45",
      "10 13:00 flight 13:45",
      "10 15:00 time 15:45",
    ],
  );
});
test("a planner from the admin page is checked", () => {
  const send = (change: object) =>
    plannerFrom(
      JSON.stringify({ event: "ota-1", groups: [{ ...group, ...change }] }),
    ).groups[0];
  const at = (start: string, members: string[], end?: string) => ({
    day: days[0],
    start,
    end,
    members,
  });
  // Two rows of one time become one round, in the order of the day.
  assert.deepEqual(
    send({
      sheet: "gone",
      options: [{ name: " ", tickets: "3" }, { tickets: "" }],
      rounds: [
        at("11:30", ["Praew ", ""], "12:30"),
        at("10:30", ["Emma"]),
        at("11:30", ["Praew", "Tara"]),
        at("13:30", []),
      ],
    }),
    {
      id: "a",
      activity: "Snap",
      options: [{ name: undefined, tickets: 3 }],
      rounds: [
        { ...at("10:30", ["Emma"]), end: undefined },
        at("11:30", ["Praew", "Tara"], "12:30"),
      ],
    },
  );
  // The short name stays.
  assert.equal(send({ short: " Snap " }).short, "Snap");
  // What is sold apart from the tickets stays, and is left out without a name.
  assert.deepEqual(
    send({ sells: { name: " Hachi Cha ", price: "145", like: "" } }).sells,
    { name: "Hachi Cha", unit: "แก้ว", price: 145 },
  );
  assert.equal("sells" in send({ sells: { name: " ", price: "9" } }), false);
  // Each lane has a round of its own.
  const lanes = [5, 2].map((lane) => ({
    ...at("10:30", ["Praew", "Emma"].slice(lane % 2, (lane % 2) + 1)),
    lane,
  }));
  assert.deepEqual(
    send({ rounds: lanes }).rounds.map((r) => [r.lane, ...r.members]),
    [
      [5, "Emma"],
      [2, "Praew"],
    ],
  );
  for (const bad of [
    { activity: " " },
    { id: "../x" },
    { options: [{ tickets: 1.5 }] },
    { options: undefined },
    { rounds: [{ ...at("10:30", ["Emma"]), day: "" }] },
    { rounds: [at("", ["Emma"])] },
    { rounds: [at("11:30", ["Emma"], "10:30")] },
    { rounds: [{ day: days[0], start: "10:30" }] },
  ])
    assert.throws(() => send(bad), InputError, JSON.stringify(bad));
  assert.throws(() => plannerFrom("nonsense"), InputError);
});
