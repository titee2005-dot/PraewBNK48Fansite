// Fans who look for others to share a bill with: a party is put up, read and shared by another
// visitor, filled, changed and taken down. Needs a running site with an empty CONTENT_DIR and its
// ADMIN_PASSWORD.
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { chromium } = require("playwright");

const base = process.env.TEST_URL || "http://localhost:3000";
const at = base + "/hachicha";
const phone = { viewport: { width: 375, height: 812 }, hasTouch: true };
const list = async () => (await (await fetch(at + "/posts")).json()).posts;
const post = async (path, body, headers) => {
  const answer = await fetch(at + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  return [answer.status, (await answer.json()).problem];
};
const good = () => ({
  id: randomUUID(),
  key: randomUUID(),
  event: "ota-26961",
  round: "tea 2027-01-08 11:00",
  own: ["Praew"],
  met: [],
  seek: ["Grape", "Cartoon"],
  bills: 1,
  name: "ทดสอบ",
  by: "x",
  contact: "@example_48",
  note: "",
});

(async () => {
  // The rounds of the event are over on the day after it, and so is this test.
  if (Date.now() > Date.parse("2027-01-08T12:00:00+07:00"))
    return console.log("party SKIPPED, its rounds are over");
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  const errors = [];
  const visit = async (query = "", setup) => {
    const context = await browser.newContext(phone);
    if (setup) await context.addInitScript(setup);
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(at + query);
    await page.locator(".partyRound").first().waitFor();
    return page;
  };
  const button = (page, name) => page.getByRole("button", { name });
  const dialog = (page) => page.locator("dialog[open]");
  const row = (page) => page.locator(".partyRound li");
  try {
    assert.deepEqual(await list(), [], "the page starts empty");

    // What a page would never send is turned away.
    const no = async (change, say) => {
      const [status, problem] = await post("/send", { ...good(), ...change });
      assert.equal(status, 400, JSON.stringify(change));
      assert.match(problem, say);
    };
    await no({ id: "1" }, /เกิดข้อผิดพลาด/);
    await no({ round: "tea 2027-01-08 10:00" }, /ไม่มีในตาราง/);
    await no({ round: "shop 2027-01-08 11:00" }, /ไม่มีในตาราง/);
    await no({ own: ["Monet"] }, /เกิดข้อผิดพลาด/);
    await no({ own: ["Praew", "Grape", "Cartoon"], seek: [] }, /อย่างน้อย 1 คน/);
    await no({ bills: 50 }, /เกิดข้อผิดพลาด/);
    await no({ by: "constructor" }, /เกิดข้อผิดพลาด/);
    await no({ contact: "javascript:alert(1)" }, /ช่องทางติดต่อ/);
    await no({ note: "ดูที่ www.example.com" }, /ลิงก์/);
    await no({ old: true }, /ไม่อยู่แล้ว/);
    assert.equal(
      (await post("/send", good(), { Origin: "https://example.com" }))[0],
      403,
    );
    assert.equal((await post("/manage", { closed: true }))[0], 401);
    assert.deepEqual(await list(), []);

    // A party is put up, and its writer sees it with the way to share it.
    const fan = await visit("", () => {
      navigator.canShare = () => true;
      navigator.share = async (data) => {
        window.shared = data;
      };
    });
    await fan.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await button(fan, "ลงประกาศ").first().tap();
    await button(dialog(fan), "ลงประกาศ").tap();
    await dialog(fan).getByText("แตะเมมเบอร์ที่เราจะเอาก่อนนะ").waitFor();
    await button(dialog(fan), "Praew").tap();
    await button(dialog(fan), "เพิ่มจำนวนบิล").tap();
    await dialog(fan).getByLabel("ชื่อ", { exact: true }).fill("มิ้นท์");
    await button(dialog(fan), "IG").tap();
    await dialog(fan).getByLabel("ชื่อ IG").fill("instagram.com/example.48");
    await dialog(fan).getByLabel("หมายเหตุ").fill("มา 2 คน");
    await button(dialog(fan), "ลงประกาศ").tap();
    await button(dialog(fan), "แชร์").tap();
    // As a picture, in five looks, and with the link for the post beside it.
    const share = (page) => page.locator("dialog.shareParty");
    const drawn = (page) =>
      page.waitForFunction(
        () =>
          document.querySelectorAll('.shareLooks i[style*="data:image"]')
            .length === 5,
      );
    await drawn(fan);
    const looks = share(fan).locator(".shareLooks button");
    for (let i = 4; i >= 0; i--) {
      await looks.nth(i).tap();
      const size = await share(fan)
        .locator(".shareView img")
        .evaluate(async (img) => {
          await img.decode();
          return [img.naturalWidth, img.naturalHeight];
        });
      assert.deepEqual(size, [1080, 1350]);
    }
    await share(fan).getByRole("button", { name: "แชร์", exact: true }).tap();
    const sent = await fan.evaluate(() =>
      window.shared.files.map((f) => [f.name, f.type, f.size > 50000]),
    );
    assert.deepEqual(sent, [
      ["hachicha-2027-01-08-1100-cafe.jpg", "image/jpeg", true],
    ]);
    await button(share(fan), "คัดลอกลิงก์").tap();
    await button(share(fan), "คัดลอกแล้ว").waitFor();
    const [first] = await list();
    const link = `${at}?event=ota-26961&party=${first.id}`;
    assert.equal(
      // Windows ends the lines of what is copied in its own way.
      (await fan.evaluate(() => navigator.clipboard.readText())).replaceAll(
        "\r\n",
        "\n",
      ),
      "หาตี้ Hachi Cha FRI 8 JAN 11:00 – 12:00\nหาเพื่อนเอา Grape, Cartoon · 2 บิล\n" +
        link,
    );
    await button(share(fan), "ปิด").tap();
    assert.equal(await share(fan).count(), 0);
    assert.equal(first.contact, "example.48");
    assert.ok(!("lock" in first) && !("key" in first), "nothing secret");

    // Whoever opens the link sees that party, and only how to reach its writer.
    const other = await visit("?" + link.split("?")[1]);
    await dialog(other).getByText("มา 2 คน").waitFor();
    const contact = dialog(other).getByRole("link", { name: /ทัก @example.48/ });
    assert.equal(
      await contact.getAttribute("href"),
      "https://www.instagram.com/example.48",
    );
    assert.equal(await button(dialog(other), "ลบ").count(), 0);
    await button(dialog(other), "ปิด").tap();
    assert.equal(await row(other).count(), 1);
    assert.equal(await row(other).locator('[data-wanted="true"]').count(), 2);
    // Where pictures cannot be shared they are kept.
    await other.evaluate(() => {
      Object.defineProperty(navigator, "canShare", { value: undefined });
    });
    await row(other).first().locator("button").tap();
    await button(dialog(other), "แชร์").tap();
    await drawn(other);
    const [kept] = await Promise.all([
      other.waitForEvent("download"),
      button(share(other), "บันทึกภาพ").tap(),
    ]);
    assert.match(kept.suggestedFilename(), /^hachicha-.*-cafe\.jpg$/);
    assert.equal(
      await share(other)
        .getByRole("button", { name: "แชร์", exact: true })
        .count(),
      0,
    );
    await button(share(other), "ปิด").tap();

    // Nobody else can change or delete it.
    for (const more of [{ old: true }, { remove: true }]) {
      const [status, problem] = await post("/send", {
        ...good(),
        id: first.id,
        ...more,
      });
      assert.equal(status, 400);
      assert.match(problem, /ของตัวเอง/);
    }

    // One is found, then all: others do not see it any more, and a shared link says so.
    // That is said in the form only: a tap on a member does nothing before.
    const change = async (name) => {
      assert.equal(await button(dialog(fan), name).count(), 0);
      await button(dialog(fan), "แก้ไข").tap();
      await button(dialog(fan), name).tap();
      await button(dialog(fan), "บันทึก").tap();
      await button(dialog(fan), "แก้ไข").waitFor();
    };
    await change("Grape");
    await dialog(fan)
      .locator('[data-wanted="false"]', { hasText: "Grape" })
      .waitFor();
    assert.deepEqual((await list())[0].met, ["Grape"]);
    await change("Cartoon");
    await dialog(fan).getByText("ครบตี้แล้ว").waitFor();
    assert.equal(await button(dialog(fan), "แชร์").count(), 0);
    await other.reload();
    await other.locator(".partyRound").first().waitFor();
    await dialog(other).getByText("ตี้นี้ครบแล้ว").waitFor();
    await button(dialog(other), "ปิด").tap();
    assert.equal(await row(other).count(), 0);

    // The writer looks again, changes a word, and everything is still known after a reload.
    await button(dialog(fan), "แก้ไข").tap();
    // Who was found is ticked here too, and a tap on one who is missing says the same.
    await button(dialog(fan), /Grape มีแล้ว/).waitFor();
    for (const then of ["หาเพื่อน", "มีแล้ว", "หาเพื่อน"]) {
      await button(dialog(fan), "Cartoon").tap();
      await button(dialog(fan), new RegExp("Cartoon " + then)).waitFor();
    }
    await dialog(fan).getByLabel("หมายเหตุ").fill("มา 3 คน");
    await button(dialog(fan), "บันทึก").tap();
    await dialog(fan).getByText("มา 3 คน").waitFor();
    const [changed] = await list();
    assert.deepEqual(
      [changed.note, changed.met, changed.seek, changed.at],
      ["มา 3 คน", ["Grape"], ["Cartoon"], first.at],
    );
    await fan.reload();
    await fan.locator(".partyMine button").tap();
    await button(dialog(fan), "ปิด").tap();
    await button(fan, "ลงประกาศ").nth(1).tap();
    assert.equal(
      await dialog(fan).getByLabel("ชื่อ", { exact: true }).inputValue(),
      "มิ้นท์",
      "the name is filled in the second time",
    );
    await button(dialog(fan), "ปิด").tap();

    // The planner leads here, from every view and from a round.
    const plan = await visit("?event=ota-26961");
    await plan.goto(base + "/planner?event=ota-26961");
    await plan.getByRole("link", { name: "หาตี้ Hachi Cha" }).tap();
    await plan.waitForURL(/hachicha$/);
    await plan.goto(base + "/planner?event=ota-26961");
    await plan.locator(".herRound", { hasText: "Hachi Cha" }).last().tap();
    await plan.getByRole("link", { name: "หาตี้รอบนี้" }).tap();
    await plan
      .locator('.dayBar [aria-pressed="true"]', { hasText: "SUN 10 JAN" })
      .waitFor();

    // The team stops new ones and takes one down.
    const team = await visit();
    await team.goto(at + "/team");
    await team.locator("[name=password]").fill(process.env.ADMIN_PASSWORD);
    await button(team, "เข้าสู่ระบบ").tap();
    await team.getByText("IG @example.48").waitFor();
    await button(team, "ปิดรับข้อความ").tap();
    await button(team, "เปิดรับอีกครั้ง").waitFor();
    assert.match((await post("/send", good()))[1], /ปิดรับ/);
    const late = await visit();
    await late.getByText("ตอนนี้ปิดรับประกาศแล้ว").waitFor();
    assert.equal(await button(late, "ลงประกาศ").count(), 0);
    await button(team, "เปิดรับอีกครั้ง").tap();
    await button(team, "ปิดรับข้อความ").waitFor();
    await button(team, "ลบออกจาก").tap();
    await button(team, "ลบถาวร").tap();
    await team.getByText("ยังไม่มีข้อความ").waitFor();
    assert.deepEqual(await list(), []);

    // A writer takes down their own, once they are sure.
    await fan.reload();
    await button(fan, "ลงประกาศ").first().tap();
    await button(dialog(fan), "Praew").tap();
    await button(dialog(fan), "ลงประกาศ").tap();
    await button(dialog(fan), "ลบ").tap();
    await button(fan.locator(".askDialog"), "ยกเลิก").tap();
    await fan.locator(".askDialog").waitFor({ state: "detached" });
    assert.equal((await list()).length, 1);
    await button(dialog(fan), "ลบ").tap();
    await button(fan.locator(".askDialog"), "ลบ").tap();
    await dialog(fan).first().waitFor({ state: "detached" });
    assert.deepEqual(await list(), []);
    const mine = good();
    assert.equal((await post("/send", mine))[0], 200);
    assert.equal((await list()).length, 1);
    await post("/send", { id: mine.id, key: mine.key, remove: true });
    assert.deepEqual(await list(), []);
    // Moderation in /admin uses the same signed-in session as the team page.
    const flagged = good();
    assert.equal((await post("/send", flagged))[0], 200);
    await team.goto(base + "/admin");
    await team.locator(".adminTabs button", { hasText: "Hachicha" }).tap();
    const remove = team.locator(".adminParties .adminTools button");
    await remove.tap();
    await button(team.locator(".askDialog"), "ยกเลิก").tap();
    assert.equal((await list()).length, 1);
    await remove.tap();
    await button(team.locator(".askDialog"), "ลบถาวร").tap();
    await team.getByText("ยังไม่มีประกาศ", { exact: true }).waitFor();
    assert.deepEqual(await list(), []);
    assert.deepEqual(errors, []);
    console.log("party PASS");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
