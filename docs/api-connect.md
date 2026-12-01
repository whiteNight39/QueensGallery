# Connecting the website to the API

The website in `web/` runs in one of two modes, chosen when it is built. Phase 1 (this branch, `api-connect`) wrote the connection and checked it by building and reading the code; nothing has been run against a real API yet. Phase 2 runs it (checklist at the end).

## The two modes

| | Demo | Real shop |
| --- | --- | --- |
| Built with | `VITE_API_URL` unset (or empty) | `VITE_API_URL` set, e.g. `http://localhost:8080` |
| Where | GitHub Pages (`deploy-web.yml` doesn't set it) | wherever the real shop is hosted |
| Products, settings, orders | `localStorage`, starting from `data.ts` | the API |
| Payment | the fake "Simulate successful payment" step | Paystack's own page |
| Admin sign-in | any password | the owner's email and password, with a session token |
| Demo banner, "Reset demo", sample orders | shown | gone |

- `VITE_API_STAGE` is the API's `/{stage}/` route prefix: `dev` or `prod`, default `prod`. It must match the API's `app.stage`. A wrong stage gets a 404 from `StageEnforcementFilter` before CORS headers are added, so the browser reports it as a network failure ("We couldn't reach the shop").
- Both variables are in `web/.env.example`. Put real values in `web/.env.local` (gitignored); never commit a `.env` with values.
- The choice is made at build time (`web/src/api/config.ts`, `API_MODE`). The demo build leaves the API code out altogether: checked by searching the built JavaScript for its routes.

### How the code is split

- `web/src/storeContext.ts`: what every screen reads (`Store`), the same in both modes, plus the cart (shared).
- `web/src/store.tsx`: the demo's provider (unchanged behaviour) and `StoreProvider`, which picks a provider at build time.
- `web/src/apiStore.tsx`: the provider for the real shop.
- `web/src/api/`: the API client.
  - `types.ts`: the API's shapes, field for field from the Kotlin models.
  - `http.ts`: one `call()` per request, with the error handling.
  - `endpoints.ts`: one function per route, plus the Cloudinary upload.
  - `map.ts`: the only place API shapes become `data.ts` types and back.
- `web/src/checkoutMemory.ts`: what checkout keeps in `sessionStorage` (the form; in the real shop, the order it placed).

### Errors

The API answers HTTP 200 for every outcome, with `responseCode` `"00"` for success and a `responseMessage` written for the buyer or the owner. `call()` returns `data` on `"00"` and otherwise throws an `ApiError` whose `message` is that `responseMessage`, shown as it is. It also turns these into `ApiError`s with messages of its own:

- no answer: `NETWORK`;
- no answer within 15 seconds (30 for order create, pay and verify, which call Paystack): `TIMEOUT`;
- a non-200 answer, e.g. a proxy's 502 while the API restarts: `HTTP_<status>`;
- a body that isn't the API's JSON: `BAD_RESPONSE`.

A GET is tried once more after a network failure; a POST never is. `107` (and `115` or a bare 401, in case they ever appear) means signed out.

## How each flow works with the API

**Shop.** On load the store fetches `GET product` and `GET setting` together. Until both arrive, `useReady()` stays false and every screen shows its skeleton. If either fails, the offline note shows the message and "Try again", and the store retries by itself when the phone comes back online. Products and sizes use the API's `code` as their id (`christmas-cake`, `loaf`), so the stand-in photos, the cart and the pages work as before; the numeric ids ride along as `apiId`. Hidden products never reach the public list, and the shop filters on `visible` as well, because the signed-in owner's list includes them. Prices and delivery bands are the API's. Her uploaded photos are shown through Cloudinary at 900 px in WebP or AVIF (`photos.ts`). The cart is kept under its own key (`qg.api.cart`), so a demo cart never meets real products.

**Checkout.** The form, its checks and its draft in `sessionStorage` are unchanged. On Pay:

1. `POST order/create` with ids and quantities only, never a price or a total. The button (and the phone's pay bar) shows "Taking you to Paystack…" and ignores further presses until the call ends.
2. The server prices the order and starts its Paystack payment. If its total matches what the page showed, the browser goes straight to the `paymentUrl` (Paystack's page shows the amount again). If it differs (a price or a fee changed), a dialog shows the server's subtotal, delivery fee and total before going on, and the catalogue is refetched.
   - If Paystack wouldn't start, the order is placed all the same (`paymentUrl: null`). The page keeps it and says under the total, where checkout errors already show, "Your order QG-… is placed, but Paystack didn't open. Press Pay to try again: it won't place a second order."
3. The placed order is saved in `sessionStorage` with a fingerprint of the form and cart. Pressing Pay again with nothing changed, including after coming back from Paystack, after Paystack didn't open, or after reloading the page, pays that same order through `POST order/pay` (with the email it was placed with) instead of placing another. If it has been paid or cancelled meanwhile, the page moves to its confirmation.

**Payment and confirmation.** Paystack sends the buyer to `/#/order/{ref}` with `?trxref=…&reference=…` added. The page reads the reference from inside the hash or before it, whichever way Paystack joins them, and calls `POST order/verify`. The server asks Paystack and marks the order paid only for the exact total. While the order is still awaiting payment, the page asks again every 3 seconds, 4 times, in case the webhook is a moment behind.

Without a reference (a reload, or the link opened later), it reads `GET order/{ref}?contact=`. The contact comes from `?contact=` in the link, or the email this tab placed the order with; a signed-in owner's token needs none. Failing those, it asks the buyer for the email or phone they used.

| State | What shows |
| --- | --- |
| Paid, or any later status | The existing receipt. The cart and the checkout draft are cleared, but only for the order this tab placed or just paid. |
| Awaiting payment | A plain page: the amount, "Try paying again" (`order/pay`, with the order's email), "Check again", and WhatsApp. This also covers a failed or abandoned payment: the API doesn't say which (gap 6). |
| Cancelled | A plain page saying so, with WhatsApp for a refund. |
| Not found | The "Find your order" form. |
| Network error | "We couldn't load your order" with "Try again". |

The awaiting, cancelled and not-found pages are kept minimal on purpose: no designed look exists for them yet. They use the page's existing layout, buttons and fields.

**Owner sign-in.**
- `POST admin/login` returns a token. The site keeps it in `localStorage` (`qg.owner`) with its expiry and the must-change flag, and sends it as `Authorization: Bearer …`.
  - Why `localStorage`: sessions are meant to last 30 days on her phone through the rush. Only the token's hash is on the server, signing out ends it there, and it is never logged.
  - Why that needs care: `localStorage` is readable by any script on the same origin. The real shop must therefore have an origin of its own (its own domain). On `whitenight39.github.io`, every other project page under that account shares the origin.
- With `mustChangePassword`, the sign-in box becomes "Choose your own password" (`POST admin/password`; 8 to 64 characters, typed twice). Nothing else in the admin opens until that's done. After a reload she types the temporary password again.
- On load, a saved token is checked with `GET admin/me` before the orders are fetched.
- Any owner call that answers `107` triggers another `admin/me`. If that also answers `107`, the session is over: she is signed out and the sign-in box says "Your session has ended". If it works, the `107` meant "change your temporary password first".
- Sign out calls `POST admin/logout` and forgets the token even if that call fails.

**Orders (admin).**
- `GET order` loads the list. It is fetched again when she opens the page or comes back to the tab.
- Orders placed but not yet paid appear with a muted "Awaiting payment" pill, under their own filter, and are left out of the takings.
- Status buttons call `POST order/update` one at a time and show any refusal, e.g. "This order changed while you were looking at it". The list then refreshes.
- Cancel is offered for paid and for unpaid orders, as the API allows.

**Products (admin).**
- Save calls `POST product/create`, or `POST product/update` with `productId`.
- Existing sizes go back with their `code`, so their ids (and old orders) stay; new sizes go without one.
- Hide and Show save the whole product with `visible` flipped.

**Photos (admin).** The photo is shrunk in the browser to 1200 px JPEG; if the browser can't draw it (HEIC outside Safari), the original goes instead. Then:

1. `POST product/upload-signature`.
2. The file goes straight to Cloudinary with exactly the fields the API signed.
3. Cloudinary's `secure_url` becomes the product's `imageUrl`, saved with Save.

**Settings (admin).** `POST setting/update` saves the whole page. The form then shows what the server stored: it tidies phones to `+234…` and the Instagram handle.

## Running both locally

**Demo:** `cd web && npm run dev` with no `VITE_API_URL`, as before.

**Real shop:**

1. API: `cd api && ./gradlew bootRun`. It forces the `dev` profile and listens on `localhost:8080`. It needs `api/src/main/resources/application-dev.properties` (gitignored) with `app.stage=dev`.
   - Flyway is off by default. If the dev database has no tables yet, set `spring.flyway.enabled=true` in that file for the first start.
   - The API keys that file needs are under "Settings phase 2 needs".
2. Web: create `web/.env.local` with
   ```
   VITE_API_URL=http://localhost:8080
   VITE_API_STAGE=dev
   ```
   then `cd web && npm run dev` (port 5173). Restart Vite after changing `.env.local`.
3. Paystack's dev callback is `http://localhost:5173/#/order/{ref}` (`paystack.dev.callbackUrl`), so after paying, Paystack brings the buyer back to the local site.
4. The webhook can't reach `localhost`. Locally, the confirmation page's `order/verify` does the confirming. To test the webhook, forward it with a tunnel, or test it once the API is deployed.

## API gaps

Phase 1 changed nothing in `api/`; gaps 1 and 2 were fixed afterwards on this branch. None of the rest blocks a feature; they are listed in order of importance.

1. **Fixed: `POST order/pay` exposed orders by their guessable ref.** It took only `orderRef` (`QG-` + 5 digits) and returned the whole order: name, phone, email, address, recipient and card message. That bypassed the `?contact=` rule that protects `GET order/{ref}`, and anyone could also start a new payment attempt on someone else's unpaid order.
   - **Now:** it needs `contact`, the order's email or phone, checked exactly as `GET order/{ref}` checks it (`OrderService.findForBuyer`; the owner's token needs none). A wrong or missing contact gets the same `25` as an unknown ref. It returns only `{ ref, paymentUrl }`. `contact` is masked in the logs.
   - **Website:** sends the order's email (from the order the tab placed or the confirmation page found) and reads only `paymentUrl`.
2. **Fixed: `POST order/create` lost the order when Paystack refused to start.** The order is saved before `PaymentService.start`. If Paystack's initialize failed, the call answered `22` without the ref, and pressing Pay again placed a second order.
   - **Now:** create answers `00` with the order and `paymentUrl: null`. The order stays "Awaiting payment" (orders have no automatic expiry; the owner can cancel it).
   - **Website:** keeps the ref as for any placed order and says Paystack didn't open; pressing Pay again (nothing changed) pays that same order through `order/pay`.
3. **Timestamps have no time zone.** `createdAt`, `paidAt` and `expiresAt` arrive as Lagos wall-clock strings, e.g. `2026-12-01 10:00:00.123456` (the entities hold them as `String`). The website assumes `+01:00` (`lagosIso` in `map.ts`).
   - **Need:** ISO-8601 with an offset.
4. **`isGift` naming is unconfirmed.** `OrderCreateRequest.isGift` and `OrderResponse.isGift` are Kotlin `is…` properties. jackson-module-kotlin should keep the name `isGift`, but some setups read and write `gift`. The website reads either on responses and sends `isGift`.
   - **Phase 2:** place a gift order and check the recipient is stored and shown. If the request side expects `gift`, the server reads every order as not a gift and silently drops the recipient (or, if unknown fields are refused, answers `106` "The request body is missing or malformed.").
5. **CORS allows every origin** (`config/WebConfig`). This is already noted in `api/docs/DEPLOYMENT.md`. Narrow it to the shop's address once it has its own domain.
6. **`order/verify` can't tell a failed payment from a late one.** It returns the order still `AWAITING_PAYMENT` both for a declined card and for a payment whose webhook hasn't landed. The page therefore shows one "Waiting for your payment" state for both, with "Try paying again".
   - **Need:** Paystack's status (`success`, `failed`, `abandoned`, `pending`) in the verify response, so a declined payment can say so at once.
7. **`GET order` returns every order with its items, every time.** The admin refetches it when she opens the orders page or returns to the tab. That is fine for the Christmas volume.
   - **Later:** paging, or `?since=`.
8. **Uploads allow `heic`** (`ImageUploadService.ALLOWED_FORMATS`). Not a problem: the website converts to JPEG where the browser can.

## Settings phase 2 needs

Key names only, in `api/src/main/resources/application-dev.properties`:

| Purpose | Keys | State |
| --- | --- | --- |
| Stage | `app.stage` (`dev`) | |
| Database | `datasource.dev.url`, `datasource.dev.username`, `datasource.dev.password` | Filled in (Prisma Postgres) |
| Payments | `paystack.dev.secretKey` (test key), `paystack.dev.callbackUrl` (`http://localhost:5173/#/order/{ref}`); `paystack.dev.baseUrl` has a default | Filled in |
| Photos | `cloudinary.dev.cloudName`, `cloudinary.dev.apiKey`, `cloudinary.dev.apiSecret`; `cloudinary.dev.folder` is optional | Filled in |
| Owner account | `admin.bootstrap.dev.email`, `admin.bootstrap.dev.firstName`, `admin.bootstrap.dev.lastName`, **`admin.bootstrap.dev.password`** | Empty |
| Email (optional for the test) | `smtp.dev.username`, `smtp.dev.password`, `smtp.dev.fromEmail`, `smtp.dev.replyTo`, `smtp.dev.ownerEmail` (host, port and fromName have defaults or are already set) | Empty |

- **Set `admin.bootstrap.dev.password` while Brevo is empty.**
  - Without it, the bootstrap generates a random password and emails it. With SMTP unset the email is skipped, so nobody can sign in.
  - The bootstrap never runs again once the admin row exists. Recovering would then mean deleting that row by hand.
  - `application-example.properties` doesn't list this key yet; it is read by `AdminProps.BootstrapSection.password`.
- **Brevo can stay empty for the test.** Order emails are then skipped (logged), and checkout and payment are unaffected.
- Optionally, `spring.flyway.enabled=true` for the first start, if the dev database has no tables yet.

## Phase 2 test checklist

Run with the API on `localhost:8080` (`dev`) and the web on `localhost:5173` in the real-shop mode, Paystack in test mode. Phase 1 couldn't run any of this.

1. **Browse.** The shop shows its skeleton, then the three seeded products with the API's prices. Hide one in the admin: it disappears from the shop after a reload. The cart and the cart drawer work.
2. **Add to cart** from the cake and a hamper; "Added ✓", the toast and the floating cart behave as in the demo.
3. **Checkout.**
   - A delivery order with a pin inside a band.
   - A pickup order.
   - A gift order with a recipient: the recipient must show in the admin and the confirmation (gap 4).
   - The out-of-range, date and closed checks.
   - Pay pressed twice quickly, and the phone's pay bar, place one order only.
   - A changed price shows the server-total dialog: change a price in the admin while a cart is open, then pay.
   - Paystack refusing to start (e.g. a wrong `paystack.dev.secretKey`, then put it back): the order is placed, the page says Paystack didn't open, and Pay again opens Paystack for that same ref. The admin shows one unpaid order, not two.
   - `order/pay` with someone else's ref: from the browser console, a wrong `contact` answers `25`, exactly like a wrong ref, and the right one returns only `ref` and `paymentUrl`.
4. **Paystack test payment.** Pay with Paystack's test card. Paystack returns to `/#/order/QG-…?…reference=…`, and the page shows the receipt.
   - Also try: a declined test card; and closing Paystack's page and pressing the browser's back button, then Pay again (it must reuse the same order, not place a second).
   - Then reload the checkout page and pay again (still the same order).
5. **Webhook or verify.**
   - Locally, verify confirms it.
   - Through a tunnel to `/webhook/paystack`: the order turns Paid even if the buyer never returns to the site.
   - Repeating verify changes nothing.
6. **Confirmation.**
   - Paid: the receipt.
   - Awaiting payment: "Try paying again" and "Check again".
   - Cancelled.
   - The link opened in another browser: it asks for the email or phone; a wrong one shows not found, the right one (email, or the phone as `0803…` or `+234…`) shows the order.
   - The cart is cleared after paying.
7. **Owner sign-in with the first password change.**
   - Sign in with the bootstrap password: "Choose your own password" appears, and the admin pages stay closed until it's changed.
   - A wrong current password, a short new one and a mismatched confirmation each show their message.
   - After the change, the orders load.
   - Five wrong passwords lock the account for 15 minutes, with the API's message.
8. **Every order status step.**
   - Delivery: Paid → Out for delivery → Delivered.
   - Pickup: Paid → Ready for pickup → Collected.
   - Cancel a paid order, and an unpaid one.
   - Two tabs: move an order in one, then try the old step in the other. It shows "This order changed…" and refreshes.
9. **Products.**
   - Create one.
   - Edit a name, a price, a size label; add a size, remove a size.
   - Hide and show.
   - An order placed before an edit keeps its old name and price in the admin.
10. **Photo upload to Cloudinary.**
    - A phone JPEG, a PNG, and a HEIC from an iPhone.
    - The photo appears in Cloudinary's `queensgallery/products` folder and in the shop (check the URL carries `f_auto,q_auto,w_900`).
    - Remove photo, then save.
11. **Settings save.**
    - Change the pin, the bands, the notice days, the deadline and the contact.
    - The shop's fees, dates and footer follow after a reload.
    - Phones come back as `+234…`.
    - A last day before the deadline is refused with the API's message.
12. **Logout.** Sign out, then reopen `/admin/orders`: it shows the sign-in box. The token is gone from `localStorage` (`qg.owner`).
13. **An expired session.** Sign in, then end the session on the server (delete or expire its `qg_admin_session` row, or change the password from another browser). The next action signs her out with "Your session has ended".
14. **The API down.**
    - Stop the API and load the shop: skeletons and "We couldn't reach the shop" with Try again. Start the API and press it.
    - Same in the admin.
    - Pay with the API down: a clear message, and nothing is placed.
15. **A slow network.** In DevTools, throttle to Slow 3G:
    - skeletons stay until the data arrives;
    - Pay stays busy until Paystack opens;
    - a call slower than 15 seconds (30 for checkout) says the shop is taking too long.
16. **The demo is unchanged.** Build without `VITE_API_URL` (`npm run build && npm run preview`): the banner, "Reset demo", the sample orders, the fake payment step and any-password sign-in all work as on `brand-ui`.
