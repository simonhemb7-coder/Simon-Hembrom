import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireUser } from "@/lib/api-auth";
import { getStubGateway } from "@/lib/payments/gateway";

const schema = z.object({ orderId: z.string().min(1) });

/**
 * Dev-only helper that stands in for the Razorpay Checkout round-trip when no
 * real API keys are configured. It generates a payment id and signs it with
 * the same HMAC scheme the real gateway uses, so /api/orders/verify performs
 * the exact same signature check either way — nothing about verification is
 * skipped for the stub path.
 */
export const POST = apiHandler(async (req: NextRequest) => {
  const session = await requireUser();
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "orderId is required.");

  const order = await prisma.order.findUnique({ where: { id: parsed.data.orderId } });
  if (!order || order.userId !== session.sub) {
    throw new ApiError(404, "Order not found.");
  }
  if (!order.gatewayOrderId) {
    throw new ApiError(400, "Order is not ready for payment.");
  }

  const gateway = getStubGateway();
  const gatewayPaymentId = `pay_stub_${crypto.randomBytes(6).toString("hex")}`;
  const signature = gateway.signStubPayment(order.gatewayOrderId, gatewayPaymentId);

  return NextResponse.json({ gatewayPaymentId, signature });
});
