# Stage 4: The owner's pages

Needs Gate 3 passed. Reference: mock tab **Your orders page** and `mock/src/styles.css` block `/* admin */`. CSS goes in `web/src/styles/admin.css`.

The owner uses these pages on her phone in the middle of a Christmas rush. They must be **calm, dense and obvious**: no pattern behind content, no lamp, no dust, no motion beyond button presses, the mode change and the page change, and no script font except a customer's card message. Only the mock's Orders screen was drawn; Products and Settings are built from the same parts by the rules below, with no new visual ideas.

Both modes work here through the tokens. She may well prefer day while working: the lamp button is in the admin bar.

No logic changes anywhere in `pages/admin/`. **Every task ends with "Delete the old rules"** (Stage 1). **Check every task in night and day, at 390 and 1440.**

---

## Task 4.1: Sign-in and admin bar

**Files:** `web/src/pages/admin/AdminLayout.tsx`, `admin.css`.

- [ ] **`AdminLogin`:** full-height `<main className="admin-login room">` with `.room__wall` and `.room__vig` inside (`.admin-login { min-height: 100dvh; display: grid; place-items: center; padding: 16px; }`). The form is a panel: `.panel.admin-login__box { width: min(400px, 100%); margin: 0; display: grid; gap: 1.1rem; box-shadow: var(--shadow); }`. Top: `<WordmarkStacked/>` centred (`.admin-login__box .brand-svg { width: 150px; margin-inline: auto; color: var(--head); }`), with "Shop admin" under it as `p.small.muted`, centred. Fields use `.field`. Button `.btn--primary.btn--block` "Sign in". Link "Back to the shop" as `.link.small`, centred, no arrow. A `<ModeButton/>` fixed at the top right (`position: absolute; top: 16px; right: 16px;`).
- [ ] **`AdminLayout`:** mock `.adminbar`: `<Logomark/>` (`.adminbar__logo .brand-svg { width: 30px; }` replaces the mock's `.adminbar__logo svg` rule) + "Shop admin"; nav links as pills (`NavLink` adds `active`; style `.adminbar nav a.active` like the mock's `.is-on`); the count badge `.count`; "View shop" loses its ↗ sign; right side: `<ModeButton/>`, then "Reset demo" and "Sign out" as text buttons in `rgba(253, 244, 235, 0.8)`, 44px tall. The bar stays sticky (`position: sticky; top: 0; z-index: 40;`). Under 640px the nav wraps to its own row (as today) and scrolls sideways if it must. Render `<OfflineNote/>` after the bar. Main area: replace `<div className="wrap admin__main"><Outlet /></div>` with `<main key={pathname} className="wrap page"><Outlet /></main>` where `pathname` comes from `useLocation()`; the key makes the page-change animation (Task 5.1) replay between admin pages.
- [ ] Delete the old rules: `.admin-login*`, `.admin`, `.admin__bar*`, `.admin__nav*`, `.admin__actions*`, `.admin__main`, `.brand*`, the old `.pill`.
- [ ] `npm run build`. Commit: `Admin sign-in and bar`

## Task 4.2: Orders list and order detail

**Files:** `web/src/pages/admin/AdminOrders.tsx`, `admin.css`.

