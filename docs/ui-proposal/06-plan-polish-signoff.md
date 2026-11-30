# Stage 5: Polish and sign-off

Needs Gate 4 passed.

---

## Task 5.1: Page change and motion audit (Opus)

**Files:** `web/src/styles/base.css`, any component whose motion is off.

- [ ] **M16, done simply.** `HashRouter` cannot use React Router's view transitions, and the View Transitions API is kept for the mode change only. Every shop-side page renders its own `<main>`, which remounts on a route change, and the admin's `<main>` is keyed by pathname (Task 4.1). Add to `base.css`: `.page-in { animation: page-in 0.4s ease; } @keyframes page-in { from { opacity: 0; } }`. It is a fade only, on purpose: a `transform` on a page wrapper would misplace fixed things inside it and the room's measurements. In `ShopLayout`, wrap `<Outlet />` in `<div key={pathname} className={onShop ? undefined : "page-in"}>` (`pathname` from `useLocation()`; `onShop` = the route is neither `/checkout` nor under `/order`). The shop page gets no class: the room has its own intro. In `AdminLayout`, add class `page-in` to the keyed `<main>`. Because the wrapper is keyed by route, a skeleton turning into content on the same route does not fade again.
- [ ] Walk the motion table (spec section 8) M1 to M18 in the running app beside the mock, at `?fx=full`, in both modes. For each: same trigger, same duration, same easing, same end state. Fix differences. List in the commit message any motion deliberately left different and why.
- [ ] Walk the effect-level table (spec section 8) at `?fx=lite`: every "Lite" cell is true. Then with the OS set to reduce motion (or DevTools → Rendering → emulate `prefers-reduced-motion`): `data-fx` is `lite`, nothing moves, nothing is missing, the gift card's message is fully visible, picture lights are on, the cake does not turn, adding to cart shows no flying photo; the count updates and the toast appears at once.
- [ ] **Frame-rate guard.** Open `/#/` (no `?fx`) with DevTools Performance → CPU 6× slowdown, reload, wait 5 seconds: `document.documentElement.dataset.fx` becomes `"lite"` by itself, the cake snaps to its still position without an error, and a reload in the same tab starts at lite. Close the tab; a new tab starts at full again.
- [ ] **Search the new CSS** (`web/src/styles/`) for `backdrop-filter`, `mix-blend-mode` and `will-change`: the first two must not appear; `will-change` only on `.lamp` and `.cake.is-live`.
- [ ] `npm run build`. Commit: `Page change animation and motion audit`

## Task 5.2: Slow phone, weak signal

**Files:** whatever the measurements point at.

- [ ] `npm run build && npm run preview`, then `npm run perf`. Every line must print `OK` against spec section 11. Paste the output into the commit message.
- [ ] If the heading font is not preloaded (Task 1.3 may have removed the `<link>`): preload it from `main.tsx` instead. `import raffin from "./assets/fonts/Raffin-Regular.woff2?url"`, then before rendering create a `<link>` with `rel = "preload"`, `as = "font"`, `type = "font/woff2"`, `crossOrigin = "anonymous"` (required, or the font downloads twice), `href = raffin`, and append it to `document.head`.
- [ ] Check `dist/assets`: no photo over 150 KB; no `.otf` file (nothing imports the `.otf`; it stays in the repo as the source); no Inter files; the main JS chunk (`dist/assets/index-*.js`) contains neither the word `leaflet` nor the admin's own text (grep for `Reset the demo?`; do not grep for `AdminOrders`, which legitimately appears as the lazy chunk's file name).
- [ ] If the layout-shift line is `OVER`: the usual cause is the text font arriving and re-wrapping a paragraph. Preload `aileron-latin-400-normal.woff2` the same way as Raffin, and measure again; if still over, find the element that moves with a `layout-shift` observer that logs `entry.sources`, and give it a fixed minimum height.
- [ ] In DevTools at 390×844 with "Slow 4G" and CPU 4×, reload the shop with the cache disabled and watch once, in each mode: the ground is the right colour from the first frame; the logomark splash shows, then the page; the headline and buttons are readable before the cake photo arrives; the cake's place is a dim disc under the lamp, then the photo fades in; nothing jumps.
- [ ] Block image requests (DevTools → Network → block `*.webp`) and reload: every photo box shows the brand placeholder, and a cake and a hamper can still be added to the cart and paid for.
- [ ] DevTools → Network → Offline (after the page has loaded): the offline note appears under the header; back online, it leaves. The cart keeps its contents through a reload once back online.
- [ ] Walk the loading table (spec section 9), L1 to L8, using `?slow` for L5. Each state appears as described, in both modes.
- [ ] Commit: `Speed and weak-signal fixes`

