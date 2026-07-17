import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireUser } from "@/lib/api-auth";
import { getGateway } from "@/lib/payments/gateway";
import { EnrollmentSource, PaymentMethod } from "@prisma/client";

const verifySchema = z.union([
  z.object({
    orderId: z.string().min(1),
    failed: z.literal(true),
    reason: z.string().optional(),
  }),
  z.object({
    orderId: z.string().min(1),
    gatewayPaymentId: z.string().min(1),
    signature: z.string().min(1),
    paymentMethod: z.enum(["CARD", "UPI", "NETBANKING", "WALLET"]).optional(),
  }),
]);

export const POST = apiHandler(async (req: NextRequest) => {
  const session = await requireUser();
  const body = await req.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, "Invalid verification payload.");
  }

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.orderId },
    include: { items: { include: { course: true } } },
  });
  if (!order || order.userId !== session.sub) {
    throw new ApiError(404, "Order not found.");
  }
  if (order.status !== "CREATED") {
    return NextResponse.json({ status: order.status });
  }

  if ("failed" in parsed.data) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "FAILED", failureReason: parsed.data.reason ?? "Payment was not completed." },
    });
    return NextResponse.json({ status: "FAILED" });
  }

  const { gatewayPaymentId, signature, paymentMethod } = parsed.data;
  const gateway = getGateway();

  if (!order.gatewayOrderId) {
    throw new ApiError(500, "Order is missing a gateway reference.");
  }

  const valid = gateway.verifyPaymentSignature({
    gatewayOrderId: order.gatewayOrderId,
    gatewayPaymentId,
    signature,
  });

  if (!valid) {
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "FAILED", failureReason: "Signature verification failed." },
    });
    throw new ApiError(400, "Payment verification failed. No charge was applied.");
  }

  const course = order.items[0]?.course;
  if (!course) {
    throw new ApiError(500, "Order has no items.");
  }

  const courseIdsToUnlock = course.isBundle
    ? [
        course.id,
        ...(
          await prisma.course.findUnique({
            where: { id: course.id },
            select: { bundleItems: { select: { id: true } } },
          })
        )?.bundleItems.map((c) => c.id) ?? [],
      ]
    : [course.id];

  await prisma.$transaction([
    prisma.order.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        gatewayPaymentId,
        gatewaySignature: signature,
        paymentMethod: (paymentMethod as PaymentMethod) ?? "CARD",
        paidAt: new Date(),
      },
    }),
    ...courseIdsToUnlock.map((courseId) =>
      prisma.enrollment.upsert({
        where: { studentId_courseId: { studentId: session.sub, courseId } },
        update: {},
        create: {
          studentId: session.sub,
          courseId,
          source:
            courseId === course.id
              ? EnrollmentSource.PURCHASE
              : EnrollmentSource.BUNDLE,
        },
      })
    ),
  ]);

  return NextResponse.json({ status: "PAID" });
});
