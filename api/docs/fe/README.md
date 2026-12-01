# API guide

For the website in `../web`. Each feature has a section.

## Conventions

- **Base URL:** `{host}/{stage}/...`, where `stage` is `dev` or `prod`. A wrong stage returns HTTP 404.
- **Always HTTP 200.** Branch on `responseCode`; `"00"` is the only success. Show `responseMessage`: it is written for the buyer or the owner.
- **Responses:** `{ "responseCode": "00", "responseMessage": "...", "data": {...} }`.
- **Codes:** `106` a field failed its rule or a business check (the message says which), `25` not found, `117` already exists, `22` something went wrong.
- **Money** is in naira as a number (`10000.00`). **Dates** are `yyyy-MM-dd`. **Phones** come back as `+234…`.
- **Owner routes** (marked *owner*) need `Authorization: Bearer <token>` from `admin/login`. Without it they answer `107`; while her password is still the temporary one they answer `107` "Change your temporary password first." Send the token on public routes too when signed in: the product list then includes hidden products.

## Owner sign-in

**`POST admin/login`**: `{ "email": "owner@example.com", "password": "..." }` → `data`: `{ token, expiresAt, mustChangePassword, admin: { adminId, email, firstName, lastName } }`.
- Keep `token` (e.g. in `localStorage`) and send it as `Authorization: Bearer <token>`. Sessions last 30 days; one per device.
- If `mustChangePassword` is true, show the change-password screen first.
- `86`: wrong email or password (same message for both). `107`: locked for 15 minutes after 5 wrong passwords, or the account is off.

**`POST admin/password`** *(owner, works with the temporary password)*: `{ "currentPassword": "...", "newPassword": "..." }` (8 to 64 characters). Signs out her other devices. `86`: current password wrong. `106`: new one too short or the same.

**`GET admin/me`** *(owner)* → `{ adminId, email, firstName, lastName }`. Use it to check a saved token on load: `107` means sign in again.

**`POST admin/logout`** *(owner)*: ends this device's session.

## Products

**`GET product`** → `data[]` of products:
```json
{ "productId": 100, "code": "christmas-cake", "name": "Rich Fruity Christmas Cake", "category": "Cakes",
  "blurb": "...", "art": "cake", "imageUrl": null, "visible": true,
  "options": [{ "productOptionId": 100, "code": "loaf", "label": "Loaf", "price": 10000.00 }],
  "contents": ["..."] }
```
The public sees visible products only; with the owner's token it includes hidden ones.

**`GET product/{productId}`** → one product. `25`: not found (or hidden, for the public).

**`POST product/create`** *(owner)*
```json
{ "name": "Rich Fruity Christmas Cake", "category": "Cakes", "blurb": "...", "art": "cake", "imageUrl": null, "visible": true,
  "options": [{ "label": "Loaf", "price": 10000 }, { "label": "6\" round", "price": 20000 }],
  "contents": [] }
```
→ the product. Its code comes from the name, and each size's code from its label. `117`: a product with this name exists. `106`: two sizes share a name, or a field failed.

**Product photos** *(owner)*: three steps.
1. **`POST product/upload-signature`** → `data`: `{ uploadUrl, cloudName, apiKey, timestamp, folder, allowedFormats, signature }`.
2. POST the photo straight to `uploadUrl` as `multipart/form-data`, with `file` plus `api_key`, `timestamp`, `folder`, `allowed_formats` and `signature`, using the values exactly as given. Cloudinary answers with `secure_url`. Get a fresh signature for each upload.
3. Send `secure_url` as `imageUrl` in `product/create` or `product/update`. Only URLs from our Cloudinary account are accepted (`106` otherwise).

To show a photo at a sensible size, add a transformation after `/upload/`, e.g. `…/image/upload/f_auto,q_auto,w_900/v123/…`. That gives WebP or AVIF where the phone supports it, at 900 px wide.

**`POST product/update`** *(owner)*: the whole product as it should be, with `productId`.
- Send each existing size back **with its `code`** to change it in place. Its id stays the same, so carts and old orders still match.
- A size without a `code` is new.
- A size you leave out is removed.
- `contents` replaces the old list.

## Settings

**`GET setting`** → the shop settings. Public, because checkout needs the bands, dates and contact:
```json
{ "shopLatitude": 7.496556, "shopLongitude": 4.518722, "pickupAddress": "...", "noticeDays": 1,
  "orderDeadline": "2026-12-20", "lastDate": null, "whatsapp": "+2348031234567", "phone": null, "instagram": "queensgallery_ng",
  "bands": [{ "upToKm": 3.0, "fee": 1000.00 }, { "upToKm": 15.0, "fee": 3500.00 }] }
```

