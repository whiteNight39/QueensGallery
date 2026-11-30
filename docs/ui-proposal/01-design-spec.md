# Design spec

Read `README.md` first. Open `mock/index.html` beside this file: every statement here can be seen there.

## 1. The idea

The business is called Queens Gallery and its line is "An edible masterpiece". So the shop is **a gallery, and each thing she sells is a piece on show under its own light.**

- **A room, not a page.** The top of the shop is one dark room: her pattern is the wallpaper, a single lamp lights the cake, and dust drifts in the beam.
- **The cake is an object.** It is cut round, lit from above, casts a shadow, tilts toward the light and turns as you scroll. On larger screens it travels down the room and lands in the size picker, where it is drawn to scale.
- **Hampers hang in arches,** each under a brass picture light that switches on as you reach it.
- **Paper is paper.** The museum label beside the cake and the gift card are ivory paper in both modes, like real things in the room.
- **Yellow is light.** Her Radiant Yellow is the lamp, the glow, and at night the one button to press.

There are **two lights**. Night: maroon-black walls, ivory words, yellow light. Day: the same gallery in daylight, ivory walls, maroon words, a warm patch of sun where the lamp was. Same layout, same components, same motion.

Christmas is **the current exhibition**, not the design: the script title, the season bar and the Christmas copy are a layer (section 10) that comes off in January.

## 2. Ease of use (overrides everything below)

1. **A first-time visitor on a phone sees what is sold, the price and how to buy without learning anything.** On a 390×844 screen the headline and both hero buttons are fully visible without scrolling, and the top of the cake shows at the bottom of the screen. Checked at Gate 2.
2. **Words first.** Text, prices and buttons never wait for a photo, a font, an animation or a script effect. If every photo failed to load, a shopper could still order.
3. **Nothing needed is hidden.** Prices, sizes, the first five hamper items and "Add to cart" are visible at rest. Hover only ever adds polish. Content that fades in on scroll is visible anyway if the script that reveals it does not run.
4. **Every tap answers at once.** State changes (selected size, cart count, switch position, mode) happen on the tap; the animation follows. The lights-on intro lasts about a second, plays once per session, and never blocks a tap.
5. **The cake never covers words** (README rule 1).
6. **Touch targets are at least 44×44px.** Main buttons are 52px high. Text inputs are 16px text and 52px high (iOS zooms on anything smaller).
7. **Text contrast is at least 4.5:1 in both modes** (3:1 for text 24px and up, and for input borders). The token pairs in section 3 are checked; do not introduce new pairs.
8. **The cart is always one tap away:** in the sticky header, and as the floating button once it has items. On phones the checkout total and Pay stay at the bottom of the screen.
9. **Forms keep every existing help text and error message**, shown under the field, all at once.
10. **Usable on a slow phone with poor internet.** Sections 8 (effect levels), 9 (loading states) and 11 (speed budget) are requirements, not polish.
11. **Works without motion.** With reduced motion on, everything simply appears and works.
12. **Plain words.** Buttons say what happens. The gallery idea shows in the look and in three small eyebrow lines only.

## 3. Colour and the two modes

Her six brand colours are constants. Everything a component paints with comes from a **mode token**. The tokens are the two blocks at the top of `mock/src/styles.css`: `:root { … }` (night, the default) and `:root[data-mode="day"] { … }`. Stage 1 copies both, value for value.

Brand constants: `--maroon #532029`, `--maroon-deep #3a1119`, `--night #14060a`, `--ivory #fdf4eb`, `--paper #fffaf4`, `--ink #2b1217`, `--teal #386150`, `--lavender #cba6d9`, `--yellow #fffd98`, `--mint #caf7e2`. (Her deck lists "Mint Glow" with the maroon hex by mistake; `#caf7e2` is from her pattern file.)

