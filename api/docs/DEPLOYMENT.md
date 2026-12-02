# Deployment

The API runs in Docker on the **landing-here-netcup** VPS, behind the shared nginx from `nginx-overseer` (the brother's repo). nginx handles HTTPS and certificates; the API container joins the external Docker network `overseer-edge` and nginx reaches it as `queensgallery-api:8080`. No ports are opened on the host.

Files: `Dockerfile` (builds the jar, runs it on a small JRE image as a non-root user), `docker-compose.yml` (the API plus a nightly database backup), `.env.example` (every setting).

## First deploy

On the server, as your own SSH user in the `docker` group (not root):

1. **DNS.** In Cloudflare (elpis.cc), add an `A` record for the API host, e.g. `api.queensgallery.elpis.cc`, pointing at the server. Proxied (orange) or DNS-only both work: the overseer template already trusts Cloudflare's forwarded IPs.
2. **Code and settings.**
   ```sh
   cd ~/docker-apps
   git clone https://github.com/whiteNight39/QueensGallery.git queensgallery
   cd queensgallery/api
   cp .env.example .env && chmod 600 .env   # then fill it in (see Configuration)
   ```
3. **Start it.**
   ```sh
   docker compose up -d --build        # the first build downloads Gradle and the libraries: a few minutes
   docker compose logs -f api          # Flyway creates the tables on the first start, then "Started QueensgalleryApplication"
   docker inspect --format '{{.State.Health.Status}}' queensgallery-api   # "healthy" once /health can reach the database
   ```
4. **nginx and the certificate**, from the `nginx-overseer` folder:
   ```sh
   ./bin/new-site.sh   api.queensgallery.elpis.cc queensgallery-api:8080
   ./bin/issue-cert.sh api.queensgallery.elpis.cc queensgallery-api:8080
   ```
   Then add a row for it to the table in that repo's README.
5. **Slow down password guessing (recommended).** nginx-overseer already defines a `login` rate-limit zone (5 a minute). In the new site's TLS server block, next to `location /`, add:
   ```nginx
   location = /prod/admin/login {
       limit_req zone=login burst=5 nodelay;
       set $upstream queensgallery-api:8080;
       include /etc/nginx/snippets/proxy.conf;
       proxy_pass http://$upstream;
   }
   ```
   and run `./bin/reload.sh`. The API also locks the account for 15 minutes after 5 wrong passwords.
6. **Paystack webhook.** In the Paystack dashboard (Settings, API Keys & Webhooks), set the webhook URL to `https://api.queensgallery.elpis.cc/webhook/paystack`.
7. **Check it.** `https://api.queensgallery.elpis.cc/prod/product` lists the catalogue, and `/swagger-ui.html` shows every route.
8. **Point the shop at it.** The shop is on Vercel (project `queens-gallery`, domain `queensgallery.elpis.cc`). Under Settings, Environment Variables, add as **Config** (a `VITE_` value is built into the page, so it is public anyway): `VITE_API_URL=https://api.queensgallery.elpis.cc`, `VITE_API_STAGE=prod`, `VITE_GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAP_ID`. Add `VITE_API_URL` only once step 7 works: from the next build the shop depends on the API. Vercel reads them at build time, so redeploy after. `PAYSTACK_CALLBACKURL` must be `https://queensgallery.elpis.cc/#/order/{ref}`, and the Google Maps key's website restriction must include `https://queensgallery.elpis.cc/*`.

**First-start check: the `citext` extension.** The first migration runs `CREATE EXTENSION IF NOT EXISTS citext` (case-insensitive text columns). If Prisma Postgres refuses it, the logs show it on the first start. The fix is a migration that switches those columns to `TEXT` and compares with `lower()`; ask before going that way.

## Updating

```sh
cd ~/docker-apps/queensgallery && git pull
cd api && docker compose up -d --build api
```

New migrations run on startup (`SPRING_FLYWAY_ENABLED=true`). They are additive, so the old container keeps working until the new one is up.

## Configuration

Everything is in `.env`. Names are the Spring property names in capitals with dots as underscores: `paystack.secretKey` becomes `PAYSTACK_SECRETKEY`. `.env.example` lists them all with where to find each value.

- **Database:** Prisma Postgres, direct connection. `DATASOURCE_URL` in JDBC form (`jdbc:postgresql://db.prisma.io:5432/postgres?sslmode=require`), plus `BACKUP_DATABASE_URL` in `postgresql://` form for the backup. The pool is kept small (5) for the free plan.
- **Owner account:** `ADMIN_BOOTSTRAP_*` creates it on the first start against an empty database. With `ADMIN_BOOTSTRAP_PASSWORD` set, that's her starting password (give it to her directly); otherwise a random one is emailed, so mail must work by then. Either way she must change it at first sign-in. Later starts ignore these.
- **Paystack:** `PAYSTACK_SECRETKEY` (the test key until launch, then the live one; it also verifies webhook signatures) and `PAYSTACK_CALLBACKURL` (the confirmation page, with `{ref}` where the order ref goes).
- **Cloudinary:** `CLOUDINARY_CLOUDNAME`, `CLOUDINARY_APIKEY`, `CLOUDINARY_APISECRET` (console, Settings, API Keys). Free plan: 25 credits a month; 1 credit is 1 GB of storage, 1 GB of bandwidth or 1,000 transformations.
- **Brevo:** add her Gmail as a sender (Senders & IP) and confirm it, then copy the SMTP login and create an SMTP key (Settings, SMTP & API) for `SMTP_USERNAME` and `SMTP_PASSWORD`. Host and port default to `smtp-relay.brevo.com:587`. Without her own domain, Brevo sends from an `@brevosend.com` address with her name, and replies go to `SMTP_REPLYTO`. Before launch, place a test order and check the emails land in Gmail, Yahoo and Outlook inboxes, not spam.
- **Still open:** CORS allows every origin (`config/WebConfig`). Narrow it to `https://queensgallery.elpis.cc` (plus `http://localhost:5173` for development).

## Backups

The `backup` service runs `pg_dump` every 24 hours into `api/backups/queensgallery-<date>.dump` and deletes dumps older than 14 days (Prisma Postgres free has no backups of its own). Its log says `backup done` or `backup FAILED`: `docker compose logs backup`. Restore with `pg_restore --clean --no-owner -d "<postgres url>" <file>`. Copy a dump off the server now and then.

## Resources

The API container is capped at 768 MB (the JVM uses up to 70% of it); the backup at 256 MB. The server had about 6 GB free when checked. Logs rotate at 10 MB × 3.

## Routes

Routes are `/{stage}/...`, e.g. `/prod/product`. The exceptions are `/health` (Docker's healthcheck; not written to the audit log), `/docs`, `/swagger-ui.html`, `/v3/api-docs` and `/webhook/paystack`.

## Scheduled jobs

None yet. `SchedulerKeyGuard` and `scheduler.key` are kept for the first one: it runs when a cron call hits its route with the header `X-Dispatch-Key: <scheduler.key>`.

## Migrations

SQL lives in `src/main/resources/db/migration/V<n>__<name>.sql`, applied in version order by Flyway on startup. The latest is `V11__admin_session.sql`; V10 is data only (the catalogue). Keep new migrations additive so a running container survives them.

## Lambda (fallback)

The template's Lambda packaging still works: `./gradlew clean lambdaZip` gives `build/distributions/queensgallery-<version>-lambda.zip` (handler `com.queensgallery.lambda.LambdaHandler::handleRequest`, settings in a Secrets Manager secret `queensgallery/<stage>` with the bare property names).
