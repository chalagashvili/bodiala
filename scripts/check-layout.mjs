// Usage: node scripts/check-layout.mjs http://localhost:4321
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const baseURL = process.argv[2];
if (!baseURL) throw new Error("Pass the URL of the running build");
const { tours } = await (await fetch(new URL("/api/tours", baseURL))).json();
const routes = ["/", "/explore", ...tours.map((t) => "/tours/" + t.slug), "/admin"];
const sizes = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [600, 930],
  [720, 870],
  [768, 1024],
  [820, 1180],
  [900, 680],
  [1024, 768],
  [1121, 768],
  [1180, 800],
  [1280, 720],
  [1366, 768],
];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  chromiumSandbox: true,
});

async function checkLanguage(lang) {
  const context = await browser.newContext({ baseURL, hasTouch: true });
  const errors = [];
  try {
    await context.addCookies([{ url: baseURL, name: "bodiala_lang", value: lang }]);
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    for (const path of routes) {
      const response = await page.goto(path);
      assert(response?.ok(), path);
      assert.equal(new URL(page.url()).pathname.replace(/\/$/, ""), path.replace(/\/$/, ""));
      await page.waitForFunction(() => !document.querySelector("astro-island[ssr]"));
      assert.equal(await page.locator("html").getAttribute("lang"), path === "/admin" ? "ka" : lang);
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        const issues = await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const result = [];
          if (document.documentElement.scrollWidth > innerWidth) result.push("document overflow");
          for (const img of document.images)
            if (img.complete && !img.naturalWidth && img.src) result.push(img.src);
          // Allow small ink overhangs, especially on Georgian serif headings.
          for (const el of document.querySelectorAll(
            "h1,.scene-actions,.dropdown-trigger,.topbar nav,.tour-intro,.tour-intro h2",
          )) {
            if (
              el.clientWidth &&
              (el.scrollWidth > el.clientWidth + 8 || el.scrollHeight > el.clientHeight + 10)
            )
              result.push("overflow in " + (el.className || el.tagName));
          }
          return result;
        });
        if (issues.length) errors.push(`${path} at ${width}×${height} — ${issues.join(", ")}`);
      }
      if (path === "/explore") {
        for (const mobile of [false, true]) {
          if (mobile) {
            await page.setViewportSize({ width: 360, height: 740 });
            await page.locator(".mobile-filter").tap();
          }
          const selector = mobile ? "dialog[open] .dropdown-trigger" : ".filter-desktop .dropdown-trigger";
          const trigger = page.locator(selector).first();
          const inset = await trigger.evaluate(
            (el) =>
              el.getBoundingClientRect().right -
              el.querySelector(".dropdown-icon").getBoundingClientRect().right,
          );
          assert(inset >= 10, "Chevron needs right padding");
          if (mobile) await trigger.tap();
          else await trigger.press("Enter");
          const menu = page.locator(".dropdown-popup:visible");
          await menu.waitFor();
          await menu.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {}))));
          const rect = await menu.boundingBox();
          const viewport = page.viewportSize();
          assert(
            rect &&
              rect.x >= 0 &&
              rect.y >= 0 &&
              rect.x + rect.width <= viewport.width + 1 &&
              rect.y + rect.height <= viewport.height + 1,
            "Dropdown outside viewport",
          );
          assert.equal(await menu.locator('[aria-selected="true"]').count(), 1);
          await page.keyboard.press("Escape");
          await menu.waitFor({ state: "hidden" });
        }
      }
    }
    assert.deepEqual(errors, [], lang + " layout or resource failure");
    console.log(lang, routes.length * sizes.length, "layouts and desktop and touch dropdowns passed");
  } finally {
    await context.close();
  }
}

try {
  await Promise.all(["ka", "en"].map(checkLanguage));
} finally {
  await browser.close();
}
