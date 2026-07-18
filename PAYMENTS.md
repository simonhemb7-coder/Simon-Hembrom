# Payments

Digital University uses **Razorpay** in **test/sandbox mode** for course
checkout. This document covers how the integration is built, how to plug in
real test keys, and what changes are needed to go live.

## Why Razorpay

Razorpay's checkout widget natively supports UPI, cards, and netbanking —
the payment methods Indian learners actually use — and its test mode is free
to set up with no business verification required. Stripe test mode would
work too, but Razorpay's UPI-first UX is the better fit for this app's
INR-primary pricing.

## How it's built

### The gateway interface

`src/lib/payments/types.ts` defines a `PaymentGateway` interface:

```ts
interface PaymentGateway {
  readonly name: string;
  readonly isStub: boolean;
  readonly publicKeyId: string | null;
  createOrder(input: { amountPaise: number; receipt: string }): Promise<GatewayOrder>;
  verifySignature(input: VerifyInput): boolean;
  fetchPaymentMethod(paymentId: string): Promise<string | null>;
}
```

Two implementations exist:

- **`src/lib/payments/razorpay-gateway.ts`** — the real Razorpay client,
  using the official `razorpay` npm SDK for order creation and Node's
  `crypto` module to verify the checkout signature server-side.
- **`src/lib/payments/stub-gateway.ts`** — a local stub used automatically
  when `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET` aren't set. It mints fake
  gateway order/payment IDs and signs them with a local-only secret, so the
  **exact same signature-verification code path** runs regardless of which
  gateway is active — the stub doesn't bypass verification, it just stands
  in for the browser round-trip through Razorpay's checkout widget.

`src/lib/payments/index.ts` picks whichever implementation is configured, so
the rest of the app (checkout UI, order records, invoices, revenue
dashboards) never branches on real-vs-stub.

### The order flow

1. **`POST /api/orders`** — server creates an `Order` row (status `CREATED`)
   with the amount, 18% GST itemized, platform fee, and instructor payout
   share, then asks the gateway to create a matching gateway-side order.
2. **Client-side checkout** — with real keys configured, the browser loads
   Razorpay's `checkout.js` and opens the widget with the gateway order ID.
   Without real keys, the UI shows an in-app **test payment simulator**
   (pick a method, click Simulate success/failure) instead of the widget.
3. **`POST /api/orders/[orderNumber]/verify`** (real gateway) — the client
   hands the server the `razorpay_payment_id` and `razorpay_signature` it
   got back from the widget. **The server independently recomputes the
   expected signature from the order id + payment id, signed with the
   account's key secret, and only proceeds if it matches.** A client-side
   "payment succeeded" callback is never trusted on its own — this
   signature check is what actually marks an order paid.
   `POST /api/orders/[orderNumber]/simulate` is the stub-mode equivalent: it
   generates a self-consistent signature via the stub gateway and runs it
   through the identical verification call.
4. **Atomic unlock** — on a verified success, the order status update and
   the student's course enrollment (all courses in a bundle, if
   applicable) happen inside one `prisma.$transaction`. A failed or
   unverified payment never creates a partial enrollment.
5. **Order history & invoices** — every attempt (paid or failed) is a
   persisted `Order` row with amount, GST, payment method, gateway
   order/payment IDs, and status/timestamps, visible to the student under
   "Order History" and to admins on the revenue dashboard's transactions
   table.

## Environment variables

See `.env.example`. For payments specifically:

```bash
RAZORPAY_KEY_ID=""             # server-side, never sent to the browser
RAZORPAY_KEY_SECRET=""         # server-side only — used to sign/verify
NEXT_PUBLIC_RAZORPAY_KEY_ID=""  # same key id, exposed to the checkout widget
```

Leave all three blank to run against the stub gateway — no signup needed.

## Getting real test keys

1. Create a free account at [dashboard.razorpay.com](https://dashboard.razorpay.com).
2. Make sure **Test Mode** is enabled (toggle in the dashboard header).
3. Go to **Settings → API Keys** and generate a test key pair.
4. Copy the Key ID into both `RAZORPAY_KEY_ID` and
   `NEXT_PUBLIC_RAZORPAY_KEY_ID`, and the Key Secret into
   `RAZORPAY_KEY_SECRET`, in your `.env`.
5. Restart the dev server. Checkout will now open the real Razorpay test
   widget — use Razorpay's [published test card/UPI numbers](https://razorpay.com/docs/payments/payments/test-mode/)
   to simulate a payment.

## Going live

1. Switch the dashboard out of Test Mode and generate **live** API keys.
2. Replace the env vars with the live key id/secret (ideally via your
   hosting provider's secret manager, not a committed `.env` file).
3. Register a **webhook endpoint** in the Razorpay dashboard (Settings →
   Webhooks) pointing at a new route handler that verifies the
   `X-Razorpay-Signature` header against the webhook secret — this is a
   defense-in-depth measure recommended for production so payment status
   updates aren't solely dependent on the client completing the `/verify`
   call (e.g. if the user closes the tab right after paying).
4. Confirm HTTPS is enforced everywhere checkout runs — Razorpay requires it
   in live mode.
5. Re-check GST configuration with your actual registered GST number/rate
   if it differs from the flat 18% used here.

## PCI / compliance notes

- This app **never handles, stores, or logs raw card, UPI, or bank details**
  at any point, in test or live mode. Card entry happens entirely inside
  Razorpay's hosted checkout iframe/widget — the server only ever sees an
  opaque `payment_id` and a signature.
- Only the following payment-related fields are persisted: amount, GST
  breakdown, payment **method** (e.g. `upi`, `card`), gateway order/payment
  IDs, status, and timestamps. No card numbers, CVVs, or bank credentials
  ever reach the database or application logs.
- Because raw cardholder data never touches this server, the app stays out
  of PCI-DSS scope for card data (Razorpay, as the payment processor, carries
  that compliance burden) — this holds as long as checkout continues to go
  through Razorpay's hosted widget rather than a custom card form.