| Token | Job | Night | Day |
| --- | --- | --- | --- |
| `--bg`, `--bg-2` | Page, alternate band | `#14060a`, `#1b080d` | `#fdf4eb`, `#f6e9dc` |
| `--surface`, `--surface-2` | Panels; inputs and insets | `#260c13`, `#33141c` | `#fffaf4`, `#ffffff` |
| `--text`, `--muted` | Body text, secondary text | `#fdf4eb`, `#cdb9b2` | `#2b1217`, `#694e53` |
| `--head` | Headings | ivory | maroon |
| `--script-c` | Script line, eyebrows, numerals, the dimension line | yellow | teal |
| `--price` | Large prices | yellow | maroon |
| `--accent`, `--on-accent` | The primary button and every "selected" fill | yellow, `#3a1119` | maroon, ivory |
| `--line`, `--line-strong` | Hairlines; borders of things you tap or type in | ivory 14% / 50% | maroon 15% / 58% |
| `--room`, `--room-2` | Room wall gradients | maroon to night | ivory |
| `--light`, `--light-far`, `--cone` | The lamp | warm peach glow, beam | yellow sun patch, no beam |
| `--pat` | Pattern tint | ivory 4.5% | maroon 4% |
| `--ok`, `--ok-bg`, `--err`, `--err-bg` | In range, errors | mint / coral on tints | deep teal / red on tints |
| `--focus` | Focus ring | yellow | teal |
| `--sk`, `--sk-hi` | Skeleton and photo placeholder | ivory 7% / 15% | maroon 7% / 14% |
| `--bar`, `--bar-text` | Season bar | near-black, yellow | maroon, ivory |
| `--teal-room`, `--gift-room` | "Find us" band, gift band | `#15322a`, `#10261f` | `#34594a` (darker than `--teal`), mint |

Rules:

- **Never yellow text on a light ground. Never yellow as the button colour in day mode.** That is why the primary button is `--accent`, not `--yellow`.
- **Same in both modes** (literals in the mock, on purpose): the placard and card note (paper and ink), the bulk band (lavender, deep maroon text), the yellow tag on hampers, status pills, the seal, the brass picture light, the cart drawer's maroon head, the map.
- Some bands re-point tokens for their own ground (`.find`, `.giftroom` in day, `.bulk`, `.foot`, `.drawer__head`). Copy those re-pointing lines exactly; they are what keeps text readable there.
- The `<meta name="theme-color">` follows the mode: `#14060a` night, `#fdf4eb` day.

How the mode is chosen: section 8 of this file covers effects; the mode logic is Task 1.3. First visit: the device setting. After a tap on the lamp button: the saved choice.

## 4. Type

| Role | Face | Use |
| --- | --- | --- |
| Display | **Raffin** 400 (`web/src/assets/fonts/Raffin-Regular.woff2`) | h1 to h3, prices, step numerals, order numbers, admin figures, placard title |
| Text | **Aileron** 400 / 600 / 700 (`@fontsource/aileron`) | Everything read or tapped |
| Script | **Lavishly Yours** 400 (`@fontsource/lavishly-yours`) | Only: the hero script line, "Paid and confirmed", "An edible masterpiece." in the footer, and card messages |
| Symbols | **QG Symbols** 400 / 600 / 700 (`web/src/assets/fonts/qg-symbols-*.woff2`, under 1 KB each) | Only ₦ ″ − × |

Sizes come from the mock. The hero headline is `min(7rem, 7.7vw)` from 900px up and `min(14.4vw, 6.6rem)` below; those numbers are what keeps "masterpiece." on one line inside its column, so do not round them. Headings: `line-height: 1` (hero `0.9`), `letter-spacing: -0.012em`, weight 400.

### Naira and inch marks

Raffin and Aileron contain neither `₦` (U+20A6) nor `″` (U+2033). Without a plan the browser picks a random system font for them, different on every phone.

- "QG Symbols" is four glyphs cut from Inter (made with the proposal). It comes **first** in both font stacks, limited by `unicode-range`, so those four characters always come from it and match each other.
- Large Raffin prices use the `<Price>` component, which wraps the sign: `<span class="naira">₦</span>28,000`. `.naira` is weight 600 at `0.6em`, raised `0.36em`: a small raised sign beside serif figures.
- In body text (`₦1,000 to ₦3,500`, `8″ round`) nothing special is needed.
- Never put `″` in a Raffin heading. Headings say "8 inch" if they must.
- The tick is in none of the fonts: it is always the `<Tick/>` icon, never a typed character.

