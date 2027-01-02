// The way of a timetable: its picture goes in on the admin page, everybody's rounds are read from
// it, and a fan plans with them. Needs the same server as admin.cjs.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const url = process.env.TEST_URL || "http://localhost:3000";
const password = process.env.ADMIN_PASSWORD;
const shots = process.env.SHOTS;

const dates = [10, 11, 12].map((n) => new Date(Date.now() + n * 86400000));
const days = dates.map((d) => d.toISOString().slice(0, 10));
// As the site writes them: FRI 8 JAN.
const dayNames = dates.map((d) => {
  const [week, day, month] = d.toUTCString().replace(",", "").split(" ");
  return [week, Number(day), month].join(" ").toUpperCase();
});
const slots = ["10:30-11:30", "11:30-12:30", "13:30-14:30", "15:30-16:30"];
// Praew is in the third round of the first day and the first round of the last.
const names = [
  ["PRAE", "WAWA", "PRAEW", "MAIL"],
  ["NANA", "PRAIFA", "MAIL", "PRAE"],
  ["PRAEW", "PRAE", "NANA", "WAWA"],
];
const table = `<body style="margin:0;width:1200px;font:700 26px Arial;background:#fbd9e4;color:#24476b">
  <h1 style="text-align:center;font-size:52px;margin:30px">Snap &amp; Smile!</h1>
  ${dates
    .map((d, i) => {
      const day = d
        .toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })
        .replace(",", "")
        .toUpperCase();
      const cell = (text, style) =>
        `<div style="padding:16px 0;border:2px solid #fff;${style}">${text}</div>`;
      return `<div style="background:#c0406a;color:#fff;text-align:center;padding:12px">${day}</div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);text-align:center;margin-bottom:26px">
        ${slots.map((s, n) => cell(`ROUND ${n + 1}<br>${s}`, "background:#326697;color:#fff")).join("")}
        ${names[i].map((n) => cell(n, "background:#fff")).join("")}</div>`;
    })
    .join("")}</body>`;

