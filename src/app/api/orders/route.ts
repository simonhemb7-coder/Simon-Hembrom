import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/api-auth";
import { apiHandler, ApiError } from "@/lib/api-auth";
import { computeGst } from "@/lib/utils";
import { getGateway } from "@/lib/payments/gateway";

const createOrderSchema = z.object({
  courseId: z.string().min(1),
});

// Create a payment order for a paid course. The actual "unlock" only ever
// happens after server-side signature verification in /api/orders/verify.
export const POST = apiHandler(async (req: NextRequest) => {
  const session = await requireUser();
  const body = await req.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, "A courseId is required.");
  }

  const course = await prisma.course.findUnique({ where: { id: parsed.data.courseId } });
  if (!course || !course.published) {
    throw new ApiError(404, "Course not found.");
  }
  if (course.isFree) {
    throw new ApiError(400, "This course is free — enroll directly instead of paying.");
  }

  const existing = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: session.sub, courseId: course.id } },
  });
  if (existing) {
    throw new ApiError(409, "You're already enrolled in this course.");
  }

  const { gstPaise, totalPaise } = computeGst(course.priceInPaise);

  const order = await prisma.order.create({
    data: {
      userId: session.sub,
      subtotalPaise: course.priceInPaise,
      gstPaise,
      totalPaise,
      items: { create: [{ courseId: course.id, unitPriceInPaise: course.priceInPaise }] },
    },
  });

  const gateway = getGateway();
  const gatewayOrder = await gateway.createOrder({
    amountPaise: totalPaise,
    receipt: order.id,
  });

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { gatewayOrderId: gatewayOrder.gatewayOrderId },
  });

  return NextResponse.json({
    order: {
      id: updated.id,
      subtotalPaise: updated.subtotalPaise,
      gstPaise: updated.gstPaise,
      totalPaise: updated.totalPaise,
      gatewayOrderId: updated.gatewayOrderId,
    },
    course: { id: course.id, title: course.title },
    stub: gatewayOrder.stub,
    razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? null,
  });
});
