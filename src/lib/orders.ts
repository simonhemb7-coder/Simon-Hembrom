import { prisma } from "./db";
import { ApiError } from "./api-utils";
import { computeOrderPricing } from "./pricing";
import { gateway } from "./payments";

export async function createOrderForCourse(userId: string, courseSlug: string) {
  const course = await prisma.course.findUnique({ where: { slug: courseSlug } });
  if (!course || !course.published) throw new ApiError(404, "Course not found.");
  if (course.isFree) throw new ApiError(400, "This course is free — enroll directly instead of checking out.");

  const existing = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: course.id } },
  });
  if (existing) throw new ApiError(409, "You already have access to this course.");

  const pricing = computeOrderPricing(course.priceInPaise);
  const orderNumber = `DU-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}`;

  const order = await prisma.order.create({
    data: {
      orderNumber,
      userId,
      status: "CREATED",
      subtotalPaise: pricing.subtotalPaise,
      gstPaise: pricing.gstPaise,
      totalPaise: pricing.totalPaise,
      platformFeePaise: pricing.platformFeePaise,
      instructorPayoutPaise: pricing.instructorPayoutPaise,
      items: {
        create: { courseId: course.id, titleSnapshot: course.title, priceInPaise: course.priceInPaise },
      },
    },
  });

  const gatewayOrder = await gateway.createOrder({ amountPaise: pricing.totalPaise, receipt: orderNumber });
  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { gatewayOrderId: gatewayOrder.gatewayOrderId },
  });

  return { order: updated, course, pricing };
}

/**
 * Marks an order PAID and unlocks the purchased course(s) in one
 * transaction — bundles unlock every course they include. Only called
 * after signature verification has already succeeded.
 */
export async function finalizeOrderSuccess(
  orderId: string,
  opts: { gatewayPaymentId: string; signature: string; method: string }
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.update({
      where: { id: orderId },
      data: {
        status: "PAID",
        gatewayPaymentId: opts.gatewayPaymentId,
        gatewaySignature: opts.signature,
        paymentMethod: opts.method,
        failureReason: null,
      },
      include: { items: true },
    });

    for (const item of order.items) {
      await tx.enrollment.upsert({
        where: { userId_courseId: { userId: order.userId, courseId: item.courseId } },
        update: {},
        create: { userId: order.userId, courseId: item.courseId },
      });

      const course = await tx.course.findUnique({
        where: { id: item.courseId },
        include: { bundleIncludes: true },
      });
      if (course?.isBundle) {
        for (const bundleItem of course.bundleIncludes) {
          await tx.enrollment.upsert({
            where: { userId_courseId: { userId: order.userId, courseId: bundleItem.includedCourseId } },
            update: {},
            create: { userId: order.userId, courseId: bundleItem.includedCourseId },
          });
        }
      }
    }

    return order;
  });
}

export async function markOrderFailed(orderId: string, reason: string, method: string | null) {
  return prisma.order.update({
    where: { id: orderId },
    data: { status: "FAILED", failureReason: reason, paymentMethod: method },
  });
}
