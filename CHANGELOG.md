# Changelog

What changed on the Queensgallery demo, newest first. Live at https://whitenight39.github.io/QueensGallery/

## 30 Nov 2026: the Night gallery look

The whole site has a new look, built from the proposal Elpis wrote (`docs/ui-proposal/`). What the site does is the same, plus an offline notice, a pay bar on phones and the gift, bulk-order and "Find us" sections.

- **Night and day.** The first visit follows the phone's setting. A lamp button in the header switches, and the site remembers the choice.
- **Full and lite effects.** Slow phones, data saver and reduced motion get the lite level automatically: nothing moves by itself, and nothing is missing.
- **The shop is a room.** The cake sits on a plinth under a lamp and travels down the page with you. It never covers any words.
- **Checkout, confirmation and admin** wear the same look, in both modes.
- **Loading skeletons** show on every page while content arrives, and photos that fail show the brand placeholder.
- **Accessibility and speed:** every tap target is at least 44px, text contrast passes in both modes, and the shop meets its speed budget on a slow phone.
- **The old stylesheet is gone.**

## 29 Nov 2026: fixes and improvements from the site review

Four review agents compared the site with Nigerian and international bakery and gift shops, and checked usability and accessibility. This release covers every item that didn't need the owner's input.

### Fixed

- **Pickup orders** in the admin now go *Paid → Ready for pickup → Collected*. They used to show "Mark out for delivery".
- **The checkout form survives a reload**, or the phone closing the tab while the buyer checks WhatsApp or their bank app.
- **The back button closes the cart panel.** It used to stay open over the next page.
- **Phone banner text no longer touches the right edge** of the screen.
- **Contrast:**
  - Small gold headings ("Pickup from", "Card message") were too faint; they're now a darker gold.
  - The keyboard focus outline is cranberry instead of faint gold.
  - Borders on boxes you type in or tap are darker, so they stay visible outdoors in sunlight.
- **Phone numbers are checked:**
  - The buyer can enter 0803…, +234… or a foreign number with its country code.
  - The gift recipient's number must be Nigerian.
  - All numbers are saved in one format and shown as 0803 123 4567.
- **Errors show under each field, all at once**, instead of the browser's one-at-a-time pop-ups. The page scrolls to the first problem, and it no longer hides under the header.
- **The confirmation page shows the pickup address** and a Google Maps link for pickup orders.

### Shop

- **Delivery prices up front:** "Ife delivery ₦1,000–₦3,500 · free pickup" on the banner and in the cart.
- **Hamper cards show their first 5 items** (Milo, Golden Penny…) without a tap, with "See all 16 items" for the rest.
- **Bulk orders:** "Ordering 5 or more for your office, church or department? WhatsApp us" under Hampers.
- **On phones, the first cake shows on the first screen:** the 3 steps are a compact row and the banner is shorter.
- **The footer has the shop's address** with a Google Maps link, plus WhatsApp, phone and Instagram once she adds them.

### Checkout

- **Date:** quick buttons for the next 4 available days (Tomorrow, Tue, Wed…), plus **Other date**, which opens the calendar. Dates after the last delivery day are blocked.
- **"Address or nearest landmark"** is the one required address field, because that's how people in Ife give directions. The optional note asks "Anything else for the rider?" for delivery and "Anything we should know?" for pickup.
- **Gift orders:**
  - "Use my current location" is hidden, since the buyer usually isn't at the recipient's door.
  - New option: "It's a surprise: call me to arrange it, not them". The confirmation page, the admin and the rider message all respect it.
- **Pin too far away:** buttons for "Pick up instead" and "WhatsApp us to arrange it", instead of a dead end.
- **Payment reassurance** under the Pay button:
  - "Secured by Paystack".
  - The payment methods (card, bank transfer, USSD, OPay).
  - "Debited but no confirmation? Don't pay again. WhatsApp us."
- **The email field says why we ask** ("For your Paystack receipt"). Confirmation says "WhatsApp us" instead of "reply to your receipt email".

### Admin

- **Delivery is now Settings,** with a new **Contact** section (WhatsApp number, call number, Instagram) and an optional **last delivery or pickup day**. An Instagram link pasted in is trimmed to the handle.
- **Order page:**
  - **WhatsApp customer** and **WhatsApp recipient** buttons.
  - **Send to rider on WhatsApp**, which sends the address, pin, phone numbers, items and card message in one message.
  - A note when the gift is a surprise.
- **The menu wraps on phones** instead of getting cut off.
- The orders page counts **Still to do** (paid, out for delivery or ready for pickup).

### Things to know

- **WhatsApp links:** until her WhatsApp number is saved in Settings, every "WhatsApp us" shows as dotted text that goes nowhere. To preview the real links, type any number into Settings in your own browser; it's saved in that browser only.
- **The demo starts fresh:** anyone who opened it before gets the sample orders back. Settings changed in the admin before now are lost.

## 29 Nov 2026: calendar dates, optional order deadline

- **Customers pick their own date** for delivery or pickup, instead of choosing from dates the owner listed.
- **New admin setting, "Notice needed"** (days ahead, e.g. 1 day to bake), sets the earliest date.
- **The last day to order is optional.** If blank, the shop keeps taking orders. If set, checkout closes after it and the banner says "Orders closed on…".

## 29 Nov 2026: add to cart stays on the page

- **Adding an item no longer opens the cart panel.** The button shows "Added ✓", a dot flies to the cart, and a note offers **View cart**.
- **A floating cart button sits at the bottom right**, with the item count. The header cart stays too.

## 29 Nov 2026: Google Maps

- **Checkout and the admin use Google Maps** with a place search. Typing "GLT church" finds God's Love Tabernacle, Ile-Ife, 0.1 km from her shop.
- **If Google can't load,** the site falls back to the free OpenStreetMap map.

## 29 Nov 2026: delivery by map pin

- **Delivery is priced by distance** from her shop on the Ibadan–Ife Road to the customer's map pin, in bands she sets (₦1,000 within 3 km, up to ₦3,500 within 15 km).
- **Admin settings for delivery:** the shop pin, pickup address, delivery fees and dates.
- **The rider gets a Google Maps link** to the customer's pin.

## 29 Nov 2026: first demo

- **Shop:** the Christmas cake (loaf, 6″, 8″), Santa 4 Family and Santa for Friends hampers, and a cart.
- **Checkout:** buyer details, gift option with a card message, delivery or pickup, and a fake Paystack payment step.
- **Admin:** orders with status changes and estimated Paystack fees, products with photo upload, show/hide and prices.
