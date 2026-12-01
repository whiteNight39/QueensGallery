# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository. The monorepo's own notes (the owner, the catalogue, decisions, open questions) are in `../CLAUDE.md`.

## Overview

The API behind the Queensgallery shop (`../web`), a home bakery in Ile-Ife: products with sizes and hamper contents, guest checkout and orders, and the shop settings (shop pin, delivery fee bands, notice days, order deadline, contact). Called by the shop's public pages and by the owner's admin pages.

Kotlin 2.3 / Spring Boot 4.1 / JDK 21. Postgres (Prisma Postgres) via **JDBI v3 with raw SQL** (no JPA). Deployed with Docker on the brother's VPS behind his shared nginx (`Dockerfile`, `docker-compose.yml`, `.env.example`; steps in `docs/DEPLOYMENT.md`). Flyway migrates on startup there. The template's Lambda handler and `lambdaZip` still work as a fallback.

This started from the Qucoon base template, which is a guide to how our code looks. Change or delete anything that doesn't suit this project.

| Integration | Purpose | Entry point |
| --- | --- | --- |
| Paystack | Payments (card, transfer, USSD, OPay) | `repository/api/PaystackApi` (initialize, verify, webhook signature) ← `service/PaymentService`; webhook at `POST /webhook/paystack` (`WebhookController`) |
| Cloudinary | Product photos: the browser uploads straight to Cloudinary with a signature from us; photos never pass through the API | `service/ImageUploadService` (`POST product/upload-signature`, `checkImageUrl`) |
| Brevo (SMTP relay) | Order confirmation to the buyer, new-order alert to the owner, the owner's first password | `utility/messaging/MailUtil` (JavaMailSender from `config/MailConfig`) ← `service/OrderNotificationService`; content in `utility/messaging/OrderEmails` |

## Build, run, test

```sh
./gradlew bootRun                  # local; forces --spring.profiles.active=dev (needs local application-dev.properties)
./gradlew test                     # JUnit
./gradlew test --tests "*OrderServiceTest"
./gradlew clean bootJar            # the jar (Docker builds its own: docker compose up -d --build)
./gradlew clean lambdaZip          # Lambda package, if ever needed
```

- API docs: `/swagger-ui.html`, `/docs`, `/v3/api-docs`.
- Tests must not need Spring context, DB, or network. Build the service with `support/Fixture` (every constructor dependency Mockito-mocked; pass real ones, like a fixed `Clock`, in `real`). For checked exceptions use `doAnswer { throw … }`, not `doThrow`.

## Configuration

- `app.stage` (`dev`|`prod`) drives everything. Routes are `/{stage}/…`.
- `src/main/resources/application-example.properties` (committed, keys only) is the template for the local file. Add every new key there too.
- Local: gitignored `src/main/resources/application-dev.properties` holds both stages as `<prefix>.<stage>.<rest>`; `config/StageAwarePropertyResolver` maps the active stage to bare keys.
- New key: add a field to the `*Props` class in `config/AppProperties.kt`, register it in `AppBeansConfig`, and add it to `application-example.properties` and `docs/DEPLOYMENT.md`.

| Class (prefix) | Keys |
| --- | --- |
| `AppProps` (`app`) | `stage` |
| `DatasourceProperties` (`datasource`) | `url`, `username`, `password`, `hikari.*` |
| `CloudinaryProps` (`cloudinary`) | `cloudName`, `apiKey`, `apiSecret` (signs uploads; never sent or logged), `folder` (default `queensgallery/products`). Unset = uploads refused |
| `SmtpProps` (`smtp`) | `host` (default `smtp-relay.brevo.com`), `port` (587), `username`, `password` (Brevo SMTP login and key), `fromEmail` (a sender verified in Brevo), `fromName`, `replyTo` (her Gmail), `ownerEmail` (new-order alerts; defaults to `replyTo`). Unset `username` or `fromEmail` = emails are skipped |
| `SchedulerProps` (`scheduler`) | `key`: shared secret for cron-called routes, sent as `X-Dispatch-Key` (`SchedulerKeyGuard`); unset = those routes refuse everything. No jobs yet |
| `AdminProps` (`admin`) | `bootstrap.email`, `bootstrap.firstName`, `bootstrap.lastName`, optional `bootstrap.password` (a starting password given to her directly, not emailed; she must change it) |
| `PaystackProps` (`paystack`) | `secretKey` (also verifies webhook signatures), `baseUrl` (default `https://api.paystack.co`), `callbackUrl` (`{ref}` becomes the order ref) |

`AppBeansConfig` also provides the business `Clock` (Africa/Lagos). Use it for "today", never `LocalDate.now()`.

## Request pipeline

