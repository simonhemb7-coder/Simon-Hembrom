import crypto from "crypto";
import { randomUUID } from "crypto";
import type { PaymentGateway } from "./types";

// Only ever used when no real Razorpay keys are configured. This secret
// never leaves the server and signs nothing real — it exists purely so the
// stub gateway's "signature verification" step exercises the exact same
// code path a real gateway callback would, instead of being special-cased.
const STUB_SECRET = "stub-local-dev-secret-not-used-for-real-payments";

function sign(gatewayOrderId: string, gatewayPaymentId: string): string {
  return crypto.createHmac("sha256", STUB_SECRET).update(`${gatewayOrderId}|${gatewayPaymentId}`).digest("hex");
}

export const stubGateway: PaymentGateway = {
  name: "stub",
  isStub: true,
  publicKeyId: null,

  async createOrder({ amountPaise }) {
    return {
      gatewayOrderId: `order_stub_${randomUUID().replace(/-/g, "").slice(0, 18)}`,
      amountPaise,
      currency: "INR",
    };
  },

  verifySignature({ gatewayOrderId, gatewayPaymentId, signature }) {
    return sign(gatewayOrderId, gatewayPaymentId) === signature;
  },

  async fetchPaymentMethod() {
    return null;
  },
};

/**
 * Stands in for the browser round-trip through a real gateway's checkout
 * widget: mints a fake payment id and signs it exactly like the real
 * verification step expects. Used only by the test payment simulator UI.
 */
export function simulateStubPayment(gatewayOrderId: string) {
  const gatewayPaymentId = `pay_stub_${randomUUID().replace(/-/g, "").slice(0, 18)}`;
  return { gatewayPaymentId, signature: sign(gatewayOrderId, gatewayPaymentId) };
}