**`POST setting/update`** *(owner)*: the whole Settings page; `bands` replaces the old list.
- Phones may be typed `0803…` or `+234…`.
- Instagram may be `@name`, `name` or a profile link.
- `106`: a bad number, two bands with the same distance, or a last delivery day before the last day to order.

## Orders

**`POST order/create`** (checkout, public)
```json
{ "customerName": "Kemi Ade", "customerPhone": "0803 123 4567", "customerEmail": "kemi@example.com",
  "isGift": true, "recipientName": "Aunty Bisi", "recipientPhone": "0812 000 0000", "surprise": false,
  "cardMessage": "Merry Christmas!", "fulfilment": "DELIVERY",
  "latitude": 7.4762, "longitude": 4.5701, "address": "Blue gate after the mosque, Mayfair", "notes": "Call at the junction",
  "date": "2026-12-21",
  "items": [{ "productId": 100, "productOptionId": 100, "quantity": 2 }] }
```
→ the order, with:
- **`paymentUrl`: send the buyer there to pay** (Paystack's page: card, transfer, USSD, OPay). It is **`null` when Paystack wouldn't start the payment**: the order is placed all the same (code `00`), so keep its `ref` and offer "Try paying again" through `order/pay`. Don't call `order/create` again: that places a second order;
- `status: "AWAITING_PAYMENT"` and its `ref` (`QG-12345`);
- `subtotal`, `deliveryFee`, `distanceKm` and `total`;
- `items[]`, each with `name`, `optionLabel`, `price`, `quantity` and `lineTotal`.

Rules:
- **Never send prices or totals.** The server takes them from the database and works out the delivery fee from the pin and the bands.
- For `PICKUP`, leave out `latitude`, `longitude` and `address`.
- The buyer's phone may be Nigerian, or international starting with `+`.
- `106` explains what to fix:
  - an item that's hidden or gone;
  - a date before today plus the notice days, or after the last day;
  - orders closed;
  - a pin outside the delivery area, or a missing pin or address;
  - a gift without a recipient, or without a Nigerian recipient number.
- After paying, Paystack sends the buyer to the confirmation page with `?trxref=…&reference=…` added. Call `order/verify` with that `reference`.

**`POST order/verify`** (confirmation page, public): `{ "reference": "QG-12345-K7PQ2MX9RD" }` → the order as it now stands.
- The server asks Paystack directly and marks the order `PAID` only if the payment succeeded for the exact total in naira.
- If it's still `AWAITING_PAYMENT`, the message says the payment hasn't arrived. Offer "Try paying again" (`order/pay`), or poll a few times: Paystack's webhook may confirm it a moment later.
- `25`: unknown reference.

**`POST order/pay`** (public): `{ "orderRef": "QG-12345", "contact": "kemi@example.com" }` → `{ "ref": "QG-12345", "paymentUrl": "https://checkout.paystack.com/…" }`, a fresh Paystack page for an order still awaiting payment (the buyer closed Paystack's page, or `order/create` came back with `paymentUrl: null`).
- `contact` is the email or phone the order was placed with (`0803…` or `+234…` both work), as for `GET order/{ref}`. The owner's token needs none.
- Only the ref and the page come back, never the order's details: read those with `GET order/{ref}`.
- `25`: not found, or the contact is missing or doesn't match (same message, so refs can't be probed).
- `106`: the order is already paid or cancelled (only once the contact matches).
- `22`: Paystack wouldn't start the payment this time either; it can be tried again.

**`GET order/{ref}?contact=kemi@example.com`** → the order. The public must give the email or phone it was placed with (`0803…` or `+234…` both work); the owner's token needs none. `25`: not found, or the contact doesn't match (same message, so refs can't be probed).

**`GET order`** *(owner)* → `data[]` of orders, newest first, with their items.

**`POST order/update`** *(owner)*: `{ "orderId": 100, "status": "OUT_FOR_DELIVERY" }`.
- Delivery: `PAID` → `OUT_FOR_DELIVERY` → `DELIVERED`.
- Pickup: `PAID` → `READY_FOR_PICKUP` → `COLLECTED`.
- `CANCELLED` from `AWAITING_PAYMENT` or `PAID`. Cancelling doesn't refund the buyer: refund from the Paystack dashboard.
- `106`: not a next step (skipping one, or setting `PAID` by hand), or the order changed in the meantime.

**Statuses:** `AWAITING_PAYMENT`, `PAID`, `OUT_FOR_DELIVERY`, `DELIVERED`, `READY_FOR_PICKUP`, `COLLECTED`, `CANCELLED`.
