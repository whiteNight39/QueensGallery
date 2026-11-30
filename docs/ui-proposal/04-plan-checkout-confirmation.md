# Stage 3: Checkout and confirmation

Needs Gate 2 passed. Reference: mock tabs **Checkout** and **Order confirmed**; `mock/src/styles.css` blocks `/* pages (checkout, confirmation, admin) */` and `/* confirmation */`. CSS goes in `web/src/styles/checkout.css`.

**The rule for `Checkout.tsx`:** change only JSX, class names, the few strings listed here, and import lines (add the imports these tasks need: `Frame`, `CardNote`, `Price`, `Tick`, `LockIcon`, `PayBar`, `Skel`, `useReady`, `copy`; Task 1.7 already changed the map import). The file has two `return (` statements: the early one for an empty cart (its JSX may change) and the main one after `const hasErrors = …`. Everything else above the main `return (` (state, `validate`, `submit`, `pay`, `a11y`, `err`, the date helpers) stays byte for byte. Every `id`, `aria-*`, `autoComplete`, `inputMode`, `placeholder` and error string stays. **Every task ends with "Delete the old rules"** (Stage 1). In the delete lists `.name*` means `.name`, `.name__x` and `.name--x` only; the admin still uses `.error`, `.back` and `.modal` until Stage 4, so grep before deleting and leave what an unrestyled page uses.

Checkout is a form people fill in on a phone, often one-handed. It is calm: **no pattern, no lamp, no dust, nothing moving by itself.** Both modes come from the tokens; there is nothing mode-specific to write in this stage except checking it.

**Check every task in night and day, at 390 and 1440.**

---

## Task 3.1: Checkout frame, fields, summary and pay bar

**Files:** `web/src/pages/Checkout.tsx`, new `web/src/components/PayBar.tsx`, `checkout.css`.

- [ ] **Page head:** `<main className="wrap page page--pay">` → `.page__head` with `<Link to="/" className="link small">Continue shopping</Link>` (no arrow) and `<h1>Checkout</h1>`. Empty-cart state: `<main className="wrap page">`, same head, "Your cart is empty." and `.btn.btn--primary` "Back to the shop".
- [ ] **Panels:** keep `<fieldset className="panel">` and `<legend>`. The mock uses `<section>` and `.panel__title`; fieldsets need their own rules, so add:

```css
fieldset.panel { display: block; margin: 0 0 1.2rem; min-width: 0; }
fieldset.panel > legend { float: left; width: 100%; padding: 0; margin-bottom: 0.4rem; display: flex; align-items: center; gap: 0.8rem;
  font-family: var(--display); font-size: clamp(1.6rem, 1.3rem + 1.2vw, 2.2rem); line-height: 1; color: var(--head); }
fieldset.panel > legend + * { clear: both; }
fieldset.panel > legend span { width: 34px; height: 34px; border-radius: 50%; background: var(--accent); color: var(--on-accent);
  display: grid; place-items: center; font: 700 1rem var(--body); flex: none; }
```

  Legends read `<span>1</span>Your details`, `<span>2</span>Is this a gift?`, `<span>3</span>Delivery` (the legend stays "Delivery" as today, also for pickup).
- [ ] **Fields:** `.field`, `.grid2` and `.check` are already in `base.css`. Existing markup is `div.field > label + input + small.field-error`; that works with the mock's rules. The error look (M13) is already in `base.css` from Task 1.2 (`.field small.field-error` and `[aria-invalid="true"]`). Add here only: `.field, .field input, .field textarea { scroll-margin-top: 96px; }` so errors do not hide under the sticky header. Check it now: submit the empty form; every message must be in the error colour at weight 600, not grey.

