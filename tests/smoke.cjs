const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
require("node:fs").mkdirSync("checks", { recursive: true });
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
    // The covers are drawn for the width the page opens at.
    await p
      .locator(".coverModes button[aria-pressed='true']")
      .waitFor({ timeout: 20000 });
    await shot("desktop");
    await size(375, 812);
    await p.waitForTimeout(400);
    await shot("mobile");
    // The cover opens on the music video. The photo stays if it cannot be played.
    await p.locator(".coverVideo video[src]").waitFor();
    await btn("ภาพ").click();
    assert.equal(await p.locator(".coverVideo").count(), 0);
    // The page opened wide, so it has the wide covers. A phone gets the first and four of its own.
    assert.equal(await p.locator(".coverDot").count(), 8);
    // Only the photos near the screen are held. All of them at once made iPhones close the page.
    const wall = await b.newPage({ viewport: { width: 375, height: 812 } });
    await wall.goto(url + "/gallery");
    // The first screens come at once, the rest of the wall right after.
    await wall.locator(".photoWall:not([data-filling])").waitFor();
    const prints = await wall.locator(".photoWall figure").count();
    const held = wall.locator(".photoWall img");
    for (const end of [0, 1, 0]) {
      await wall.evaluate(
        (y) => scrollTo(0, y * document.body.scrollHeight),
        end,
      );
      const seen = wall.locator(".photoWall figure").nth(end ? prints - 1 : 0);
      await seen.locator("img").waitFor();
      await wall.waitForTimeout(300);
      assert.ok((await held.count()) < 60 && prints > 100, "photos let go");
    }
    await wall.close();
    const mail = await b.newPage({ viewport: { width: 375, height: 812 } });
    await mail.goto(url + "/#stop6");
    const picks = mail.locator(".letterList button");
    assert.ok((await picks.count()) >= 27, "posts");
    const post = mail.locator(".letterPost");
    const title = post.locator("h3");
    const first = await title.textContent();
    await picks.nth(2).click();
    assert.equal(await picks.nth(2).getAttribute("aria-pressed"), "true");
    assert.notEqual(await title.textContent(), first);
    assert.ok((await post.locator(".letterText").textContent()).length > 500);
    const unfold = post.getByRole("button", { name: "อ่านทั้งโพสต์" });
    await unfold.waitFor();
    const folded = (await post.boundingBox()).height;
    await unfold.click();
    assert.ok((await post.boundingBox()).height > folded + 200, "unfolds");
    await mail.getByRole("button", { name: /^Special thanks 2/ }).click();
    assert.equal(await picks.count(), 2);
    assert.equal(await picks.first().getAttribute("aria-pressed"), "true");
    const source = post.getByRole("link", { name: "ดูต้นทาง" });
    assert.match(await source.getAttribute("href"), /batch-thankyou\/852734$/);
    // On a computer the list and the post scroll inside one frame.
    await mail.setViewportSize({ width: 1366, height: 768 });
    await mail.locator(".letterKinds button").first().click();
    const list = mail.locator(".letterList");
    await list.scrollIntoViewIfNeeded();
    await list.hover();
    const from = await list.evaluate((el) => el.scrollTop);
    await mail.mouse.wheel(0, 400);
    await mail.waitForFunction(
      (y) => document.querySelector(".letterList").scrollTop > y,
      from,
    );
    await mail.close();
    const phone = await b.newPage({ viewport: { width: 375, height: 812 } });
    await phone.addInitScript(() => localStorage.setItem("cover", "photo"));
    await phone.goto(url);
    await phone.locator(".coverDot").nth(4).waitFor();
    assert.equal(await phone.locator(".coverDot").count(), 5);
    await phone.close();
    assert.equal(await p.locator(".coverPause").count(), 0);
    await btn("รูปที่ 1").click();
    const heroImage = p.locator(
      ".coverFrame[aria-hidden='false'] .coverPhoto img",
    );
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
        document
          .querySelector(".coverFrame[aria-hidden='false'] .coverPhoto img")
          ?.getAttribute("src") !== src,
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
    // The next stop's card is on the cover of wide screens only.
    assert.equal(await p.locator(".heroTicket").isVisible(), false);
    await size(1440, 900);
    await p.locator(".heroTicket").click();
    await p.waitForFunction(
      () => document.querySelector("#next").getBoundingClientRect().top < 140,
    );
    await size(375, 812);
    await p.emulateMedia({ reducedMotion: "reduce" });
    for (const path of [
      "/",
      "/about",
      "/journey",
      "/discography",
      "/gallery",
      "/videos",
      "/interviews",
      "/stories",
      "/schedule",
      "/planner",
      "/hachicha",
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
        // The carousel starts a moment after the rail shows, and misses a key before that.
        const last = stops.last().and(p.locator('[aria-current="step"]'));
        for (let i = 0; i < 10 && !(await last.count()); i++) {
          await stops.first().press("ArrowRight");
          await p.waitForTimeout(500);
        }
        await last.waitFor();
        await btn("สถานีก่อนหน้า").click();
        await stops.first().and(p.locator('[aria-current="step"]')).waitFor();
        await btn("ทุกปี").click();
      }
      if (path === "/discography") {
        await p
          .getByRole("button", { name: "Performance", exact: true })
          .click();
        await p.locator(".feature .thumb").click();
        assert.match(
          await p.locator("iframe").getAttribute("src"),
          /A6DEbvOu_q8/,
        );
        await btn("ปิดวิดีโอ").click();
        await btn("เพลงถัดไป").click();
        await btn("เพลงก่อนหน้า").click();
        await btn("2026").click();
        assert.equal(await p.locator(".musicLibrary article").count(), 1);
      }
      if (path === "/gallery") {
        await p.locator(".photoWall:not([data-filling])").waitFor();
        const credits = p.locator(
          ".photoWall figure .photoCredit a:first-child",
        );
        assert.equal(
          await credits.count(),
          await p.locator(".photoWall figure").count(),
        );
        for (const href of await credits.evaluateAll((a) =>
          a.map((x) => x.href),
        ))
          assert.match(href, /^https:/);
        const all = await p.locator(".photoWall figure").count();
        await p.locator(".photoTabs button", { hasText: "วันเกิด" }).click();
        const some = await p.locator(".photoWall figure").count();
        assert.ok(some > 0 && some < all, "category filter");
        await p.locator(".photoOpen").first().click();
        await p.waitForSelector(".pswp");
        await p.keyboard.press("ArrowRight");
        await p.keyboard.press("Escape");
      }
      if (path === "/journey")
        assert.equal(
          await p
            .locator(".stationRail button", { hasText: "T-POP Stage" })
            .count(),
          0,
          "promotion is not a station",
        );
      if (path === "/schedule") {
        assert.ok((await p.locator(".departure").count()) >= 26);
        // Promotion is listed, but nobody can stamp it.
        const promo = p.locator(".trip", { hasText: "T-POP Stage" });
        assert.equal(await promo.count(), 2);
        assert.equal(await promo.locator(".checkIn").count(), 0);
        await btn("กิจกรรม ทุกกิจกรรม").click();
        await btn("Roadshow").click();
        assert.equal(await p.locator(".departure").count(), 8);
      }
      if (path === "/interviews") {
        const cards = p.locator(".talksPage .videoTicket");
        const all = await cards.count();
        const days = await p
          .locator(".talksPage time")
          .evaluateAll((list) => list.map((t) => t.dateTime));
        assert.deepEqual(days, [...days].sort().reverse(), "newest first");
        await p.getByRole("button", { name: /^บทความ/ }).click();
        const read = p.locator(".talksPage a.thumb");
        const articles = await cards.count();
        assert.equal(await read.count(), articles);
        // Each one is read here, and leads to the page that made it.
        for (const a of await read.evaluateAll((list) =>
          list.map((one) => one.getAttribute("href")),
        )) {
          await goto(a);
          const asked = await p.locator(".talkStops h2").count();
          assert.ok(asked > 3, a);
          assert.equal(await p.locator(".talkStops blockquote").count(), asked);
          const original = p.locator(".talkOriginal");
          assert.match(await original.getAttribute("href"), /^https:/);
          assert.equal(
            await original.getAttribute("rel"),
            "noopener noreferrer",
          );
          await size(320, 800);
          const sw = await p.evaluate(
            () => document.documentElement.scrollWidth,
          );
          assert.ok(sw <= 320, a + " horizontal overflow " + sw);
          await size(1280, 800);
        }
        await p.locator(".talkBack").click();
        await p.waitForURL("**/interviews");
        await p.getByRole("button", { name: /^วิดีโอ/ }).click();
        assert.equal(await cards.count(), all - articles);
        await p.locator(".talksPage .thumb").nth(1).click();
        await p.locator("dialog.cinema[open] iframe").waitFor();
        await btn("ปิดวิดีโอ").click();
        await p.locator("dialog.cinema").waitFor({ state: "detached" });
        // The way there is in her profile.
        await goto("/about");
        await p.locator(".talksLink").click();
        await p.waitForURL("**/interviews");
      }
      if (path === "/videos") {
        assert.equal(await p.locator("iframe").count(), 0);
        await p.locator(".thumb").first().click();
        await p.locator("dialog.cinema[open] iframe").waitFor();
        await p
          .locator(".cinemaNext button:not([aria-current])")
          .first()
          .click();
        assert.equal(await p.locator("iframe").count(), 1);
        // The kind of the clip is told in the bar, and over its part of the list.
        const kind = p.locator(".cinemaBar .cinemaKind");
        assert.match(
          await p.locator(".cinemaGroup:has([aria-current]) h4").innerText(),
          new RegExp("^" + (await kind.innerText()).trim()),
        );
        const last = p.locator(".cinemaGroup").last();
        await last.locator("button").first().click();
        assert.match(
          await last.locator("h4").innerText(),
          new RegExp("^" + (await kind.innerText()).trim()),
        );
        // The list scrolls and the film stays where it is.
        const wide = p.viewportSize();
        await size(375, 812);
        const film = await p.locator(".cinemaFrame").boundingBox();
        await p.locator(".cinemaNext button").last().scrollIntoViewIfNeeded();
        assert.deepEqual(await p.locator(".cinemaFrame").boundingBox(), film);
        assert.ok(
          await p.locator(".cinemaMore").evaluate((el) => el.scrollTop > 0),
        );
        await size(wide.width, wide.height);
        await btn("ปิดวิดีโอ").focus();
        await p.keyboard.press("Escape");
        await p.locator("dialog.cinema").waitFor({ state: "detached" });
        await p.locator(".thumb").last().click();
        assert.equal(await p.locator("iframe").count(), 1);
        await btn("ปิดวิดีโอ").click();
        await p.locator("dialog.cinema").waitFor({ state: "detached" });
        // The train at the foot of the page moves by itself.
        await p.emulateMedia({ reducedMotion: "no-preference" });
        const train = p.locator(".lastTrain svg");
        const left = () =>
          train.evaluate((el) => el.getBoundingClientRect().left);
        const start = await left();
        await p.waitForTimeout(600);
        assert.notEqual(await left(), start);
        await p.emulateMedia({ reducedMotion: "reduce" });
        // A link from the front page opens the list on one kind.
        await goto("/videos?kind=Shock+Me+Girls");
        await p.locator(".clipGroup").first().waitFor();
        await p.waitForFunction(
          () => document.querySelectorAll(".clipGroup").length === 1,
        );
        await btn("ทั้งหมด").click();
        // A long group shows six clips until it is opened.
        const series = p.getByRole("region", { name: "Shock Me Girls" });
        assert.equal(await series.locator(".thumb").count(), 6);
        await series.locator(".moreClips").click();
        assert.equal(await p.locator(".clipGroup").count(), 1);
        assert.ok((await series.locator(".thumb").count()) > 6);
        await btn("ทั้งหมด").click();
        await p.getByLabel("ค้นหาวิดีโอ").fill("Scrapbook");
        await btn("ล้างคำค้น").click();
        assert.ok((await p.locator(".clipGroup").count()) > 5);
        await p.getByLabel("ค้นหาวิดีโอ").fill("Scrapbook");
        assert.equal(await p.locator(".thumb").count(), 1);
        await p.locator(".thumb").click();
        await p.waitForSelector("iframe");
      }
    }
    await goto("/");
    await btn("คำพูดที่ 2").click();
    assert.match(
      await p.locator(".sayings blockquote:visible").innerText(),
      /มีการบ้าน/,
    );
    const shelf = p.locator(".episodeRow .thumb");
    assert.equal(await shelf.count(), 5);
    await btn("Season 2").click();
    assert.equal(await shelf.count(), 5);
    await shelf.first().click();
    assert.match(
      await p.locator("iframe[src*='youtube']").last().getAttribute("src"),
      /xORagSDmpYQ/,
    );
    await btn("ปิดวิดีโอ").click();
    for (const path of ["/guestbook", "/special", "/privacy"])
      assert.equal((await p.request.get(url + path)).status(), 404);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
