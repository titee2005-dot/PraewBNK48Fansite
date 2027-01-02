import assert from "node:assert/strict";
import { test } from "node:test";
import { planners } from "../src/content/planners.ts";
import { onlyParties, partyRounds } from "../src/lib/planner.ts";
import { contactOf, handleFrom, linkOf } from "../src/party/party.ts";

test("only the rounds of what is sold are for parties", () => {
  const day = planners.find((p) => p.event === "ota-26961")!;
  const rounds = partyRounds(day);
  assert.equal(rounds.length, 24);
  assert.deepEqual(
    { ...rounds[0], group: rounds[0].group.id },
    {
      key: "tea 2027-01-08 11:00",
      group: "tea",
      members: ["Praew", "Grape", "Cartoon"],
      day: "2027-01-08",
      start: "11:00",
      end: "12:00",
      closes: "11:45",
    },
  );
  // Alone in the list, the activity keeps the colour that it has in the planner.
  const [only] = onlyParties([day]);
  assert.deepEqual(
    only.groups.map((g) => [g.id, g.tone]),
    [["tea", 3]],
  );
  // An event without anything for sale has none.
  for (const p of planners.filter((p) => !p.groups.some((g) => g.sells)))
    assert.deepEqual(partyRounds(p), []);
});
test("a contact is a name, however it was typed", () => {
  assert.equal(handleFrom("x", " @mint_48 "), "mint_48");
  assert.equal(handleFrom("x", "https://x.com/mint_48?s=21"), "mint_48");
  assert.equal(
    handleFrom("ig", "https://www.instagram.com/mint.bnk/?igsh=abc"),
    "mint.bnk",
  );
  assert.equal(handleFrom("tiktok", "tiktok.com/@mint.48"), "mint.48");
  assert.equal(handleFrom("line", "https://line.me/ti/p/~mint-48"), "mint-48");
  for (const bad of ["", "@", "มิ้นท์", "a b!c", "x".repeat(16), "../admin"])
    assert.equal(handleFrom("x", bad), "", bad);
  assert.equal(contactOf({ by: "x", contact: "mint" }), "@mint");
  assert.equal(contactOf({ by: "line", contact: "mint" }), "mint");
  assert.equal(
    linkOf({ by: "line", contact: "mint" }),
    "https://line.me/ti/p/~mint",
  );
});