## Task 5.3: Ease of use and accessibility pass

- [ ] Go through spec section 2, items 1 to 12, one by one, in the running app at 390×844, in both modes. Fix anything that fails.
- [ ] **Contrast in both modes.** In DevTools, inspect one of each and read the contrast figure: body text on the page, on a panel, on the gift band and on "Find us"; muted text on the page and on a panel; the eyebrow; the script line; a price; the primary button's label; a ghost button's label and its border; an input's text, placeholder and border; the selected size chip and day chip; an error message; the "in range" chip; the season bar; each status pill. Text needs 4.5:1 (3:1 at 24px and up); borders of controls need 3:1. A failure is fixed in `tokens.css`, in that mode's block only, by the smallest change that passes; note each change in the commit.
- [ ] Keyboard only: Tab through shop → size picker → add → cart → checkout → pay, and the lamp button. Every control is reachable, the focus ring is visible on every ground in both modes, the drawer's controls are not reachable while it is closed, and the pay bar's button is not reachable while the bar is hidden.
- [ ] Measure every touch target in the list: lamp button, header cart and nav links, hero buttons, size chips, Add to cart, "See all" link, "Open in Google Maps" and the other Find us links, footer contact links, qty − and +, drawer ×, toast button, floating cart, switches, day chips, date input, checkbox rows (the whole label row is at least 44px tall), pay bar button, admin tabs, admin row actions. All ≥ 44×44.
- [ ] At 320px wide: no sideways scroll on any page; the header fits wordmark, lamp and cart.
- [ ] Zoom the browser to 200% at 1440 wide: nothing overlaps or is cut off, and the cake still does not cover any words.
- [ ] Screen reader spot check (or the accessibility tree in DevTools): the room's layers, both decorative cakes' wrappers and the dust canvas are hidden from it; the plinth cake has its alt text; the lamp button announces what it will do; skeleton regions are `aria-busy`.
- [ ] Images: every `<img>` has `alt` (empty for thumbnails beside their text), sits in a box with a fixed `aspect-ratio`, has `decoding="async"`, and `loading="lazy"` except the plinth cake.
- [ ] `npm run build`. Commit: `Ease of use and accessibility fixes`

## Task 5.4: Remove the old styles

**Files:** delete `web/src/styles.css`; `web/src/main.tsx`; the new CSS files.

- [ ] By now `styles.css` should be nearly empty (each task deleted its old rules). Delete the file and remove `import "./styles.css";` from `main.tsx`. Put `@layer reset;` as the first line of `base.css` (the order statement used to live in the deleted file). Run the app and `npm run shots`.
- [ ] Anything that now looks unstyled was still leaning on an old rule. For each, move that rule into the right new file (likely ones: `.wa-link--pending`, `.contact-lines`, `.icon-btn`, `.map-pin*`, `.place-search*`, `.money`, `.unit`, `.file-btn`, `.option-row`, `.band-row`), rewriting colours to tokens.
- [ ] Search for dead class names: for every class in `web/src/**/*.tsx`, there is a rule in `web/src/styles/`; for every rule, there is a use. Remove orphans on both sides.
- [ ] Search `web/src` and `web/index.html`, ignoring case (`grep -rniE`), for the old palette and fonts: `#7a1f2b|#5c1520|#c8963e|#2f4a3a|#fbf5ec|cranberry|--gold|--pine|--cream|Fraunces|legacy`. Zero matches. Also search the `.tsx` files for the characters `✓ → ← ↗` and the entities `&rarr;`, `&larr;`, `&#8599;`, `&#10003;`, `&check;`: zero matches.
- [ ] **Token check.** `grep -nE "#[0-9a-fA-F]{3,8}\b|rgba?\(" web/src/styles/*.css | grep -v tokens.css`: every remaining literal must be one the mock has on the same rule, or one a stage file wrote out (README rule 6). List the count in the commit.
- [ ] `npm run build`; `npm run shots`; compare every screenshot with the ones from Gate 4: no visual change. `npm run perf` still all `OK`. Commit: `Remove the old stylesheet`

