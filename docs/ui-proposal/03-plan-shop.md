# Stage 2: Shop and cart

Needs Gate 1 passed. Reference: mock tab **Shop**, `mock/src/body.html` between `<!-- SHOP -->` and `<!-- CHECKOUT -->`, the cart markup at the end of that file, and `mock/src/app.js`. CSS goes in `web/src/styles/shop.css` (tasks 2.1 to 2.8) and `cart.css` (2.9), copied from the matching comment-headed blocks of `mock/src/styles.css`.

How to port a block: copy the CSS rules unchanged; turn the mock's HTML into JSX with the same class names; replace hard-coded text and numbers with data from the store and `season.ts`; keep every existing handler and aria attribute from the current component. Take the component's phone rules from the two `@media` blocks at the end of the mock's stylesheet as well. Replace `var(--proto-h)` with `0px`. **Every task ends with "Delete the old rules"** as defined in Stage 1; each task names the main ones, but the grep in that section is what decides. In those lists `.name*` means `.name` and its own parts and variants (`.name__x`, `.name--x`), not every class that starts with the same letters: `.card*` does not include `.card-msg`, which the admin uses until Stage 4. Before deleting any rule, grep the class in the `.tsx` files that are not restyled yet.

Things in the mock that are **not** in the app: the `.proto` bar, `.view` wrappers, `data-scroll`, `data-add`, `data-inside`, `data-open-cart`, `data-count`, `data-head` attributes and the `.js` class (the mock's own wiring; use React state, refs and the store instead), and the `sk` classes the mock adds by script.

**Check every task in night and day, at 390 and 1440, and once with `?fx=lite`.**

---

## Task 2.1: Shell (demo banner, season bar, header, footer)

**Files:** `web/src/components/SiteHeader.tsx`, `web/src/main.tsx`, `web/src/styles/shop.css`. Mock blocks: `/* season bar and header */`, `/* footer */`.

- [ ] **`DemoBanner`:** same text and link as today, without the arrow character. Style (same in both modes): `.demo-banner { background: #0b0305; color: #e9d8cf; font-size: 0.82rem; text-align: center; padding: 0.45rem var(--gl); } .demo-banner a { color: var(--yellow); font-weight: 600; }`.
- [ ] **New `SeasonBar`** (export from `SiteHeader.tsx`, render in `ShopLayout` between `DemoBanner` and `SiteHeader`, on every shop-layout route): mock `.season`. First span, per spec section 10: when `ordersClosed(delivery.deadline)`, `Orders closed on <strong>{longDate(delivery.deadline)}</strong>`; else when `copy.barPrefix` is not null and `delivery.deadline` is set, `{copy.barPrefix} <strong>{longDate(delivery.deadline)}</strong>`; else no first span. Second span: "Delivery across Ile-Ife, or free pickup". The bar is not sticky.
- [ ] **`SiteHeader`:** mock `.head`. Let `route` be: `"checkout"` when the pathname is `/checkout`; `"order"` when it starts with `/order`; otherwise `"shop"` (the catch-all route also shows the shop).
  - Class: `head head--over` on `shop` and `order` (the header floats over the room below it); `head head--solid` on `checkout`.
  - **Stuck state.** Render an empty `<div ref={sentinel} aria-hidden="true" />` immediately before the `<header>`. In an effect (block body) watch it with an `IntersectionObserver`; when it is not intersecting, the header has class `is-stuck`. (The mock uses a scroll listener and a fixed number; the app has a demo banner of varying height above, so use the sentinel.)
  - Left: `<Link to="/" className="head__logo"><Wordmark title="Queens Gallery, home"/></Link>`; replace the mock's `.head__logo svg` height rules with `.head__logo .brand-svg { width: 136px; }` and `115px` under 760px (the wordmark is 6.78 times as wide as it is tall).
  - Right `.head__nav`. On `shop`: links "Cakes" (only if a visible product has category Cakes), "Hampers" (only if a visible product has another category) and "Find us". Render each as `<button type="button" className="head__link">` (an `<a href="#…">` would change the route under `HashRouter`), and write the mock's `.head__nav > a` rules for `.head__link` instead. They scroll with `document.getElementById(id)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" })` to `Cakes`, `Hampers`, `find`. On `checkout`: `<span className="trust"><LockIcon/>Secure checkout</span>` instead (hidden under 760px). On `order`: no links. Then, on every route: `<ModeButton/>` and the cart button (`.cart-btn`, `BagIcon`, "Cart", `.count`) with today's `onClick` and `aria-label`. Remove the temporary `ModeButton` from `ShopLayout`.
  - Under 420px the cart button shows the icon and count only: wrap the word in `<span className="cart-btn__word">` and add `@media (max-width: 420px) { .cart-btn__word { display: none; } .cart-btn { padding: 0 0.8rem; } }` so wordmark, lamp and cart always fit at 320px.
- [ ] **`SiteFooter`:** mock `.foot`. `WordmarkStacked` in ivory (`.foot__mark .brand-svg { width: min(72vw, 30rem); }` replaces the mock's `.foot__mark svg` rule), script line, base line and the stand-in credit (spec section 12; `SHOW_STAND_IN_CREDIT` from `photos.ts`). Contact and address move out of the footer into "Find us" (Task 2.8), which only exists on the shop page; so on `/checkout` and `/order/:ref` the footer adds one more line above the base line: `<ContactLines/>` (existing component). Under 640px keep `padding-bottom: 104px` on `.foot__in` for the floating cart.
- [ ] Delete the old rules: `.demo-banner*`, `.site-header*`, `.brand*` (keep `.brand--center` and `.brand--small` rules until Task 4.1 if `AdminLayout.tsx` still uses them), `.cart-btn*`, `.site-footer` (both places), `.contact-lines*`. Re-home in `shop.css`: `.contact-lines { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem 1.25rem; } .foot .contact-lines a, .foot .wa-link { color: var(--yellow); font-weight: 600; display: inline-block; padding-block: 0.65rem; }` and `.wa-link:not(.btn) { color: inherit; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; } .wa-link--pending:not(.btn) { text-decoration: underline dotted; cursor: help; }`. The `:not(.btn)` matters: `WhatsAppUs` always adds `wa-link`, and without it this rule would override the colour of every WhatsApp **button**. Also port the season bar's phone rule exactly as the mock has it, `.season__in span:last-child:not(:first-child) { display: none; }`, so a bar with a single line is never emptied.
- [ ] Verify at 320, 390 and 1440, both modes: header sticks and turns solid once it reaches the top; logo crisp; links scroll; cart opens; the lamp switches the mode. `npm run build`. Commit: `Header with lamp button, season bar and footer`

## Task 2.2: The entrance room, standing still

**Files:** new `web/src/components/Cake.tsx`, `web/src/components/Entrance.tsx`, `web/src/pages/Shop.tsx`, `shop.css`. Mock blocks: `/* rooms */`, `/* hero */`, `/* the cake */`, `/* the cake room */`.

This task builds the whole top of the shop as it looks at effect level **lite**: nothing runs. Task 2.3 adds the movement. Read spec section 6, "The entrance room", first.

- [ ] **`Cake.tsx`.**

```ts
interface CakeProps {
  product?: Product;          // undefined = an empty disc (loading)
  option?: ProductOption;     // the selected option; undefined = the product's highest-priced option
  sizes: string;              // <img sizes>
  eager?: boolean;            // true for the plinth cake of the entrance: loading="eager" and fetchPriority="high"
  alt?: string;               // default ""
  turnRef?: React.Ref<HTMLImageElement>; // the round photo, which the room turns
  live?: boolean;             // adds class "is-live": the room is driving this cake
}
export const Cake = forwardRef<HTMLDivElement, CakeProps>(…);
```

  Markup is the mock's `<div class="cake">` → `.cake__tilt` → `<i class="cake__shadow">`, `.cake__img`, `<i class="cake__sheen">`, `<i class="cake__rim">`. Inside `.cake__img`: the **round photo** `<img className="roundimg">` = `photoFor(product, top)` where `top` is the product's highest-priced option whose frame is not "loaf" (or its highest-priced option if all are loaves); and, only if the product has a loaf option whose photo `src` differs from the round photo's, the **loaf photo** `<img className="loafimg" loading="lazy">`. Render the loaf `<img>` only once the loaf option has been selected at least once (a `useState` flag set when `is-loaf` first becomes true), so a visitor who never picks Loaf never downloads it. Class `is-loaf` on `.cake` when the selected option's frame is "loaf" **and** a separate loaf photo exists; class `is-live` when the `live` prop is true. **All of the cake's classes are rendered by React from props and state. Nothing may add or remove a class on `.cake` with `classList`: React rewrites `className` on the next render and the class would be lost.**
  Use `usePhoto` on the round photo: `.cake__img` gets `is-in` when it has loaded, `is-off` when it failed or the product has no photo. With `is-off`, render `<div className="frame__blank pat"><Logomark/></div>` inside `.cake__img` instead of the images, and port the mock's `.cake__img.is-off { background: var(--maroon); }` (without it the ivory logomark is invisible on the day wall). With **no product at all** (loading), render nothing inside `.cake__img`: it is a plain dim disc.
  The round `<img>` needs two refs, `usePhoto`'s and `turnRef`. Give it one callback ref that sets `usePhoto`'s `ref.current` and then passes the node to `turnRef` (call it if it is a function, assign `.current` if it is an object). Both `<img>`s have `decoding="async"` and `draggable={false}`.
  In `shop.css`, after porting the mock's `/* the cake */` block, change its first rule so a still cake scales by a CSS variable: `.cake { position: relative; width: 100%; aspect-ratio: 1; perspective: 900px; transform: scale(var(--s, 1)); transition: transform 0.7s var(--spring); }`. (At `full` the room writes an inline transform on the cake, which overrides this.)
- [ ] **`Entrance.tsx`.** `Entrance({ featured, loading }: { featured?: Product; loading?: boolean })`. `Shop` passes the first visible product in category **Cakes** as `featured` (with or without a photo), and `loading={!ready}` (Task 2.10 wires `ready`; pass `false` for now, and already use the prop to disable "Add to cart" so it is not an unused parameter). Markup follows the mock from `<section class="room entrance" id="entrance">` to its closing tag:
  - Room layers in this order: `.room__wall`, `.lamp` (with `<i class="lamp__glow">` and `<i class="lamp__cone">`), `.room__vig`, `.room__grain`, `<canvas className="motes" aria-hidden="true">`. All five are empty and decorative.
  - **Hero block** `<div className="wrap duo hero">`: `.hero__text` with the script line `copy.scriptTitle`; `<h1><span>An edible</span><span>masterpiece.</span></h1>`; lead `copy.lead`; `.hero__cta` with "Shop cakes" (`.btn--primary`) and "Shop hampers" (`.btn--ghost`), each shown only if that group exists, with the same scroll call as the header links; `<dl className="facts-row">` per spec section 12, built from `delivery` (`feeRange` output with "–" replaced by " to "). Leave out the "Order by" fact when there is no `deadline`, and the "Delivery in Ife" fact when there are no bands. Keep the mock's `style={{ "--i": n }}` on the five children (cast to `React.CSSProperties`); Task 2.3 uses them. Then `.hero__art` (`aria-hidden`) → `<div className="slot">` → `<Cake product={featured} sizes="(min-width: 900px) 29rem, 1px" />`. This hero cake is a second, still copy; it never takes an option, so it always shows the round photo at full size.
  - **Cake room block** `<div className="wrap duo cakeroom" id="Cakes">`. Left column: eyebrow `copy.cakes.eyebrow`; `<h2>{copy.cakes.title(featured)}</h2>`; `.cakeroom__sub` = `copy.cakes.sub(featured)`; the size picker; the buy row; the line under it. Right column `.plinthcol`: `.plinth` (with `style={{ "--s": scale }}`) holding `<span className="dim">`, `.plinth__ring` → `.plinth__slot` → `<Cake product={featured} option={option} eager sizes="(min-width: 900px) 29rem, 60vw" alt={…name and option…} />`; then `.placard` (`<b>` name, `<i>` blurb, then `copy.placardLine` when it is not null).
  - **State:** `optionId`, starting at the **highest-priced** option (first one on a tie). `added` counter as today (1400ms). `scale = scaleOf(featured, option)`.
  - **Size picker**, only if the product has more than one option: `.opts` with `role="radiogroup" aria-label="Size"`, one `.opt` button per option (`role="radio"`, `aria-checked`), each with a to-scale outline `<i>`: for a loaf label `width 36px; height 20px; border-radius 7px`; for a label with inches a circle of `inches * 5` px (6″ = 30, 8″ = 40), clamped 22 to 44; otherwise a 30px circle. Then `<b>` label and `<span className="num">` `naira(price)`. More than three options: `style={{ gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))" }}`.
  - **Dimension line:** rendered when any option has inches. Text "{inches} inches across"; it keeps the last inch value while a non-inch option is selected and gets class `is-off`.
  - **Buy row:** `<span className="price num" aria-live="polite"><span key={option.id} className="price__v is-in"><Price amount={option.price}/></span></span>` (the `key` restarts the roll on change). Button `.btn.btn--primary` "Add to cart" → on click exactly today's `add` (`addToCart`, `flyToCart`, `setAdded`), showing `<>Added <Tick/></>` and class `is-added` while `added`. Under it: "You choose the delivery or pickup day at checkout."
  - **No featured product** (the owner hid every cake; not the same as loading): render only the hero block, with class `hero--plain` on it and no `.hero__art`, no cake room; add class `entrance--plain` to the section, and `.hero--plain { grid-template-columns: minmax(0, 1fr); min-height: 0; padding-bottom: clamp(3rem, 7vw, 5rem); }`. The lamp stays where the CSS below puts it; Task 2.3's hook does nothing in this case.
- [ ] **Lamp at rest.** With nothing running, the lamp must still sit on the cake. Add to `shop.css`: `.entrance .lamp { left: 72%; top: 24rem; }`, under 900px `.entrance .lamp { left: 50%; top: 34rem; }`, and `.entrance--plain .lamp { left: 78%; top: 14rem; }` (under 900px: `left: 80%; top: 6rem;`). Task 2.3 replaces these with measured positions when there is a cake; they remain the fallback.
- [ ] Other cakes: every further visible product in category Cakes is rendered after the steps ribbon (Task 2.4) as its own section, built in Task 2.5.
- [ ] Delete the old rules: every `.hero*` rule including `.hero::after`, `.hero h1`, `.hero .eyebrow` and the phone copies; `.shelf*`, `.grid`, `.card*` (all), `.price`; `.chips`, `.chip*` only if `Checkout.tsx` no longer uses `.chip` (it still does until Task 3.3: leave them); the old `.eyebrow` (the new one is in `base.css`).
- [ ] Verify, both modes: at 390×844 the headline and both buttons are fully visible without scrolling and the top of the cake shows below them; at 1440 the hero cake is right of the text and the plinth is right of the picker; Loaf, 6″, 8″ change the size (with a spring), the frame shape, the dimension line and the price; adding puts the right size in the cart; a product edited in the admin to have one size shows no picker; hiding the cake in the admin gives a text-only hero that still looks finished. `npm run build`. Commit: `Entrance room and cake, standing still`

## Task 2.3: The room comes alive (Opus)

**Files:** new `web/src/components/room.ts`; `Entrance.tsx`; `shop.css`. Reference: `mock/src/app.js`, the section headed "the room: the lamp, the travelling cake, the dust", plus `guard` and `motes`. Mock CSS: the `.intro …` rules in the `/* motion */` block, `.is-travel`, `.is-live`, the `@media (hover: hover)` headline rule.

This is a port of working code. Keep its numbers. Do not restructure the maths.

- [ ] **`room.ts`** exports one hook:

```ts
export interface RoomRefs {
  room: React.RefObject<HTMLElement>;        // the .entrance section
  lamp: React.RefObject<HTMLElement>;
  canvas: React.RefObject<HTMLCanvasElement>;
  h1: React.RefObject<HTMLElement>;
  heroSlot: React.RefObject<HTMLElement>;    // .hero__art .slot
  slot: React.RefObject<HTMLElement>;        // .plinth__slot
  cake: React.RefObject<HTMLElement>;        // the plinth cake (.cake)
  turn: React.RefObject<HTMLImageElement>;   // its round photo (null while it has none)
  dim: React.RefObject<HTMLElement>;         // the size label (null when no option has inches)
}
/** Current selection, read every frame without re-rendering. */
export interface RoomPick { scale: number; loaf: boolean; turns: boolean }
/**
 * Runs the room. `setupKey` changes whenever the room's contents change (pass `${featured?.id ?? "none"}:${loading}`),
 * so the hook measures and starts again. Returns what React must render as classes.
 */
export function useRoom(refs: RoomRefs, pick: React.MutableRefObject<RoomPick>, setupKey: string): { live: boolean; travel: boolean };
```

  `Entrance` creates the refs, attaches them, keeps `pick.current = { scale, loaf: frame is loaf, turns: photoFor(featured, option)?.topDown === true }` up to date in render, calls `const { live, travel } = useRoom(refs, pick, key)`, and **renders the classes itself**: `is-travel` on the `.entrance` section when `travel`; `live={live}` on the plinth `<Cake>`; and the size label's `is-off`. The hook never touches `className` or `classList` on an element React renders classes for. The mock hides the size label with a class (`is-wait`) while the cake is on its way, so the cake never crosses it. In the app the hook does the same with an inline style instead: `dim.style.opacity = "0"` while the eased progress is below 0.97, and `""` once the cake has landed. Do not port `.dim.is-wait`.
- [ ] Inside `useRoom`: `const fx = useFx();`, a `useState` for `{ live, travel }`, and one effect (block body) that depends on `[fx, setupKey]`. Its cleanup undoes everything: cancels the frame, disconnects observers, removes listeners, clears the timer, and resets every inline style it set (`transform`, `--tx`, `--ty` on the cake; `transform` on the photo; `transform`, `left`, `top` on the lamp; `opacity` on the size label; `--hx`, `--hy` on the headline). React's StrictMode runs the effect, its cleanup and the effect again in development: after that sequence the room must be in exactly the same state as after one run.
  - **Missing pieces.** Read every `refs.x.current` when it is used, never once at the top, and treat each as possibly `null`. If `slot` or `cake` is null (no cake, or still loading), the effect sets `{ live: false, travel: false }` and returns: the lamp keeps its CSS position. `turn` and `dim` may be null at any time: skip the lines that use them. `heroSlot` is null or not displayed below 900px.
  - `live = fx === "full"`. `travel = live && window.innerWidth >= 900 && heroSlot.current?.offsetParent != null`. Store both in the state (only call the setter when a value changes), so `Entrance` re-renders with the right classes. Because `is-live` arrives one render later than the first frame, the hook also sets `cake.style.transformOrigin = "0 0"` and `cake.style.transition = "none"` itself while live, and clears both on cleanup; the classes then only add `will-change`.
  - `measure()`, `frame(now)`, `motes(now)` and `guard(now)` as in the mock, with these changes: read `scale`, `loaf`, `turns` from `pick.current` each frame (the mock's `sizeScale` and `loaf`); turn the photo only when `turns && !loaf`, and when it should not turn set its transform to `""`; the dust colour is `getMode() === "day" ? "#a8842f" : "#fff6cf"`; `guard` calls `dropToLite()` from `fx.ts` and does nothing when `document.documentElement.dataset.fxLock` is set. Keep the mock's two guard details: `start()` resets the previous-frame time, and a gap longer than 250ms is not counted (otherwise leaving and returning to the room would look like one very slow frame and wrongly drop the visitor to lite).
  - The only layout reads allowed inside the frame loop are the two the mock has in `motes()` (`getBoundingClientRect()` of the canvas and of the room, needed because the canvas is sticky). Everything else is measured in `measure()`.
  - The frame loop runs only while the room is on screen (`IntersectionObserver` on the room) and the tab is visible (`visibilitychange`), as in the mock's `start()` and `stop()`.
  - `pointermove` on the room (passive) records the pointer in room coordinates, as in the mock.
  - Re-measure on `resize` (debounced 150ms; recompute `travel` and update the state), on `window` `load`, when `document.fonts.ready` resolves, and with a `ResizeObserver` on the room (its height changes when fonts settle or a list below opens).
  - **When not live** (lite): no loop, no listeners except resize and the `ResizeObserver`. The cake has no inline transform (the CSS `scale(var(--s))` applies). Place the lamp once per measure, with a transform, on the centre of the hero slot if it is displayed, else on the plinth slot, and set `lamp.style.left = lamp.style.top = "0"` (the transform is measured from the room's corner).
  - When live, likewise set `lamp.style.left = lamp.style.top = "0"` once.
- [ ] **CSS to port** into `shop.css`: `.cake.is-live`, `.is-travel .hero__art .cake`, the `@media (hover: hover) and (min-width: 900px)` headline rule and its `forced-colors` guard, `.motes`, `.lamp__cone`, `.room__grain` and their `data-fx` and `data-mode` rules.
- [ ] **The lights come on (M1).** Decide it **once, outside React**, so StrictMode's double effect cannot spoil it. At the top of `Entrance.tsx` (module level): `let introPending = (() => { try { if (sessionStorage.getItem("qg.intro")) return false; sessionStorage.setItem("qg.intro", "1"); } catch { /* private window: play it */ } return true; })();`. In `Entrance`: `const [intro, setIntro] = useState(() => introPending && !calm());`, render class `intro` on the `.entrance` section while it is true, and an effect (block body) that, when `intro` is true, starts a 2600ms timer which sets `introPending = false` and `setIntro(false)`; the cleanup clears the timer. Port the mock's intro rules with the class on the section instead of the page:

```css
.entrance.intro .lamp__glow, .entrance.intro .lamp__cone { animation: lights 1.5s steps(1, end) both; }
.entrance.intro .hero__text > * { animation: fromdark 0.9s var(--ease) both; animation-delay: calc(0.12s + var(--i, 0) * 0.07s); }
.entrance.intro .cake__img { animation: reveal 1.5s var(--ease) 0.2s both; }
:root[data-mode="day"] .entrance.intro .lamp__glow { animation: fromdark 1.2s ease both; }
@keyframes fromdark { from { opacity: 0; transform: translateY(18px); } }
@keyframes reveal { from { filter: brightness(0.12); } }
```

  The hero buttons are real and tappable from the first frame; the intro only fades them in over 0.9s.
- [ ] Verify with `?fx=full` at 1440, both modes: the lights flicker on once (reload: not again; new tab: again); the lamp follows the mouse and returns to the cake after about 2.6s; the cake tilts toward the lamp and its sheen moves; dust drifts and is bright only near the lamp; scrolling from the top carries the cake straight down the right column into the dashed ring while it turns; the size label appears as it lands; choosing a size while scrolled at the plinth scales the cake smoothly **and it stays centred in the ring** (if it jumps off-centre, a class or style the hook set was wiped by a re-render); choosing Loaf stops the turning; scrolling back up returns the cake to the hero, alone (never two cakes in the hero). At 390: no travel, the cake sits on its plinth, tilts and turns, lamp drifts. With `?fx=lite`: nothing moves, both desktop cakes are visible, lamp sits on the hero cake. Resize the window across 900px in both directions: no stuck transforms, no hidden cake.
- [ ] `npm run shots`: every `cake overlap` line prints 0.
- [ ] DevTools → Performance, CPU 4× slowdown, record 5 seconds of scrolling the top of the shop at `?fx=full`: no frame over 50ms caused by the room; the only layout reads inside the frame loop are the two in `motes()`. If there are others, move them to `measure()`. (No Performance panel to hand: search `room.ts` for `getBoundingClientRect`, `offset` and `client` and check where each is called from.)
- [ ] `npm run build`. Commit: `The room: lamp, travelling cake, dust, lights on`

## Task 2.4: Steps ribbon

**Files:** `Shop.tsx`, `shop.css`. Mock block: `/* steps */`.

- [ ] After `<Entrance/>`: the mock's `<section class="steps" aria-label="How ordering works"><ol class="wrap">…`. Strings from spec section 12. Each `<p>` is `<b>Choose</b>a cake or hamper` with the `<b>` on its own line (the mock's `.steps p b { display: block; }`).
- [ ] Delete the old rules: every `.steps*` rule (both places).
- [ ] `npm run build`. Commit: `Steps ribbon`

## Task 2.5: Other cakes

**Files:** `Entrance.tsx` (extract), `Shop.tsx`, `shop.css`.

Today there is one cake, so this section renders nothing. It exists so a second cake added in the admin has a home.

- [ ] Move the cake room block (picker state, plinth, buy row) out of `Entrance` into its own component in the same file, `CakeRoom({ product, id, eager, refs, onPick }: { product: Product; id?: string; eager?: boolean; refs?: Pick<RoomRefs, "slot" | "cake" | "turn" | "dim">; onPick?: (p: RoomPick) => void })`, which renders `<div className="wrap duo cakeroom" id={id}>…`. `Entrance` uses it with its refs, `live`, and `onPick={(p) => { pick.current = p; }}` (call `onPick` during render or in an effect that runs on every selection change, so the room always reads the current pick). Behaviour must not change: re-run the Task 2.3 checks.
- [ ] In `Shop`, after the steps ribbon, if there are further visible Cakes products: `<section className="room room--2 sec"><div className="room__wall"/><div className="room__vig"/>` followed by one `<CakeRoom product={p}/>` per product, each using `copy.cakes.eyebrow`, the product's name as `h2` and its blurb as the sub-line. No lamp, no travel: the cake scales by `--s`.
- [ ] Verify by adding a second Cakes product in the admin (one size, no photo): it appears with the brand placeholder on a plinth and can be bought. "Reset demo". `npm run build`. Commit: `Room for more cakes`

## Task 2.6: Hampers

**Files:** new `web/src/components/HamperCard.tsx`, `Shop.tsx`, `shop.css`. Mock blocks: `/* sections */`, `/* hampers */`.

Every visible product **not** in Cakes renders as a `HamperCard`. Section: `<section className="room room--2 sec" id="Hampers">` with `.room__wall` and `.room__vig`, then `.wrap` holding `.sec__head` (eyebrow, h2, line from `copy.hampers`) and `.hampers`.

- [ ] Card markup follows the mock's `<article class="hamper">`. `const ref = useSeen<HTMLElement>()` at the top of the component; the `<article ref={ref} className="hamper rise">`. Exhibit: `<div className="exhibit"><i className="piclight"/><Frame product={product} option={option} shape="arch" className="arch" sizes="(min-width: 900px) 24rem, 64vw"><i className="arch__beam"/></Frame>{tag}</div>` with the tag `<span className="tag">{n} items inside</span>` only if `contents` exists. Port `.arch`, `.arch > img`, `.arch__beam`, `.piclight`, `.tag` and the hover rule; the mock's beam selectors become `.hamper.is-seen .arch__beam { opacity: 1; animation: lights 1.3s steps(1, end) both; }`, `.hamper:not(.is-await):not(.is-seen) .arch__beam { opacity: 1; }` (lit by default if the script never runs) and `:root[data-fx="lite"] .arch__beam { animation: none; }` (at lite the light is simply on).
- [ ] The section head also rises. `useSeen` runs its effect once, when its component mounts, so its element must exist at that moment: never call it in `Shop` for something `Shop` renders only after loading. Make a small component, `SectionHead({ eyebrow, title, sub }: …)`, that calls `useSeen` itself and renders `.sec__head.rise`; use it for Hampers and the year-round section.
- [ ] Body: `h3` name; `p` blurb; if contents: `.hamper__inside` = first five joined by ", " + " and {n − 5} more." (if five or fewer: all of them joined by ", " and ending with a full stop, and no button); button `.link` "See all {n} items" / "Hide the list" with `aria-expanded` and `aria-controls`; the full list in `.inside` (M9). This replaces the `.peek` chips and `<details>`; it keeps the rule that the first five are visible without a tap.
- [ ] If a hamper has more than one option, show the size picker from Task 2.2 without the outline `<i>`, starting on the highest-priced option.
- [ ] `.buy` as Task 2.2, with `flyToCart`.
- [ ] Remove the old bulk note paragraph from this section (it moves to Task 2.7).
- [ ] Delete the old rules: `.peek*`, `.contents*`, `.bulk-note`, `.card__buy`.
- [ ] Verify with both hampers, list open and closed, 390 and 1440, both modes: rows alternate sides on desktop; each picture light flickers on once as its row arrives (at `lite` it is simply on). `npm run build`. Commit: `Hampers under picture lights`

## Task 2.7: Bulk band, gift section, year-round section

**Files:** `Shop.tsx`, `shop.css`. Mock blocks: `/* bulk band */`, `/* gift */`, `/* all year */`.

- [ ] **Bulk** (`.bulk.pat`): shown only when the Hampers group exists. The button is the existing `<WhatsAppUs text="Hello, I'd like to order hampers in bulk." className="btn btn--maroon">` with `<WhatsAppIcon/>` before the words; when no number is set, `WhatsAppUs` renders a `<span>`: keep that behaviour, it will look like a disabled button (add `.wa-link--pending.btn { opacity: 0.6; }`). Add `.btn.wa-link { text-decoration: none; }`.
- [ ] **Gift** (`<section className="sec giftroom pat">` → `.wrap.gift`): copy from spec section 12. Build it as its own component, `GiftSection`, for the same reason as `SectionHead`: inside it, `.gift__copy.rise` with one `useSeen` ref, and `.gift__art` with `<CardNote msgRef={msgRef} msgClassName="write" style={{ "--tilt": "-5deg" }} …>` where `msgRef = useSeen<HTMLParagraphElement>()`, both declared at the top of `GiftSection`. "Choose a gift" (`.btn--ghost`) scrolls to `Hampers` (or `Cakes` if there are no hampers). Hide the whole section when there are no visible products.
- [ ] **Year round** (`<section className="sec">`): only when `SHOW_YEAR_ROUND`. Head with the eyebrow. Three `<figure className="rise" style={{ "--i": n }}>` from `YEAR_ROUND`, each `<div className="tondo ph">` built with `usePhoto` (plain `<img loading="lazy" width="360" height="360">`, classes `is-in` / `is-off` as in `Frame`). Each figure needs its own `useSeen` ref: make a small `YearTile` component so the hook is not called in a loop. Button: `<WhatsAppUs text="Hello, I'd like to ask about your menu." className="btn btn--ghost">` with the icon and "Ask on WhatsApp".
- [ ] `npm run build`. Commit: `Bulk, gift and year-round sections`

## Task 2.8: Find us

**Files:** `Shop.tsx`, `shop.css`. Mock block: `/* find us */`.

- [ ] `<section className="sec find pat" id="find">`. Rows built from `delivery`: Pickup = `pickupAddress` + link "Open in Google Maps" (`mapsLink(delivery.shop)`); WhatsApp = `<WhatsAppUs>` showing `showPhone(whatsapp)`; Call = `tel:` link if `phone`; Instagram = link if set. A row with no value is not rendered. `maxKm` in the paragraph = the largest `upToKm`; if there are no bands the sentence is "Collect your order from our kitchen."
- [ ] Links here are ivory with underline, each at least 44px tall: add `.find__list a, .find .wa-link { display: flex; align-items: center; width: fit-content; min-height: 44px; color: inherit; font-weight: 700; }` (replacing the mock's `.find__list a` rule; `display: flex` keeps "Open in Google Maps" on its own line under the address, as in the mock).
- [ ] `npm run build`. Commit: `Find us section`

## Task 2.9: Cart (floating button, toast, drawer, flight)

**Files:** `web/src/components/SiteHeader.tsx` (`CartFab`, `AddedToast`), `CartDrawer.tsx`, `cartFx.ts`, `web/src/styles/cart.css`. Mock block: `/* cart */`.

- [ ] **`CartFab`:** class `fab` (+ `is-on` when shown), `BagIcon`, `.count`. Same show/hide logic and aria as today.
- [ ] **`AddedToast`:** class `toast` (+ `is-on`), text "Added **{lastAdded.text}**" inside a `<span>`, button "View cart". Same logic as today.
- [ ] **`CartDrawer`:** mock `.scrim`, `.drawer`, `.drawer__head.pat` (h3 "Your cart", round `.x` close button), empty state `.drawer__empty` (`Logomark`, "Your cart is empty.", "Keep browsing" as `.btn--ghost`), `.drawer__lines` of `.line` (round 64px thumbnail: `<Frame product={l.product} option={l.option} shape="thumb" alt=""/>` with `.line .frame { width: 64px; }` replacing the mock's `.line img` rule; name; option label if more than one option; `QtyStepper`; line total), `.drawer__foot` (Subtotal, today's delivery note, `.btn--primary.btn--block` "Checkout"). Each line gets `style={{ "--i": index }}`. `QtyStepper` keeps its props and aria; its buttons are 44×44. `.drawer__empty .brand-svg { width: 64px; color: var(--line-strong); }`.
  State classes: the mock uses `is-on` where the app used `is-open`; use the mock's. Add class `is-fresh` to the drawer for 700ms each time it opens (an effect with a timer, cleared on cleanup), so lines rise in on open but not when a quantity changes.
- [ ] **`cartFx.ts`:** signature becomes `flyToCart(from: HTMLElement, photo?: string)`. Port `fly()` and `bump()` from `mock/src/app.js`: a 54px round `<img class="fly">` (or, with no photo, a 54px maroon disc) animated with the mock's four keyframes over 780ms to the centre of `.fab`, then removed, then `.fab` and `.cart-btn .count` get `is-bump`. With `calm()` or no `Element.animate`: bump only. Callers pass `photoFor(product, option)?.src`.
- [ ] Delete the old rules: `.cart-fab*`, `.is-bumped`, `@keyframes cart-bump`, `.fly-x`, `.fly-dot`, `.add-btn` rule, `.toast*` (all, both places), `.scrim*`, `.drawer*`, `.line*`, `.qty*`, `.sum-row*` only if no other `.tsx` uses `sum-row` (the admin does until Stage 4: leave them), and the reduced-motion block that names `.cart-fab` and `.toast`. Remember the toast: the old `.toast` hid itself with `opacity: 0`; if the new toast never appears, an old rule is still there.
- [ ] Verify, both modes: add from cake and hamper at 390 and 1440; the photo lands on the floating cart; count is right; toast "View cart" opens the drawer; Escape, scrim and × close it; changing route closes it; quantity to 0 removes the line; the closed drawer's buttons cannot be reached with Tab. `npm run build`. Commit: `Cart in the new look`

## Task 2.10: Loading state and clean-up

**Files:** `Shop.tsx`, `Entrance.tsx`, `HamperCard.tsx`, delete `web/src/components/Art.tsx`. Reference: press "Slow connection" on the mock's Shop tab.

- [ ] In `Shop`: `const ready = useReady();`. While `!ready` (spec section 9, L5), wrap the page content in `aria-busy="true"` and render:
  - `<Entrance loading />` (no `featured`; this is the loading layout, not the "no cake" layout: keep both columns and the plinth): the hero text is real; each fact's `<dd>` is `<Skel w={90} h="1.1em"/>`; hero buttons are real (they scroll). The cake room block shows the real eyebrow; `<Skel w="80%" h="3.2rem"/>` for the heading; three `<Skel h={112} r={18}/>` in `.opts`; `<Skel w={170} h="2.8rem"/>` for the price; the "Add to cart" button `disabled`; an empty `<Cake sizes="…"/>` (no product: a dim disc) on the plinth; no placard, no dimension line.
  - The steps ribbon, real (its text is fixed).
  - The Hampers section head, real, and two `HamperSkeleton` rows (export from `HamperCard.tsx`): same `.hamper` grid; `.exhibit` with a `<Skel>` shaped like the arch (`style={{ aspectRatio: "4 / 5", borderRadius: "999px 999px 18px 18px" }}`, `h="auto"`); body of `<Skel w="55%" h="2rem"/>`, two `<Skel h="1em"/>` lines (90% and 70% wide, 0.6rem apart), `<Skel w={150} h="2.6rem"/>` and a disabled button in `.buy`.
  - Nothing else until ready (no bulk, gift, year-round; Find us needs settings, so it waits too). The footer is in the layout and stays.
- [ ] When `ready` becomes true the real content replaces the skeletons with no change in the position of anything above the fold: check by watching `/?slow#/` at 390 and 1440. If something jumps, the skeleton's size is wrong; fix the skeleton, not the content.
- [ ] `Shop.tsx` is now only: group products, `Entrance`, steps, other cakes, hampers, bulk, gift, year-round, find. Keep the empty state: when ready and there are no visible products show, in a `.sec.wrap`, "Nothing on the shelf right now. Check back soon." and hide bulk and gift.
- [ ] Replace remaining `ProductArt` uses elsewhere (`AdminProducts.tsx`) with `<Frame product={p} shape="thumb" alt="" className="admin-product__art"/>` (and `editor__art` in the editor) for now (Stage 4 styles them), then delete `Art.tsx`. Remove `art` handling only from components; leave the `art` field in `data.ts` types untouched.
- [ ] `npm run shots` and `npm run shots -- --slow`. All overflow lines 0, all cake overlap lines 0, no console errors.
- [ ] `npm run build && npm run preview`, then `npm run perf` in another terminal. Every line `OK`. If one is `OVER`, fix it here (usual causes: the map or admin code in the main chunk; the large cake photo chosen on a phone because `sizes` is wrong; a font fetched twice).
- [ ] Commit: `Shop loading state; shop assembled`

**Stop. Gate 2 (`review-gates.md`).**

## Decisions at the gate

Gate 2 (30 Nov 2026), after the reviewer's findings:

1. **`npm run perf` takes its byte sums from a first-view load with no click.** The spec measures the "first view (before scrolling)". On slow connections lazy loading starts images about 2500px below the screen, and the click on "Add to cart" scrolls the page about 900px, which pulled in `hamper-friends-720` and counted it against the budget. `perf.mjs` now loads the page once, waits for network idle without touching it, and sums images, total and the other byte lines from that run. A second load, with the click, is kept for the timing lines only (headline visible, add to cart responds, layout shift).
2. **`hamper-family-720.webp` re-encoded** from 94 KB to 53 KB at the same 720px width (a 0.4px blur and quality 45), checked side by side: still clean at 2x on a phone. Credits unchanged.
3. **Gate 2 passed** on d33e5ef (re-check). Carried forward, non-blocking:
   - **Stage 3:** the confirmation page's header (`head--over`) overlaps the old tick badge at 390 in day mode; the new confirmation room needs `padding-top: var(--head-h)`.
   - **Final gate (320 px):** the bulk band's "WhatsApp us for bulk orders" button makes the page 7px wide (the mock does the same, by 10px): let `.bulk .btn` wrap or cap it at `max-width: 100%`. The hero script line (`white-space: nowrap`, fix 6) ends about 5px from the edge at 320: look at it again.
   - **Optional:** the fly image uses `photo.src` (400w), an extra download on 2x phones; `currentSrc` of the rendered `<img>` would avoid it. The 390 hamper skeleton row is 545px against 687px real (below the fold).
