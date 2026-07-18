import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";
import { verifyPaymentSchema } from "@/lib/validation/orders";
import { finalizeOrderSuccess, markOrderFailed } from "@/lib/orders";
import { gateway } from "@/lib/payments";

// Used by the real Razorpay checkout flow: the client hands us the
// payment id + signature it got back from Razorpay's widget, and we verify
// that signature server-side before ever marking an order paid.
export const POST = withApi(async (req, { params }) => {
  const user = await requireUser(["STUDENT"]);
  const { orderNumber } = await params;
  const body = verifyPaymentSchema.parse(await req.json());

  if (gateway.isStub) {
    throw new ApiError(400, "No live payment gateway is configured — use the test payment simulator instead.");
  }

  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order || order.userId !== user.id) throw new ApiError(404, "Order not found.");
  if (order.status !== "CREATED") throw new ApiError(409, "This order has already been processed.");
  if (!order.gatewayOrderId) throw new ApiError(500, "Order is missing gateway details.");

  const valid = gateway.verifySignature({
    gatewayOrderId: order.gatewayOrderId,
    gatewayPaymentId: body.gatewayPaymentId,
    signature: body.gatewaySignature,
  });

  if (!valid) {
    await markOrderFailed(order.id, "Payment signature verification failed.", null);
    throw new ApiError(400, "Payment verification failed. Please try again.");
  }

  const method = (await gateway.fetchPaymentMethod(body.gatewayPaymentId)) ?? "card";
  await finalizeOrderSuccess(order.id, {
    gatewayPaymentId: body.gatewayPaymentId,
    signature: body.gatewaySignature,
    method,
  });

  return NextResponse.json({ status: "PAID" });
});
