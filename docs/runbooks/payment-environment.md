# Payment environment configuration

Kind Robots is self-hosted, not a PaaS. Production runs on the Alexandria Unraid
host as the template-managed `KindRobots` DockerMan container — it does **not**
load `/mnt/user/appdata/kind_robots/.env` into the running app container (see
[admin-token-rotation.md](./admin-token-rotation.md)). Routine production
deploys run through the guarded Unraid User Script
(`scripts/unraid-user-script.sh` → `scripts/deploy-unraid.sh`, documented in
[unraid-auto-deploy.md](./unraid-auto-deploy.md)), **not** the Unraid Force
Update button and **not** `docker compose`. When you change a payment variable
in production, update it in the Unraid DockerMan template for `KindRobots` (and
recreate the container so the new env takes effect), and keep
`/mnt/user/appdata/kind_robots/.env` in step for host scripts.

For local or reference Docker Compose deployments, `docker-compose.yml` gives
both the `migrate` and `kind-robots` services
`env_file: ${KIND_ROBOTS_ENV_FILE:-.env}`, so runtime secrets come from `.env`
beside `docker-compose.yml`. Because `docker-compose.yml` also interpolates
`${MIGRATION_DATABASE_URL:?...}` for the one-shot `migrate` service (even on
`docker compose pull`), export `MIGRATION_DATABASE_URL` in your shell — never
add it to `.env` (see
[migration-credential-boundary.md](./migration-credential-boundary.md)) — before
running `docker compose pull && docker compose up -d`. `.env*` is gitignored;
nothing in it ever reaches the repo. A committed template with placeholder
values lives at [`.env.example`](../../.env.example).

## An inconsistency worth knowing about

Every other integration's secret (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`,
`GITHUB_TOKEN`, `BREVO_API_KEY`, …) is wired through `nuxt.config.ts`'s
`runtimeConfig` block, which reads `process.env` once at startup and exposes
the result via `useRuntimeConfig()`. **Stripe and Printful are not.** Every
Stripe route and `server/utils/podVendorClient.ts` reads
`process.env.STRIPE_*` / `process.env.PRINTFUL_*` directly, at request time,
with no entry in `runtimeConfig` at all.

This works — Nitro server routes can read `process.env` directly — but it
means these five variables are undiscoverable from `nuxt.config.ts` and were,
until this document, tribal knowledge recoverable only by grepping
`process.env.STRIPE` / `process.env.PRINTFUL`. This doc and `.env.example`
are the fix for the _discoverability_ gap. The `runtimeConfig` inconsistency
itself is left as-is — refactoring Stripe/Printful onto `runtimeConfig` is a
separate, larger change or refactor task, not a doc-provisioning one, and is
out of scope here.

## Payment variables

### `STRIPE_SECRET_KEY`

- **For:** Stripe API secret key. Constructs the `Stripe` client used to
  create Checkout Sessions, look up sessions, create/cancel subscriptions,
  and verify webhook signatures.
- **Read by:** every route under `server/api/stripe/` and both routes under
  `server/api/store/` that create a Checkout Session:
  - `server/api/stripe/checkout.post.ts`
  - `server/api/stripe/subscribe.post.ts`
  - `server/api/stripe/webhook.post.ts`
  - `server/api/stripe/checkout-status.get.ts`
  - `server/api/stripe/cancel-subscription.post.ts`
  - `server/api/stripe/billing-portal.post.ts`
  - `server/api/stripe/topup.post.ts`
  - `server/api/store/pod-checkout.post.ts` (orphaned/unreachable route, see
    its file header — kept for a possible future POD SKU flow)
  - `server/api/store/product-checkout.post.ts`
- **Missing-value behavior:** every one of the routes above guards this in a
  local `getStripeClient()` helper and fails closed with a structured error
  before ever calling the Stripe SDK — no bare non-null assertion, no raw
  Stripe SDK error surfaces to the caller. Two equivalent shapes exist:
  - `subscribe.post.ts` throws a plain `Error` with a `.statusCode = 500`
    property attached.
  - Every other route (`checkout.post.ts`, `webhook.post.ts`,
    `checkout-status.get.ts`, `cancel-subscription.post.ts`,
    `billing-portal.post.ts`, `topup.post.ts`, `pod-checkout.post.ts`,
    `product-checkout.post.ts`) throws h3's
    `createError({ statusCode: 500, message: 'Stripe secret key is not
configured' })`.

  Both shapes are caught by each route's own top-level `try/catch`, passed
  through `server/utils/error.ts`'s `errorHandler()`, and returned to the
  caller as a structured `{ success: false, message, statusCode: 500 }`
  response (webhook's outer catch defaults the fallback status to 400, but
  since `createError` always sets `statusCode: 500` here, that fallback is
  never actually hit for this particular failure). **No gap found**:
  digital-storefront/t-039 fixed `subscribe.post.ts`'s previous bare
  `process.env.STRIPE_SECRET_KEY!` non-null assertion specifically so it would
  match this pattern, and as of this audit every other Stripe/store route
  already matched it independently — there was nothing left to fix.

### `STRIPE_WEBHOOK_SECRET`