## Task 5.5: Docs

**Files:** `CLAUDE.md`, `CHANGELOG.md`, `README.md` (repo root), `docs/design/README.md`.

- [ ] `CLAUDE.md`: in "The demo", replace the line about `components/Art.tsx` with: photos come from the owner's upload, else stand-ins in `web/src/assets/photos/` (`photos.ts`), else a brand placeholder. Replace the section "New look: proposal and build plan" with a section "Look and feel" that says it is built, points to `docs/ui-proposal/01-design-spec.md`, and names: the two modes (`mode.ts`, the boot script in `index.html`, key `qg.mode`); the two effect levels (`fx.ts`, `?fx=lite` and `?fx=full` for reviews); the loading seam (`loading.ts` `useReady`, `?slow`), which is where the API's loading flag goes; the three fonts and the ₦ rule ("QG Symbols"; `<Price>` for large prices; never a typed ✓); `season.ts` and how to switch the season off; `npm run shots` and `npm run perf`; that Raffin's licence is owed. Keep the "Earlier visual review" line that `docs/design/` is superseded. In "Not yet reflected", remove the points this project covers.
- [ ] `CHANGELOG.md`: one entry in the file's existing style.
- [ ] `docs/design/README.md`: add at the very top: "Superseded on 29 Nov 2026 by `docs/ui-proposal/`. Kept for history."
- [ ] Commit: `Docs for the brand UI`

## Task 5.6: Final screenshots

- [ ] `npm run dev`, start the mock server (README), `npm run shots`, `npm run shots -- --slow` and `npm run shots -- --mock`.
- [ ] Build the production bundle and serve it (`npm run build && npm run preview`), then run `npm run shots http://localhost:4173` to confirm the built site matches the dev one (fonts and images resolve under `base: "./"`), and `npm run perf` one last time.

**Stop. Final gate (`review-gates.md`). After it passes, open a pull request from `brand-ui` to `main`; do not merge it yourself.**

## Decisions at the gate

Final gate (30 Nov 2026), after the reviewer's findings.

Fixed: the out-of-range delivery fee cell in checkout said "—" (rule 15); it now says "Outside our area".

Accepted deviations from the mock:

- `.seg` borders use `--line-strong`, not `--line`: controls need 3:1 (Task 5.3). Now 4.90 at night, 3.64 by day.
- Day tokens changed for contrast in Task 5.3: `--muted #694e53`, `--line-strong` 58%, `--teal-room #34594a`. The token table in `01-design-spec.md` section 3 now shows them; the mock still has the old values.
- `.map-pin` keeps its `rgba(0, 0, 0, 0.35)` shadow, moved from the old rule as `04` says.
- Frame-rate guard: judged on the production build, where 6x CPU drops to lite within 5 s at 390 and 1440 (the dev server is too slow to collect frames, as Gate 1 decision 9).
- At 390 the floating cart covers the first ticket price on the confirmation page only while the cart has items; a real order empties the cart.
- The cart drawer does not move focus into itself or trap Tab. It is the same as on `main`, closed it is never reachable, and Escape closes it. Follow-up, if approved: focus the close button on open, return focus to the opener on close, wrap Tab inside the drawer.

Follow-ups, not part of this build:

- `room.ts:145` drops every frame over 250 ms, so on a device where every frame is that slow the guard never fills its sample and stays at full. Cap each frame at 250 ms instead of discarding it, or skip only the first frame after `start()`.
- `mode.ts:24`: the view transition's `.ready` promise is not handled; two lamp presses in one frame log "Transition was skipped". Add `.ready.catch(() => {})`.
- The fly-to-cart image uses the 400w photo; the rendered image's `currentSrc` would save a download on 2x phones.

**Final gate passed** on the commit that records this.
