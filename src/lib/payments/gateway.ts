import crypto from "crypto";
import Razorpay from "razorpay";

export type CreateOrderResult = {
  gatewayOrderId: string;
  amountPaise: number;
  currency: string;
  /** true when running against the stubbed gateway (no real keys configured) */
  stub: boolean;
};

export type VerifyPaymentInput = {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
};

export interface PaymentGateway {
  readonly isStub: boolean;
  createOrder(input: { amountPaise: number; receipt: string }): Promise<CreateOrderResult>;
  verifyPaymentSignature(input: VerifyPaymentInput): boolean;
  verifyWebhookSignature(rawBody: string, signature: string | null): boolean;
}

/**
 * Real Razorpay test/live-mode gateway. Selected automatically when
 * RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are present in the environment.
 */
class RazorpayGateway implements PaymentGateway {
  readonly isStub = false;
  private client: Razorpay;
  private keySecret: string;
  private webhookSecret: string;

  constructor(keyId: string, keySecret: string, webhookSecret: string) {
    this.client = new Razorpay({ key_id: keyId, key_secret: keySecret });
    this.keySecret = keySecret;
    this.webhookSecret = webhookSecret;
  }

  async createOrder({ amountPaise, receipt }: { amountPaise: number; receipt: string }) {
    const order = await this.client.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt,
    });
    return {
      gatewayOrderId: order.id,
      amountPaise,
      currency: "INR",
      stub: false,
    };
  }

  verifyPaymentSignature({ gatewayOrderId, gatewayPaymentId, signature }: VerifyPaymentInput) {
    const expected = crypto
      .createHmac("sha256", this.keySecret)
      .update(`${gatewayOrderId}|${gatewayPaymentId}`)
      .digest("hex");
    return timingSafeEqual(expected, signature);
  }

  verifyWebhookSignature(rawBody: string, signature: string | null) {
    if (!signature || !this.webhookSecret) return false;
    const expected = crypto
      .createHmac("sha256", this.webhookSecret)
      .update(rawBody)
      .digest("hex");
    return timingSafeEqual(expected, signature);
  }
}

/**
 * Stubbed gateway used when no Razorpay keys are configured, so the full
 * checkout UI, order records, and invoices work end-to-end without real
 * credentials. It still requires a valid HMAC signature on "payment" callbacks
 * — the checkout page simulates a gateway round-trip via /api/orders/simulate
 * rather than skipping verification — so swapping in real keys later requires
 * no changes to the order-verification code path.
 */
class StubGateway implements PaymentGateway {
  readonly isStub = true;
  private secret = process.env.JWT_SECRET ?? "dev-stub-secret";

  async createOrder({ amountPaise, receipt }: { amountPaise: number; receipt: string }) {
    return {
      gatewayOrderId: `order_stub_${receipt}_${crypto.randomBytes(6).toString("hex")}`,
      amountPaise,
      currency: "INR",
      stub: true,
    };
  }

  signStubPayment(gatewayOrderId: string, gatewayPaymentId: string) {
    return crypto
      .createHmac("sha256", this.secret)
      .update(`${gatewayOrderId}|${gatewayPaymentId}`)
      .digest("hex");
  }

  verifyPaymentSignature({ gatewayOrderId, gatewayPaymentId, signature }: VerifyPaymentInput) {
    const expected = this.signStubPayment(gatewayOrderId, gatewayPaymentId);
    return timingSafeEqual(expected, signature);
  }

  verifyWebhookSignature(rawBody: string, signature: string | null) {
    if (!signature) return false;
    const expected = crypto.createHmac("sha256", this.secret).update(rawBody).digest("hex");
    return timingSafeEqual(expected, signature);
  }
}

function timingSafeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

let cached: PaymentGateway | null = null;

export function getGateway(): PaymentGateway {
  if (cached) return cached;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
  cached =
    keyId && keySecret
      ? new RazorpayGateway(keyId, keySecret, webhookSecret)
      : new StubGateway();
  return cached;
}

export function getStubGateway(): StubGateway {
  const gw = getGateway();
  if (!(gw instanceof StubGateway)) {
    throw new Error("Stub-only endpoint called while a real gateway is configured");
  }
  return gw;
}