1. `StageEnforcementFilter`: routes are `/{stage}/…`; a wrong stage gets a 404. Unstaged routes (e.g. `/webhook/…` for Paystack) must be in `EXCLUDED_PATHS`.
2. `RequestResponseLoggingFilter`: logs + `qg_audit_log`, redacted via `LogRedactor`. Add any new secret field names to `SensitiveDetails.SENSITIVE_PARAMETERS`. A buyer's personal details (name, phones, email, address, pin, card message, notes) are masked there too; the order ref, items and totals stay visible so a request can be traced. A new field holding personal details goes on that list.

**Owner sign-in** (`AdminAuthService`, `/{stage}/admin/login|logout|me|password`): email + password → a random 32-byte session token, sent as `Authorization: Bearer <token>`. Only its SHA-256 is stored, in `qg_admin_session` (one row per device, 30 days). 5 wrong passwords lock the account for 15 minutes (`qg_admin_auth.adminauthlockeduntil`); unknown email and wrong password get the same message. `security/OwnerAuthInterceptor` reads the token on every route and puts `CurrentAdmin` on the request; routes marked `@OwnerOnly` refuse without it (107), and while the temporary password is unchanged only `@OwnerOnly(allowTemporaryPassword = true)` routes work. Changing the password ends her other sessions. Owner-only: product create/update, order list/update, setting update. Public routes use `CurrentAdmin` too: the product list hides hidden products from the public, and `GET order/{ref}` (`?contact=`) and `POST order/pay` (`contact` in the body) need the order's email or phone unless the owner asks.

## The shop

| Feature | Route base | Code |
| --- | --- | --- |
| Products, sizes, hamper contents | `/{stage}/product` | `ProductController` → `ProductService` → `ProductRepository` |
| Shop settings and delivery bands (one row, seeded) | `/{stage}/setting` | `SettingController` → `SettingService` → `SettingRepository` |
| Checkout and orders | `/{stage}/order` | `OrderController` → `OrderService` → `OrderRepository` |

Rules that matter:
- **Prices are never taken from the client.** `OrderService.create` looks up each size, refuses hidden or mismatched items, copies name/size/price into `qg_order_item`, and works out the delivery fee: `GeoUtil.distanceKm` from the shop pin, then the first band with `km <= upToKm`. Beyond the last band = refused. Same rules as `web/src/geo.ts`.
- **Dates:** earliest = today (Lagos) + `noticeDays`; latest = `lastDate` if set; after `orderDeadline`, checkout is closed.
- **Phones:** `PhoneUtil` mirrors `web/src/phone.ts`. Buyer: Nigerian or international with `+`. Gift recipient: Nigerian only. Stored as `+234…`.
- **Order refs** are `QG-` + 5 digits, retried on a clash. Short enough to read on the phone, and so guessable: every public route that takes one (`GET order/{ref}`, `POST order/pay`) also needs the order's email or phone, checked by `OrderService.findForBuyer` (email ignoring case, phone through `PhoneUtil`), and a wrong one gets the same `25` as an unknown ref. `order/pay` returns only `{ ref, paymentUrl }`, never the buyer's details. `contact` is masked in the logs (`SensitiveDetails`). A new public route that takes a ref must use `findForBuyer` too.
- **Statuses** (`utility/constant/OrderStatus`): delivery `PAID → OUT_FOR_DELIVERY → DELIVERED`, pickup `PAID → READY_FOR_PICKUP → COLLECTED`, `CANCELLED` from `AWAITING_PAYMENT` or `PAID`. `PAID` is set only by the payment. Updates are conditional on the status the owner saw.
- **Sizes keep their ids:** product update matches sizes by `code`, updating in place, adding new ones and soft-deleting missing ones, so carts and `qg_order_item` foreign keys stay valid. Contents and delivery bands are replaced (old rows soft-deleted).
- **Payments** (`PaymentService`): checkout calls `start`, which saves a fresh reference per attempt (`QG-12345-<10 random characters>`: Paystack refuses a reused one, and the confirmation page looks orders up by it, so it must not be guessable) and returns Paystack's page. The order is saved first, so if `start` fails during `order/create`, create still answers `00` with the order and `paymentUrl: null` (logged with the ref and the exception class only): the buyer keeps the ref and pays through `order/pay` rather than placing a duplicate. The order stays `AWAITING_PAYMENT` like any unpaid one (there is no automatic expiry; the owner can cancel it). `confirm(reference)` always asks Paystack's verify endpoint, finds the order by reference or by the `orderRef` Paystack echoes in the metadata (a late payment on an earlier attempt still counts), and marks it `PAID` only for status `success`, currency NGN and the exact total in kobo. It's called by the confirmation page (`POST order/verify`) and by the webhook (`charge.success`, HMAC-SHA512 signature checked), and is safe to repeat. A payment on a cancelled order is logged for a refund, not reopened. Webhook bodies carry card `authorization` data: those keys are masked in the logs (`SensitiveDetails`).
- **Photos** (`ImageUploadService`): `upload-signature` (owner) returns the fields to post with the file to Cloudinary, signed with SHA-1 over the sorted params plus the secret, limited to our folder and to jpg/jpeg/png/webp/heic. The secret never leaves the server. Product create/update accept `imageUrl` only from `https://res.cloudinary.com/<our cloud>/`. Old photos aren't deleted when replaced (the free plan has room).
- **Emails** (`OrderNotificationService.paid`): when a payment marks an order PAID (only the call that actually changed it, so never twice), the buyer gets a confirmation and the owner a new-order alert with phones, address, pin link and card message. Sent on the `taskExecutor` so mail never delays a payment; `MailUtil` swallows errors and never logs bodies. Everything the customer typed is HTML-escaped (`OrderEmails.esc`). Without her own domain, Brevo sends as `…@brevosend.com`; Reply-To is her Gmail. The emails are plain on purpose: their look follows the design pass.
- **First admin** (`AdminBootstrapService`): the owner's account, created on startup only while `qg_admin` has no rows, from `admin.bootstrap.*`, with an emailed temporary password.