## 5. The pattern

One tile (`web/src/assets/brand/pattern-tile.svg`, 57 × 76.2px), cut from her file, always painted through a CSS mask so its colour is the `--pat` token. Two carriers, both in the mock: `.room__wall::after` (rooms) and `.pat::before` (bands). The tile is never scaled, never louder than the mock, never behind a form, and never used in the admin except the sign-in page.

## 6. Layout and components

### The entrance room (the top of the shop)

One `<section class="room entrance">` holds **two blocks that share one wall, one lamp and one dust canvas**: the hero, then the cake room (`id="Cakes"`).

- **900px and wider.** Both blocks are a two-column grid (`.duo`: text 1.15fr, art 0.85fr). Hero: text left, cake right. Cake room: heading, size picker and buy row left; plinth and placard right. The cake travels **straight down the right column** from the hero slot to the plinth slot. Nothing with text sits in the right column between the two slots, and nothing sits between the two blocks. That is how rule 1 holds.
- **Below 900px.** One column. The hero has no cake. The cake room comes straight after the hero buttons and **starts with the plinth**, so the cake is the first thing under the hero and peeks above the fold; then heading, size picker, price and "Add to cart". The cake does not travel; the placard and the sub-line are hidden.
- The steps ribbon comes **after** the entrance room, never inside it.

### Components

Each maps to classes in `mock/src/styles.css`. Port the CSS as is.

