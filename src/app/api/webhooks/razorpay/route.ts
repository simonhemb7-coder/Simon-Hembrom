import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getGateway } from "@/lib/payments/gateway";
import { EnrollmentSource } from "@prisma/client";

/**
 * Razorpay webhook receiver. Register this URL (Settings > Webhooks) for
 * `payment.captured` / `payment.failed` events in production. Verifies the
 * `X-Razorpay-Signature` header against the raw body using the webhook
 * secret before trusting anything in the payload — this is a second,
 * independent confirmation path in addition to the client-driven
 * /api/orders/verify flow, and is safe to call multiple times (idempotent).
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  const gateway = getGateway();
  if (!gateway.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  const payload = JSON.parse(rawBody);
  const event = payload.event;
  const paymentEntity = payload.payload?.payment?.entity;
  if (!paymentEntity?.order_id) {
    return NextResponse.json({ ok: true });
  }

  const order = await prisma.order.findFirst({
    where: { gatewayOrderId: paymentEntity.order_id },
    include: { items: { include: { course: true } } },
  });
  if (!order) {
    return NextResponse.json({ ok: true });
  }

  if (event === "payment.captured" && order.status === "CREATED") {
    const course = order.items[0]?.course;
    const courseIds = course?.isBundle
      ? [
          course.id,
          ...(
            await prisma.course.findUnique({
              where: { id: course.id },
              select: { bundleItems: { select: { id: true } } },
            })
          )?.bundleItems.map((c) => c.id) ?? [],
        ]
      : course
        ? [course.id]
        : [];

    await prisma.$transaction([
      prisma.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          gatewayPaymentId: paymentEntity.id,
          paidAt: new Date(),
        },
      }),
      ...courseIds.map((courseId) =>
        prisma.enrollment.upsert({
          where: { studentId_courseId: { studentId: order.userId, courseId } },
          update: {},
          create: {
            studentId: order.userId,
            courseId,
            source: courseId === course?.id ? EnrollmentSource.PURCHASE : EnrollmentSource.BUNDLE,
          },
        })
      ),
    ]);
  } else if (event === "payment.failed" && order.status === "CREATED") {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "FAILED", failureReason: "Payment failed at gateway." },
    });
  }

  return NextResponse.json({ ok: true });
}
