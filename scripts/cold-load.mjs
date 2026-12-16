// Usage: CHROME_PATH=/usr/bin/google-chrome node scripts/cold-load.mjs https://example.com > runs.jsonl
import { chromium } from "playwright-core";
const baseURL = process.argv[2];
if (!baseURL) throw new Error("Pass the URL of the running production build");
const tours = (await (await fetch(new URL("/api/tours", baseURL))).json()).tours;
const routes = ["/", "/explore", ...tours.map((t) => "/tours/" + t.slug), "/admin"];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  chromiumSandbox: true,
});
const profiles = { phone: [390, 844, 2], desktop: [1366, 768, 1] };
const runs = Number(process.env.RUNS || 3);

async function measure(path, profile, run) {
  const [width, height, deviceScaleFactor] = profiles[profile];
  const context = await browser.newContext({
    baseURL,
    viewport: { width, height },
    deviceScaleFactor,
    isMobile: profile === "phone",
    hasTouch: profile === "phone",
    serviceWorkers: "block",
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 80,
      downloadThroughput: 1000000,
      uploadThroughput: 250000,
      connectionType: "cellular4g",
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 2 });
    await page.addInitScript(() => {
      window.metrics = { lcp: 0, cls: 0, ready: 0 };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.metrics.lcp = entry.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.metrics.cls += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
      document.addEventListener(
        "astro:hydrate",
        () => {
          window.metrics.ready = performance.now();
        },
        { capture: true },
      );
    });
    await page.goto(path, { waitUntil: "load", timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector("astro-island[ssr]"));
    await page.waitForLoadState("networkidle", { timeout: 60000 });
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      const visible = [...document.images].filter((el) => {
        const rect = el.getBoundingClientRect();
        return (
          rect.height && rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth
        );
      });
      await Promise.all(visible.map((el) => el.decode()));
      const nav = performance.getEntriesByType("navigation")[0];
      const assets = performance.getEntriesByType("resource");
      const bytes = (filter) => assets.filter(filter).reduce((sum, r) => sum + r.transferSize, 0);
      const load = Math.round(nav.loadEventEnd),
        ready = Math.round(
          window.metrics.ready ||
            (!document.querySelector("astro-island") ? nav.domContentLoadedEventEnd : 0),
        ),
        lcp = Math.round(window.metrics.lcp);
      const finish = Math.round(Math.max(load, ready, lcp, ...assets.map((r) => r.responseEnd)));
      return {
        ttfb: Math.round(nav.responseStart),
        lcp,
        load,
        ready,
        finish,
        cls: +window.metrics.cls.toFixed(4),
        bytes: bytes(() => true) + nav.transferSize,
        images: bytes((r) => /\.(jpe?g|webp|avif|png)(\?|$)/i.test(r.name)),
        js: bytes((r) => r.name.endsWith(".js")),
        html: nav.transferSize,
        requests: assets.length + 1,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    console.log(JSON.stringify({ profile, path, run, ...result, errors }));
    if (errors.length || result.overflow || !result.lcp || !result.ready) process.exitCode = 1;
  } finally {
    await context.close();
  }
}
try {
  const tasks = [];
  for (let i = 1; i <= runs; i++)
    for (const path of routes) for (const profile of Object.keys(profiles)) tasks.push([path, profile, i]);
  async function worker() {
    while (tasks.length) {
      const args = tasks.shift();
      try {
        await measure(...args);
      } catch (e) {
        console.error(args, e.message);
        process.exitCode = 1;
      }
    }
  }
  await Promise.all(Array.from({ length: Number(process.env.WORKERS || 2) }, worker));
} finally {
  await browser.close();
}