| Component | Mock classes | Notes |
| --- | --- | --- |
| Button | `.btn`, `--primary`, `--ghost`, `--maroon`, `--sm`, `--block`, `.is-added`, `.is-busy` | Pill, 52px. `--primary` is the one main action per area. `--maroon` only on the lavender band and the toast. |
| Lamp button | `.mode` | 44px circle, moon and sun icons that swap with a turn. In the shop header, the checkout header and the admin bar. |
| Room | `.room`, `.room__wall`, `.room__vig`, `.room__grain`, `.lamp`, `.lamp__glow`, `.lamp__cone`, `.motes` | Grain, cone and dust exist only at night and/or `full` (see the mock's selectors). |
| Cake | `.cake`, `.cake__tilt`, `.cake__shadow`, `.cake__img`, `.cake__sheen`, `.cake__rim`, `.is-loaf`, `.is-live` | Circle; rounded square (`20%`) for a loaf. |
| Plinth | `.plinth`, `.plinth__ring`, `.plinth__slot`, `.dim` | The dashed ring is the largest size, as a reference. The line above shows the selected width. |
| Placard | `.placard` | Paper label: name, what it is made of, "Baked to order, {season}". 900px and wider only. |
| Size picker | `.opts`, `.opt` | Radio buttons with a to-scale outline, name, price. |
| Price | `.price`, `.price__v`, `.naira` | Rolls in when the size changes. |
| Exhibit (hamper) | `.hamper`, `.exhibit`, `.piclight`, `.arch`, `.arch__beam`, `.tag`, `.inside` | Rows alternate sides from 900px up; stacked below. |
| Card note | `.note`, `.note__msg`, `.note__foot` | Paper card, script message, logomark. Gift section, checkout preview, confirmation, admin order. |
| Tondo | `.tondo` | Round photo with a soft glow, year-round section. |
| Panel | `.panel`, `.panel__title` | Radius 22px, 1px line. Form groups and admin blocks. |
| Field | `.field`, `.grid2`, `.check`, `.err` look | 52px inputs on `--surface-2`. |
| Segmented switch | `.seg` | Two options, the accent thumb slides. Replaces today's `.toggle`. |
| Day chip | `.day` | Replaces today's `.chip` in the date picker. |
| Summary, ticket | `.summary`, `.ticket`, `.row`, `.row--total`, `.facts` | |
| Pay bar | `.paybar` | Phones only (below 900px), checkout only. |
| Status pill | `.pill`, `--paid`, `--out`, `--ready`, `--done`, `--off` | Paid yellow, Out for delivery lavender, Ready for pickup teal, Delivered and Collected mint, Cancelled grey. "Live" uses `--done`, "Hidden" uses `--off`. |
| Seal | `.seal` | Yellow disc, ring text, logomark. Confirmation only. |
| Cart | `.fab`, `.toast`, `.scrim`, `.drawer`, `.line`, `.qty` | Same behaviour as today, new look. |
| Photo box | `.ph` (+ `.is-in`, `.is-off`) | Placeholder, fade-in, failure state. Section 9. |
| Skeleton | `.sk` look | Section 9. |
| Offline note | `.offline` | Lavender pill under the header. |

The mock keeps most phone rules in two blocks at the end of its stylesheet (`@media (max-width: 899px)` and `(max-width: 560px)`). When you port a component, take its lines from those blocks too, into the same file, inside the same media query.

## 7. Photos

- **Shape by rule** (`frameFor`, Stage 1): an option whose label contains "loaf" is a rounded square; other Cakes are round; Hampers are arches (4:5). List thumbnails are small circles.
- **The round cake is a CSS crop** (`border-radius: 50%`, `object-fit: cover`). The stand-in happens to be a cut-out with a clear background; an uploaded photo is simply cropped to the circle. So the cake must fill the frame from above.
- A product's own uploaded photo (`product.image`) always wins. Stand-ins from `web/src/assets/photos/` are used only when there is none. With neither, show the brand placeholder: maroon, pattern, ivory logomark at 40% width.
- Stand-ins come in two widths and are served with `srcset` and `sizes` so a phone downloads the small one (Stage 1 has the table).
- The SVG drawings in `components/Art.tsx` are deleted in Stage 2.

Photo guide to send the owner (plain words, for the user to pass on): shoot each cake from **directly above**, cake in the centre and nearly touching the edges of the picture, on a plain surface, in daylight near a window, phone held level, no flash. Shoot each hamper straight on, whole hamper in frame with a little space above the bow, plain wall behind, phone upright. One photo per size of cake.

## 8. Effect levels and motion

### Two levels

`<html data-fx="full">` or `<html data-fx="lite">`, set before first paint and owned by `web/src/fx.ts` (Task 1.3).

**Lite is chosen when any of these is true:** the device asks for reduced motion; data saver is on (`navigator.connection.saveData`); `navigator.deviceMemory` is 2 or less; `navigator.hardwareConcurrency` is 2 or less; or the room's frame-rate check fails (average frame longer than 30ms over 50 frames, measured once, starting 1.8s after the room starts running). A switch to lite during a visit is silent and lasts for the session.

| Thing | Full | Lite |
| --- | --- | --- |
| Lamp | Follows the pointer for 2.6s after it moves, otherwise drifts over the cake | Still, centred on the cake |
| Light cone, grain (night) | On | Off |
| Dust | Canvas, at most 70 specks | Off |
| Cake tilt and moving sheen | On | Flat, sheen centred |
| Cake turns with scroll | On (stand-in top-down photos only) | Off |
| Cake travels (900px and wider) | On | Off: a still cake in the hero and a still cake on the plinth |
| Headline catches the light (pointer devices, 900px and wider) | On | Plain `--head` colour |
| Lights-on intro | Once per session | Off |
| Photo flies to the cart | On | Off: the count bumps |
| Mode change | The new look spreads from the lamp button (View Transitions API, where the browser has it) | Instant |
| Shimmer on placeholders and skeletons | On | Still |
| Hamper picture lights | Flicker on once as each row arrives | Simply on |
| The seal's ring of words | Turns very slowly | Still |
| Everything else (size change, drawer, switches, opening lists, press states, the seal's stamp) | On | On, unless reduced motion is set |

Colours, layout, type and content are **identical** at both levels.

### Motion table

Easings: `--ease: cubic-bezier(0.22, 1, 0.36, 1)`; `--spring: cubic-bezier(0.3, 1.45, 0.5, 1)`. All values are in the mock.

| # | Moment | What moves | Timing | Where in mock |
| --- | --- | --- | --- | --- |
| M1 | First shop view of a session (full) | The lamp flickers on; hero lines fade up 18px, 70ms apart; the cake brightens from near-black | lamp 1.5s stepped; lines 0.9s; cake 1.5s | `.intro …`, `@keyframes lights`, `fromdark`, `reveal` |
| M2 | Pointer moves in the room (full) | Lamp glides to the pointer, then back to the cake; cake tilts up to 8° toward it; sheen and shadow shift; headline gradient follows | lerp 0.07 per frame | `app.js` `frame()` |
| M3 | Dust (full) | Specks rise slowly and glow only near the lamp | per frame | `motes()` |
| M4 | Scrolling the shop (full) | The cake turns `scrollY × 0.08` degrees; from 900px it travels from the hero slot to the plinth slot with a cubic ease in and out | per frame, transform only | `frame()` |
| M5 | Size change | Cake scales to size with a spring; the dimension line follows; a loaf swaps photo and squares off; the new price rolls up; the chosen chip fills | 0.7s spring (lerp 0.16 at full); 0.45s | `.opt` handler, `.dim`, `.price__v` |
| M6 | A section scrolls into view | Section heads, hamper rows and tondos fade up 20px once; each hamper's picture light flickers on | 0.7 to 0.8s; 1.3s stepped | `.rise`, `.arch__beam` |
| M7 | Add to cart | Button turns teal and reads "Added" with a tick for 1.4s (today's timing); a 54px round photo arcs to the floating cart (full); cart and count bump; toast springs up | 780ms flight | `fly()`, `.is-bump`, `.toast` |
| M8 | Cart drawer | Slides in; lines rise in, 60ms apart, on open only | 0.45s | `.drawer`, `.is-fresh` |
| M9 | Hamper contents, checkout fields | Height opens with `grid-template-rows` | 0.5s / 0.45s | `.inside`, `.reveal` |
| M10 | Gift card on the shop | The script message is revealed left to right, once | 2.4s | `.write` |
| M11 | Checkout switches | The thumb slides with a spring | 0.4s | `.seg` |
| M12 | Card preview | Shows the message in script as the buyer types | instant | `syncMsg` |
| M13 | Field error | The field shakes once, its border and ground turn to the error colours | 0.4s | `@keyframes shake` |
| M14 | Confirmation | The yellow seal stamps in from 2.2× | 0.7s after 0.5s | `.seal`, `@keyframes stamp` |
| M15 | Mode change (full) | New look spreads in a circle from the lamp button | 0.75s | `.vt-mode`, `@keyframes spread` |
| M16 | Route change | The new page fades in (Task 5.1; the mock's tab transition is not copied). The shop page itself does not: the room has its own intro. | 0.4s | Task 5.1 |
| M17 | Press | Every button scales to 0.96 while pressed | 0.2s | `.btn:active` |
| M18 | Hover (pointer devices) | Hamper photo zooms to 1.05; primary button grows a soft halo; header links tint | as in mock | `:hover` rules |

Rules: only M1 to M4 and M6 are not caused by a tap, and M1 to M4 exist only at `full`. Do not add entrance animations beyond M1, M6 and M14. Under `prefers-reduced-motion: reduce` the global rule at the end of the mock's stylesheet switches off everything CSS-driven, and `fx` is `lite`, which switches off everything script-driven.

## 9. Loading states

Nothing on the site is ever blank, jumping or frozen while it waits. Press "Slow connection" in the mock on each tab to see every state below.

| # | What is waiting | What the visitor sees |
| --- | --- | --- |
| L1 | The app itself (before React starts) | The page ground in the right mode straight away (inline style in `index.html`), with the logomark in the centre, pulsing softly. No white flash. |
| L2 | A font | Text shows at once in the fallback font and swaps (`font-display: swap`). Heading boxes use fixed line heights, so nothing moves when Raffin arrives. |
| L3 | A photo | Its box is already the right size and shape, on `--surface-2`, with a slow shimmer (still at `lite`). The photo fades in over 0.6s. The cake on the plinth shows a dim disc under the lamp until its photo arrives. |
| L4 | A photo that fails | The brand placeholder (maroon, pattern, logomark). Never the browser's broken-image icon, never an empty hole. |
| L5 | The catalogue, settings or orders (`useReady()` is false) | Skeletons: the real layout with grey blocks where the unknown text and numbers will be. Same sizes as the real thing, so nothing jumps. Fixed text (headings, help text, button labels) is shown for real. Buttons that need the data are disabled. |
| L6 | The map | The map box at full size on `--surface-2`, a small spinner and "Loading the map". The address field under it works meanwhile. |
| L7 | An action in progress (confirming payment, finding location, saving, uploading a photo) | The button shows a spinner beside its text, cannot be pressed again, and keeps its width. Today's waiting words stay ("Confirming…", "Finding you…"). |
| L8 | No connection | A lavender pill, under the header on wide screens and above the cart button on phones: "You are offline. Your cart is saved on this phone, and you can pay when you are back online." It leaves when the connection returns. |

`useReady()` (Task 1.7) is the one seam. Today the store is synchronous, so it is true at once; adding `?slow` to the address (before the `#`) holds it false for 2.5 seconds so the states can be built and reviewed. When the API is connected, that hook returns the real loading flag and every skeleton is already in place.

Skeleton rules: no spinner for content, only for actions and the map; a skeleton never shows for less than it takes to notice (no flash: if data is ready on first render, render the data); skeleton blocks are `aria-hidden`, and the region carries `aria-busy="true"`.

## 10. The season layer

`web/src/season.ts` (Stage 1) holds everything seasonal in one object. Turning the season off (`SEASON_ON = false`) must leave a complete brand site.

| Seasonal thing | Christmas value | Off-season fallback |
| --- | --- | --- |
| Season bar, first line | "Now showing: Christmas 2026. Orders close **{deadline}**" | No first line; the bar shows only "Delivery across Ile-Ife, or free pickup" |
| Hero script line | "Christmas with Queensgallery" | "Queensgallery, Ile-Ife" |
| Hero h1 | "An edible" / "masterpiece." (two lines) | same |
| Hero lead | "Rich fruity Christmas cakes and generous hampers, baked to order in Ile-Ife and delivered to your door or theirs." | "Cakes, hampers, breakfasts and small chops, baked to order in Ile-Ife and delivered to your door or theirs." |
| Cake room eyebrow, heading, sub-line | "The Christmas cake" / "One recipe, three sizes." / "Dark, moist and generously fruited. The cake is drawn to scale: pick a size and watch it change." | "Cakes" / the product's name / the product's `blurb` |
| Placard last line | "Christmas 2026" | no last line |
| Hampers eyebrow, heading, sub-line | "The Christmas hampers" / "Hampers, packed for giving" / "A Christmas pantry with our fruit cake at its heart, wrapped and finished with a bow." | "Hampers" / "Hampers, packed for giving" / "Wrapped and finished with a bow." |
| Card placeholder | "Merry Christmas! With love from…" | "With love from…" |

If orders are closed (`ordersClosed(delivery.deadline)`), the season bar's first line reads "Orders closed on **{deadline}**" in both seasons.

The heading "One recipe, three sizes." is true for today's catalogue. `season.ts` builds it from the featured product: with a number of options other than three it reads "One recipe, {n} sizes." (n as a word up to ten), and with one option it is the product's name.

## 11. Speed budget

Measured by `npm run perf` (Task 1.8) on the production build, shop page, 390×844, with the network held to 1.6 Mbps down / 750 kbps up / 150ms latency and the CPU slowed 4×. Gate 2 and the final gate check these.

| Measure | Budget |
| --- | --- |
| JavaScript downloaded before the shop is usable (gzip) | 115 KB or less. Admin and map code must not be in it. |
| CSS (gzip) | 22 KB or less |
| Fonts on the first view | 125 KB or less; none from another host |
| Images on the first view (before scrolling) | 120 KB or less: the small cake photo, plus whatever the browser's lazy loading fetches just below the screen |
| Total transferred on the first view | 400 KB or less |
| Largest photo in the build | 150 KB or less |
| Headline visible | within 3.0s |
| "Add to cart" responds to a tap | within 5.0s |
| Layout shift (CLS) over load and one full scroll | 0.05 or less |
| Requests to other hosts on the shop page | none (maps load only on checkout) |

How the design meets it: text and buttons are HTML and CSS; photos are right-sized and lazy below the first screen; fonts are local, subset and swapped; the room's effects are transforms on a handful of layers plus one small canvas, and switch off by themselves (section 8).

## 12. Copy deck

Use these strings exactly. Strings not listed here stay as they are in the code today. Seasonal strings are in section 10.

- Hero buttons: "Shop cakes", "Shop hampers".
- Hero facts: "Order by" {deadline}; "Delivery in Ife" {fee range, as "₦1,000 to ₦3,500"}; "Pickup" "Free". If orders are closed the first fact reads "Orders closed" {deadline}.
- Lamp button label (for screen readers and as a tooltip): "Switch to the day look" / "Switch to the night look".
- Cake room: under the button, "You choose the delivery or pickup day at checkout." Dimension line: "{n} inches across".
- Placard: product name; the product's `blurb`; then the season's last line, if it has one. (The mock's placard wording is a stand-in.)
- Steps: "**Choose** a cake or hamper" / "**Pay securely** by card, transfer or OPay" / "**We bake and deliver** on the day you pick".
- Hamper: first five contents joined with commas, then " and {n} more." Button: "See all {n} items" / "Hide the list". Tag: "{n} items inside".
- Bulk band: "Ordering five or more for your office, church or department?" Button: "WhatsApp us for bulk orders".
- Gift section: eyebrow "Gifts"; "Sending it to someone? We write the card." Body: "Tell us who it is for and what to say. We deliver it to their door. If it is a surprise, we call you to arrange it, not them." Button: "Choose a gift" (scrolls to hampers). Card: "Merry Christmas, Mummy. With love from all of us in Lagos." Foot: "Your message, on a card in the box".
- Year round: eyebrow "The permanent collection"; "In the kitchen all year" / "Breakfasts, small chops, cakes and desserts. These are not in the online shop yet, so order them on WhatsApp." Tiles: "Breakfasts" "Fresh in the morning"; "Small chops" "For parties and meetings"; "Cakes and desserts" "Made to order". Button: "Ask on WhatsApp".
- Find us: "Find us in Ile-Ife" / "Collect your order from our kitchen, or have it delivered within {maxKm} km. We bake to order, so tell us your day at checkout." Rows: Pickup, WhatsApp, Call (if set), Instagram.
- Footer: script "An edible masterpiece."; base line "Queens Gallery, Ile-Ife. Baked to order." and, while `SHOW_STAND_IN_CREDIT` is true (`photos.ts`), "Photos are stand-ins from Unsplash until yours are in."
- Cart: "Your cart"; empty: "Your cart is empty." / "Keep browsing"; foot note unchanged from today.
- Checkout: page title "Checkout"; header "Secure checkout"; panels "Your details", "Is this a gift?", "Delivery"; summary title "Your order"; preview foot "How your card will read"; empty preview "Your message appears here."; counter "{n} characters left" ("1 character left"); pay bar label "Total"; map loading "Loading the map".
- Confirmation: script "Paid and confirmed"; h1 "Thank you, {first name}."; lead unchanged from today; ticket label "Order number"; recipient row label "Gift for"; card foot "The card in the box"; "What happens next" steps keep today's wording, with titles "Paid", "We bake and pack it fresh", then "Out for delivery" or "Ready to collect".
- Seal ring text: "PAID · QUEENS GALLERY · ILE-IFE · PAID · BAKED TO ORDER ·" (a stamp is the one place capitals and dots are right).
- Offline note: "You are offline. Your cart is saved on this phone, and you can pay when you are back online."
- The three eyebrow lines "The Christmas cake", "The Christmas hampers", "The permanent collection" and the season bar's "Now showing" are the only gallery wording in the interface.

## 13. Do not

- Add `backdrop-filter`, `mix-blend-mode`, parallax backgrounds, cursor trails, sound, video, a carousel, or an animation library.
- Let any effect run at `lite`, or let anything that matters depend on an effect.
- Put text over the cake, or the cake over text.
- Use the script face outside its four places, or Raffin for body text, or bold Raffin.
- Use yellow as a text or button colour in day mode.
- Add a colour that is not a token, or a third mode.
- Use a spinner where a skeleton belongs, or leave an image without a box of fixed shape.
- Show real brand logos in any drawing or placeholder.
