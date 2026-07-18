import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";
import { simulatePaymentSchema } from "@/lib/validation/orders";
import { finalizeOrderSuccess, markOrderFailed } from "@/lib/orders";
import { gateway, simulateStubPayment } from "@/lib/payments";

// Test-mode only: stands in for the browser round-trip through a real
// gateway's checkout widget. Still runs the same signature verification the
// real /verify route runs — only the source of the "payment" is simulated.
export const POST = withApi(async (req, { params }) => {
  const user = await requireUser(["STUDENT"]);
  const { orderNumber } = await params;
  const body = simulatePaymentSchema.parse(await req.json());

  if (!gateway.isStub) {
    throw new ApiError(400, "A live payment gateway is configured — use real checkout instead of the simulator.");
  }

  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order || order.userId !== user.id) throw new ApiError(404, "Order not found.");
  if (order.status !== "CREATED") throw new ApiError(409, "This order has already been processed.");
  if (!order.gatewayOrderId) throw new ApiError(500, "Order is missing gateway details.");

  if (body.outcome === "failure") {
    await markOrderFailed(order.id, "Simulated payment failure (test mode).", body.method);
    return NextResponse.json({ status: "FAILED" });
  }

  const { gatewayPaymentId, signature } = simulateStubPayment(order.gatewayOrderId);
  const valid = gateway.verifySignature({ gatewayOrderId: order.gatewayOrderId, gatewayPaymentId, signature });
  if (!valid) {
    await markOrderFailed(order.id, "Payment signature verification failed.", null);
    throw new ApiError(400, "Payment verification failed. Please try again.");
  }

  await finalizeOrderSuccess(order.id, { gatewayPaymentId, signature, method: body.method });

  return NextResponse.json({ status: "PAID" });
});
