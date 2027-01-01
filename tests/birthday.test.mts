import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { cars, coats, isLook, wears } from "../src/birthday/looks.ts";

const page = "public/praew19thbirthday/";
const art = new Function(
  readFileSync(page + "art.js", "utf8") + "; return ART;",
)();

test("the site takes in exactly the looks the page can draw", () => {
  assert.deepEqual(wears, art.wear);
  assert.deepEqual(cars, art.cars);
  // The two dogs on the engine are Praew's own and not to be chosen.
  const riders = Object.keys(art.an);
  assert.deepEqual(Object.keys(coats).sort(), riders.sort());
  for (const kind of riders)
    assert.deepEqual(coats[kind], art.an[kind].coats, kind);
});
test("every animal has its pictures", () => {
  for (const [kind, colours] of Object.entries(coats))
    for (const name of [...colours, "full"])
      assert.ok(
        existsSync(`public/images/praew19thbirthday/${kind}-${name}.webp`),
        kind + "-" + name,
      );
});
test("Monet and Praew have a drawing and closed eyes for every turn", () => {
  const { side, lags, film, n, bits } = art.girls;
  const turns = (side * 2 + 1) * (lags * 2 + 1);
  assert.equal(n, turns + 2 * (film[0] + film[1] + film[2]));
  // two girls, four pieces over the eyes, four letters for each
  assert.equal(bits.length, 2 * turns * 4 * 4);
  for (const name of ["girls-1", "train-2"])
    assert.ok(existsSync(`public/images/praew19thbirthday/${name}.webp`), name);
});
test("a look made by hand is turned away", () => {
  assert.ok(isLook("alpaca-milk-party-cake"));
  for (const look of [
    "",
    "alpaca",
    "alpaca-milk-party",
    "alpaca-milk-party-cake-more",
    "alpaca-duo-party-cake",
    "yuki-yuki-none-cake",
    "constructor-name-none-cake",
  ])
    assert.ok(!isLook(look), look);
});
