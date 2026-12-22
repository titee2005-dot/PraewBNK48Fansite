const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  let b = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
    headless: true,
  });
  try {
    let p = await b.newPage({
      viewport: { width: 1440, height: 900 },
      colorScheme: "light",
    });
    p.setDefaultTimeout(8000);
    const url = process.env.TEST_URL || "http://localhost:3000",
      goto = async (path) => {
        let r = await p.goto(url + path, { waitUntil: "domcontentloaded" });
        assert.equal(r.status(), 200);
        await p.waitForTimeout(400);
      };
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 300)));
    p.on("console", (m) => {
      if (["error", "warning"].includes(m.type()))
        console.log(m.type(), m.text().slice(0, 170));
    });
    const shot = async (name) => {
        await p.screenshot({ path: "checks/" + name + ".jpg", quality: 82 });
      },
      btn = (name) => p.getByRole("button", { name, exact: true }),
      size = async (width, height) => p.setViewportSize({ width, height });
    await goto("/");
    await p.waitForTimeout(2600);
    await shot("desktop");
    await size(375, 812);
    await p.waitForTimeout(400);
    await shot("mobile");
    const heroImage = p.locator(".coverFrame[aria-hidden='false'] img");
    const firstPhoto = await heroImage.getAttribute("src");
    await btn("รูปที่ 2").click();
    assert.notEqual(await heroImage.getAttribute("src"), firstPhoto);
    await btn("รูปที่ 1").click();
    assert.equal(await heroImage.getAttribute("src"), firstPhoto);
    const cdp = await p.context().newCDPSession(p);
    const box = await heroImage.boundingBox();
    const finger = (offset) => [
      { x: box.x + box.width * 0.8 - offset, y: box.y + box.height / 2 },
    ];
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: finger(0),
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: finger(120),
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await p.waitForFunction(
      (src) =>
        document.querySelector(".coverFrame[aria-hidden='false'] img")?.getAttribute("src") !== src,
      firstPhoto,
    );
    assert.equal(new URL(p.url()).pathname, "/");
    await cdp.detach();
    await btn("เปิดเมนู").click();
    await p.keyboard.press("Escape");
    await btn("เปลี่ยนธีมกลางวันและกลางคืน").click();
    await p.waitForTimeout(500);
    await shot("night");
    await btn("เปลี่ยนธีมกลางวันและกลางคืน").click();
    await p.locator(".down").click();
    await p.waitForFunction(
      () => document.querySelector("#next").getBoundingClientRect().top < 140,
    );
    await p.emulateMedia({ reducedMotion: "reduce" });
    for (const path of [
      "/",
      "/about",
      "/journey",
      "/discography",
      "/gallery",
      "/gallery/summer-line",
      "/videos",
      "/schedule",
      "/fanprojects",
      "/special",
      "/birthday",
      "/guestbook",
      "/passport",
      "/ticket",
      "/privacy",
    ]) {
      await goto(path);
      for (const w of [320, 1280]) {
        await size(w, 800);
        await p.waitForTimeout(100);
        let sw = await p.evaluate(() => document.documentElement.scrollWidth);
        assert.ok(sw <= w, path + " horizontal overflow " + sw + " at " + w);
      }
      console.log(path, await p.title());
      if (path === "/journey") {
        await btn("2025").click();
        const stops = p.locator(".stationRail button");
        assert.equal(await stops.count(), 2);
        await stops.first().press("ArrowRight");
        await stops.last().and(p.locator('[aria-current="step"]')).waitFor();
        await btn("สถานีก่อนหน้า").click();
        await stops.first().and(p.locator('[aria-current="step"]')).waitFor();
        await btn("ทุกปี").click();
      }
      if (path === "/discography") {
        await btn("เพลงถัดไป").click();
        await p
          .getByRole("button", { name: "Performance", exact: true })
          .click();
        await p.locator(".feature .thumb").click();
        assert.match(
          await p.locator("iframe").getAttribute("src"),
          /crvona55nVc/,
        );
        await btn("ปิดวิดีโอ").click();
        await btn("เพลงก่อนหน้า").click();
        await btn("2026").click();
        assert.equal(await p.locator(".musicLibrary article").count(), 1);
      }
      if (path === "/gallery") {
        await btn("film").click();
        await btn("grid").click();
        await btn("masonry").click();
        await p.locator(".photos a").first().click();
        await p.waitForSelector(".pswp");
        await p.keyboard.press("ArrowRight");
        await p.keyboard.press("Escape");
      }
      if (path === "/schedule") {
        assert.ok((await p.locator(".departure").count()) >= 26);
        await btn("ทุกกิจกรรม").click();
        await btn("Roadshow").click();
        assert.equal(await p.locator(".departure").count(), 4);
      }
      if (path === "/passport") {
        await p.locator("input").first().fill("My first show");
        await btn("เพิ่มตราประทับ").click();
        await p.reload({ waitUntil: "domcontentloaded" });
        await p.waitForSelector(".entry");
      }
      if (["/ticket", "/guestbook", "/passport"].includes(path)) {
        if (path != "/passport") await p.locator("input").first().fill("Praew");
        if (path === "/guestbook") await p.locator("textarea").fill("สวัสดี");
        await btn("Night").click();
        let [d] = await Promise.all([
          p.waitForEvent("download"),
          btn("Save PNG").click(),
        ]);
        console.log("download", d.suggestedFilename());
      }
      if (path === "/videos") {
        assert.equal(await p.locator("iframe").count(), 0);
        await p.locator(".thumb").first().click();
        await p.locator("dialog.cinema[open] iframe").waitFor();
        await p.keyboard.press("Escape");
        await p.locator("dialog.cinema").waitFor({ state: "detached" });
        await p.locator(".thumb").last().click();
        assert.equal(await p.locator("iframe").count(), 1);
        await btn("ปิดวิดีโอ").click();
        await p.locator("dialog.cinema").waitFor({ state: "detached" });
        await p.locator("input").fill("Scrapbook");
        assert.equal(await p.locator(".thumb").count(), 1);
        await p.locator(".thumb").click();
        await p.waitForSelector("iframe");
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
