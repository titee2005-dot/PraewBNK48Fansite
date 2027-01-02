// Needs a production server started with ADMIN_PASSWORD and a throwaway CONTENT_DIR.
// Pass the same ADMIN_PASSWORD here. The test adds and removes its own entries.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const url = process.env.TEST_URL || "http://localhost:3000";
const password = process.env.ADMIN_PASSWORD;
(async () => {
  assert.ok(password, "set ADMIN_PASSWORD");
  const poster = {
    name: "poster.png",
    mimeType: "image/png",
    buffer: await sharp({
      create: { width: 800, height: 1000, channels: 3, background: "#e8a" },
    })
      .png()
      .toBuffer(),
  };
  // Noise barely compresses, so this is above the 4.5 MB request limit on Vercel.
  const [width, height] = [2600, 3200];
  const largePhoto = {
    name: "photo.png",
    mimeType: "image/png",
    buffer: await sharp(
      require("node:crypto").randomBytes(width * height * 3),
      {
        raw: { width, height, channels: 3 },
      },
    )
      .blur(2)
      .png({ compressionLevel: 1 })
      .toBuffer(),
  };
  assert.ok(largePhoto.buffer.length > 5e6);
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  try {
    const p = await browser.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(15000);
    let heaviest = 0;
    p.on("request", async (r) => {
      const size = Number(
        (await r.allHeaders().catch(() => ({})))["content-length"] || 0,
      );
      heaviest = Math.max(heaviest, size);
    });
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const status = (text) =>
      p.locator(".adminStatus", { hasText: text }).waitFor();
    await p.goto(url + "/admin");
    assert.equal(await p.locator(".adminForm").count(), 0);
    await p.locator("[name=password]").fill("wrong-password");
    await btn("เข้าสู่ระบบ").click();
    await p.getByText("รหัสผ่านไม่ถูกต้อง").waitFor();
    await p.locator("[name=password]").fill(password);
    await btn("เข้าสู่ระบบ").click();
    await p.locator(".adminForm").waitFor();

    const title = "Admin test " + Date.now();
    const day = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
    await p.locator("[name=title]").fill(title);
    await p.locator("[name=date]").fill(day);
    await p.locator("[name=startTime]").fill("10:30");
    await p.locator("[name=venue]").fill("Test Hall");
    await p.locator("[name=category]").fill("Stage");
    await p.locator("[name=source]").fill("https://example.com/post");
    await p.locator("[name=image]").setInputFiles({
      name: "fake.png",
      mimeType: "image/png",
      buffer: Buffer.from("not a picture"),
    });
    await btn("บันทึก").click();
    await status("เปิดไฟล์ภาพนี้ไม่ได้");
    await p.locator("[name=image]").setInputFiles(poster);
    await btn("บันทึก").click();
    await status("เพิ่มงานแล้ว");

    const site = await browser.newPage({ reducedMotion: "reduce" });
    const card = site.locator(".departure", { hasText: title });
    await site.goto(url + "/schedule");
    await card.waitFor();
    const src = await card.locator("img").last().getAttribute("src");
    assert.equal(
      (await site.request.get(new URL(src, url).href)).status(),
      200,
    );
    await btn("ซ่อน " + title).click();
    await status("ซ่อนแล้ว");
    await site.reload();
    await site.locator(".departure").first().waitFor();
    assert.equal(await card.count(), 0);
    await btn("แสดง " + title).click();
    await status("แสดงบนเว็บแล้ว");
    await btn("แก้ไข " + title).click();
    assert.equal(await p.locator("[name=startTime]").inputValue(), "10:30");
    await p.locator("[name=venue]").fill("Second Hall");
    await btn("บันทึก").click();
    await status("แก้ไขแล้ว");
    await site.reload();
    await card.getByText("Second Hall").waitFor();
    await btn("ลบ " + title).click();
    await p.locator(".askDialog").getByText("ยกเลิก").click();
    assert.equal(await btn("ลบ " + title).count(), 1, "nothing is gone yet");
    await btn("ลบ " + title).click();
    await p.locator(".askDialog button").last().click();
    await status("ลบงานแล้ว");

    await btn("รูปภาพ").click();
    await p.locator("[name=image]").setInputFiles([largePhoto, poster]);
    await p.locator("[name=name]").fill(title);
    await p.locator("[name=credit]").fill("Test Page");
    await p.locator("[name=source]").fill("https://example.com/photo");
    await p.locator("[name=category]").fill("หมวดทดสอบ");
    await btn("บันทึก").click();
    await status("เพิ่มแล้ว 2 ภาพ");
    await site.goto(url + "/gallery");
    const photo = site.locator(".photoWall figure", { hasText: title });
    assert.equal(await photo.count(), 2);
    await site.locator(".photoTabs button", { hasText: "หมวดทดสอบ" }).click();
    assert.equal(await site.locator(".photoWall figure").count(), 2);
    assert.equal(
      await photo.first().locator(".photoCredit a").getAttribute("href"),
      "https://example.com/photo",
    );
    for (let left = 2; left; left--) {
      await btn("ลบ " + title)
        .first()
        .click();
      await p.locator(".askDialog button").last().click();
      await p.waitForFunction(
        ([name, n]) =>
          document.querySelectorAll('[aria-label="ลบ ' + name + '"]').length ===
          n,
        [title, left - 1],
      );
    }
    // A story's picture and a clip. The clip is made here, as the tests bring none along.
    await btn("สตอรี่").click();
    const clip = await p.evaluate(async () => {
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [360, 640];
      const pen = canvas.getContext("2d");
      const paint = setInterval(() => {
        pen.fillStyle = "hsl(" + performance.now() / 5 + " 80% 60%)";
        pen.fillRect(0, 0, 360, 640);
      }, 30);
      const recorder = new MediaRecorder(canvas.captureStream(30), {
        mimeType: 'video/mp4;codecs="avc1.640028"',
      });
      const parts = [];
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.start(200);
      // A busy computer takes some seconds before the first pictures are in.
      for (let i = 0; i < 150 && !parts.some((part) => part.size); i++)
        await new Promise((done) => setTimeout(done, 100));
      await new Promise((done) => setTimeout(done, 2000));
      const stopped = new Promise((done) => (recorder.onstop = done));
      recorder.stop();
      await stopped;
      clearInterval(paint);
      return [...new Uint8Array(await new Blob(parts).arrayBuffer())];
    });
    // Only the latest are listed at first.
    const more = btn(/^ดูเพิ่มอีก/);
    await more.waitFor();
    while (await more.count()) await more.click();
    const kept = p.locator(".storyKept li");
    const before = await kept.count();
    const keeps = (number) =>
      p.waitForFunction(
        (n) => document.querySelectorAll(".storyKept li").length === n,
        number,
      );
    await p.locator("input[type=file]").setInputFiles([
      { ...poster, name: "Screenshot_20240229-203012.png" },
      {
        name: "story_1709294400.mp4",
        mimeType: "video/mp4",
        buffer: Buffer.from(clip),
      },
      { ...poster, name: "broken.mp4", mimeType: "video/mp4" },
    ]);
    await p.locator(".storyPicks li").nth(2).waitFor();
    await p.getByText("เปิดคลิปนี้ไม่ได้").waitFor();
    await btn("เก็บ 2 รายการ").click();
    await status("เก็บสตอรี่แล้ว 2 รายการ");
    await keeps(before + 2);
    await site.goto(url + "/stories");
    const month = (name) => site.getByRole("region", { name });
    // A busy computer shows the page a moment after it has loaded.
    await month("February 2024").waitFor();
    assert.equal(await month("February 2024").locator("button").count(), 1);
    await month("March 2024").getByRole("button").click();
    await site.waitForFunction(
      () => document.querySelector(".storyView video").currentTime > 0.3,
    );
    await site.goBack();
    await site.locator(".storyView").waitFor({ state: "detached" });
    assert.equal(new URL(site.url()).pathname, "/stories");
    await btn("แก้วันที่ สตอรี่ THU 29 FEB 2024").click();
    await p.getByLabel("วันที่ลงสตอรี่").last().fill("2024-03-02");
    await status("แก้วันที่แล้ว");
    await btn("ลบ สตอรี่ SAT 2 MAR 2024").click();
    await p.locator(".askDialog button").last().click();
    await keeps(before + 1);
    await btn("ลบ สตอรี่ FRI 1 MAR 2024").click();
    await p.locator(".askDialog button").last().click();
    await keeps(before);
    // A story that came with the site.
    for (const [from, to, day] of [
      ["WED 5 AUG 2026", "2026-08-04", "TUE 4 AUG 2026"],
      ["TUE 4 AUG 2026", "2026-08-05", "WED 5 AUG 2026"],
    ]) {
      await btn("แก้วันที่ สตอรี่ " + from).click();
      await p.getByLabel("วันที่ลงสตอรี่").last().fill(to);
      await btn("แก้วันที่ สตอรี่ " + day).waitFor();
      assert.equal(await kept.count(), before);
    }
    await btn("ออกจากระบบ").click();
    await p.locator("[name=password]").waitFor();
    assert.ok(heaviest > 0 && heaviest < 4.5e6, "largest request " + heaviest);
    console.log("admin PASS");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
