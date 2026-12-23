const { chromium } = require("playwright"),
  sharp = require("sharp"),
  assert = require("node:assert/strict");
// The stamp book: check in, keep, share, back up and the year's recap.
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
    await p.locator("a.checkIn").waitFor();
    assert.equal(await p.locator("header nav a").count(), 8);
    // The menu lists every section on a computer too.
    await p.locator(".menuToggle").click();
    assert.equal(await p.locator(".directoryStops a:visible").count(), 9);
    await p.keyboard.press("Escape");
    await p.locator(".navPassport").click();
    await p.waitForURL("**/passport");
    await p.locator(".slot[data-stamped='true']").waitFor();
    assert.equal(await count(p), "1");
    await p.locator(".slot[data-stamped='false']").first().click();
    assert.equal(await count(p), "2");
    await p.getByLabel("ชื่อผู้โดยสาร").fill("ผู้โดยสารทดสอบ");

    // A photo and a note stay after a reload.
    const stamp = p.locator(".slot[data-stamped='true']").first();
    await stamp.click();
    await p
      .locator(".photoDrop input")
      .setInputFiles("public/images/praew/bow.jpg");
    await p.locator(".photoDrop img").waitFor();
    await p.locator(".noteField textarea").fill("สนุกมาก");
    await p.reload();
    await p.locator(".slotInk img").waitFor();
    assert.equal(await count(p), "2");
    await stamp.click();
    assert.equal(await p.locator(".noteField textarea").inputValue(), "สนุกมาก");
    await button(p, "ทำการ์ดแชร์งานนี้").click();
    for (const [name, height] of [
      ["สตอรี่ 9:16", 1920],
      ["โพสต์ 4:5", 1350],
    ]) {
      await button(p, name).click();
      await p.waitForFunction(
        (h) => document.querySelector(".sharePreview img")?.naturalHeight === h,
        height,
      );
      const card = await sharp(await saved(p, "บันทึกภาพ")).metadata();
      assert.deepEqual([card.width, card.height], [1080, height]);
    }
    await p.locator(".sheetClose").click();

    // The backup opens on another device.
    await p.locator(".passKeep summary").click();
    const file = await saved(p, "บันทึกไฟล์สำรอง");
    const other = await open(375, "/passport");
    await other.locator(".slot").first().waitFor();
    await noOverflow(other);
    assert.equal(await count(other), "0");
    // Without stamps the recap tells Praew's year and has no card.
    await button(other, /ดู Recap/).click();
    const next = other.locator('.recapStep[data-side="next"]');
    for (let i = 0; i < 12 && (await next.isEnabled()); i++)
      await next.locator("svg").click();
    assert.equal(await other.locator(".recap .shareCard").count(), 0);
    await button(other, "กลับไปเก็บตรา").click();
    await other.locator(".passKeep summary").click();
    await other.locator(".passKeep input").setInputFiles(file);
    await other.locator(".slotInk img").waitFor();
    assert.equal(await count(other), "2");
    await other.locator(".passKeep input").setInputFiles({
      name: "wrong.json",
      mimeType: "application/json",
      buffer: Buffer.from("[]"),
    });
    await other.getByText("เปิดไฟล์นี้ไม่ได้").waitFor();

    // The recap ends on a card, and Escape leaves it.
    await button(other, /ดู Recap/).click();
    for (let i = 0; i < 12 && (await next.isEnabled()); i++)
      await next.locator("svg").click();
    await other.locator(".recap .sharePreview img").waitFor();
    await other.keyboard.press("Escape");
    await other.locator(".recap").waitFor({ state: "detached" });

    // Taking a stamp back.
    other.on("dialog", (d) => d.accept());
    await other.locator(".slot[data-stamped='true']").first().click();
    await button(other, "ลบตรานี้").click();
    assert.equal(await count(other), "1");
    await other.goto(url + "/about");
    await other.locator(".menuToggle").click();
    await other.locator(".menuPassport").click();
    await other.waitForURL("**/passport");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