(async () => {
  assert.ok(password, "set ADMIN_PASSWORD");
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  try {
    const paint = await browser.newPage({
      viewport: { width: 1200, height: 900 },
    });
    await paint.setContent(table);
    const sheet = {
      name: "sheet.png",
      mimeType: "image/png",
      buffer: await paint.screenshot({ fullPage: true }),
    };
    await paint.close();

    const p = await browser.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(15000);
    const problems = [];
    p.on("pageerror", (e) => problems.push(e.message));
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const status = (text) =>
      p.locator(".adminStatus", { hasText: text }).waitFor();
    const shot = (page, name) =>
      shots &&
      page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
    await p.goto(url + "/admin");
    await p.locator("[name=password]").fill(password);
    await btn("เข้าสู่ระบบ").click();
    const title = "Planner test " + Date.now();
    await p.locator("[name=title]").fill(title);
    await p.locator("[name=date]").fill(days[0]);
    await p.locator("[name=endDate]").fill(days[2]);
    await p.locator("[name=venue]").fill("Test Hall");
    await p.locator("[name=category]").fill("Stage");
    await p.locator("[name=source]").fill("https://example.com/post");
    await p.locator("[name=image]").setInputFiles(sheet);
    await btn("บันทึก").click();
    await status("เพิ่มงานแล้ว");

    await btn("Planner").click();
    const option = p.locator(".planPick option", { hasText: title });
    const id = await option.getAttribute("value");
    await p.locator(".planPick select").selectOption(id);
    const site = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 375, height: 812 },
      acceptDownloads: true,
    });
    site.setDefaultTimeout(15000);
    site.on("pageerror", (e) => problems.push(e.message));
    const page = url + "/planner?event=" + id;
    await site.goto(page);
    await site.getByText("ยังไม่ประกาศตาราง").waitFor();

    await p.locator(".planDrop input").setInputFiles(sheet);
    await p.getByText("แพรว 2 รอบ").waitFor({ timeout: 90000 });
    const head = p.locator(".planGroup h3 button");
    assert.match(await head.innerText(), /Snap & Smile[^]*12 ชื่อ/);
    // Nothing in doubt, so it stays closed.
    assert.equal(await head.getAttribute("aria-expanded"), "false");
    await head.click();
    const read = () =>
      p
        .locator(".planDay")
        .evaluateAll((parts) =>
          parts.map((part) =>
            [...part.querySelectorAll("li")].map((row) =>
              [...row.querySelectorAll("input")]
                .map((field) => field.value)
                .join(" "),
            ),
          ),
        );
    const proper = (name) => name[0] + name.slice(1).toLowerCase();
    const found = names.map((row) =>
      row.map((name, i) => slots[i].replace("-", " ") + " " + proper(name)),
    );
    assert.deepEqual(await read(), found);
    // A name that was missed: a tap where it stands on the picture, below the first one.
    const box = await p
      .locator(".planSheet i")
      .first()
      .evaluate((e) => ({
        x: e.offsetLeft + 6,
        y: e.offsetTop + e.offsetHeight + 5,
      }));
    await p.locator(".planSheet button").click({ position: box });
    const fresh = p.locator("[data-cell]:focus");
    await fresh.waitFor();
    await fresh.fill("emma");
    const start = p.getByLabel("เวลาเริ่มรอบที่ 1", { exact: true });
    await start.fill("1015");
    await start.blur();
    found[0][0] = "10:15 11:30 Prae Emma";
    assert.deepEqual(await read(), found);
    await p.getByLabel("บัตรต่อรอบ").fill("3");
    await btn("มีบัตรหลายแบบ").click();
    await p.getByLabel("แบบ", { exact: true }).first().fill("Print");
    await p.getByLabel("แบบ", { exact: true }).last().fill("Digital");
    await p.getByLabel("บัตรต่อรอบ").last().fill("5");
    await p.getByLabel("ราคาบัตรใบละ (บาท)").fill("250");
    await p.getByLabel("ปิดรับแถวก่อนหมดรอบ (นาที)").fill("15");
    // Nothing is sent while a round has no time, and the field is shown.
    await btn("เพิ่มรอบ").first().click();
    await head.click();
    await p.getByRole("button", { name: /^บันทึกขึ้นเว็บ/ }).click();
    await p.locator(".planSave [role=alert]").waitFor();
    await p.locator(".planTime[aria-invalid=true]:focus").waitFor();
    await p.getByLabel("ลบรอบที่ 13").click();
    await shot(p, "admin");
    await btn("บันทึกขึ้นเว็บ (13 ชื่อ)").click();
    await p.locator(".planSave", { hasText: "บันทึกขึ้นเว็บแล้ว" }).waitFor();

    await site.goto(url + "/schedule");
    const card = site.locator(".trip", { hasText: title });
    await card.getByRole("link", { name: /Praew’s Schedule\s*2 รอบ/ }).click();
    await site.waitForURL("**/planner");
    const tab = (name) => site.locator(`[data-tab=${name}]`).click();
    // The button is about Praew, so her rounds are what opens.
    await site.locator(".herRound").first().waitFor();
    assert.equal(await site.locator(".herRound").count(), 2);
    await tab("all");
    const rounds = site.locator(".dayRow");
    const cells = rounds.locator("button");
    await cells.first().waitFor();
    // A day at a time, everybody with a portrait.
    assert.equal(await cells.count(), 5);
    assert.equal(await rounds.count(), 4);
    await site.getByText("ปิดรอบ 14:15").waitFor();
    assert.ok(
      await cells
        .locator("img")
        .evaluateAll(
          (all) =>
            all.length === 5 &&
            Promise.all(all.map((img) => img.decode())).then(() => true),
        ),
      "a portrait is missing",
    );
    // One name from the table, twice one way and once the other.
    await cells.filter({ hasText: "Emma" }).click();
    const dialog = site.locator(".pickDialog");
    await dialog.getByLabel("เพิ่ม Print").click();
    await dialog.getByLabel("เพิ่ม Digital").click();
    await dialog.getByText("ใช้ 11 ใบ (2,750 บาท)").waitFor();
    if (shots) await site.screenshot({ path: shots + "/dialog.png" });
    await dialog.getByRole("button", { name: "เพิ่มลงแผน" }).click();
    await cells.filter({ hasText: "Emma" }).getByText("×3").waitFor();
    await shot(site, "table");
    // Somebody else at that time goes in as well, without a warning.
    await rounds.nth(0).locator("button", { hasText: "Prae" }).click();
    assert.match(await dialog.innerText(), /ปิดรอบ \d\d:\d\d/);
    await dialog.getByRole("button", { name: "เพิ่มลงแผน" }).click();
    // My plan has both in one frame, with their time and when it closes said once.
    await tab("mine");
    const times = site.locator(".planRow");
    const mine = times.locator("button");
    assert.equal(await mine.count(), 2);
    assert.equal(await times.count(), 1);
    assert.match(
      (await times.innerText()).replace(/\s+/g, " "),
      /^10:15 – 11:30 ปิดรอบ 11:15 Prae Snap & Smile!? 1 ครั้ง Emma Snap & Smile!? 3 ครั้ง$/,
    );
    await shot(site, "together");
    // It can be shared as a picture, which is seen first and comes in several looks.
    await site.getByRole("button", { name: "แชร์" }).click();
    const share = site.locator(".shareDialog");
    const looks = share.locator(".shareLooks button");
    await site.waitForFunction(
      () =>
        document.querySelectorAll('.shareLooks i[style*="data:image"]')
          .length === 5,
    );
    assert.equal(await looks.count(), 5);
    assert.equal(await looks.filter({ hasText: "แพรว" }).count(), 0);
    for (let i = 0; i < 5; i++) {
      await looks.nth(i).click();
      const picture = share.locator(".shareView img");
      const size = await picture.evaluate(async (img) => {
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      });
      assert.equal(size[0], 1080);
      assert.equal(size[1], 1350, i + ": " + size);
    }
    await looks.first().click();
    const [kept] = await Promise.all([
      site.waitForEvent("download"),
      share.getByRole("button", { name: "บันทึกภาพ" }).click(),
    ]);
    assert.match(kept.suggestedFilename(), /^my-plan-.*-train\.jpg$/);
    await share.getByRole("button", { name: "ปิด" }).click();
    await mine.filter({ hasText: "Prae" }).click();
    await dialog.getByRole("button", { name: "เอาออก" }).click();
    assert.equal(await mine.count(), 1);
    // Another day.
    await tab("all");
    await site.locator(".dayBar button").nth(2).click();
    assert.equal(await cells.count(), 4);
    // Before the event there is only what comes next.
    await tab("now");
    await site.locator(".nowHead", { hasText: "รอบแรกเริ่มในอีก" }).waitFor();
    assert.match(
      await site.locator(".nowTable").innerText(),
      /NOW\s+ตอนนี้ไม่มีรอบ\s+Next[^]*10:15/,
    );
    await shot(site, "now");
    // Praew's own rounds. A reload stays on them.
    await tab("hers");
    await site.reload();
    await site.locator(".herNow", { hasText: "รอบถัดไปของแพรว" }).waitFor();
    assert.equal(await site.locator(".herRound").count(), 2);
    await site.getByRole("button", { name: "เพิ่มทุกรอบลงแผน" }).click();
    await site.getByRole("button", { name: "อยู่ในแผนครบแล้ว" }).waitFor();
    await shot(site, "praew");
    // Her rounds are kept as a picture at once.
    const [hers] = await Promise.all([
      site.waitForEvent("download"),
      site.getByRole("button", { name: "บันทึกเป็นภาพ" }).click(),
    ]);
    assert.match(hers.suggestedFilename(), /^planner-.*\.jpg$/);
    // The plan is still there the next time: a round on the first day and two of Praew's.
    await site.goto(page);
    await tab("mine");
    // The tickets of each day and of all of them.
    assert.deepEqual(
      (await site.locator(".planCosts tr").allInnerTexts()).map((row) =>
        row.replace(/\s+/g, " ").trim(),
      ),
      [
        "Ticket",
        dayNames[0] + " 14 ใบ ฿3,500",
        dayNames[2] + " 3 ใบ ฿750",
        "รวม 2 วัน 17 ใบ ฿4,250",
      ],
    );
    assert.match(
      await site.locator(".costTotal").innerText(),
      /^รวมทั้งหมด\s+4,250 บาท$/,
    );
    assert.equal(await mine.count(), 3);
    assert.equal(await times.count(), 3);
    assert.equal(await site.locator(".dayBox").count(), 2);
    assert.ok(
      await site.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "the page is wider than a phone",
    );
    await site.getByRole("button", { name: "แชร์" }).click();
    await looks.last().click();
    const [picked] = await Promise.all([
      site.waitForEvent("download"),
      share.getByRole("button", { name: "บันทึกภาพ" }).click(),
    ]);
    await share.getByRole("button", { name: "ปิด" }).click();
    // A poster in the size of a phone's picture, not an empty sheet.
    const poster = sharp(await picked.path());
    const { format, width, height } = await poster.metadata();
    assert.equal(format, "jpeg");
    assert.deepEqual([width, height], [1080, 1350]);
    assert.ok((await poster.stats()).entropy > 4, "the picture is empty");
    if (shots) await picked.saveAs(shots + "/plan.jpg");
    await shot(site, "mine");
    if (shots) {
      await site.setViewportSize({ width: 1280, height: 900 });
      await shot(site, "desktop");
    }
    await mine.filter({ hasText: "Emma" }).click();
    await dialog.getByRole("button", { name: "เอาออก" }).click();
    assert.equal(await mine.count(), 2);

    // During the event, what is on comes first.
    const live = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 375, height: 812 },
    });
    live.setDefaultTimeout(15000);
    live.on("pageerror", (e) => problems.push(e.message));
    await live.clock.install({ time: new Date(days[0] + "T13:39:30+07:00") });
    await live.goto(page + "&view=now");
    await live.locator(".nowHead", { hasText: "Happening Now" }).waitFor();
    await live.waitForURL("**/planner");
    const now = live.locator(".nowTable");
    assert.equal(await now.count(), 1);
    assert.match(
      await now.innerText(),
      /NOW[^]*13:30[^]*Praew[^]*Next[^]*15:30[^]*Mail/,
    );
    // Praew looks like everybody else, and the page moves on by itself: her queue closes at
    // 14:15, the round is over at 14:30.
    assert.equal(await now.locator("[data-who]").count(), 0);
    await live.clock.fastForward("35:35");
    await now.getByText("ปิดรอบแล้ว").waitFor();
    await live.clock.fastForward("15:00");
    await now.getByText("ตอนนี้ไม่มีรอบ").waitFor();
    await live.clock.setFixedTime(new Date(days[0] + "T13:40:00+07:00"));
    await live.reload();
    await live.locator("[data-tab=hers]").click();
    const her = await live.locator(".herNow").innerText();
    assert.match(her, /ตอนนี้แพรวอยู่ที่[^]*เหลืออีก 50 นาที/);
    if (shots) await live.screenshot({ path: shots + "/live.png" });
    // What is over is left out until a fan unticks that, also after a reload.
    await live.locator("[data-tab=all]").click();
    assert.equal(live.url(), url + "/planner");
    const lines = live.locator(".dayRow");
    const tick = live.getByLabel("ซ่อนรอบที่ผ่านแล้ว");
    assert.equal(await tick.isChecked(), true);
    assert.equal(await live.locator(".dayRow[data-state=past]").count(), 0);
    const rest = await lines.count();
    const history = live.locator(".pastControls button");
    await history.click();
    assert.ok((await lines.count()) > rest);
    assert.equal(await tick.isChecked(), true);
    await history.click();
    assert.equal(await lines.count(), rest);
    await tick.uncheck();
    assert.ok((await lines.count()) > rest);
    await live.reload();
    await live.locator(".dayRow[data-state=past]").first().waitFor();
    await tick.check();
    assert.equal(await lines.count(), rest);
    // A day that has ended can still be opened without changing the preference.
    await live.clock.setFixedTime(new Date(days[0] + "T17:00:00+07:00"));
    await live.goto(page + "&view=all&day=" + days[0]);
    await history.waitFor();
    assert.equal(await lines.count(), 0);
    await history.click();
    assert.equal(await lines.count(), slots.length);
    assert.equal(await tick.isChecked(), true);
    // An event of which only Praew's rounds are known has nothing to plan.
    await live.clock.setFixedTime(new Date("2027-01-31T12:00:00+07:00"));
    await live.goto(url + "/planner?event=25&view=mine");
    await live.locator(".herNow", { hasText: "เลน" }).waitFor();
    assert.equal(await live.locator(".herRound").count(), 2);
    assert.equal(await live.locator(".planTabs, .planKeep").count(), 0);
    await live.close();

    // What was saved is there after a reload, and leaves with the event.
    await p.reload();
    await btn("Planner").click();
    await p.locator(".planPick select").selectOption(id);
    await head.click();
    assert.deepEqual(await read(), found);
    await head.click();

    // With a second activity, everybody of a day stands in one table.
    await btn("เพิ่มกิจกรรมเอง (ไม่มีภาพ)").click();
    const second = p.locator(".planGroup").nth(1);
    const type = async (label, text) => {
      const field = second.getByLabel(label, { exact: true }).first();
      await field.fill(text);
      await field.blur();
    };
    await type("กิจกรรม", "Magic Stamp");
    await type("เวลาเริ่มรอบที่ 1", "1330");
    await type("เวลาจบรอบที่ 1", "1430");
    await type("ชื่อในรอบที่ 1", "Emma");
    await btn("บันทึกขึ้นเว็บ (14 ชื่อ)").click();
    await p.locator(".planSave", { hasText: "บันทึกขึ้นเว็บแล้ว" }).waitFor();
    await site.goto(page + "&view=all");
    await rounds.first().waitFor();
    assert.equal(await rounds.count(), 4);
    // Members are found by group and generation. Praew stands out no more than anybody else
    // until she is chosen as well.
    const picker = site.locator(".whoDialog");
    const choose = (name) =>
      picker.getByRole("button", { name, exact: true }).click();
    const look = async () => {
      await picker.locator(".planPrimary").click();
      return rounds.locator("[data-who]").allInnerTexts();
    };
    // Everybody who was chosen, with the colour that they have in every round.
    const colours = () =>
      site
        .locator(".whoFaces [data-who]")
        .evaluateAll((all) =>
          all.map(
            (face) =>
              face.querySelector("img").src.match(/(\w+)\.webp/)[1] +
              face.dataset.who,
          ),
        );
    await site.getByRole("button", { name: "เลือกเมมเบอร์ที่อยากดู" }).click();
    await choose("CGM48");
    await choose("Emma");
    assert.deepEqual(await look(), ["Emma", "Emma"]);
    await site.locator(".whoEdit").click();
    await choose("BNK48");
    await choose("Gen 6");
    await choose("Praew");
    assert.deepEqual(await look(), ["Emma", "Praew", "Emma"]);
    await shot(site, "every");
    // One activity alone, and all of them again.
    const activity = site.locator(".dayHead button");
    await activity.filter({ hasText: "Magic Stamp" }).click();
    assert.equal(await rounds.count(), 1);
    assert.deepEqual(await cells.allInnerTexts(), ["Emma"]);
    await activity.filter({ hasText: "ทั้งหมด" }).click();
    assert.equal(await rounds.count(), 4);
    await site.locator(".whoEdit").click();
    await picker.getByLabel("ค้นหาเมมเบอร์").fill("waw");
    await choose("Wawa");
    await look();
    // The choice is there the next time.
    await site.goto(page + "&view=all");
    await site.locator(".whoFaces").waitFor();
    assert.deepEqual(await colours(), ["emma0", "praew1", "wawa2"]);
    // A face opens the rounds of that member alone, on every day, and brings the table back.
    const face = site.getByRole("button", { name: "รอบของ Wawa" });
    await face.click();
    await site.locator(".herNow", { hasText: "รอบถัดไปของ Wawa" }).waitFor();
    assert.equal(await rounds.count(), 0);
    assert.equal(
      await site.locator(".herRound").count(),
      names.flat().filter((name) => name === "WAWA").length,
    );
    assert.equal(await site.locator(".planKeep").count(), 0);
    await shot(site, "alone");
    await face.click();
    await rounds.first().waitFor();
    assert.equal(await rounds.count(), 4);
    await face.click();
    await site.getByRole("button", { name: "ตารางรวม" }).click();
    await rounds.first().waitFor();
    assert.equal(await rounds.count(), 4);
    // When one leaves, the others keep their colours and the next one gets the free one.
    await site.locator(".whoEdit").click();
    await picker.getByLabel("ค้นหาเมมเบอร์").fill("ma");
    await choose("Emma");
    assert.deepEqual(await colours(), ["praew1", "wawa2"]);
    await choose("Mail");
    await look();
    assert.deepEqual(await colours(), ["mail0", "praew1", "wawa2"]);
    // The menu leads back to Praew from everybody's table, and from one member to everybody.
    const menu = async (name) => {
      await site.getByRole("button", { name: "เปิดเมนู" }).click();
      await site
        .locator("#site-menu")
        .getByRole("link", { name, exact: true })
        .click();
    };
    await menu("Praew’s Schedule");
    await site.locator("[data-tab=hers][aria-pressed=true]").waitFor();
    await site.locator(".herNow", { hasText: "แพรว" }).waitFor();
    await menu("Planner");
    await face.click();
    await site.locator(".herNow", { hasText: "รอบถัดไปของ Wawa" }).waitFor();
    await site.reload();
    await site.locator(".herNow", { hasText: "รอบถัดไปของ Wawa" }).waitFor();
    await menu("Planner");
    await rounds.first().waitFor();
    assert.equal(await site.locator(".herNow").count(), 0);
    await btn("กิจกรรม").click();
    await btn("ลบ " + title).click();
    await p.locator(".askDialog button").last().click();
    await status("ลบงานแล้ว");
    await site.goto(url + "/schedule");
    await site.locator(".trip").first().waitFor();
    assert.equal(await card.count(), 0);
    assert.deepEqual(problems, []);
    console.log("planner PASS");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
