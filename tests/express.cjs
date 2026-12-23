const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.TEST_URL || "http://localhost:3000";
(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  try {
    for (const [path, width, height] of [
      ["/", 1366, 768],
      ["/", 390, 844],
    ]) {
      const mobile = width < 700;
      const page = await browser.newPage({
        viewport: { width, height },
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: "no-preference",
      });
      page.setDefaultTimeout(30000);
      await page.goto(base + path, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.waitForFunction(() =>
        document.querySelector(".expressTools p"),
      );
      await page.waitForTimeout(1200);
      const client = await page.context().newCDPSession(page);
      const card = page.locator(".express"),
        stops = card.locator(".stopButton");
      const y = () => page.evaluate(() => scrollY);
      const check = async (i) => {
        assert.equal(await stops.nth(i).getAttribute("aria-pressed"), "true");
        assert.equal(
          await card.locator(".stationStory:not([inert])").count(),
          1,
        );
      };
      const center = async () => {
        await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
        // Long enough for the card to finish rolling in.
        await page.waitForTimeout(1300);
      };
      async function scroll(x, dy, dx = 0) {
        if (mobile) {
          for (let i = 0; i <= 5; i++) {
            await client.send("Input.dispatchTouchEvent", {
              type: i ? "touchMove" : "touchStart",
              touchPoints: [
                { x: x - (dx * i) / 5, y: height * 0.54 - (dy * i) / 5 },
              ],
            });
            await page.waitForTimeout(45);
          }
          await client.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
        } else {
          await page.mouse.move(x, height * 0.54);
          await page.mouse.wheel(dx, dy);
        }
        await page.waitForTimeout(950);
      }
      assert.equal(
        await page.locator(".expressDistance,.skipExpress,.scrollMode").count(),
        0,
      );
      await center();
      const initial = await y();
      const cardTop = (await card.boundingBox()).y;
      if (mobile) {
        // A finger scrolls the page. Only the buttons move the train.
        await scroll(width / 2, 180);
        await check(0);
        assert.ok((await y()) > initial + 100);
        await center();
        await scroll(width * 0.7, 0, 115);
        await check(0);
        await card.getByRole("button", { name: "สถานีถัดไป" }).click();
        await page.waitForTimeout(800);
        await check(1);
      } else {
        await scroll(width / 2, 130);
        await check(1);
        await scroll(width / 2, 130);
        await check(2);
        await scroll(width / 2, -130);
        await check(1);
        assert.ok(Math.abs((await card.boundingBox()).y - cardTop) < 4);
      }
      await scroll(9, 180);
      await check(1);
      assert.ok((await y()) > initial + 50);
      if (path === "/") {
        await scroll(9, 330);
        await check(1);
        assert.ok((await card.boundingBox()).y < 0);
        await scroll(9, -400);
        await check(1);
      }
      await center();
      const last = (await stops.count()) - 1;
      await stops.last().click();
      await check(last);
      const before = await y();
      await scroll(width / 2, 140);
      await check(last);
      assert.ok((await y()) > before + 35);
      await center();
      await stops.first().click();
      await stops.first().press("ArrowRight");
      await check(1);
      await card.locator(".stationStory:not([inert]) .thumb").click();
      await page.waitForSelector(".express iframe");
      await page.getByRole("button", { name: "ปิดวิดีโอ" }).click();
      await page.locator(".cinema").waitFor({ state: "detached" });
      await check(1);
      console.log("PASS", path, width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
