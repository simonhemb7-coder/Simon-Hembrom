import { NextResponse } from "next/server";
import { withApi, requireUser } from "@/lib/api-utils";
import { createOrderSchema } from "@/lib/validation/orders";
import { createOrderForCourse } from "@/lib/orders";
import { gateway } from "@/lib/payments";

export const POST = withApi(async (req) => {
  const user = await requireUser(["STUDENT"]);
  const { courseSlug } = createOrderSchema.parse(await req.json());

  const { order, course, pricing } = await createOrderForCourse(user.id, courseSlug);

  return NextResponse.json({
    orderNumber: order.orderNumber,
    gatewayOrderId: order.gatewayOrderId,
    keyId: gateway.publicKeyId,
    isStub: gateway.isStub,
    course: { title: course.title, slug: course.slug },
    pricing,
  });
});
