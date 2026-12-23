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
    p.on("dialog", (d) => d.accept());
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
      await p.waitForFunction(
        ([name, n]) =>
          document.querySelectorAll('[aria-label="ลบ ' + name + '"]').length ===
          n,
        [title, left - 1],
      );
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
