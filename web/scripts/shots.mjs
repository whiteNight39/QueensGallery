// Review tool: screenshots and checks for the brand UI. See docs/ui-proposal/02-plan-foundation.md, Task 1.8.
// Usage: node scripts/shots.mjs [baseUrl] [--slow] [--mock] [--no-targets]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const BASE = (args.find((a) => !a.startsWith("--")) || "http://localhost:5173").replace(/\/$/, "");
const MOCK = "http://localhost:5198/index.html";
const SLOW = flags.has("--slow");
const MOCK_MODE = flags.has("--mock");
const NO_TARGETS = flags.has("--no-targets");
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", ".shots");
mkdirSync(OUT, { recursive: true });

const SIZES = [[390, 844], [1440, 900]];
const MODES = ["night", "day"];
const MAP_HOST = /google|gstatic|openstreetmap|tile/i;
const BOOT_COLOUR = { night: "rgb(20, 6, 10)", day: "rgb(253, 244, 235)" };
const REF = "QG-24817";

let failed = false;
const fail = (msg) => { failed = true; console.log("FAIL " + msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function watch(page, label) {
  page.on("pageerror", (e) => fail(`${label}: page error: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const url = m.location()?.url || "";
    if (MAP_HOST.test(url) || MAP_HOST.test(m.text())) return;
    fail(`${label}: console error: ${m.text()}`);
  });
}

async function newContext(browser, width, height, mode, reduce) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    colorScheme: mode === "night" ? "dark" : "light",
    reducedMotion: reduce ? "reduce" : "no-preference",
  });
  return ctx;
}

async function settle(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
  await sleep(150);
}

async function overflow(page, label) {
  const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(`${label}: overflow ${o}`);
  if (o !== 0) fail(`${label}: overflow ${o}`);
}

async function targets(page, label) {
  const small = await page.evaluate(() => {
    const out = [];
    const sel = "a[href], button, input:not([type=hidden]), select, textarea, [role=radio]";
    for (const el of document.querySelectorAll(sel)) {
      let box = el;
      if (el.matches("input[type=checkbox], input[type=radio]")) box = el.closest("label") || el.labels?.[0] || el;
      const rects = box.getClientRects();
      const cs = getComputedStyle(box);
      if (!rects.length || cs.visibility !== "visible" || cs.display === "none") continue;
      const r = box.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.width < 44 || r.height < 44) {
        const text = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || el.name || "").trim().replace(/\s+/g, " ").slice(0, 40);
        out.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""} "${text}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    return out;
  });
  for (const s of small) console.log(`${label}: small target ${s}`);
  if (small.length) fail(`${label}: ${small.length} touch target(s) under 44px`);
}

async function foldCheck(page, mode) {
  const f = await page.evaluate(() => {
    if (!document.querySelector(".entrance")) return null;
    const btns = [...document.querySelectorAll(".entrance a.btn, .entrance button.btn")].filter((b) => !b.closest("#Cakes") && b.getClientRects().length);
    const cake = document.querySelector("#Cakes .cake__img");
    if (!btns.length || !cake) return null;
    return { btn: btns[btns.length - 1].getBoundingClientRect().bottom, cake: cake.getBoundingClientRect().top };
  });
  if (!f) { console.log(`fold ${mode}: no hero yet`); return; }
  const ok = f.btn <= 844 && f.cake <= 800;
  console.log(`fold ${mode}: last hero button bottom ${Math.round(f.btn)}, cake top ${Math.round(f.cake)}`);
  if (!ok) fail(`fold ${mode}: button bottom must be <= 844 and cake top <= 800`);
}

const bootInit = () => {
  window.__boot = null;
  document.addEventListener("DOMContentLoaded", () => {
    window.__boot = { mode: document.documentElement.dataset.mode, bg: getComputedStyle(document.documentElement).backgroundColor };
  });
};
const clsInit = () => {
  window.__cls = 0;
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
};

async function bootCheck(page, mode) {
  const b = await page.evaluate(() => window.__boot);
  console.log(`boot ${mode}: ${b?.mode} ${b?.bg}`);
  if (!b || b.mode !== mode || b.bg !== BOOT_COLOUR[mode]) fail(`boot ${mode}: got ${b?.mode} ${b?.bg}`);
}

async function signIn(page, query) {
  await page.goto(`${BASE}/${query}#/admin`, { waitUntil: "load" });
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/admin\/orders/);
}

async function appRun(browser) {
  const pages = [
    ["shop", "/"],
    ["checkout", "/checkout"],
    ["confirmed", `/order/${REF}`],
    ["admin-orders", "/admin/orders"],
    ["admin-order", `/admin/orders/${REF}`],
    ["admin-products", "/admin/products"],
    ["admin-settings", "/admin/settings"],
  ];
  const q = SLOW ? "?slow" : "";
  let count = 0;
  for (const [w, h] of SIZES) {
    for (const mode of MODES) {
      const ctx = await newContext(browser, w, h, mode, true);
      await ctx.addInitScript(bootInit);
      if (SLOW) await ctx.addInitScript(clsInit);
      const page = await ctx.newPage();
      watch(page, `${w} ${mode}`);
      // Shop first (and the fold check, before any scrolling), then put an item in the cart.
      await page.goto(`${BASE}/#/`, { waitUntil: "load" });
      await bootCheck(page, mode);
      await sleep(400);
      if (w === 390 && !SLOW) await foldCheck(page, mode);
      await page.getByRole("button", { name: "Add to cart" }).first().click().catch(() => fail(`${w} ${mode}: no "Add to cart" button`));
      for (const [name, path] of pages) {
        if (name === "admin-orders") await signIn(page, q);
        await page.goto(`${BASE}/${q}#${path}`, { waitUntil: "load" });
        await page.reload({ waitUntil: "load" }); // a hash-only goto does not reload; make every page start clean
        const label = `${name} ${w} ${mode}`;
        if (SLOW) {
          await sleep(700);
          await page.screenshot({ path: join(OUT, `${name}-${w}-${mode}-slow.png`), fullPage: true });
          count++;
          await overflow(page, label);
          await sleep(3000);
          const cls = await page.evaluate(() => window.__cls || 0);
          console.log(`${name} ${w} ${mode}: shift ${cls.toFixed(4)}`);
          if (cls > 0.05) fail(`${label}: layout shift ${cls}`);
        } else {
          await settle(page);
          await page.screenshot({ path: join(OUT, `${name}-${w}-${mode}.png`), fullPage: true });
          count++;
          await overflow(page, label);
          if (w === 390 && mode === "night" && !NO_TARGETS) await targets(page, label);
        }
      }
      await ctx.close();
    }
  }
  console.log(`${count} screenshots in ${OUT}`);
}

// Cake overlap: the cake never covers words (README rule 1).
async function overlapRun(browser) {
  const WIDTHS = [390, 768, 900, 1024, 1440];
  const collect = () => {
    const shown = (el, self) => {
      if (!el.getClientRects().length || getComputedStyle(el).visibility !== "visible") return false;
      for (let n = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.opacity === "0" || cs.display === "none") return false;
      }
      return !self || parseFloat(getComputedStyle(el).opacity) > 0;
    };
    const cakes = [...document.querySelectorAll(".entrance .cake__img")].filter((e) => shown(e)).map((e) => e.getBoundingClientRect());
    const words = [...document.querySelectorAll(".entrance :is(h1, h2, p, dl, a, button, .dim, .placard, .price)")].filter((e) => shown(e, true)).map((e) => e.getBoundingClientRect());
    let n = 0;
    for (const c of cakes) for (const t of words) {
      const dx = Math.min(c.right, t.right) - Math.max(c.left, t.left);
      const dy = Math.min(c.bottom, t.bottom) - Math.max(c.top, t.top);
      if (dx > 1 && dy > 1) n++;
    }
    return n;
  };
  const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  for (const w of WIDTHS) {
    const ctx = await newContext(browser, w, w === 390 ? 844 : 900, "night", false);
    const page = await ctx.newPage();
    watch(page, `overlap ${w}`);
    await page.goto(`${BASE}/?fx=full#/`, { waitUntil: "load" });
    await sleep(2500);
    if (!(await page.locator(".entrance").count())) { console.log(`cake overlap ${w}: no room yet`); await ctx.close(); continue; }
    const end = await page.evaluate(() => { const r = document.querySelector("#Cakes").getBoundingClientRect(); return r.bottom + window.scrollY; });
    let total = 0;
    const sweep = async (from, to) => {
      for (let i = 0; i <= 40; i++) {
        await page.evaluate((y) => window.scrollTo(0, y), from + ((to - from) * i) / 40);
        await frames(page);
        total += await page.evaluate(collect);
      }
    };
    await sweep(0, end);
    await sweep(end, 0);
    const opts = page.locator("#Cakes .opt");
    const n = await opts.count();
    for (let i = 0; i < n; i++) {
      await opts.nth(i).click().catch(() => {});
      await sweep(0, end);
      await sweep(end, 0);
    }
    console.log(`cake overlap ${w}: ${total}`);
    if (total !== 0) fail(`cake overlap ${w}: ${total}`);
    await ctx.close();
  }
}

async function mockRun(browser) {
  const screens = ["shop", "checkout", "confirmed", "orders"];
  let count = 0;
  for (const [w, h] of SIZES) {
    for (const mode of MODES) {
      const ctx = await newContext(browser, w, h, mode, true);
      const page = await ctx.newPage();
      for (const name of screens) {
        await page.goto(`${MOCK}#${name}`, { waitUntil: "load" });
        await page.reload({ waitUntil: "load" });
        if (SLOW) {
          await page.locator("#slowBtn").click();
          await sleep(700);
        } else {
          await settle(page);
        }
        await page.screenshot({ path: join(OUT, `mock-${name}-${w}-${mode}${SLOW ? "-slow" : ""}.png`), fullPage: true });
        count++;
      }
      await ctx.close();
    }
  }
  console.log(`${count} mock screenshots in ${OUT}`);
}

const browser = await chromium.launch();
try {
  if (MOCK_MODE) await mockRun(browser);
  else {
    await appRun(browser);
    if (!SLOW) await overlapRun(browser);
  }
} finally {
  await browser.close();
}
console.log(failed ? "RESULT: FAIL" : "RESULT: OK");
process.exit(failed ? 1 : 0);
