import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";

export const POST = withApi(async (_req, { params }) => {
  const user = await requireUser(["STUDENT"]);
  const { slug } = await params;

  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course || !course.published) throw new ApiError(404, "Course not found.");
  if (!course.isFree) {
    throw new ApiError(400, "This course requires purchase. Head to checkout instead.");
  }

  const enrollment = await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    update: {},
    create: { userId: user.id, courseId: course.id },
  });

  return NextResponse.json({ enrollment });
});
