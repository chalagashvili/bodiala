// Run after npm run build. The child server always has its own private SQLite directory.
import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const host = "127.0.0.1";
const socket = createServer().listen(0, host);
await once(socket, "listening");
const port = socket.address().port;
await new Promise((resolve) => socket.close(resolve));
const baseURL = "http://" + host + ":" + port;
const email = "operator@example.org";
const password = randomBytes(20).toString("hex");
const cwd = await mkdtemp(join(tmpdir(), "bodiala-studio-"));
const server = spawn(
  process.execPath,
  [fileURLToPath(new URL("../dist/server/entry.mjs", import.meta.url))],
  {
    cwd,
    stdio: ["ignore", "pipe", "inherit"],
    env: {
      NODE_ENV: "production",
      HOST: host,
      PORT: String(port),
      ADMIN_EMAIL: email,
      ADMIN_PASSWORD: password,
      ADMIN_SECRET: randomBytes(32).toString("hex"),
    },
  },
);
const exit = once(server, "exit");
let browser;
try {
  await Promise.race([
    once(server.stdout, "data", { signal: AbortSignal.timeout(15000) }),
    exit.then(() => {
      throw Error("Build the project before running the studio checks");
    }),
  ]);
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
    chromiumSandbox: true,
  });
  const errors = [];
  async function page() {
    const p = await browser.newPage({ baseURL, reducedMotion: "reduce" });
    p.setDefaultTimeout(14000);
    p.on("pageerror", (e) => errors.push(e.message));
    return p;
  }
  const admin = await page(),
    guest = await page(),
    other = await page();
  const find = (s) => admin.locator(s);
  const button = (p, name) => p.getByRole("button", { name, exact: true }).first();
  const ready = (p) => p.waitForFunction(() => !document.querySelector("astro-island[ssr]"));
  assert.equal((await other.request.get("/api/admin/leads")).status(), 401);
  await admin.goto("/admin");
  await find("[name=email]").fill(email);
  await find("[name=password]").fill(password);
  await button(admin, "შესვლა").click();
  await find(".st-tour").first().waitFor();
  await ready(admin);
  const catalog = async () => (await (await admin.request.get("/api/admin/tours")).json()).tours;
  const initial = await catalog();
  await find(".st-tools .dropdown-trigger").click();
  await admin.getByRole("option", { name: "ფასი ზრდადობით" }).click();
  const amounts = (await find(".st-price").allTextContents()).map((x) => Number(x.replace(/\D/g, "")));
  assert.deepEqual(
    amounts,
    [...amounts].sort((a, b) => a - b),
  );
  await find(".st-filter").click();
  await find(".st-filter-panel .dropdown-trigger").first().click();
  await admin.getByRole("option", { name: "იტალია", exact: true }).click();
  const count = await find(".st-tour").count();
  assert(count > 0 && count < initial.length);
  await button(admin, "გასუფთავება").click();
  const sharm = initial.find((t) => t.id === "tour-sharm-baron-palms");
  await find(".st-tour").filter({ hasText: sharm.titleKa }).locator(".st-margin").click();
  await button(admin, "50 ლარით გაზრდა").click();
  await button(admin, "შენახვა").click();
  await find(".sd-confirm").waitFor({ state: "hidden" });
  const updated = (await catalog()).find((t) => t.id === sharm.id);
  assert.equal(updated.pricePerPersonGel, sharm.pricePerPersonGel + 25);
  assert.equal(updated.groupPricing.friends4, sharm.groupPricing.friends4 + 100);
  assert.equal(updated.monthlyPrices[0].priceGel, sharm.monthlyPrices[0].priceGel + 25);

  await admin.goto("/admin?tab=inbox");
  await ready(admin);
  const list = async () => (await (await admin.request.get("/api/admin/leads")).json()).leads;
  assert.equal((await list()).length, 0);
  await guest.goto("/");
  await ready(guest);
  await guest.setViewportSize({ width: 320, height: 640 });
  await guest.locator(".nav-toggle").click();
  await button(guest, "მოგვწერე").click();
  const form = guest.locator(".agency-chat");
  await form.locator("[name=name]").fill("სატესტო სტუმარი");
  await form.locator("[name=phone]").fill("+995 000 00 00 00");
  await form.locator("textarea").fill("რა ღირს ტური?");
  await button(guest, "გაგზავნა").click();
  const row = find(".st-open").filter({ hasText: "რა ღირს ტური?" });
  await row.locator("i").waitFor();
  await row.click();
  const editable = () => admin.waitForFunction(() => document.querySelector(".st-message fieldset:enabled"));
  await editable();
  await find(".st-note textarea").fill("private");
  await button(admin, "ჩანაწერის შენახვა").click();
  await editable();
  await find(".st-reply textarea").fill("სატესტო პასუხი");
  await button(admin, "პასუხის გაგზავნა").click();
  await form.getByText("სატესტო პასუხი").waitFor();
  const [lead] = await list();
  assert.equal(lead.operatorNotes, "private");
  assert.equal(lead.status, "contacted");
  assert(lead.readAt);
  const messages = async (p) => (await (await p.request.get("/api/messages")).json()).messages;
  const thread = await messages(guest);
  assert.equal(thread.length, 2);
  assert(!JSON.stringify(thread).includes("private"));
  assert.deepEqual(await messages(other), []);
  await admin.keyboard.press("Escape");
  await find(".sd-thread").waitFor({ state: "hidden" });
  for (const tab of ["tours", "inbox", "photos", "settings", "import"]) {
    await admin.goto("/admin?tab=" + tab);
    await ready(admin);
    for (const width of [320, 390, 820, 1024, 1440]) {
      await admin.setViewportSize({ width, height: 845 });
      await admin.evaluate(() => document.fonts.ready);
      assert(
        await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        tab + " overflows at " + width,
      );
    }
  }
  await guest.request.delete("/api/messages");
  assert.deepEqual(await messages(guest), []);
  assert((await list())[0].chatClosedAt);
  assert.deepEqual(errors, []);
  console.log(
    "Studio checks passed for catalog, prices, messaging, private notes, closed chats and responsive layouts.",
  );
} finally {
  await browser?.close();
  if (server.exitCode === null) server.kill();
  await exit;
  await rm(cwd, { recursive: true, force: true });
}
