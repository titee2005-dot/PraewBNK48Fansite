const { chromium } = require("playwright"),
  sharp = require("sharp"),
  assert = require("node:assert/strict");
// The stamp book: check in, keep, share and the year's recap.
(async () => {
  const b = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  const url = process.env.TEST_URL || "http://localhost:3000";
  const errors = [];
  const open = async (width, path) => {
    const context = await b.newContext({
      viewport: { width, height: 844 },
      acceptDownloads: true,
    });
    const p = await context.newPage();
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 300)));
    await p.goto(url + path);
    return p;
  };
  const button = (p, name) => p.getByRole("button", { name });
  const saved = async (p, name) => {
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      button(p, name).click(),
    ]);
    return file.path();
  };
  const count = (p) => p.locator(".passCount strong").innerText();
  const noOverflow = async (p) =>
    assert.ok(
      (await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      )) <= 0,
    );
  try {
    // From the schedule through the bar to the book, on a computer.
    const p = await open(1280, "/schedule");
    await p.locator("button.checkIn").first().click();
    await p.locator("a.checkIn[data-stamped]").waitFor();
    assert.equal(await p.locator("header nav a").count(), 9);
    // The menu lists every section on a computer too.
    await p.locator(".menuToggle").click();
    assert.equal(await p.locator(".directoryStops a:visible").count(), 10);
    await p.keyboard.press("Escape");
    await p.locator(".navPassport").click();
    await p.locator(".slot[data-stamped='true']").waitFor({ timeout: 30000 });
    assert.equal(await count(p), "1");
    await p.locator(".slot[data-stamped='false']").first().click();
    assert.equal(await count(p), "2");
    await p.getByLabel("ชื่อเจ้าของสมุด").fill("ผู้โดยสารทดสอบ");

    // A photo and a note stay after a reload.
    const stamp = p.locator(".slot[data-stamped='true']").first();
    await stamp.click();
    await p
      .locator(".photoDrop input")
      .setInputFiles("public/images/praew/bow.jpg");
    await p.locator(".photoDrop img").waitFor();
    await p.getByLabel("ความทรงจำสั้นๆ").fill("สนุกมาก");
    await p.reload();
    await p.locator(".slot img[src^='blob:']").waitFor();
    assert.equal(await count(p), "2");
    await stamp.click();
    assert.equal(await p.getByLabel("ความทรงจำสั้นๆ").inputValue(), "สนุกมาก");
    await button(p, "แชร์งานนี้").click();
    for (const [style, name, height] of [
      ["โฟโต้การ์ด", "สตอรี่", 1920],
      ["ตั๋วรถไฟ", "โพสต์", 1350],
      ["โฟโต้บูธ", "สตอรี่", 1920],
    ]) {
      await button(p, style).click();
      await button(p, name).click();
      await p.locator(".sharePreview[aria-busy='false']").waitFor();
      await p.waitForFunction(
        (h) => document.querySelector(".shareStage canvas")?.height === h,
        height,
      );
      const card = await sharp(await saved(p, "บันทึกภาพ")).metadata();
      assert.deepEqual([card.width, card.height], [1080, height]);
    }
    await p.locator(".sheetClose").click();
    await p.locator(".passSheet").waitFor({ state: "detached" });
    // The whole year has the book as two more styles, and other pictures to pick.
    await p.locator(".passActions button").last().click();
    const ready = () =>
      p.locator(".sharePreview[aria-busy='false'] .shareStage").waitFor();
    await button(p, "สมุด 2 หน้า").click();
    await ready();
    await button(p, "สมุดภาพ").click();
    await ready();
    // Stamps: moved by hand, taken off, back one step at a time, and laid out again.
    await p.getByRole("button", { name: "ตรา", exact: true }).click();
    const placed = p.locator(".placed");
    assert.equal(await placed.count(), 2);
    const place = () => placed.first().getAttribute("style");
    const start = await place();
    const spot = await placed.first().boundingBox();
    const [mx, my] = [spot.x + spot.width / 2, spot.y + spot.height / 2];
    await p.mouse.move(mx, my);
    await p.mouse.down();
    await p.mouse.move(mx + 30, my + 60, { steps: 3 });
    await p.mouse.up();
    assert.notEqual(await place(), start);
    await p.locator(".placedOff").click();
    assert.equal(await placed.count(), 1);
    await button(p, "ย้อนกลับ").click();
    assert.equal(await placed.count(), 2);
    assert.notEqual(await place(), start);
    await button(p, "จัดอัตโนมัติ").click();
    assert.equal(await place(), start);
    await ready();
    await p.getByRole("button", { name: "รูป", exact: true }).click();
    // Photo booth: touch a cut on the picture, then the photo that goes into it.
    await button(p, "โฟโต้บูธ").click();
    await button(p, "เปลี่ยนรูปช่องที่ 3").click();
    await button(p, "รูปแพรว 7").click();
    await p
      .locator("button[aria-label='รูปแพรว 7'][aria-pressed='true']")
      .waitFor();
    assert.equal(
      await p.locator(".sharePhotos button[data-used='true']").count(),
      4,
    );
    await ready();
    await button(p, "สมุดภาพ").click();
    await button(p, "รูปแพรว 2").click();
    await ready();
    // Pictures of one's own go on the card, stay for the next one, and can be taken off.
    const mine = p.getByRole("button", { name: /^รูปที่เพิ่มเอง/ });
    await p
      .getByLabel("เพิ่มรูปของฉัน")
      .setInputFiles([
        "public/images/praew/bow.jpg",
        "public/images/praew/share.jpg",
      ]);
    await mine.nth(1).waitFor();
    await p
      .locator(
        ".sharePhotos button[aria-label='รูปที่เพิ่มเอง 1'][aria-pressed='true']",
      )
      .waitFor();
    await ready();
    await button(p, "เอารูปที่เพิ่มเอง 1ออก").click();
    await mine.nth(1).waitFor({ state: "detached" });
    await p.getByLabel("เพิ่มรูปของฉัน").setInputFiles({
      name: "note.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("not a picture"),
    });
    await p.locator(".shareTrouble").waitFor();
    await p.keyboard.press("Escape");
    await p.locator(".passSheet").waitFor({ state: "detached" });
    await p.reload();
    await p.locator(".slot").first().waitFor();
    await p.locator(".passActions button").last().click();
    await mine.waitFor();
    await p.keyboard.press("Escape");
    await p.locator(".passSheet").waitFor({ state: "detached" });

    // The tabs and the arrows turn the pages.
    const tab = (name) =>
      p.locator(".bookTabs button[aria-current='page']", { hasText: name });
    // The tabs passed on the way stay dark.
    await p.evaluate(() => {
      window.lit = new Set();
      const look = () => {
        window.lit.add(
          document.querySelector(".bookTabs [aria-current]")?.textContent,
        );
        requestAnimationFrame(look);
      };
      look();
    });
    // A tab carries the name of its left page, so the last one changes with the events.
    const lastTab = p.locator(".bookTabs button").last();
    const name = (await lastTab.textContent()).replaceAll(".", "\\.");
    const ending = tab(new RegExp("^" + name + "$"));
    await lastTab.click();
    await ending.waitFor();
    await p.waitForTimeout(900);
    assert.equal(await p.evaluate(() => window.lit.size), 2);
    await button(p, "หน้าก่อน").click();
    await ending.waitFor({ state: "detached" });
    await p.locator(".bookTabs button").first().click();
    await tab("ข้อมูลของฉัน").waitFor();
    assert.equal(
      await p.getByLabel("ชื่อเจ้าของสมุด").inputValue(),
      "ผู้โดยสารทดสอบ",
    );

    // Someone else starts with an empty book.
    const other = await open(375, "/passport");
    await other.locator(".slot").first().waitFor();
    await noOverflow(other);
    assert.equal(await count(other), "0");
    // The list of years is the site's own, and works from the keyboard.
    const years = other.locator(".passYear button").first();
    await years.click();
    await other.locator(".dropdownMenu").waitFor();
    await other.keyboard.press("Escape");
    await other.locator(".dropdownMenu").waitFor({ state: "detached" });
    // Without stamps the recap tells Praew's year and has no card.
    await button(other, /ดู Recap/).click();
    const next = other.locator('.recapStep[data-side="next"]');
    const slide = () => other.locator(".recapFrame").getAttribute("data-slide");
    const toEnd = async () => {
      for (let i = 0; i < 16 && (await next.isEnabled()); i++)
        await next.click();
      assert.equal(await slide(), "end");
    };
    // It turns the page by itself.
    await other
      .locator('.recapFrame[data-slide="count"]')
      .waitFor({ timeout: 30000 });
    // A finger held on it stops the time, and letting go stays on the page.
    const time = () =>
      other
        .locator(".recapTimes b")
        .evaluate((e) => getComputedStyle(e).animationPlayState);
    await next.hover();
    await other.mouse.down();
    await other.waitForTimeout(600);
    assert.equal(await time(), "paused");
    await other.mouse.up();
    assert.equal(await time(), "running");
    assert.equal(await slide(), "count");
    // By hand it waits, and goes both ways.
    await button(other, "เลื่อนอัตโนมัติ").click();
    assert.equal(await other.locator(".recapTimes b").count(), 0);
    await next.click();
    assert.notEqual(await slide(), "count");
    await button(other, "หน้าก่อนหน้า").click();
    assert.equal(await slide(), "count");
    await toEnd();
    assert.equal(await other.locator(".recap .rcTicket").count(), 0);
    await button(other, "กลับไปเก็บตรา").click();
    for (const n of [0, 1]) await other.locator(".slot").nth(n).click();
    assert.equal(await count(other), "2");

    // The recap ends on a ticket to keep. The other cards are one press away.
    await button(other, /ดู Recap/).click();
    await button(other, "เลื่อนอัตโนมัติ").click();
    await toEnd();
    await other.locator(".rcTicket canvas").waitFor();
    const keep = await saved(other, /^บันทึก$/);
    const story = await sharp(keep).metadata();
    assert.deepEqual([story.width, story.height], [1080, 1920]);
    await button(other, "เลือกการ์ดแบบอื่น").click();
    await other.locator(".recap").waitFor({ state: "detached" });
    await other.locator(".shareSheet .shareStage > canvas").waitFor();
    await other.keyboard.press("Escape");
    await other.locator(".shareSheet").waitFor({ state: "detached" });
    // Escape leaves the recap too, and the pages it told were about these two trips.
    await button(other, /ดู Recap/).click();
    await button(other, "เลื่อนอัตโนมัติ").click();
    await next.click();
    await next.click();
    assert.equal(await slide(), "first");
    await noOverflow(other);
    await other.keyboard.press("Escape");
    await other.locator(".recap").waitFor({ state: "detached" });

    // Taking a stamp back.
    await other.locator(".slot[data-stamped='true']").first().click();
    await button(other, "ลบตรานี้").click();
    // The site asks by itself, and nothing goes before the answer.
    const ask = other.locator(".askSheet");
    await ask.getByRole("button", { name: "เก็บไว้" }).click();
    await ask.waitFor({ state: "detached" });
    assert.equal(await count(other), "2");
    await button(other, "ลบตรานี้").click();
    await ask.getByRole("button", { name: "ลบตรา" }).click();
    await other.locator(".passSheet").waitFor({ state: "detached" });
    assert.equal(await count(other), "1");
    await other.goto(url + "/about");
    await other.locator(".menuToggle").click();
    await other.locator(".menuPassport").click();
    await other.locator(".passport").waitFor({ timeout: 30000 });
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
