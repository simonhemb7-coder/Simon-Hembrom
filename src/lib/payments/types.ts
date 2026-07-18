export interface GatewayOrder {
  gatewayOrderId: string;
  amountPaise: number;
  currency: string;
}

export interface VerifyInput {
  gatewayOrderId: string;
  gatewayPaymentId: string;
  signature: string;
}

/**
 * Every payment gateway integration implements this — real Razorpay client
 * or the local stub — so the rest of the app (checkout, order records,
 * invoices) never branches on which one is active.
 */
export interface PaymentGateway {
  readonly name: string;
  readonly isStub: boolean;
  readonly publicKeyId: string | null;
  createOrder(input: { amountPaise: number; receipt: string }): Promise<GatewayOrder>;
  verifySignature(input: VerifyInput): boolean;
  fetchPaymentMethod(paymentId: string): Promise<string | null>;
}