- [ ] **Summary:** `<aside className="summary" aria-label="Order summary">`, h3 "Your order" (was "Order summary"), lines as `li` with a 48px round thumbnail (`<Frame product={l.product} option={l.option} shape="thumb" alt=""/>`, with `.summary li .frame { width: 48px; }` replacing the mock's `.summary li img` rule), text, amount; `.rule`; rows; error paragraphs unchanged in logic, class `field-error` (the form-level one also `formnote is-on`); the Pay button `.btn.btn--primary.btn--block` "Pay {naira(total)}" with `id="pay-main"`; `.trust` with `LockIcon`; `.methods`; help line. Sticky `top: calc(var(--head-h) + 16px)` from 900px up.
- [ ] **Loading (L5):** `const ready = useReady()` cannot be added above the main return without touching non-JSX code, so do it one level up: rename nothing, but wrap. Create in `Checkout.tsx`, **below** the existing component, `export function CheckoutGate() { const ready = useReady(); return ready ? <Checkout /> : <CheckoutSkeleton />; }` and point the `/checkout` route in `main.tsx` at `CheckoutGate`. `CheckoutSkeleton` is the page head (real), three `.panel`s each holding a `<Skel w="45%" h="2rem"/>` and two or three `<Skel h={52} r={14}/>` field blocks, and a `.summary` with "Your order" (real), two rows of `<Skel h={48}/>`, and a disabled "Pay" button. `aria-busy="true"` on its `<main>`.
- [ ] **Pay bar (new, phones only).** Give the `<form>` that has `onSubmit={submit}` the attribute `id="checkout-form"`. Render `<PayBar total={total} formId="checkout-form" watchId="pay-main" />` **after `</main>`, as its sibling** (wrap the two in a fragment): a fixed bar must not sit inside an element that animates, or it jumps while the page fades in.
  `PayBar.tsx`: markup is the mock's `.paybar` (`<small>Total</small>`, `<b><Price amount={total}/></b>`, `<button type="submit" form={formId} className="btn btn--primary">Pay</button>`). It has class `is-on` when **both** hold: the element `#{watchId}` is not on screen (an `IntersectionObserver` in an effect), and the on-screen keyboard is closed. Keyboard open = `window.visualViewport` exists and `visualViewport.height < window.innerHeight - 120`; listen to `visualViewport`'s `resize`. **Do not use focus to decide this**: on Android a field keeps focus after the keyboard is dismissed, and the bar would never come back. Port `.paybar` and its rules (it is `display: none` from 900px up) and `.page--pay`'s phone padding.
- [ ] Delete the old rules: `.page`, `.back*`, `legend*`, `.checkout*`, `.summary-lines*`, `.pay-trust`, `.pay-methods*`, `.pay-help`, `.error`.
- [ ] Verify at 390: the bar shows the total and "Pay" while the form is on screen and slides away when the real Pay button scrolls into view; pressing it with an empty form shows every error and scrolls to the first; in DevTools device mode it does not cover the field being typed in. `npm run build`. Commit: `Checkout frame, fields, summary and pay bar`

## Task 3.2: Gift, card preview, switches

**Files:** `Checkout.tsx`, `checkout.css`.

- [ ] **Switches (M11):** both `.toggle` blocks become `<div className="seg" data-on={f.isGift ? "1" : "0"}>` (and `data-on={isDelivery ? "0" : "1"}`), buttons unchanged apart from dropping the `is-on` class (the mock styles `aria-pressed="true"`). Button text unchanged from today. If today's text is too long to fit two across at 390px, let it wrap inside the 46px buttons (`white-space: normal; line-height: 1.15;`); do not shorten it.
- [ ] **Opening fields:** keep the conditional rendering (`{f.isGift && …}`, `{isDelivery ? … : …}`) so hidden inputs never exist. Wrap each conditional block in `<div className="open">` with a `key`, so the animation replays when the branch changes (`key="gift"` for the gift fields; `key={f.fulfilment}` for the delivery or pickup block):

```css
.open { display: grid; grid-template-rows: 1fr; animation: open 0.45s var(--ease); }
/* The padding and negative margin leave room for focus rings and the error shake inside the clipped box. */
.open > div { min-height: 0; overflow: hidden; padding: 6px; margin: -6px; }
@keyframes open { from { grid-template-rows: 0fr; opacity: 0; } }
```

  with one inner `<div>` holding the fields. Closing is instant; that is fine. (The mock's `.reveal` keeps closed fields in the page; do not copy that.)
- [ ] **Card message (M12):** the counter under the textarea becomes a plain `<small>` (drop its `field__hint` class, whose rule is deleted below). `.cardwrite` = the existing textarea field on the left, `<CardNote aria-hidden={true} message={f.cardMessage.trim() || "Your message appears here."} foot="How your card will read"/>` on the right (below it under 900px). Counter text becomes `{n} characters left`, or `1 character left` when n is 1 (n = `CARD_LIMIT - f.cardMessage.length`). Placeholder = `copy.cardPlaceholder`. `CardNote` already shrinks the text for long messages (`note--long`); check that 200 characters fit at 390 wide. The card is paper in both modes.
- [ ] Delete the old rules: `.toggle*`, `.field__hint`.
- [ ] `npm run build`. Commit: `Gift switch and live card preview`

## Task 3.3: Delivery, map, dates, payment step

**Files:** `Checkout.tsx`, `checkout.css`, and **colour values only** in `web/src/components/GoogleMap.tsx` and `OsmMap.tsx`.

- [ ] **Map box and its loading state (L6).** The map stays light in both modes: it is a paper map under the light. Write:

```css
.map, .map-load { height: 320px; border-radius: 18px; border: 1.5px solid var(--line-strong); }
.map { position: relative; z-index: 0; isolation: isolate; overflow: hidden; background: var(--surface-2); }
/* Shows through until the map's own tiles paint: covers the wait for Google's script as well as for our chunk. */
.map::before { content: "Loading the map"; position: absolute; inset: 0; z-index: -1; display: grid; place-items: center; color: var(--muted); font-weight: 600; }
.map-load { display: grid; place-content: center; justify-items: center; gap: 0.7rem; background: var(--surface-2); color: var(--muted); font-weight: 600; }
@media (max-width: 640px) { .map, .map-load { height: 280px; } }
```

  (the `position`, `z-index` and `isolation` keep the map's own layers under the sticky header and the drawer; do not drop them). Remove the temporary `.map-load` rule from `base.css`. Do **not** copy the mock rules that belong to its fake map drawing: `.map`'s `aspect-ratio`, `.map svg`, `.map__note`, `.map__load`, `.pin-drop`, `@keyframes pindrop`.
- [ ] **Pins:** `.map-pin` keeps its shape rules from `styles.css` (move them into `checkout.css`); colours, the same in both modes: customer pin `background: #532029`, shop pin `#386150`, border `2px solid #fffaf4`, label text `#fdf4eb`. Radius circle: in `GoogleMap.tsx` and `OsmMap.tsx` replace `#7a1f2b` with `#532029` (four places). Nothing else in those files changes.
- [ ] **Pin drop:** the pin is drawn rotated (`transform: rotate(-45deg)`), so the keyframes must keep that rotation: `.map-pin--you { animation: pin-drop 0.6s var(--spring); } @keyframes pin-drop { from { transform: translateY(-70px) rotate(-45deg) scale(0.6); opacity: 0; } }`. It applies to the inner `.map-pin` element only, never to the marker's positioned wrapper. If the pin visibly jumps or lags when dragged, remove the animation and say so in the commit.
- [ ] **Place search:** `.place-search input` like `.field input`; list `border-radius: 14px; border: 1px solid var(--line); background: var(--surface); box-shadow: var(--shadow);` rows 44px min height, active/hover `background: color-mix(in srgb, var(--text) 7%, transparent)`.
- [ ] **Status under the map:** in range → `<span className="chip-ok">` with `<Tick/>` and today's text; out of range → `<span className="chip-bad">` (`background: var(--err-bg); color: var(--err);` same shape as `.chip-ok`). Both chips replace `.map-status`; port `.chip-ok`, and write `.mapbar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; margin-top: 0.7rem; }` (class `map-bar` becomes `mapbar`; the mock's version has only the margin because it holds one chip, the app's also holds the location button). "Use my current location" → `.btn.btn--ghost.btn--sm`; while `locating` add class `is-busy` and put `<i className="spin"/>` before today's "Finding you…" text (L7). The out-of-range actions keep their text; buttons use `.btn--ghost.btn--sm`.
- [ ] **Pickup note:** `.pickup-note { background: var(--ok-bg); color: var(--ok); border-radius: 14px; padding: 0.9rem 1.1rem; }`; its label "Pickup from" is `<b>` on its own line, not an uppercase eyebrow.
- [ ] **Dates:** `.day-chips` → `.days`, each button `.day` with `<b>` day name and `<span>` date; `aria-checked` unchanged. The `<input type="date">` gets the `.field input` look and `max-width: 260px` (`color-scheme` on `:root` already makes its calendar match the mode).
- [ ] **Payment step (demo modal):** re-home the old `.modal` and `.modal__actions` layout rules (fixed, full-screen, centred, `z-index`, padding, scrolling; the buttons' row) into `checkout.css` unchanged except colours; `.modal` scrim `rgba(8, 2, 4, 0.6)`; `.modal__box { background: var(--surface); color: var(--text); border: 1px solid var(--line); border-radius: 22px; padding: 28px; width: min(440px, 100%); animation: pop 0.3s var(--ease); }` `@keyframes pop { from { transform: scale(0.96); opacity: 0; } }`. Content: "Demo payment" as `p.small.muted`; total as `<h2><Price amount={total}/></h2>`; text unchanged; buttons `.btn--ghost` "Cancel" and `.btn--primary`; while `processing` the primary has class `is-busy` and `<i className="spin"/>` before today's "Confirming…" (L7). Under 640px the buttons stack full width, primary first.
- [ ] Delete the old rules: `.map*` (after moving the pin shape rules `.map-pin`, `.map-pin span`, `.map-pin--shop`, `.map-pin-anchor`, `.map-picker`, `.map-help`, `.map-coords` into `checkout.css`), `.place-search*`, `.pickup-note*`, `.day-chips*`, `.date-field*`, `.out-of-range` (re-home its flex layout), `.chips`, `.chip*`, `.modal*` once re-homed as above (the admin editor uses `.modal__box--wide`: re-home it as `.modal__box--wide { width: min(760px, 100%); }`).
- [ ] Verify the whole flow at 390 and 1440, both modes, with Google Maps (if `.env.local` has a key) and without (rename `.env.local` temporarily): with the network throttled to Slow 4G the map box shows "Loading the map" and then the map, and the address field can be typed in meanwhile; place a pin, in range and out of range, pickup, gift on and off, surprise box, each date chip, "Other date", submit with every field empty (all errors show, page scrolls to the first), pay. `npm run build`. Commit: `Delivery, map and payment step in the new look`

## Task 3.4: Confirmation

**Files:** `web/src/pages/Confirmation.tsx`, `checkout.css`.

- [ ] Follow the mock's `#v-confirmed` markup. `<main>` → `<section className="room thanks">` with `.room__wall`, `<div className="lamp"><i className="lamp__glow"/></div>` (still; placed by the mock's `.thanks .lamp` rule) and `.room__vig`; then `.wrap.thanks__in`: script "Paid and confirmed" (`.script.hero__script`), `<h1>Thank you, {first name}.</h1>`, today's lead sentence (unchanged, including the email and phone). Seal: copy the mock's `.seal` SVG; give the `<path>` an id from `useId()` (call `useId()` at the very top of `Confirmation`, **before** the `if (!order)` early return: hooks cannot follow a return) and reference it in `textPath` (`href={"#" + id}`); `.seal .mark svg` becomes `.seal .brand-svg { width: 46%; margin: auto; }`; ring text from spec section 12; the seal is `aria-hidden`.
- [ ] `.receipt`: left `.ticket`: "Order number" + `order.ref`; lines as `<ul className="ticket__lines">` with the same rules as `.summary li` (copy them under the new selector; do not copy the mock's nested `.summary`), each with a thumbnail `<Frame product={products.find((p) => p.id === i.productId)} shape="thumb" alt=""/>` (an unknown product gives the brand placeholder); `.rule`; a "Delivery ({km} km)" or "Pickup" row with fee or "Free"; `.row--total` "Paid"; `.facts` exactly as today (delivery or pickup with the Maps link, without the ↗ character; the recipient row's label becomes "Gift for"); buttons in `.btnrow`: "Back to the shop" (`.btn--primary`) and the existing `WhatsAppUs` with class `btn btn--ghost` and text "WhatsApp us about this order". The card message moves out of `.facts`.
- [ ] Right `.side`: if `order.cardMessage`, `<CardNote message foot="The card in the box"/>`; then `.panel` "What happens next" as `<ol className="next">` with three `li`: (1) class `is-done`, `<i><Tick/></i>`, **Paid** / "We have your order."; (2) `<i>2</i>` **We bake and pack it fresh** / "We bake and pack your order fresh."; (3) `<i>3</i>` **Out for delivery** or **Ready to collect** / today's second sentence (the one that says who gets called). Today's third step (the WhatsApp line) is covered by the button and is dropped from the list.
- [ ] **M14:** the seal's stamp animation; the selector drops the mock's `.view.is-on` prefix: `.seal { animation: stamp 0.7s cubic-bezier(0.2, 1.6, 0.4, 1) 0.5s both; }`. Nothing else on this page animates in. The ring of words turns very slowly at full and is still at lite: port `:root[data-fx="lite"] .seal .ring { animation: none; }`.
- [ ] **Loading (L5):** `const ready = useReady();` at the top of `Confirmation` (before the early return, beside `useId`). While `!ready`: the thanks room with the script line (real), `<Skel w="70%" h="4rem"/>` for the h1 and `<Skel w="55%" h="1.2em"/>` for the lead, no seal; a `.ticket` holding "Order number" (real) with `<Skel w={130} h="1.9rem"/>`, one `<Skel h={48}/>` line, two `<Skel h="1.2em"/>` rows; no side column. Only after `ready` decide between the order and "Order not found".
- [ ] "Order not found": `.wrap.page` (with `padding-top` of the header height, since this page's header floats: `.page--under { padding-top: calc(var(--head-h) + 1.5rem); }`) with h1 and `.btn--primary`.
- [ ] Delete the old rules: `.confirm*`, `.next-steps*`, `.lead`.
- [ ] Verify with QG-24817 (delivery, gift, card), QG-24803 (pickup, no card: the side column holds only the steps panel) and QG-24779 (delivery, card, not a gift: no "Gift for" row), at 390 and 1440, both modes. `npm run build`. Commit: `Confirmation page`

## Task 3.5: Screens check

- [ ] `npm run shots` and `npm run shots -- --slow`; overflow 0 everywhere, no console errors. Look at every checkout and confirmation picture in both modes beside the mock's. Commit any fixes: `Checkout and confirmation fixes`

**Stop. Gate 3 (`review-gates.md`).**

## Decisions at the gate

Gate 3 (30 Nov 2026), after the reviewer's findings. Accepted deviations from the mock:

1. **`.summary`** is static, and sticky from 900px. `.summary .trust` shows on phones, as the mock does.
2. **`.open`** animates `grid-template-rows`, which is on README rule 12's exception list. It is instant under reduced motion.
3. **The card message field** is `div.field` + `label htmlFor`, with "(optional)" in an `<em>`.
4. **The pin colour** is four values on two lines. `pin-drop` stays on the inner pin (drag tested, no replay). The tiles cover the "Loading the map" text by intent.
5. **The confirmation** keeps the `.ticket__sum` wrapper. It says "Delivery" without km when there is no distance. Its loading state has no side column.
6. **The WhatsApp padding trick** is kept in `.summary__help`. The `.seal-hold` placeholder plus min-height (with `align-content: start`) stays. The Leaflet zoom buttons are 44px. Third-party map credits are exempt from the 44px rule, like Google's "Terms".
7. **"Secure checkout" in the header** shows from 761px only. Below that it would wrap beside the lamp and cart, and overflow at 320.

Carried to Stage 5, from the reviewer's notes:

- A busy button's width changes ("Use my current location" goes from 205px to 158px). The spec's L7 says it keeps its width.
- The out-of-range fee cell prints "—" (`Checkout.tsx:387`); decide at the final gate.
- At 390 the floating cart covers the first ticket price when the cart is not empty; after a real order it is hidden.
- While the map chunk loads, `.place-search-hold` looks like an empty input that does nothing when tapped. Consider the `.sk` shimmer if it reads as broken on a real phone.

**Gate 3 passed** on 9507c27 (re-check).