- [ ] **List:** h1 "Orders" in `.page__head`; `.stats` of four `.stat` (label `span`, figure `b`; money figures use `<Price>`); `.tabs` of `.tab` (count in `<i>`; selected `is-on`); table in `.tablewrap` (class `orders` removed from the `<table>`; the mock styles bare `table`, `th`, `td`: scope them as `.tablewrap table`, `.tablewrap th`, `.tablewrap td`, `.tablewrap tbody tr`) with today's columns and row click; right-aligned cells use `className="r num"` (replace the old `className="num"` on the Total `th` and `td`); phone cards `ul.ocards > li > Link.ocard` with the mock's inner markup (`.ocard { text-decoration: none; color: inherit; }`). "No orders here." in a `.panel`.
- [ ] **Status pills:** change `statusClass` to return the mock's classes: Paid → `pill pill--paid`; Out for delivery → `pill pill--out`; Ready for pickup → `pill pill--ready`; Delivered and Collected → `pill pill--done`; Cancelled → `pill pill--off`. Pills are the same colours in both modes.
- [ ] **Detail:** `.link.small` "All orders" (no arrow); `.dhead` with `h1` (ref + pill; use h1, sized like the mock's `.dhead h2`) and the two actions in `.btnrow` (`.btn--ghost.btn--sm` "Cancel order", `.btn--primary.btn--sm` next step); `.detail` grid of three `.panel`s with `h2` styled as the mock's `.panel h4` (Items, Delivery or Pickup, People). Items rows as the mock. Delivery actions `.btn--ghost.btn--sm` (drop the ↗). Card message: `<CardNote className="note--flat" mark={false} message={o.cardMessage} foot="Card message"/>` where `.note--flat { width: 100%; aspect-ratio: auto; transform: none; gap: 0.8rem; margin-top: 0.4rem; }` and its message is 1.5rem (replaces the mock's `.detail .note` rules). The surprise notice: `.surprise { background: var(--lavender); color: #4a2459; border-radius: 10px; padding: 0.5rem 0.75rem; font-size: 0.9rem; font-weight: 600; }`. WhatsApp links use `.link`.
- [ ] **Loading (L5):** `const ready = useReady()` in `AdminOrders` and in `AdminOrderDetail`. List, while `!ready`: the h1 and the four stat labels are real, each figure is `<Skel w={70} h="1.8rem"/>`; the tabs are real without counts and disabled; in the table, three rows whose cells each hold one `<Skel h="0.9rem"/>` (widths 60 to 90%); on phones three `.ocard`s each with three `<Skel>` lines. Detail, while `!ready`: `<Skel w={220} h="2.4rem"/>` for the heading and three `.panel`s with four `<Skel h="1em"/>` lines each; decide "not found" only after ready.
- [ ] Delete the old rules: `.admin__head*`, `.stats`, `.stat*`, `.tabs`, `.tab*`, `.table-wrap`, `.orders*`, `.order-card*`, `.order-cards*`, `.detail*`, `.detail-actions`, `.surprise`, `.status*`, `.card-msg*`, `.sum-row*`, `.summary-lines*`.
- [ ] Verify at 390 and 1440, both modes, with all three sample orders and each status (use the buttons, then "Reset demo"). `npm run build`. Commit: `Admin orders in the new look`

## Task 4.3: Products and the product editor

**Files:** `web/src/pages/admin/AdminProducts.tsx`, `admin.css`.

- [ ] **List:** h1 "Products" + `.btn--primary` "New product" (drop the "+" if it reads oddly; keep the label otherwise). Intro line unchanged. Grid `.admin-products { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 12px; }` (1 column under 640px). Each product: `article.panel.admin-product { margin: 0; display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 1rem; align-items: start; }` with a 76px round thumb (`<Frame product={p} shape="thumb" alt=""/>`), name as `h3` at 1.35rem, pill Live (`pill--done`) or Hidden (`pill--off`) on the same line right-aligned, category and "no photo yet" as `.small.muted`, prices line, then actions: `.btn--ghost.btn--sm` "Edit" and `.link.small` Hide/Show.
- [ ] **Editor modal:** `.modal__box--wide` (760px) with the Stage 3 modal look; title in Raffin; `.editor { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 24px; }` (1 column under 640px). Photo side: a preview using `<Frame product={p} className="editor__art" sizes="220px">` at full column width in the product's real frame shape (round for a cake, arch for a hamper), so she sees how it will hang; under it, for category Cakes only, one line of help as `.small.muted`: "For the round frame, photograph the cake from directly above, in the middle of the picture." The upload button `.btn--ghost.btn--block` (keep the hidden file input technique); while the photo is being resized and saved the button has `is-busy` and a `<i className="spin"/>` only if the component already has a flag for it: do not add state; "Remove photo" `.link.small`; warning text in `var(--err)`. Fields `.field`; size rows `.option-row` (label input, `.money` input with its ₦ prefix, 44px × button); "+ Add a size" `.link.small`; the Live checkbox `.check`. Footer buttons `.btn--ghost` "Cancel", `.btn--primary` "Save".
- [ ] **Loading (L5):** while `!useReady()`: the h1 real, and three `article.panel.admin-product` each with a round `<Skel w={76} h={76} r="50%"/>` and three `<Skel>` lines.
- [ ] Delete the old rules: `.admin-products`, `.admin-product*`, `.editor*`, and re-home in `admin.css` with token colours the shape rules still needed: `.file-btn*`, `.option-row`, `.money*`, `.icon-btn*` (44px square).
- [ ] Verify: edit name, price, sizes, contents; hide and show; upload a photo and see it in the editor in its frame shape and on the shop (the cake travels and tilts with the uploaded photo, and does not turn); remove it. `npm run build`. Commit: `Admin products in the new look`

## Task 4.4: Settings

**Files:** `web/src/pages/admin/AdminDelivery.tsx`, `admin.css`.

- [ ] h1 "Settings"; "Save changes" `.btn--primary`; "Saved" notice in `var(--ok)` 600 with `<Tick/>`. Error `.panel` with `var(--err)` text.
- [ ] Layout `.delivery-grid` unchanged in structure (two columns from 900px). Each section is a `.panel` with `h2` at the `.panel h4` size. Help text `.small.muted`. Fields `.field`. Map: same `.map` look as checkout (light in both modes, with its loading state). Band rows keep their three-column grid; inputs get the `.field input` look; column headings are sentence case `.small.muted` (not uppercase). Units (`km`, `days`, ₦) stay inside the inputs as today. `.band-summary { background: var(--ok-bg); color: var(--ok); border-radius: 12px; padding: 0.7rem 0.9rem; }`. "Clear" buttons `.btn--ghost.btn--sm`.
- [ ] **Loading (L5):** while `!useReady()`: the h1 real, "Save changes" disabled, and two `.panel`s each with a `<Skel w="40%" h="1em"/>` and three `<Skel h={52} r={14}/>`.
- [ ] Delete the old rules: `.delivery-grid*`, `.saved`, `.bands*`, `.band-row*`, `.band-summary`, `.add-date*`, `.unit*` (re-home `.unit`, `.unit span`, `.unit input`, `.unit--days` in `admin.css`). After this task `styles.css` should hold almost nothing.
- [ ] `npm run shots` and `npm run shots -- --slow`; overflow 0, no console errors. `npm run build`. Commit: `Admin settings in the new look`

**Stop. Gate 4 (`review-gates.md`).**

## Decisions at the gate

Gate 4 (30 Nov 2026), after the reviewer's findings. Fixed:

1. **Admin bar hover** has no background (the `rgba(253, 244, 235, 0.08)` literal was in neither the mock nor the plan). The hover only turns the text ivory, and the transition is `color` alone.
2. **Products price line** has no "A · B · C" strings: "no photo yet" follows a comma, and each size and price is a nowrap `.admin-product__opt` span, separated by ", ", so a label such as "8″ round" never splits. No other `·` or `&middot;` is left in the admin files.
3. **Settings section titles** share the order-detail panel title rule (body font, 700, line-height 1.2). Computed styles match in both modes.
4. **Products skeleton cards** have a min-height of 175px below 641px and 238px from 641px up. Measured against the real cards: 175 vs 175 to 216 at 390, 238 vs 238 at 1440.

Accepted deviations from the mock:

- **Admin bar:** `.adminbar__btn` is a 44px pill with a colour-only hover. The bar text is in `span.adminbar__name`, hidden under 560px. The logo link has an aria-label and is 44×44. The nav has `aria-label="Admin"`. A yellow 2px focus ring shows on the dark bar. The login field margin is zeroed (the grid gap spaces the fields).
- **Orders:** `.tablewrap` uses `overflow-x: auto` (it never triggers from 900px up). `--stat-h` stays. The skeleton min-heights are tuned. `.detail .facts a` is a 44px target with a negative margin.
- **Products and Settings** have no mock screens and were built from the plan and shared parts. `.editor__fields .field` is a one-column grid so size rows fit at 390. The Settings band grid is `130px 150px 44px`. `.panel.settings-error` has `role="alert"`. The Settings skeleton follows the plan's shape. Browser number validation still blocking save is existing behaviour.
- **Legacy clean-up:** the deletions beyond the plan (`.block`, `.center`, `.back`, `.btn--light`, `.btn--outline-light`, the bridge `:root` variables, `.error`, `.link-btn`) are confirmed unused. `styles.css` holds only `@layer reset, legacy;`.
- **Perf:** "Add to cart responds" at about 5.2 s is machine noise; the base commit gave about 5.1 s on the same loaded machine. The admin code is in separate chunks.
- **Pin at 390:** a test artefact. The pin covers the map centre, so a centre click lands on the marker. Clicking off the marker works at every width.

Carried to Stage 5 / the final gate:

- **N1:** the order detail skeleton's first panel is 18px taller than the real one at 390 (shift 0.0001).
- **N2:** the Orders skeleton has `aria-busy` only on `.stats`. Consider a wrapper.
- **N3:** between 641 and about 860px the admin nav is cramped beside the bar buttons and "View shop" is cut off. Consider moving the wrap breakpoint to 899px.
- **N4:** the Settings date inputs differ in width (about 233px with "Clear", about 260px without).
- **N5:** "Order not found" is a bare `<p>`.
- **N6:** the `Checkout.tsx:292` chip uses "&middot;" (rule 15).
- Re-run the perf timing lines on an idle machine at the final gate ("Headline visible" read 2.75 to 3.93 s on this loaded machine, and the base commit read the same).
- At 390 the first product card is 216px against a 175px skeleton, because its three-size price line wraps (shift 0.021). Accepted: card height depends on the product's data.

**Gate 4 passed** on 1e28c7e (re-check).
