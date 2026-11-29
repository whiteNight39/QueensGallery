# Stage 1: Foundation

Read `README.md` and `01-design-spec.md` first. Work in `web/` on branch `brand-ui`. After this stage the app still works, in the new fonts, colours, buttons and fields, in both modes, and the shared pieces exist for later stages. Pages will look half-old until their own stage; that is expected.

**Made with the proposal (do not recreate; if `git status` shows them untracked or changed, commit them first as `UI proposal, plan and brand assets`):**

- `docs/ui-proposal/` (this plan and the mock, with its photos in `mock/img/`)
- `web/src/assets/fonts/Raffin-Regular.woff2` (and the `.otf` source, which nothing imports)
- `web/src/assets/fonts/qg-symbols-400.woff2`, `-600`, `-700` (four glyphs each: ₦ ″ − ×, cut from Inter, under 1 KB each)
- `web/src/assets/brand/wordmark.svg`, `wordmark-stacked.svg`, `logomark.svg` (single path, `fill="currentColor"`, tight viewBox)
- `web/src/assets/brand/pattern-tile.svg` (57 × 76.2, eight plain paths, no fill) and `pattern-motif.svg`

## File map for the whole project

```
web/index.html                  changed 1.3  boot script (mode, effect level), splash, preloads
web/src/
  mode.ts                       new  1.3  night/day: read, set, hook
  fx.ts                         new  1.3  effect level: read, drop to lite, hook
  season.ts                     new  1.4  seasonal copy and flags
  photos.ts                     new  1.5  stand-in photos, frame rule, scale rule
  loading.ts                    new  1.7  useReady(): the one loading seam
  assets/photos/*.webp          new  1.5  stand-in photos (two widths each)
  styles/
    tokens.css                  new  1.2  both token blocks, @font-face, pattern var
    base.css                    new  1.2  reset, type, .wrap, buttons, fields, .pat, .ph, .skel, .panel, .note, .pill, motion helpers
    shop.css                    new  2.x  demo banner, season bar, header, rooms, hero, cake, sections, footer
    cart.css                    new  2.9  floating cart, toast, drawer
    checkout.css                new  3.x  checkout, map, pay bar, confirmation
    admin.css                   new  4.x  admin
    index.css                   new  1.2  @imports the files above, in this order
  styles.css                    old; shrinks in every task, deleted in 5.4
  components/
    Brand.tsx                   new  1.6  Wordmark, WordmarkStacked, Logomark, icons
    ModeButton.tsx              new  1.3  the lamp button
    Price.tsx                   new  1.6  <Price amount/>
    Frame.tsx                   new  1.6  <Frame/> and usePhoto(): photo box with loading and failure states
    CardNote.tsx                new  1.6
    Skel.tsx                    new  1.6  <Skel/> skeleton block
    motion.ts                   new  1.6  useSeen()
    OfflineNote.tsx             new  1.7
    LazyMap.tsx                 new  1.7  the map as its own chunk, with a loading state
    Cake.tsx                    new  2.2  the lit cake
    Entrance.tsx                new  2.2  hero + cake room in one room
    room.ts                     new  2.3  the lamp, the travelling cake, the dust
    HamperCard.tsx              new  2.6
    PayBar.tsx                  new  3.1
    Art.tsx                     deleted in 2.10
    cartFx.ts                   rewritten in 2.9
    SiteHeader.tsx, CartDrawer.tsx   restyled in 2.1, 2.9
  pages/…                       restyled in stages 2 to 4
web/scripts/shots.mjs           new  1.8  screenshots, overflow and cake-overlap checks
web/scripts/perf.mjs            new  1.8  speed budget check
```

## How old and new CSS live together (read this twice)

`web/src/styles.css` (old) stays imported until Task 5.4, so pages not yet restyled keep working. Two mechanisms stop the old rules from spoiling the new look:

1. **Layers.** Task 1.2 wraps the whole of `styles.css` in `@layer legacy { … }` and puts the new bare-element reset (`button`, `h1`, `a` and so on) in `@layer reset`, declared so that `legacy` beats `reset`. Normal rules outside any layer beat rules inside one, whatever their specificity. So: a new **class** rule (unlayered) beats an old rule wherever both set the same property; and an old class rule still beats the new **element** reset, so old buttons, chips and tabs keep their old padding and backgrounds until their own stage restyles them.
2. **Delete as you go.** A layer does not stop an old rule from applying properties the new rule does not mention (an old `display: grid` or `margin-top: -28px` would still leak through). So **every task that restyles a component ends with the step "Delete the old rules"**, which means:
   - For every class name in the JSX you just rewrote, and every class name you removed from JSX, search `styles.css` for rules whose selector contains that class.
   - Delete each such rule (including copies inside `@media` blocks), **unless** the class is still used, with its old look, by a `.tsx` file not restyled yet. To check: `grep -rn "class-name" web/src --include=*.tsx`.
   - If a deleted rule held something that is not about looks and is still needed (`scroll-margin-top`, `z-index`, `isolation`, `position: sticky`), move that declaration into the new rule.

   The gate reviewer checks this in DevTools: **no declaration from `@layer legacy` may show as applied (not struck through) on any element a finished task restyled.**

Until its own stage, an old page is only expected to work in **day** mode: old rules assume a light page and some old token names (`--paper`, `--ink`, `--line`) now carry mode values, so at night an unrestyled page can be unreadable. That is expected and not a gate failure. When a task or gate has you use a page that is not restyled yet (the admin during Stages 2 and 3, for example), switch to day first. What matters at each gate is the screens that stage restyled, in both modes.

---

## Task 1.1: Packages

**Files:** `web/package.json`, `web/package-lock.json`

- [ ] In `web/`: `npm i @fontsource/aileron @fontsource/lavishly-yours`
- [ ] `npm i -D playwright` then `npx playwright install chromium`
- [ ] `npm run build` passes.
- [ ] Commit: `Fonts and review tool packages`

