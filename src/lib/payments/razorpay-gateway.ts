import Razorpay from "razorpay";
import crypto from "crypto";
import type { PaymentGateway } from "./types";

export function createRazorpayGateway(keyId: string, keySecret: string): PaymentGateway {
  const client = new Razorpay({ key_id: keyId, key_secret: keySecret });

  return {
    name: "razorpay",
    isStub: false,
    publicKeyId: keyId,

    async createOrder({ amountPaise, receipt }) {
      const order = await client.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt,
      });
      return {
        gatewayOrderId: order.id,
        amountPaise: Number(order.amount),
        currency: order.currency,
      };
    },

    // Razorpay's documented checkout signature scheme: HMAC-SHA256 of
    // "order_id|payment_id" signed with the account's key secret. This is
    // computed server-side only — the secret never reaches the browser.
    verifySignature({ gatewayOrderId, gatewayPaymentId, signature }) {
      const expected = crypto
        .createHmac("sha256", keySecret)
        .update(`${gatewayOrderId}|${gatewayPaymentId}`)
        .digest("hex");
      return expected === signature;
    },

    async fetchPaymentMethod(paymentId) {
      try {
        const payment = await client.payments.fetch(paymentId);
        return (payment.method as string | undefined) ?? null;
      } catch {
        return null;
      }
    },
  };
}
