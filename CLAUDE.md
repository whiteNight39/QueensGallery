# CLAUDE.md

Online shop for **Queensgallery**, a friend's home bakery and cooking business. The first use is a **Christmas 2026 sale**: customers order and pay on the site. Later the owner wants the whole business on it.

## Layout

| Folder | What |
| --- | --- |
| `web/` | Frontend: Vite + React 18 + TypeScript, `react-router-dom` with `HashRouter` (GitHub Pages has no SPA rewrites). It has **two modes, chosen at build time**: without `VITE_API_URL` it is the UI-only demo (state in `localStorage`, `src/store.tsx`; data in `src/data.ts`; what GitHub Pages runs); with `VITE_API_URL` (and `VITE_API_STAGE`, default `prod`) it is the real shop, reading and writing through the API (`src/apiStore.tsx`, client in `src/api/`). How it works, how to run both, the API gaps and the test checklist: `docs/api-connect.md`. |
| `api/` | Kotlin / Spring Boot API from the Qucoon backend template (JDBI + raw SQL, Postgres, tables `qg_*`). Products, settings with delivery bands, guest checkout and orders, with server-side pricing. Paystack payments, owner sign-in, Brevo order emails, Cloudinary photo upload and the Docker setup for the brother's VPS (`api/docs/DEPLOYMENT.md`) are built. Not done yet: deploying it. The website's connection to it is written (branch `api-connect`, `docs/api-connect.md`) but not yet run end to end. Its own `api/CLAUDE.md` has the details; `api/docs/fe/README.md` lists every route. |
| `.github/workflows/deploy-web.yml` | Builds `web/` and publishes it to GitHub Pages on every push to `main` that touches `web/`. |

Run the demo: `cd web && npm install && npm run dev`. Build: `npm run build` (type-checks, then `dist/`). For the real shop, put `VITE_API_URL` and `VITE_API_STAGE` in `web/.env.local` (keys in `web/.env.example`).

## The demo

