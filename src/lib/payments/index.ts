import { createRazorpayGateway } from "./razorpay-gateway";
import { stubGateway } from "./stub-gateway";
import type { PaymentGateway } from "./types";

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

export const gateway: PaymentGateway =
  keyId && keySecret ? createRazorpayGateway(keyId, keySecret) : stubGateway;

export type { PaymentGateway, GatewayOrder, VerifyInput } from "./types";
export { simulateStubPayment } from "./stub-gateway";
