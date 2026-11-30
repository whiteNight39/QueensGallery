// Review tool: speed budget check for the shop page on the production build. See spec section 11.
// Usage: npm run build && npm run preview, then: node scripts/perf.mjs [baseUrl]
import { chromium } from "playwright";
import { readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = (process.argv[2] || "http://localhost:4173").replace(/\/$/, "");
const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "assets");
const KB = 1024;

const browser = await chromium.launch();

// One throttled phone session. Layout shift is watched from the start.
async function session() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark" });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  const reqs = new Map(); // requestId -> { type, url, size }
  cdp.on("Network.responseReceived", (e) => reqs.set(e.requestId, { type: e.type, url: e.response.url, size: 0 }));
  cdp.on("Network.loadingFinished", (e) => { const r = reqs.get(e.requestId); if (r) r.size = e.encodedDataLength; });
  return { ctx, page, reqs };
}

// Run 1: the first view, before scrolling (spec section 11). No clicking: a click scrolls the page and pulls in photos further down.
// Byte sums come from this run only.
const first = await session();
const reqs = first.reqs;
await first.page.goto(`${BASE}/#/`, { waitUntil: "commit" });
await first.page.locator("h1").first().waitFor({ state: "visible", timeout: 60000 });
await first.page.waitForLoadState("networkidle", { timeout: 60000 }).catch(() => {});
await new Promise((r) => setTimeout(r, 500));

// Run 2: timing only. Click "Add to cart" and wait for the confirmation.
const timed = await session();
const t0 = Date.now();
await timed.page.goto(`${BASE}/#/`, { waitUntil: "commit" });
await timed.page.locator("h1").first().waitFor({ state: "visible", timeout: 60000 });
const headlineMs = Date.now() - t0;
const add = timed.page.getByRole("button", { name: "Add to cart" }).first();
await add.waitFor({ state: "attached", timeout: 60000 });
await add.click();
await timed.page.getByText("Added", { exact: false }).first().waitFor({ state: "visible", timeout: 60000 });
const addMs = Date.now() - t0;
await timed.page.waitForLoadState("networkidle", { timeout: 60000 }).catch(() => {});
const page = timed.page;

const sum = (pred) => [...reqs.values()].filter(pred).reduce((n, r) => n + r.size, 0);
const total = sum(() => true);
const script = sum((r) => r.type === "Script");
const css = sum((r) => r.type === "Stylesheet");
const font = sum((r) => r.type === "Font");
const image = sum((r) => r.type === "Image");
const baseHost = new URL(BASE).host;
const hosts = [...new Set([...reqs.values()].map((r) => r.url).filter((u) => !/^(data|blob):/.test(u)).map((u) => new URL(u).host).filter((h) => h !== baseHost))];
const fontHosts = [...reqs.values()].filter((r) => r.type === "Font" && !/^(data|blob):/.test(r.url) && new URL(r.url).host !== baseHost);

// Scroll the whole page, then read the layout shift.
await page.evaluate(async () => {
  const step = window.innerHeight / 2;
  for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 150));
  }
});
await new Promise((r) => setTimeout(r, 500));
const cls = await page.evaluate(() => window.__cls);

const images = readdirSync(DIST).filter((f) => /\.(webp|png|jpe?g|avif|gif|svg)$/i.test(f)).map((f) => [f, statSync(join(DIST, f)).size]).sort((a, b) => b[1] - a[1]);
const biggest = images[0] || ["(none)", 0];

let over = false;
const row = (name, value, shown, budget, ok) => {
  if (!ok) over = true;
  console.log(`${ok ? "OK  " : "OVER"} ${name}: ${shown} (budget ${budget})${value === null ? "" : ""}`);
};
const k = (n) => (n / KB).toFixed(1) + " KB";
console.log(`first view: ${reqs.size} requests`);
// The budget for JavaScript and CSS is gzip. encodedDataLength is the compressed size on the wire; the preview server may not compress, so the build output is the cross-check.
row("JavaScript", script, k(script), "115 KB", script <= 115 * KB);
row("CSS", css, k(css), "22 KB", css <= 22 * KB);
row("Fonts", font, k(font), "125 KB", font <= 125 * KB);
row("Fonts from another host", fontHosts.length, String(fontHosts.length), "0", fontHosts.length === 0);
row("Images", image, k(image), "120 KB", image <= 120 * KB);
row("Total transferred", total, k(total), "400 KB", total <= 400 * KB);
row("Largest photo in the build", biggest[1], `${biggest[0]} ${k(biggest[1])}`, "150 KB", biggest[1] <= 150 * KB);
row("Headline visible", headlineMs, `${(headlineMs / 1000).toFixed(2)} s`, "3.0 s", headlineMs <= 3000);
row("Add to cart responds", addMs, `${(addMs / 1000).toFixed(2)} s`, "5.0 s", addMs <= 5000);
row("Layout shift", cls, cls.toFixed(4), "0.05", cls <= 0.05);
row("Other hosts", hosts.length, hosts.length ? hosts.join(", ") : "none", "none", hosts.length === 0);

await browser.close();
console.log(over ? "RESULT: OVER" : "RESULT: OK");
process.exit(over ? 1 : 0);