No other packages are added in this project. (Inter is **not** installed: the four symbols it would supply are already in `qg-symbols-*.woff2`.)

## Task 1.2: Tokens, fonts and base styles

**Files:** create `web/src/styles/tokens.css`, `base.css`, `index.css`, and empty `shop.css`, `cart.css`, `checkout.css`, `admin.css`; modify `web/src/styles.css`, `web/src/main.tsx`, class names in `.tsx` files; create `web/public/favicon.svg`.

- [ ] **`tokens.css`.** Copy from `mock/src/styles.css`, value for value: the whole `:root { … }` block and the whole `:root[data-mode="day"] { … }` block. Then, in the copied `:root` block: delete the line that sets `--proto-h` (the mock's preview bar; the app has none), and replace the three font variables. Add the pattern variable and the font faces:

```css
:root {
  /* "QG Symbols" comes first: it only ever supplies the four characters in its unicode-range. */
  --display: "QG Symbols", "Raffin", Georgia, serif;
  --body: "QG Symbols", "Aileron", system-ui, -apple-system, "Segoe UI", sans-serif;
  --script: "Lavishly Yours", "Snell Roundhand", cursive;
  --tile: url("../assets/brand/pattern-tile.svg");
}
@font-face { font-family: "Raffin"; font-weight: 400; font-style: normal; font-display: swap;
  src: url("../assets/fonts/Raffin-Regular.woff2") format("woff2"); }
/* The brand fonts have no naira sign or inch mark. These three tiny files supply ₦ ″ − × so they match everywhere. */
@font-face { font-family: "QG Symbols"; font-weight: 400; font-style: normal; font-display: swap;
  src: url("../assets/fonts/qg-symbols-400.woff2") format("woff2"); unicode-range: U+20A6, U+2033, U+2212, U+00D7; }
@font-face { font-family: "QG Symbols"; font-weight: 600; font-style: normal; font-display: swap;
  src: url("../assets/fonts/qg-symbols-600.woff2") format("woff2"); unicode-range: U+20A6, U+2033, U+2212, U+00D7; }
@font-face { font-family: "QG Symbols"; font-weight: 700; font-style: normal; font-display: swap;
  src: url("../assets/fonts/qg-symbols-700.woff2") format("woff2"); unicode-range: U+20A6, U+2033, U+2212, U+00D7; }
```

  Everywhere the mock's CSS says `var(--proto-h)`, the app's CSS says `0px` (or drops the term). The mock's `.naira` rule names `"Inter"`; in the app write it as `.naira { font-family: var(--body); font-weight: 600; font-size: 0.6em; vertical-align: 0.36em; margin-right: 0.04em; }`.

- [ ] **`base.css`.** Copy from `mock/src/styles.css`, values unchanged, these blocks in this order:
  1. From `* { box-sizing…` through `.eyebrow`, in two parts. **Inside `@layer reset { … }`**: only the rules whose selectors are bare elements: `*`, `html`, `body`, the heading and list margin reset, `ul, ol`, `h1, h2, h3` and the `h2` and `h3` sizes, `button, input, textarea`, `button`, `a`, `img, svg`. **After the layer, unlayered**: `[hidden]`, `:focus-visible`, `.wrap`, `.muted`, `.small`, `.script`, `.naira` (as rewritten above), `.num`, `.ico`, `.link`, `.eyebrow`.
  2. The `/* buttons */` block: every `.btn` rule, `.spin`, `@keyframes spin`. Add: `.btn:disabled { opacity: 0.55; cursor: default; box-shadow: none; }`.
  3. The `/* her pattern */` block: `.pat`.
  4. The `/* photos */` block: every `.ph` rule and `@keyframes shimmer`.
  5. `.panel`, `.panel__title`, `.panel h4`.
  6. `.field` and all its rules, `@keyframes shake`, `.grid2`, `.check` and `.check input`. Wherever the mock's selector is `.field input, .field textarea`, write `.field input, .field textarea, .field select` (the product editor has a `<select>`). In the app the error state is triggered by `[aria-invalid="true"]`, not `.is-bad`: do not copy the two `.field.is-bad` rules or `.field .err`; write instead, **after** the `.field small` rule (the selector must be this specific, or `.field small` wins and errors come out grey):

```css
.field small.field-error, .field-error { color: var(--err); font-weight: 600; font-size: 0.88rem; }
.field [aria-invalid="true"] { border-color: var(--err); background: var(--err-bg); animation: shake 0.4s; }
.field em { font-style: normal; font-weight: 400; color: var(--muted); } /* the "(optional)" notes in labels */
```
  7. `.note`, `.note__msg`, `.note__foot` (not the `.js .seen .write` pair; see 9).
  8. `.pill` and its five variants; `.row`, `.row--total`; `.facts`; `.rule`; `.btnrow` (in the mock's admin block; checkout and confirmation use it too).
  9. `.count`, `.is-bump` (written as `.count.is-bump, .fab.is-bump`), `@keyframes bump`.
  10. Skeleton block, written for the app (the mock overlays `.sk` on real content; the app renders separate blocks):

```css
.skel { display: block; position: relative; overflow: hidden; background: var(--sk); border-radius: 10px; }
.skel::after { content: ""; position: absolute; inset: 0; background: linear-gradient(100deg, transparent 30%, var(--sk-hi) 50%, transparent 70%) 0 0 / 250% 100%; animation: shimmer 1.4s linear infinite; }
:root[data-fx="lite"] .skel::after, :root[data-fx="lite"] .ph::before { animation: none; }
```

  11. Motion helpers, written for the app (the mock's `.js` and `.view.is-on` ancestors do not exist here). `useSeen` (Task 1.6) adds `is-seen`. Things are visible by default and only start hidden once the hook has marked them `is-await`, so content never depends on the script running:

```css
.rise.is-await { opacity: 0; transform: translateY(20px); }
.rise.is-seen { opacity: 1; transform: none; transition: opacity 0.7s var(--ease), transform 0.8s var(--ease); transition-delay: calc(var(--i, 0) * 80ms); }
.write.is-await { clip-path: inset(0 100% 0 0); }
.write.is-seen { clip-path: inset(0 -5% 0 0); transition: clip-path 2.4s cubic-bezier(0.4, 0, 0.4, 1) 0.3s; }
@keyframes lights { 0% { opacity: 0; } 22% { opacity: 0.7; } 27% { opacity: 0.08; } 36% { opacity: 0.9; } 41% { opacity: 0.3; } 52%, 100% { opacity: 1; } }
::view-transition { pointer-events: none; } /* a mode change never blocks a tap */
:root.vt-mode::view-transition-old(root) { animation: none; }
:root.vt-mode::view-transition-new(root) { animation: spread 0.75s var(--ease) both; }
@keyframes spread { from { clip-path: circle(0 at var(--vx, 90%) var(--vy, 5%)); } to { clip-path: circle(150vmax at var(--vx, 90%) var(--vy, 5%)); } }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; transition-delay: 0s !important; }
}
```

  Do **not** copy `.proto*`, `.view*`, the `how it works page` block, or any selector starting with `.js`.
- [ ] **`index.css`:**

```css
@import "@fontsource/aileron/400.css";
@import "@fontsource/aileron/600.css";
@import "@fontsource/aileron/700.css";
@import "@fontsource/lavishly-yours/400.css";
@import "./tokens.css";
@import "./base.css";
@import "./shop.css";
@import "./cart.css";
@import "./checkout.css";
@import "./admin.css";
```

- [ ] **`styles.css` (old):** put `@layer reset, legacy;` as the first line (this order makes `legacy` beat `reset`), `@layer legacy {` as the second, and `}` as the last, so every old rule is inside the layer. (`main.tsx` imports this file before `styles/index.css`, so the order statement is seen first. When the file is deleted in Task 5.4, move the statement, as `@layer reset;`, to the top of `base.css`.) Then **delete the old rules** that `base.css` now owns: the `:root` block, `*`, `html`, `body`, `h1, h2, h3` and the three size rules, `p`, `a`, `button`, `input, select, textarea`, `img`, `.wrap`, `.muted`, `.small`, `.num`, every `.btn` rule, `:focus-visible`, `.panel`, `fieldset.panel`, every rule whose selector starts with `.field` or contains `.field ` (but keep the selectors `.option-row input` and `.place-search input` by rewriting that shared rule to just those two), `.field-row` (both places), both `.check` rules, `.facts` rules.
  The remaining old rules use tokens that no longer exist. As the first rule inside `@layer legacy` add a temporary bridge so they keep rendering: `:root { --cranberry: #532029; --cranberry-dark: #3a1119; --cranberry-soft: #f6dfe4; --gold: #c8963e; --gold-soft: #f4e6d4; --pine: #386150; --pine-soft: #caf7e2; --cream: #fdf4eb; --gold-ink: #8a5a12; --radius: 14px; }`. It disappears with the file. (Do not bridge `--shadow`: the new tokens define it.)
- [ ] **Class renames in every `.tsx` file** (search and replace, whole word): `field-row` → `grid2`. The button classes `btn--primary` and `btn--ghost` keep their names (the mock uses the same ones). `btn--light` and `btn--outline-light` disappear when the hero is rebuilt in Stage 2; leave them for now.
- [ ] **`main.tsx`:** keep `import "./styles.css";` and add `import "./styles/index.css";` on the line after it. In `ScrollToTop`, change the call to `window.scrollTo({ top: 0, left: 0, behavior: "instant" });` (the block-body effect stays).
- [ ] **`web/public/favicon.svg`:** `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#532029"/><g transform="translate(12 14.6) scale(0.2566) translate(-120.6 -130.4)" fill="#fdf4eb"><path d="…the d attribute of logomark.svg…"/></g></svg>`. (`index.html` is edited in Task 1.3.)
- [ ] `npm run dev`; open the shop, checkout and admin. Expected: body text Aileron, headings Raffin, pill buttons, fields in the new look, nothing broken. Every ₦ looks the same on every line. The page is always night at this point (the boot script comes in the next task); old pages are hard to read at night, which is expected. To look at them properly now, run `document.documentElement.dataset.mode = "day"` in the console.
- [ ] `npm run build` passes. Commit: `Brand tokens, fonts and base styles`

## Task 1.3: Modes and effect levels (Opus)

**Files:** `web/index.html`, create `web/src/mode.ts`, `web/src/fx.ts`, `web/src/components/ModeButton.tsx`.

- [ ] **`web/index.html`.** Remove the three Google Fonts `<link>` tags. Viewport meta becomes `width=device-width, initial-scale=1.0, viewport-fit=cover`. Replace the theme-color meta with `<meta name="theme-color" content="#14060a" />`. Replace the favicon link with `<link rel="icon" type="image/svg+xml" href="./favicon.svg" />`. Title becomes `Queens Gallery`. Add in `<head>`, **after** the theme-color meta (the script looks it up) and before any stylesheet or module script, exactly:

```html
<script>
  // Runs before first paint: picks night or day, and the effect level. Keep it tiny and dependency-free.
  (function () {
    var DEFAULT_MODE = null; // null = first visit follows the device. "night" forces night for first visits.
    var d = document.documentElement, n = navigator, q = location.search, m = null, lock = /[?&]fx=(full|lite)\b/.exec(q);
    try { m = localStorage.getItem("qg.mode"); } catch (e) {}
    if (m !== "day" && m !== "night") m = DEFAULT_MODE || (matchMedia("(prefers-color-scheme: light)").matches ? "day" : "night");
    d.dataset.mode = m;
    var lite = matchMedia("(prefers-reduced-motion: reduce)").matches || (n.connection && n.connection.saveData) || (n.deviceMemory && n.deviceMemory <= 2) || (n.hardwareConcurrency && n.hardwareConcurrency <= 2);
    try { if (sessionStorage.getItem("qg.fx") === "lite") lite = true; } catch (e) {}
    if (lock) { lite = lock[1] === "lite"; d.dataset.fxLock = "1"; } // ?fx=full or ?fx=lite: for reviews only
    d.dataset.fx = lite ? "lite" : "full";
    var t = document.querySelector('meta[name="theme-color"]'); if (t) t.content = m === "day" ? "#fdf4eb" : "#14060a";
  })();
</script>
<style>
  html { background: #14060a; } html[data-mode="day"] { background: #fdf4eb; }
  .boot { position: fixed; inset: 0; display: grid; place-items: center; color: #fdf4eb; }
  html[data-mode="day"] .boot { color: #532029; }
  .boot svg { width: 72px; height: auto; animation: boot 1.6s ease-in-out infinite; }
  @keyframes boot { 50% { opacity: 0.35; } }
  @media (prefers-reduced-motion: reduce) { .boot svg { animation: none; } }
</style>
<link rel="preload" href="/src/assets/fonts/Raffin-Regular.woff2" as="font" type="font/woff2" crossorigin />
```

  and inside `<div id="root">` put the splash, which React replaces when it renders: `<div class="boot" role="status" aria-label="Loading Queens Gallery">…the whole content of web/src/assets/brand/logomark.svg…</div>`.
  After `npm run build`, open `dist/index.html` and check the preload `href` was rewritten to a hashed file under `./assets/`. Then `npm run preview` and check in the Network tab that the Raffin file is requested **once**. If it is not rewritten, or is fetched twice, delete the `<link rel="preload">` line and say so in the commit (Task 5.2 has the fallback).
- [ ] **`fx.ts`:**

```ts
import { useSyncExternalStore } from "react";
export type Fx = "full" | "lite";
const root = document.documentElement;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getFx = (): Fx => (root.dataset.fx === "lite" ? "lite" : "full");
/** True when nothing should move by itself: the lite level (which includes reduced motion). */
export const calm = (): boolean => getFx() === "lite";
/** Switch to lite for the rest of this session. Called by the room when frames run slow, and when reduced motion is turned on. */
export function dropToLite(): void {
  if (calm() || root.dataset.fxLock) return;
  root.dataset.fx = "lite";
  try { sessionStorage.setItem("qg.fx", "lite"); } catch { /* private window */ }
  listeners.forEach((l) => l());
}
export const useFx = (): Fx => useSyncExternalStore(subscribe, getFx);
window.matchMedia?.("(prefers-reduced-motion: reduce)").addEventListener?.("change", (e) => { if (e.matches) dropToLite(); });
```

- [ ] **`mode.ts`:**

```ts
import { useSyncExternalStore } from "react";
import { calm } from "./fx";
export type Mode = "night" | "day";
const root = document.documentElement;
const THEME: Record<Mode, string> = { night: "#14060a", day: "#fdf4eb" };
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getMode = (): Mode => (root.dataset.mode === "day" ? "day" : "night");
function apply(mode: Mode) {
  root.dataset.mode = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME[mode]);
  listeners.forEach((l) => l());
}
/** Switches the mode and remembers it. `from` is the button pressed: the new look spreads from its centre. */
export function setMode(mode: Mode, from?: HTMLElement): void {
  if (mode === getMode()) return;
  try { localStorage.setItem("qg.mode", mode); } catch { /* private window: lasts for this page only */ }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  if (!doc.startViewTransition || calm()) { apply(mode); return; }
  const r = from?.getBoundingClientRect();
  root.style.setProperty("--vx", (r ? r.left + r.width / 2 : window.innerWidth - 60) + "px");
  root.style.setProperty("--vy", (r ? r.top + r.height / 2 : 60) + "px");
  root.classList.add("vt-mode");
  doc.startViewTransition(() => apply(mode)).finished.finally(() => root.classList.remove("vt-mode"));
}
export const useMode = (): Mode => useSyncExternalStore(subscribe, getMode);
```

  The mode is an attribute on `<html>`, and CSS does the rest. No component other than `ModeButton` and the room's dust colour needs to know the mode. Do not put the mode in React context or in the store.
- [ ] **`ModeButton.tsx`:** `ModeButton({ className }: { className?: string })`. Markup is the mock's `<button class="mode">` with its two SVGs (copy them from `MODEBTN` in `mock/build.py`; classes `moon` and `sun`). `type="button"`, `aria-label` and `title` from spec section 12 according to `useMode()`, `onClick={(e) => setMode(mode === "night" ? "day" : "night", e.currentTarget)}`. Its CSS (the mock's `.mode` rules, in the `/* season bar and header */` block) goes in `base.css`.
- [ ] Temporarily render `<ModeButton/>` at the top of `ShopLayout` in `main.tsx` to try it (Task 2.1 puts it in the header; remove the temporary one there).
- [ ] Verify: (a) with the device in dark and no saved choice the page is night, in light it is day (DevTools → Rendering → emulate `prefers-color-scheme`, after `localStorage.clear()`); (b) the lamp button switches at once, the new look spreads from the button in Chrome, and a reload keeps the choice; (c) no flash of the wrong mode on reload in either mode (throttle the network to Slow 4G and watch); (d) `?fx=lite` before the `#` gives `data-fx="lite"` and the switch is instant; (e) emulating reduced motion gives `data-fx="lite"`.
- [ ] `npm run build` passes. Commit: `Night and day modes, effect levels`

## Task 1.4: Season settings

**Files:** create `web/src/season.ts`.

- [ ] Write this shape, filling every string from spec section 10:

```ts
import type { Product } from "./data";
export interface SeasonCopy {
  scriptTitle: string;          // hero script line
  lead: string;                 // hero paragraph
  barPrefix: string | null;     // "Now showing: Christmas 2026. Orders close"; the bar adds the date in <strong>. null = no first line
  cakes: { eyebrow: string; title: (p: Product) => string; sub: (p: Product) => string };
  placardLine: string | null;   // last line of the placard; null = none
  hampers: { eyebrow: string; title: string; sub: string };
  cardPlaceholder: string;
}
export const CHRISTMAS: SeasonCopy = { /* Christmas column */ };
export const OFF_SEASON: SeasonCopy = { /* fallback column */ };
export const SEASON_ON = true;                       // false = off-season
export const copy: SeasonCopy = SEASON_ON ? CHRISTMAS : OFF_SEASON;
export const SHOW_YEAR_ROUND = true; // the "In the kitchen all year" section; awaiting the owner's yes
```

  `CHRISTMAS.cakes.title(p)`: one option → `p.name`; three options → "One recipe, three sizes."; otherwise "One recipe, {n} sizes." with n as a word ("two", "four" … "ten"; a digit above ten). `CHRISTMAS.cakes.sub` returns the Christmas sub-line whatever the product. `OFF_SEASON.cakes.title(p)` is `p.name` and `.sub(p)` is `p.blurb`.
- [ ] `npm run build` passes. Commit: `Season settings`

## Task 1.5: Stand-in photos and frame rules

**Files:** copy `docs/ui-proposal/mock/img/*.webp` and `credits.json` to `web/src/assets/photos/`; create `web/src/photos.ts`.

- [ ] Exports (implement exactly these signatures):

```ts
import type { Product, ProductOption } from "./data";
export type FrameShape = "round" | "loaf" | "arch";
export interface Photo {
  src: string;        // the small file, or the owner's upload
  srcSet?: string;    // "small 480w, large 880w" for stand-ins; undefined for uploads
  topDown?: boolean;  // true only for the stand-in round cake: it may turn with scroll
}

/** The photo to show: the owner's upload if there is one, else a stand-in, else undefined. */
export function photoFor(product: Product, option?: ProductOption): Photo | undefined;

/** "loaf" if the option label contains "loaf" (any case); else "arch" if product.category !== "Cakes"; else "round". Without an option, uses the product's highest-priced option. */
export function frameFor(product: Product, option?: ProductOption): FrameShape;

/** Inches read from a label like 6″ round, 8" round, 8 inch, 10in. undefined if none. */
export function inchesOf(label: string): number | undefined;

/** How big to draw this option on the plinth, 0.5 to 1: its inches divided by the largest inches among the product's options. No inches (a loaf): 0.74. A product with one option: 1. */
export function scaleOf(product: Product, option: ProductOption): number;

export const SHOW_STAND_IN_CREDIT = true; // footer's Unsplash line; set false once her own photos are up
export const YEAR_ROUND: { title: string; sub: string; photo: string; alt: string }[];
```

- [ ] Stand-in table inside `photos.ts` (import each file so Vite hashes it; build `srcSet` from the two imports):

| Product id | Option | Small (`src`) | Large | `topDown` |
| --- | --- | --- | --- | --- |
| `christmas-cake` | label contains "loaf" | `loaf-320.webp` (320w) | `loaf-640.webp` (640w) | no |
| `christmas-cake` | any other, or none | `cake-480.webp` (480w) | `cake-880.webp` (880w) | **yes** |
| `santa-4-family` | any | `hamper-family-400.webp` (400w) | `hamper-family-720.webp` (720w) | no |
| `santa-4-friends` | any | `hamper-friends-400.webp` (400w) | `hamper-friends-720.webp` (720w) | no |

  An uploaded `product.image` returns `{ src: product.image }` for every option of that product. `YEAR_ROUND`: the three tiles from spec section 12 using `waffle-360.webp`, `puff-360.webp`, `side-360.webp`, with the alt texts from `mock/src/body.html`.
- [ ] Check with a scratch `console.log` in `main.tsx` (remove it after), using the cake from `DEFAULT_PRODUCTS`: `inchesOf("6″ round") === 6`, `inchesOf('8" round') === 8`, `inchesOf("Loaf") === undefined`, `scaleOf(cake, eightInch) === 1`, `scaleOf(cake, sixInch) === 0.75`, `scaleOf(cake, loaf) === 0.74`, `frameFor(cake, loaf) === "loaf"`, `frameFor(cake) === "round"`, `photoFor(cake)?.topDown === true`. Nine checks, all true.
- [ ] `npm run build` passes. Commit: `Stand-in photos and frame rules`

## Task 1.6: Shared components

**Files:** create `web/src/components/Brand.tsx`, `Price.tsx`, `Frame.tsx`, `CardNote.tsx`, `Skel.tsx`, `motion.ts`.

In every component below, join class names safely, for example `["ph", "frame", "frame--" + shape, className].filter(Boolean).join(" ")`. Never emit the class "undefined".

- [ ] **`Brand.tsx`:** `Wordmark`, `WordmarkStacked`, `Logomark`, each `({ className, title }: { className?: string; title?: string })`. Import the SVG with `?raw` and render `<span className="brand-svg …" dangerouslySetInnerHTML={{ __html: svg }}/>` (the files are ours and static). With `title`: `role="img"` and `aria-label={title}`; otherwise `aria-hidden="true"`. In `base.css`: `.brand-svg { display: block; line-height: 0; } .brand-svg svg { display: block; width: 100%; height: auto; }`. **The caller always sets the width** of a `.brand-svg`; each task gives it.
  Also export icons, each `({ className }: { className?: string })`, `aria-hidden="true"`, class `ico`: `Tick`, `BagIcon`, `LockIcon`, `WhatsAppIcon`, with the paths from the mock (`TICK` and `WA` in `mock/build.py`; the bag and lock in `mock/src/body.html`, search `<svg class="ico"`).
- [ ] **`Price.tsx`:** `Price({ amount, className }: { amount: number; className?: string })` → `<span className="num …"><span className="naira">₦</span>{amount.toLocaleString("en-NG")}</span>`. Only for large Raffin prices; body text keeps `naira()` from `format.ts`.
- [ ] **`Frame.tsx`:** the photo box with its loading and failure states (spec section 9, L3 and L4).

```ts
/** Tracks one <img>: "wait" until it loads, "in" once it has, "off" if there is no src or it failed. Handles images already in the cache. */
export function usePhoto(src?: string): { status: "wait" | "in" | "off"; ref: React.RefObject<HTMLImageElement>; onLoad: () => void; onError: () => void };

interface FrameProps {
  product?: Product;            // undefined = the brand placeholder
  option?: ProductOption;
  shape?: FrameShape | "thumb"; // default: frameFor(product, option); "thumb" = small circle for any product
  sizes?: string;               // the <img sizes> value. Default "80px" when shape is "thumb" (without it the browser assumes the full screen width and fetches the large file); required for every other shape
  className?: string;
  alt?: string;                 // default: product name (+ ", " + option label when the product has several options). Pass "" for thumbnails that sit beside their text.
  eager?: boolean;              // default false → loading="lazy"
  children?: React.ReactNode;   // rendered after the image (e.g. the picture-light beam)
  style?: React.CSSProperties;
}
export const Frame = forwardRef<HTMLDivElement, FrameProps>(…);
```

  `usePhoto`: `useState` + `useRef`; an effect with a block body that runs when `src` changes: set "wait" (or "off" with no src), then if `ref.current?.complete` set "in" when `naturalWidth > 0`, else "off".
  `Frame` renders `<div ref className={"ph frame frame--" + shape + (status === "in" ? " is-in" : status === "off" ? " is-off" : "") …} style>`; inside: when there is a photo and status is not "off", `<img ref key={photo.src} src srcSet sizes alt loading decoding="async" onLoad onError>`; when status is "off", `<div className="frame__blank pat"><Logomark/></div>`; then `children`. In `base.css`:

```css
.frame--round, .frame--thumb { aspect-ratio: 1; border-radius: 50%; }
.frame--loaf { aspect-ratio: 1; border-radius: 20%; }
.frame--arch { aspect-ratio: 4 / 5; border-radius: 999px 999px 18px 18px; }
.frame--thumb { flex: none; }
.frame__blank { position: absolute; inset: 0; display: grid; place-items: center; color: var(--ivory); --pat: rgba(253, 244, 235, 0.08); }
.frame__blank .brand-svg { width: 40%; }
```

- [ ] **`CardNote.tsx`:**

```ts
interface CardNoteProps {
  message: string;
  foot: string;
  className?: string;        // on the .note
  msgClassName?: string;     // on the .note__msg (e.g. "write")
  msgRef?: React.Ref<HTMLParagraphElement>; // on the .note__msg
  mark?: boolean;            // show the logomark in the foot; default true
  style?: React.CSSProperties;
  "aria-hidden"?: boolean;
}
export const CardNote = forwardRef<HTMLDivElement, CardNoteProps>(…);
```

  Markup: `<div ref className="note …" style aria-hidden><p ref={msgRef} className="note__msg …">{message}</p><div className="note__foot"><span>{foot}</span>{mark && <Logomark/>}</div></div>`. Add class `note--long` to the `.note` when `message.length > 120`. In `base.css`: `.note__foot .brand-svg { width: 30px; color: var(--maroon); }` (replaces the mock's `.note__foot svg` rule) and `.note--long .note__msg { font-size: 1.3rem; }`.
- [ ] **`Skel.tsx`:** `Skel({ w, h, r, className, style }: { w?: string | number; h?: string | number; r?: string | number; className?: string; style?: React.CSSProperties })` → `<span className="skel …" aria-hidden="true" style={{ width: w, height: h ?? "1em", borderRadius: r, ...style }}/>`. Numbers are pixels.
- [ ] **`motion.ts`:**

```ts
/** Marks the element "is-await" on mount, then "is-seen" the first time 12% of it is in view. For .rise blocks, .write text and picture lights. */
export function useSeen<T extends HTMLElement>(): React.RefObject<T>;
```

  `useSeen`: `useRef` plus an effect with a block body. In the effect: if `IntersectionObserver` is missing or `calm()` (from `fx.ts`), add `is-seen` at once and stop. Otherwise add `is-await`, then observe with one `IntersectionObserver` (`threshold: 0.12`); on the first hit add `is-seen`, remove `is-await`, unobserve. Disconnect on cleanup. Call `useSeen` at the top of a component, never inside a condition, a loop or JSX.
- [ ] `npm run build` passes. Commit: `Shared brand components`

## Task 1.7: Loading seam, offline note, separate chunks

**Files:** create `web/src/loading.ts`, `web/src/components/OfflineNote.tsx`, `web/src/components/LazyMap.tsx`; modify `web/src/main.tsx`.

- [ ] **`loading.ts`:**

```ts
import { useEffect, useState } from "react";
const SLOW = /[?&]slow\b/.test(window.location.search); // review switch: put ?slow before the #
/**
 * True once the catalogue, settings and orders can be shown.
 * Today the store is synchronous, so this is true at once (or after 2.5s with ?slow).
 * When the API is connected, return the store's real loading flag here; every screen already has its skeleton.
 */
export function useReady(): boolean {
  const [ready, setReady] = useState(!SLOW);
  useEffect(() => {
    if (ready) return;
    const t = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(t);
  }, [ready]);
  return ready;
}
```

- [ ] **`OfflineNote.tsx`:** state from `navigator.onLine`; an effect (block body) listens to `online` and `offline` on `window` and removes both on cleanup. When offline render `<p className="offline is-on" role="status">` with the spec's sentence; when online render nothing. Port the mock's `.offline` rules and `@keyframes drop` to `base.css`. Render `<OfflineNote/>` in `ShopLayout` (after `<SiteHeader/>`) and in `AdminLayout` (Stage 4 places it).
- [ ] **`LazyMap.tsx`:** the map and its libraries (Google's loader, Leaflet) leave the main bundle.

```tsx
import { lazy, Suspense } from "react";
import type { MapPickerProps } from "./OsmMap"; // type-only: does not pull Leaflet in
export const MAP_HAS_SEARCH = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
const Inner = lazy(() => import("./MapPicker").then((m) => ({ default: m.MapPicker })));
export function MapPicker(props: MapPickerProps) {
  return (
    <Suspense fallback={<div className="map-load" role="status"><i className="spin" />Loading the map</div>}>
      <Inner {...props} />
    </Suspense>
  );
}
```

  Check how `OsmMap.tsx` imports Leaflet's CSS; if `Checkout.tsx` or `AdminDelivery.tsx` import anything else from `MapPicker.tsx`, `GoogleMap.tsx` or `OsmMap.tsx` besides `MapPicker`, `MAP_HAS_SEARCH` and types, stop and report. Then in `Checkout.tsx` and `AdminDelivery.tsx` change **only the import line** so `MapPicker` and `MAP_HAS_SEARCH` come from `"../components/LazyMap"` (or `"../../components/LazyMap"`). `.map-load` is styled in Task 3.3; for now add to `base.css`: `.map-load { display: grid; place-content: center; justify-items: center; gap: 0.7rem; min-height: 280px; color: var(--muted); font-weight: 600; }`.
- [ ] **Admin as its own chunk.** In `main.tsx` replace the four static admin import lines (`AdminDelivery`, `AdminLayout` and `AdminLogin`, `AdminOrderDetail` and `AdminOrders`, `AdminProducts`) with lazy ones, for example `const AdminOrders = lazy(() => import("./pages/admin/AdminOrders").then((m) => ({ default: m.AdminOrders })));` and the same for `AdminOrderDetail`, `AdminProducts`, `AdminDelivery`, `AdminLayout`, `AdminLogin`. Wrap the whole `<Routes>` in `<Suspense fallback={<div className="boot" role="status" aria-label="Loading"><Logomark /></div>}>` (the `.boot` style from `index.html` applies; add `.boot .brand-svg { width: 72px; }` to `base.css`). Shop, Checkout and Confirmation stay in the main bundle.
- [ ] `npm run build`. In the output, the main JS chunk must not contain Leaflet: `grep -l "leaflet" dist/assets/index-*.js` prints nothing, and separate chunks exist for the map and for the admin pages. Open the shop, the checkout (place a pin) and the admin: all work as before.
- [ ] Commit: `Loading seam, offline note, map and admin as separate chunks`

## Task 1.8: Review tools

**Files:** create `web/scripts/shots.mjs`, `web/scripts/perf.mjs`; add `"shots": "node scripts/shots.mjs"` and `"perf": "node scripts/perf.mjs"` to `web/package.json` scripts; add `web/.shots/` to the repo's `.gitignore`.

### `shots.mjs`

- [ ] Arguments: optional base URL (default `http://localhost:5173`); optional flags `--mock`, `--slow`.
- [ ] App mode. For each width 390 (height 844) and 1440 (height 900), and each mode `night` and `day`: a fresh Chromium context with `reducedMotion: "reduce"` (so the effect level is lite and nothing moves in the pictures) and `colorScheme: "dark"` for night, `"light"` for day. Capture: `shop` (`/#/`), `checkout` (`/#/checkout`, after clicking the first "Add to cart" on the shop in the same context), `confirmed` (`/#/order/QG-24817`), `admin-orders` (`/#/admin/orders`), `admin-order` (`/#/admin/orders/QG-24817`), `admin-products` (`/#/admin/products`), `admin-settings` (`/#/admin/settings`). Before the admin pages, open `/#/admin` and click "Sign in" (any password works; the session lives in `sessionStorage`, so stay in the same page).
- [ ] Before each capture: scroll to the bottom in steps of one viewport height (100ms pause each) and back to the top, so lazy images load; then wait until every `img` on the page has `complete === true`. Then `page.screenshot({ fullPage: true })` to `web/.shots/{name}-{width}-{mode}.png`. 28 files.
- [ ] `--slow`: the same pages opened with `?slow` before the `#` (for example `/?slow#/checkout`), captured 700ms after load **without** the scroll step, saved as `{name}-{width}-{mode}-slow.png`. These are the skeleton states. In this run also install, with `page.addInitScript`, a `layout-shift` `PerformanceObserver` summing into `window.__cls`; after each capture wait 3 seconds (the content arrives) and print `{name} {width} {mode}: shift {window.__cls}`. Fail if any is above 0.05.
- [ ] Per page, print `{name} {width} {mode}: overflow {document.documentElement.scrollWidth - document.documentElement.clientWidth}` and every console error or page error. Ignore console and request errors whose URL or text names a map host (`google`, `gstatic`, `openstreetmap`, `tile`): map tiles and a key restricted to the live site fail on localhost, and that is not our bug.
- [ ] **Mode at first paint.** In each context, before the first navigation, `page.addInitScript` a `DOMContentLoaded` listener that stores `document.documentElement.dataset.mode` and `getComputedStyle(document.documentElement).backgroundColor` on `window.__boot`. After load print `boot {mode}: {stored mode} {stored colour}`; fail unless the mode matches the context's and the colour is `rgb(20, 6, 10)` for night, `rgb(253, 244, 235)` for day.
- [ ] **Fold check** (shop, 390×844, both modes, before any scrolling): print the bottom edge of the last hero button and the top edge of the plinth cake (`#Cakes .cake__img`), in viewport pixels. Fail unless the button's bottom is at most 844 and the cake's top is at most 800. Until Stage 2 builds the hero, print `fold: no hero yet` and do not fail.
- [ ] **Touch targets** (every captured page, 390 wide, night): collect every visible `a[href], button, input:not([type=hidden]), select, textarea, [role=radio]` and print each one whose box is under 44px in either direction, with its text or label. Checkboxes and radios count by their `label`'s box when they sit inside one. Fail if any is printed. (This list will be long until each stage restyles its page: before Gate 2 run it with `--no-targets`; from Gate 2 on, the pages a finished stage owns must print none.)
- [ ] **Cake overlap check** (app mode only, night only). For each width 390, 768, 900, 1024, 1440: a context **without** reduced motion, open `/?fx=full#/`, wait 2.5s, then scroll from 0 to the bottom of the element `#Cakes` in 40 equal steps, waiting two animation frames after each. At every step collect the bounding boxes of every visible `.entrance .cake__img` (visible = `getClientRects().length > 0`, computed `visibility` is `visible`, and no ancestor has opacity 0) and of every visible `.entrance :is(h1, h2, p, dl, a, button, .dim, .placard, .price)` (same visibility test, plus its own computed opacity above 0). Count the pairs that intersect by more than 1px. Then, still at that width: scroll back to the top in the same 40 steps, counting again; then click each size option in turn (if there is a picker) and repeat the down-and-up scroll for each. Print `cake overlap {width}: {total count}`.
- [ ] Exit code 1 if any overflow is not 0, any overlap count is not 0, any boot, fold, touch-target or shift check failed, or any error was printed.
- [ ] `--mock`: the capture steps for `http://localhost:5198/index.html#shop`, `#checkout`, `#confirmed`, `#orders` (reload after each hash change), both widths, both modes, saved as `mock-{name}-{width}-{mode}.png`. 16 files. With `--mock --slow`: click the "Slow connection" button and capture 700ms later.

### `perf.mjs`

- [ ] Argument: base URL (default `http://localhost:4173`, the `npm run preview` server; the script is meant for the production build).
- [ ] One Chromium context, viewport 390×844, `deviceScaleFactor: 2` (so the `srcset` choice is the one a real phone makes), `colorScheme: "dark"`. Open a CDP session (`context.newCDPSession(page)`); send `Network.enable`, then `Network.emulateNetworkConditions` with `{ offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 }` (bytes per second: 1.6 Mbps and 750 kbps) and `Emulation.setCPUThrottlingRate` with `{ rate: 4 }`.
- [ ] Before navigating, `page.addInitScript` a `PerformanceObserver` for `layout-shift` entries (`buffered: true`) that adds each entry's `value` (when `hadRecentInput` is false) to `window.__cls`.
- [ ] Record per request from CDP events: `Network.responseReceived` (type, URL) and `Network.loadingFinished` (`encodedDataLength`). Navigate to `/#/` and note the start time. Measure: **headline** = milliseconds until `page.locator("h1").first()` is visible; **add** = milliseconds from the start until, after clicking the first button named "Add to cart" as soon as it is attached, the text "Added" is visible. Then wait for network idle (500ms with no requests) and take the **first-view** totals of `encodedDataLength`: all, Script, Stylesheet, Font, Image; and the list of hosts other than the base URL's (ignore `data:` and `blob:` URLs).
- [ ] Then scroll to the bottom in steps of half a viewport (150ms each), wait 500ms, and read `window.__cls`.
- [ ] Also read the sizes of the files in `web/dist/assets` and report the largest image.
- [ ] Print one line per measure with the budget from spec section 11 and `OK` or `OVER`. Exit code 1 if any is `OVER`.

- [ ] Run `npm run dev` in one terminal and `npm run shots -- --no-targets` in another. Expected now: 28 PNGs, every overflow 0, both boot lines correct, no errors. The cake overlap lines may fail to find `.entrance` until Stage 2: until then the script prints `cake overlap {width}: no room yet` and does not fail on it. `npm run perf` is first expected to pass at Gate 2; run it now only to see that it works.
- [ ] Commit: `Screenshot and speed scripts for reviews`

**Stop. Gate 1 (`review-gates.md`).**

## Decisions at the gate

Gate 1 (29 Nov 2026), on what the builders reported:

1. **`.field__hint` stays in `@layer legacy`** until Stage 3 restyles the card-message counter in `Checkout.tsx` (its only user). Task 1.2's "every rule whose selector starts with `.field`" means the `.field` class and selectors built on it, not other class names that share the letters. The task that rewrites the counter deletes the rule.
2. **`.orders .num { text-align: right; }` in `@layer legacy` is accepted.** It is what is left of the deleted old `.num` rule for the one old element that needed it (the admin table), the same move as the `.option-row input, .place-search input` rewrite. It goes with the admin table in Stage 4.
3. **The extra mock lines in `base.css` are accepted:** `.panel__title span`, `.row--total .num`, `.facts dt` (the mock's own rules for the components Task 1.2 names) and `.grid2` inside `@media (max-width: 560px)` (spec section 6: a component's phone lines come with it). `scroll-margin-top: 96px` on `.field, .field input, .field textarea, .field select` is the "move what is not about looks" rule.
4. **The old `.eyebrow` and `.pill` rules stay in `@layer legacy` for now.** Task 1.2's delete list does not name them, and old JSX still uses both. The task that rewrites each element using them deletes the old rule (Stage 2 shop, Stage 3 checkout, Stage 4 admin), as "Delete the old rules" says.
5. **Icon paths may be written in plain number form** (`4.5` for the mock's `4.500`): the same path.
6. **`npm run perf` printing `OVER` at Gate 1 is accepted** (the gate list allows it). It must print every line `OK` at Gate 2.
7. **`shots.mjs` choices accepted:** the cake overlap check uses a 900px viewport height for every width but 390 (844); the mock run sets night or day through the colour scheme (the mock follows it on a first visit, checked); `--mock` captures only the mock.
8. **Not accepted:** `top: calc(var(--proto-h, 0px) + …)` on `.offline`. The task says the app's CSS writes `0px` or drops the term, so it is `top: calc(var(--head-h) + 8px);`. No app CSS names `--proto-h`, with or without a fallback.
9. **Layout shift is judged on the production build when dev disagrees** (Gate 1 re-check). Under `npm run dev`, Vite adds the CSS by script, so the browser can paint once before any CSS: the body still has its default 8px margin. When the CSS arrives, that counts as a shift. In 5 of 6 dev runs this gave `confirmed 390: shift 0.1545`; the production build gave 0.0005 in 8 of 8, because there the stylesheet is a `<link>` in the head and nothing paints without it. If `npm run shots -- --slow` fails a `shift` line in dev, run `npm run build && npm run preview`, then `npm run shots -- http://localhost:4173 --slow`, and judge that page by the production result. A shift that also shows on the production build is a real failure.
