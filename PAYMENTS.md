# Payments

This app integrates **Razorpay** in **test mode**, chosen over Stripe
because it fits the Indian-market UX (UPI, cards, netbanking) and pricing
(INR, GST) the rest of the app is built around.

## How it's wired up

- `src/lib/payments/gateway.ts` defines a small `PaymentGateway` interface
  (`createOrder`, `verifyPaymentSignature`, `verifyWebhookSignature`) with
  two implementations:
  - `RazorpayGateway` — the real Razorpay SDK, used automatically when
    `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set.
  - `StubGateway` — used automatically when those env vars are **not** set,
    so the full checkout UI, order records, and invoices work out of the box
    with no keys. It still requires a valid HMAC signature on the simulated
    "payment" (`/api/orders/stub-pay` signs it the same way Razorpay would),
    so `/api/orders/verify` runs the *exact same verification code* for both
    paths — nothing about verification is special-cased or skipped for the
    stub.
- `getGateway()` picks the implementation once, lazily, based on env vars.

## Order flow

1. **`POST /api/orders`** (server-side, requires a logged-in student) —
   validates the course, computes the subtotal + 18% GST, creates an `Order`
   row with status `CREATED`, and asks the gateway to create a matching
   gateway-side order (`gatewayOrderId`).
2. **Client-side checkout** — for a real gateway, this opens the Razorpay
   Checkout widget (loaded via `checkout.razorpay.com/v1/checkout.js`) with
   the `gatewayOrderId`; for the stub gateway, the checkout page shows
   "Simulate successful payment" / "Simulate failed payment" buttons instead.
3. **`POST /api/orders/verify`** (server-side, non-negotiable) — on a
   reported success, this **recomputes the HMAC-SHA256 signature from the
   order id + payment id using the gateway's key secret and compares it** to
   what the client sent. An order is **only** ever marked `PAID` if that
   signature check passes; a client-reported success with a bad/missing
   signature is rejected and the order is marked `FAILED`. On success, the
   order update and the student's course `Enrollment` (including all courses
   in a bundle, if applicable) are written in a single `prisma.$transaction`,
   so a course is never partially unlocked.
4. **`POST /api/webhooks/razorpay`** — a second, independent confirmation
   path. Verifies `X-Razorpay-Signature` against the raw request body using
   `RAZORPAY_WEBHOOK_SECRET`, then marks the matching order `PAID`
   (idempotently, safe to call more than once). In production you'd register
   this URL under Razorpay → Settings → Webhooks for the `payment.captured`
   and `payment.failed` events, as a fallback for cases where the client
   never gets a chance to call `/api/orders/verify` (closed tab, network
   drop, etc.).

Amounts, GST (itemized separately, 18%), payment method, gateway order/payment
IDs, status, and timestamps are all persisted on `Order` / `OrderItem`
(`prisma/schema.prisma`). Students can review every order and its invoice
under **Orders** (`/orders`, `/orders/[id]`).

## Getting real test keys

1. Sign up / log in at [dashboard.razorpay.com](https://dashboard.razorpay.com).
2. Toggle **Test Mode** (top right of the dashboard).
3. Go to **Settings → API Keys** and generate a test key pair.
4. Go to **Settings → Webhooks**, add an endpoint pointing at
   `https://<your-deployed-url>/api/webhooks/razorpay`, subscribe to
   `payment.captured` and `payment.failed`, and copy the webhook secret it
   generates.

## Environment variables

Set these in `.env.local` (see `.env.example`):

```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=xxxxxxxxxxxxxxxx
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxxxxx   # same key id, exposed to the browser to open Checkout
```

Leaving all four blank is fine — the app runs on the stub gateway described
above.

## Going live

1. Repeat the steps above without toggling Test Mode, to get **live** keys
   and register a **live** webhook endpoint.
2. Set `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`
   / `NEXT_PUBLIC_RAZORPAY_KEY_ID` to the live values wherever the app is
   hosted. No code changes are required — `getGateway()` switches
   implementations automatically based on whether the keys are present.
3. Double-check the webhook URL is reachable from the public internet and
   registered for `payment.captured` / `payment.failed`.

## Compliance notes

- **No raw card data ever touches this app.** Card entry happens entirely
  inside Razorpay's hosted Checkout widget (an iframe); the app only ever
  receives an opaque `payment_id` and a signature. This app is intentionally
  never in PCI-DSS scope for cardholder data.
- Nothing in the codebase logs full payment payloads, card numbers, or
  gateway secrets — route handlers only log generic error messages
  (`console.error(err)` in `src/lib/api-auth.ts`'s `apiHandler` wrapper).
- `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` are server-only env
  vars (no `NEXT_PUBLIC_` prefix) and are never sent to the browser or
  included in client bundles.
- `.env.local` is git-ignored; `.env.example` documents required variables
  without real values so keys are never committed.