- **For:** verifies the `Stripe-Signature` header on inbound webhook
  deliveries (`stripe.webhooks.constructEvent`), so `webhook.post.ts` only
  acts on events that genuinely came from Stripe.
- **Read by:** `server/api/stripe/webhook.post.ts` only.
- **Missing-value behavior:** guarded explicitly before signature
  verification — `createError({ statusCode: 500, message: 'Stripe webhook
secret is not configured' })`, caught by the route's own `try/catch` and
  returned as a structured `{ success: false, message }` response. No gap.

### `STRIPE_PRICE_ID`

- **For:** the Stripe Price ID for the **Patron membership at $9 USD/month**
  with **1,000 paid tokens per successfully paid monthly invoice**. Create a
  $9 recurring monthly Price under the Patron product in the **Kind Robots**
  Stripe account, first in test mode and later separately in live mode. Stripe
  Price amounts are immutable: do not reuse the old $5 Price ID. Updating
  `STRIPE_PRICE_ID` affects **new checkouts**, not existing subscriptions.
  Migrate any existing $5 subscriptions deliberately in Stripe (including
  proration/customer notices), rather than assuming the environment variable
  changes their charges.
- **Read by:**
  - `server/api/stripe/subscribe.post.ts` (via `getSubscriptionPriceId()`).
  - `server/api/stripe/cancel-subscription.post.ts` (to compute the paid-through
    period end for the Patron subscription).
  - `server/api/stripe/webhook.post.ts` (to verify Patron checkout sessions,
    grant 1,000 paid tokens on paid Patron invoices, and read subscription
    period-end dates).
- **Missing-value behavior:** `subscribe.post.ts`, `cancel-subscription.post.ts`,
  and `webhook.post.ts`'s paid-invoice handler all fail closed with a structured
  500 error when unset, and checkout-session activation skips activating Patron
  membership if `STRIPE_PRICE_ID` is absent or does not match the subscription
  item price.

### `PRINTFUL_API_KEY`

- **For:** Printful Private Token / OAuth2 Bearer token, authenticating
  print-on-demand order submission to Printful's Sync-Order API.
- **Read by:** `server/utils/podVendorClient.ts` (`isConfigured()`,
  `submitPodOrder()`, `isPodVendorConfigured()`).
- **Missing-value behavior:** **not an error path — a deliberate no-op.**
  No Printful account/API key has been provisioned yet
  (digital-storefront/t-015, still `needs-human`). `isPodVendorConfigured()`
  returns `false` when unset, and callers (the webhook's PrintJob creation)
  use that to skip attempting submission entirely rather than throwing on
  every checkout. If a caller invokes `submitPodOrder()` directly without
  checking first, it throws `PodVendorNotConfiguredError` (a clear, typed
  error, not a raw fetch failure) — see the doc comment at the top of
  `podVendorClient.ts`.

### `PRINTFUL_STORE_ID`

- **For:** the Printful store id passed as the `X-PF-Store-Id` header on the
  Sync-Order create call.
- **Read by:** `server/utils/podVendorClient.ts` (`submitPodOrder()`) only.
- **Missing-value behavior:** soft — if unset, the `X-PF-Store-Id` header is
  simply omitted (`...(storeId ? { 'X-PF-Store-Id': storeId } : {})`) and the
  request proceeds. Only matters once `PRINTFUL_API_KEY` is also set and a
  real submission is attempted; Printful's own API would reject/misroute the
  request without it, not this codebase.

## Related, non-payment-secret variable worth flagging: `BASE_URL`

`server/api/stripe/subscribe.post.ts` and
`server/api/stripe/billing-portal.post.ts` prefer `process.env.APP_BASE_URL` and
fall back to `process.env.BASE_URL`, validating that the return URL is a valid
HTTPS URL (or `localhost` / `127.0.0.1` in local dev) and failing closed with a
structured 500 when missing or invalid.

The remaining Checkout-Session routes — `server/api/stripe/checkout.post.ts`,
`server/api/stripe/topup.post.ts`, `server/api/store/pod-checkout.post.ts`, and
`server/api/store/product-checkout.post.ts` — still build their
`success_url`/`cancel_url` from `process.env.BASE_URL` directly (e.g.
`` `${process.env.BASE_URL}/sanctuary?manaTopup=success` ``). This is a
**different** env var from `APP_BASE_URL`, which is wired through
`runtimeConfig.public.appBaseUrl` and used across the rest of the app. On those
four routes `BASE_URL` has no explicit guard: if unset, the redirect URLs Stripe
receives start with `"undefined/..."`, which Stripe's API rejects as an invalid
URL. Both `APP_BASE_URL` and `BASE_URL` therefore remain in `.env.example` until
those remaining routes are unified onto `APP_BASE_URL`.

## Where the values themselves come from

Real values are Silas's — Stripe dashboard (API keys, webhook signing
secret, price id) and, once provisioned, a Printful account. No real value
for any of the above has ever been in this repo; do not add one. On Alexandria
production, set them in the `KindRobots` Unraid DockerMan template (and keep
`.env` in step for host scripts); on Docker Compose or local dev hosts, set them
in the untracked `.env` file only.