## Still to build

1. Run the website against this API (phase 2 of `../docs/api-connect.md`, which also lists the API gaps found while connecting it; gaps 1 and 2, `order/pay` and a failed Paystack start on create, are fixed).

## Code conventions

- `controller` (thin: delegate) → `service` → `repository/database` (interface + `@Repository …Impl` using `jdbi.withHandle`; SQL constants in `repository/database/query/<Name>Query.kt`, one file per table).
- Child rows (sizes, contents, order items, bands) are written through their parent's repository, in one transaction.
- **Errors:** throw an exception from `exception/CustomException.kt`; `GlobalExceptionHandler` returns **HTTP 200** with `BaseResponse(responseCode, responseMessage)`. Success = `"00"`. Messages are shown to buyers and the owner, so write them plainly.

  | Exception | Code |
  | --- | --- |
  | `BadRequestException`, failed `@Valid` | 106 |
  | `UnauthorizedAccessException`, `AccessNotAllowedException` | 107 |
  | `UnableToLocateRecordException` | 25 |
  | `IncorrectPasswordException` | 86 |
  | `ApiErrorException`, `SuspectedMalfunction`, unhandled | 22 |
  | `RecordAlreadyExistException` | 117 |
- **Logging:** `private val logger = KotlinLogging.logger {}`. No `println`. Never log passwords, tokens or a buyer's personal details (an email address included: `MailUtil` logs the subject only, and mail errors log the exception class, not its message, which often repeats the address).
- **API clients** go through `ApiUtil`, which logs bodies with `LogRedactor`.
- Passwords are hashed with `bcryptHash()`.
- Business time zone: Africa/Lagos (WAT).

## Database

Rules for any SQL you write:
- Tables: `public.qg_<name>`.
- Columns: lowercase, no underscores, prefixed with the singular table name (`orderref`, `productoptionprice`).
- Constraints: `pk__<table>__<col>`, `uq__<table>__<col>`, `ck__<table>__<col>` (also `fk__`), where `<col>` is the column minus its table prefix: `pk__qg_order__id`, `uq__qg_order__ref`.
- Text columns: `CITEXT`; phones `VARCHAR(20)`; money `NUMERIC(19,2)`; coordinates `NUMERIC(9,6)`.
- Schema changes are additive and idempotent: `ALTER TABLE … ADD COLUMN IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, nullable or defaulted.
- No apostrophes in `--` comments inside query constants (JDBI reads them as quotes). Bind dates as strings with `CAST(:x AS DATE)`.

Tables: `qg_audit_log` (V1), `qg_admin` + `qg_admin_auth` (V2; lockout columns in V11), `qg_admin_session` (V11), `qg_product` (V3), `qg_product_option` (V4), `qg_product_content` (V5), `qg_setting` (V6, seeded), `qg_delivery_band` (V7, seeded), `qg_order` (V8), `qg_order_item` (V9). V10 loads the Christmas 2026 catalogue (data only).

Adding a migration (Flyway is optional and off by default):
1. Create `src/main/resources/db/migration/V<next>__<description>.sql` (latest: `V11__admin_session.sql`).
2. Update the entity (`model/entity`) and the column lists in the `*Query.kt` INSERT/UPDATE/SELECT constants.
3. Apply it to the database **before** deploying the code, or set `spring.flyway.enabled=true`.

## Known issues

None recorded.