- **Shop** (`/`): the cake with a size picker, hampers with "What's inside", cart drawer. "Add to cart" does not open the drawer (requested 29 Nov 2026): the button shows "Added ✓", a dot flies to the floating cart (`components/cartFx.ts`), and a toast offers "View cart". The floating cart (`CartFab`, bottom right, with a count) appears once the cart has items, alongside the header cart; it hides on checkout and while the drawer is open.
- **Checkout** (`/checkout`): buyer details (phone checked by `phone.ts`: Nigerian 080…/+234…, or any number with a country code for buyers abroad; stored as +234…), gift toggle (recipient's Nigerian phone, "it's a surprise: call me" option, no "use my location"), card message (200 chars), delivery or pickup, a map pin (search, tap, drag, or current location), one required "address or nearest landmark" field, date as quick day buttons plus "Other date" (calendar), optional note. Errors show under each field, all at once (`noValidate`); the form and pin survive a reload (sessionStorage `qg.v6.checkout`, cleared on payment). An out-of-range pin offers "Pick up instead" or WhatsApp. "Secured by Paystack", payment methods and a failed-debit note sit under Pay. "Pay" opens a fake payment step; the real one is Paystack.
- **Delivery pricing** (`geo.ts`, admin **Settings** page): fee = the distance band containing the straight-line distance from the shop to the customer's pin; beyond the last band = outside the delivery area (pickup only). She edits the shop pin, pickup address, bands, notice needed (`noticeDays`) and an optional last day to order. Customers pick any delivery or pickup date on a calendar from today + `noticeDays` (Lagos time, `format.ts` `todayLagos`); there is no list of dates (she asked for pickup any day, 29 Nov 2026). Past the deadline, checkout refuses orders and the shop banner says orders closed. The rider gets a Google Maps link to the pin on the order. Maps (`components/MapPicker.tsx`): **Google Maps** when `VITE_GOOGLE_MAPS_API_KEY` is set (`GoogleMap.tsx`: vector map with Map ID `VITE_GOOGLE_MAP_ID`, AdvancedMarkers, our own place search over Places Autocomplete (New) with session tokens, biased to 20 km around the shop, Nigeria only). Without a key, or if Google refuses it or its files fail to load, it falls back to Leaflet + OpenStreetMap (`OsmMap.tsx`, no search). Locally the key and Map ID are in `web/.env.local` (gitignored); CI reads them from GitHub Actions variables or secrets of the same names. The key is a browser key restricted to the site's URLs and to Maps JavaScript API + Places API (New), so it being visible in the built JS is expected. Fees still use straight-line distance; Google road distance could come later through the API.
- **Confirmation** (`/order/:ref`).
- **Admin** (`/admin`, any password): orders (stats, status filter, table on desktop, cards on phones), order detail (delivery: Paid → Out for delivery → Delivered; pickup: Paid → Ready for pickup → Collected; or Cancelled; estimated Paystack fee and net; WhatsApp customer/recipient links; "Send to rider on WhatsApp" shares address, pin, phones and card message), products (edit name, section, description, sizes and prices, contents, show/hide, photo upload resized in the browser; add a product), **Settings** (`/admin/settings`; `/admin/delivery` redirects): shop pin, pickup address, contact (WhatsApp, call number, Instagram: shown in the footer and behind every "WhatsApp us"; until set, those render as dotted placeholder text), delivery bands, notice days, optional last day to order and last delivery/pickup day.
- **Reset demo** in the admin bar restores the sample orders and products.
- Photos come from the owner's upload, else the stand-ins in `web/src/assets/photos/` (`photos.ts`), else a brand placeholder.
- Newer Chrome returns a promise from `window.scrollTo`, so effects must use a block body (`useEffect(() => { … })`), never an expression body that returns a value.

## Brand material from the owner (29 Nov 2026)

Sent after she saw the demo (she said she loves it: "soooo nice and beautiful").

- `docs/QG - Brand Deck.pdf`: her brand deck.
- `docs/Assets/`: logo (wordmark and stacked wordmark), logomark, brand pattern and letterhead, as SVG, PNG, PDF, AI and EPS.
- `docs/WhatsApp Image 2026-11-29 at 11.51.40.jpeg`: her Christmas 2026 flier, with prices, hamper contents, contact details and product photos.

## Look and feel

The "Night gallery" look is built (30 Nov 2026): the shop is a gallery where each cake and hamper is a piece under its own light. The design is in `docs/ui-proposal/01-design-spec.md`. The folder also has the mock-up (`mock/index.html`; the client's copy is at https://claude.ai/artifact/PLLX74P2zrY9zAj72ydGhE), the build plans and the review gates. Start at its `README.md`. Decisions made at each review gate are recorded under "Decisions at the gate" at the bottom of that stage's plan file (`02` to `05`).

Points the user set: brand first with Christmas as a removable season layer; ease of use for shoppers comes before visual effect; the cake must never cover text; good loading states; usable on slow devices with poor internet (the spec has a speed budget).

- **Two modes**, night and day. `web/index.html` has a small boot script that sets `data-mode` on `<html>` before first paint: the saved choice in `localStorage` key `qg.mode`, else the device's colour scheme. `web/src/mode.ts` (`useMode`, `setMode`) switches it, and the lamp button (`ModeButton.tsx`) calls it.
- **Two effect levels**, full and lite. The boot script picks lite on reduced motion, data saver, or a phone with 2 GB of memory or 2 cores or fewer. `web/src/fx.ts` (`useFx`, `calm`, `dropToLite`) holds the level, and the room drops to lite for the session when frames run slow. For reviews, `?fx=lite` and `?fx=full` (before the `#`) force a level.
- **The loading seam** is `web/src/loading.ts`, `useReady()`. It is true at once today, and `?slow` holds it back for 2.5 seconds so the skeletons can be seen. When the API is connected, return the store's real loading flag from it. Every screen already has its skeleton (`Skel.tsx`).
- **Three fonts:** Raffin for headings and prices (`web/src/assets/fonts/Raffin-Regular.woff2`), Aileron for text, Lavishly Yours for the script lines (both from `@fontsource`). Neither Raffin nor Aileron has a ₦ sign, so "QG Symbols" (`qg-symbols-*.woff2`, four glyphs cut from Inter) supplies ₦ ″ − ×. Use `<Price>` (`components/Price.tsx`) for large prices, `naira()` in `format.ts` for body text. Never type a ✓: use the `Tick` icon (`components/Brand.tsx`).
- **The season** is in `web/src/season.ts`. Set `SEASON_ON` to `false` and the hero, season bar, placard, section titles and card-message placeholder switch from the `CHRISTMAS` copy to the `OFF_SEASON` copy. `SHOW_YEAR_ROUND` shows or hides the "In the kitchen all year" section (it awaits the owner's yes).
- **Christmas dressing** (`web/src/xmas/`, 30 Nov 2026): three options, switched by `?xmas=a`, `?xmas=b` or `?xmas=c` before the `#` (kept for the session in sessionStorage `qg.xmas`; no parameter = **C**, the chosen one; `a` and `b` stay for comparison). A, snowfall: the hero's dust becomes snow in the lamp light, a lighter fall over the hampers, and a countdown in the season bar ("25 days to Christmas", Lagos time; "Merry Christmas" on the day; gone from Boxing Day). B, her flier: A plus pine, red baubles, gold bells and red ribbon from her Christmas flier on the hero's corners and round the cake's plinth, a ribbon and bow on each hamper's arch, holly on the gift card. C, full dressing (the default, chosen 30 Nov 2026): B plus fairy lights over the hero and the hampers and a small tree: on desktop on the hero floor beside the cake's column, on phones centred above the cake's size label (`shop.css` makes 58px of room for it there, keyed on `data-xmas="c"`, so nothing shifts when it loads). Day-mode snow is icy blue (`--xm-snow`, `--xm-snow-edge` in `tokens.css`), chosen over a frosty lavender because it stands out. Drawings are inline SVG in `xmas/art.tsx` (the pine is grown from a seed), placed in `xmas/Decor.tsx`, styled in `xmas/xmas.css`, coloured by the `--xm-*` tokens in `tokens.css`; snow is `xmas/snow.ts`, drawn on the room's dust canvas. All of it is `aria-hidden`, lets taps through and sits behind the words and the cake, except that the tree is a toy (`xmas/shake.ts`): a mouse hover, click or tap sways it from its foot, flares its lights and shakes off a short puff of snow and gold sparkles (Web Animations, transform and opacity only, 700ms cooldown, never blocks scrolling), through a transparent hit area kept clear of every control; at lite it only flares the lights. At lite nothing moves: no falling snow, lights steady on, decorations still shown. **It ends with the season:** with `SEASON_ON` false, `XMAS` is null and nothing renders; the drawings are a lazy chunk, so the build leaves them out. The other options can be deleted when no longer wanted (`xmasHas` in `xmas/index.ts` marks what each option adds).
- **Photos:** `photos.ts` picks the photo and its frame shape. `SHOW_STAND_IN_CREDIT` is the footer's Unsplash line; turn it off when her own photos are up. Her photos must be shot from directly above for the round frame.
- **Review tools** (run from `web/`): `npm run shots` takes screenshots and runs checks at 390 and 1440 in both modes (it needs `npm run dev`, or a URL such as `npm run shots http://localhost:4173`; flags `--slow`, `--mock`, `--no-targets`). `npm run perf` checks the speed budget on the production build (`npm run build && npm run preview` first).
- **Raffin's licence is still to be bought.** The font is in the repo until then.

## Earlier visual review

Superseded by `docs/ui-proposal/`.

`docs/design/` is a visual review made on 29 Nov 2026, before the brand material above arrived, so it doesn't use her brand. Anyone doing their own design pass may want to form a view from her material first and read it afterwards. For this user, "UI" means visual beauty, not UX.

## Catalogue (from the owner: list of 23 Nov 2026, prices and contents updated to her flier of 29 Nov)

| Item | Price |
| --- | --- |
| Rich fruity Christmas cake: loaf / 6″ / 8″ | ₦10,000 / ₦20,000 / ₦28,000 |
| Santa 4 Family hamper | ₦150,000 |
| Santa 4 Friends hamper | ₦75,000 |

The hamper contents are in `web/src/data.ts` and `api/.../V10__seed_christmas_catalogue.sql`, taken from her latest message (12:10, which dropped "Baskets" and "Net").

**From her Christmas flier (29 Nov 2026), now on the site and in the seeds:**
- Santa 4 Family ₦150,000 and Santa 4 Friends ₦75,000 (her 23 Nov list said ₦130,000 and ₦65,000; the flier is newer). Both spelled "Santa 4".
- Santa 4 Family: 5kg Golden Sella Basmati, Peak milk, complimentary cards.
- Contact: WhatsApp +234 815 164 5058 (also the call number) and Instagram @queensgallery_cake are set as the defaults. Confirmed 30 Nov 2026: `_cake`, not the letterhead's `_cakes`. She also has @queensgallery_dine and TikTok @Queensgallery_ile ife. Location wording: "Ibadan road, just before new Diganga hostel".
- `V6` and `V10` were edited in place for this: no real database has applied them yet. Once one has, changes need a new migration.

**Not yet reflected** (waits for her own photos):
- Her real cake is topped with candied fruit, orange slices and cashews, with no icing. The hamper is a cellophane-wrapped basket with a gold bow. The stand-in photos are Unsplash.

## Decisions so far

- **Payments: Paystack.** It has no setup or monthly fee, and charges 1.5% + ₦100 per payment (₦100 waived under ₦2,500), capped at ₦2,000. "Pay with OPay" is part of Paystack checkout at the same rate, so OPay needs no separate integration. A Starter Business account (no CAC) has a lifetime collection cap; check it before the Christmas rush. `format.ts` `paystackFee` implements the rate.
- **Admin portal:** the owner creates products, uploads photos and sets prices. Only products marked visible show in the shop. Orders matter most to her during the rush.
- **Database:** Prisma Postgres free plan (200k operations a month, 2 GB, no backups, so add a nightly `pg_dump`). Connect directly, not through Prisma Accelerate (retired 1 Dec 2026). Photos go to file storage (Cloudinary or S3), never in the database.
- **Hosting the API:** the brother's VPS (Netcup, Ubuntu 24.04, Docker, about 6 GB free), behind his shared nginx + certbot (repo `nginx-overseer`; apps join the `overseer-edge` network). The API container is capped at 768 MB. Fallbacks: Railway Hobby (about $5 a month) or AWS Lambda + SnapStart.
- **Frontend hosting:** GitHub Pages for the demo; Vercel, Netlify or Cloudflare Pages later.

## Open questions for the owner

1. **She is in Ile-Ife**: beside Ajibabs Autos & Gadgets, opposite My Car Wash, Ibadan–Ife Road, after the OAU campus gate and before the new Diganga Hostel (also described as opposite GLT church). Shop pin from her: 7°29'47.6"N 4°31'07.4"E = 7.496556, 4.518722 (plus code FGW9+JC Ife), set in `DEFAULT_DELIVERY`. The distance bands (₦1,000 within 3 km, ₦1,500 to 6 km, ₦2,500 to 10 km, ₦3,500 to 15 km), notice (1 day) and order deadline (20 Dec) are **placeholders** she should set.
2. Last order date, how much notice she needs, any days she's closed, and how many orders a day she can bake.
3. Santa 4 Family: does it include the 8″ cake or a loaf? (Her list says "8″ rich fruity Christmas cake loaf".) Were Baskets and Net removed on purpose?
4. Is the business CAC-registered (affects the Paystack account type and cap)?
5. Does she absorb the Paystack fee or pass it on?
6. Contact: settled (above). Adding @queensgallery_dine and the TikTok needs a data change; planned for after the UI build.
7. Photos for each product. The flier has product shots of the three cake sizes and the hamper; she'll upload her own through the admin.

**Questions doc sent to her:** `.docs/bakery-site/what-we-need-from-you.docx` in the Thrive repo folder (contact, story, servings, alcohol, hamper sizes, capacity and closed days, CAC, Paystack fee, international cards, rules). Daily order caps, closed days and an admin "due today" bake list are the next likely features (from the 29 Nov 2026 review).

**Owed to her before the build:** a pricing doc (Word) with sample orders and what Paystack takes, plus hosting costs, for her approval. For this user, "a doc" always means a Word `.docx` they can send, never a Claude artifact.
