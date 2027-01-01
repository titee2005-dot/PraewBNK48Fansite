// The birthday train: a wish is written, read by another visitor, changed by its writer and taken
// down by the team. Needs a running site with an empty CONTENT_DIR and its ADMIN_PASSWORD.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.TEST_URL || "http://localhost:3000";
const page19 = base + "/praew19thbirthday";
const phone = { viewport: { width: 375, height: 812 }, hasTouch: true };
const list = async () => (await (await fetch(page19 + "/wishes")).json()).posts;
const send = async (body) => {
  const answer = await fetch(page19 + "/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return [answer.status, (await answer.json()).problem];
};

(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  const errors = [];
  const visit = async (at) => {
    const context = await browser.newContext(phone);
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    if (at) await page.clock.setFixedTime(new Date(at));
    await page.goto(page19);
    await page.waitForFunction(
      () => document.querySelector("#title").textContent,
    );
    return page;
  };
  try {
    assert.deepEqual(await list(), [], "the train starts empty");
    const fan = await visit();
    assert.equal(
      await fan.textContent("#hint"),
      "มาต่อตู้แรกของขบวนกัน",
      "the first visitor is invited",
    );
    await fan.tap("#join");
    await fan.getByRole("radio", { name: "กระต่าย", exact: true }).tap();
    await fan.getByRole("radio", { name: "กระต่ายฟ้า" }).tap();
    await fan.tap("#on");
    await fan.getByRole("radio", { name: "มงกุฎ" }).tap();
    await fan.tap("#on");
    await fan.getByRole("radio", { name: "โดนัทมัทฉะ" }).tap();
    await fan.tap("#on");
    await fan.fill("#myname", "ทดสอบ");
    await fan.fill("#mywish", "ดูที่ www.example.com");
    await fan.tap("#on");
    await fan.waitForSelector("#problem:not([hidden])");
    assert.deepEqual(await list(), [], "an address is turned away");
    await fan.fill("#mywish", "สุขสันต์วันเกิดนะแพรว");
    await fan.tap("#on");
    await fan.waitForSelector("#ticket:not([hidden])");
    assert.equal(await fan.textContent("#tseat"), "1");
    const [first] = await list();
    assert.equal(first.look, "rabbit-sky-royal-cafe");
    assert.deepEqual(
      Object.keys(first).sort(),
      ["at", "id", "look", "name", "text"],
      "nothing secret is on the list",
    );

    const other = await visit();
    assert.equal(await other.textContent("#count"), "1");
    await other.tap("#all");
    await other.locator("#rows button").first().tap();
    assert.equal(await other.textContent("#wish"), "สุขสันต์วันเกิดนะแพรว");
    assert.ok(await other.isHidden("#edit"), "only the writer may change it");

    await fan.reload();
    await fan.waitForFunction(
      () => document.querySelector("#join").textContent === "ตู้ของฉัน",
    );
    await fan.tap("#join");
    await fan.tap("#edit");
    await fan.getByRole("tab", { name: "คำอวยพร" }).tap();
    await fan.fill("#mywish", "ขอให้มีความสุขมากๆ");
    await fan.tap("#on");
    await fan.waitForFunction(
      () => document.querySelector("#wish").textContent === "ขอให้มีความสุขมากๆ",
    );
    const after = await list();
    assert.equal(after.length, 1, "a change adds no second carriage");
    assert.equal(after[0].text, "ขอให้มีความสุขมากๆ");

    const stranger = { ...first, key: crypto.randomUUID(), text: "ไม่ใช่ของฉัน" };
    assert.equal((await send(stranger))[0], 400, "a stranger has no key");
    assert.equal(
      (await send({ ...stranger, look: "yuki-yuki-none-cake" }))[0],
      400,
    );
    assert.equal((await send(null))[0], 400);
    assert.equal((await list())[0].text, "ขอให้มีความสุขมากๆ");

    const birthday = await visit("2027-05-23T05:00:00Z");
    assert.equal(await birthday.textContent("#title"), "สุขสันต์วันเกิดแพรว");
    assert.ok(await birthday.isVisible("#sub"));
    assert.ok(await birthday.isHidden("#route"));

    const refused = await fetch(page19 + "/manage", {
      method: "POST",
      body: JSON.stringify({ remove: [first.id] }),
    });
    assert.equal(refused.status, 401, "only the team takes down");
    const team = await (await browser.newContext(phone)).newPage();
    await team.goto(page19 + "/team");
    await team.fill("input[type=password]", process.env.ADMIN_PASSWORD);
    await team.getByRole("button", { name: "เข้าสู่ระบบ" }).tap();
    await team.getByRole("button", { name: "ปิดรับข้อความ" }).tap();
    await team.getByText("ปิดรับข้อความอยู่").waitFor();
    const late = {
      ...first,
      id: crypto.randomUUID(),
      key: crypto.randomUUID(),
    };
    assert.equal((await send(late))[0], 400, "nothing comes in while closed");
    await team.getByRole("button", { name: "เปิดรับอีกครั้ง" }).tap();
    await team.getByText("เปิดรับข้อความอยู่").waitFor();
    await team.getByRole("button", { name: "ลบออกจากขบวน" }).tap();
    await team.getByRole("button", { name: "ลบถาวร แน่ใจไหม" }).tap();
    await team.getByText("ยังไม่มีข้อความบนขบวน").waitFor();
    assert.deepEqual(await list(), []);
    // The browser itself reports the answer 400 to the address in the wish.
    assert.deepEqual(
      errors.filter((e) => !e.includes("400")),
      [],
    );
    console.log("birthday PASS");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
