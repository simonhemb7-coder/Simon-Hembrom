import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";
import { reviewSchema } from "@/lib/validation/review";

export const POST = withApi(async (req, { params }) => {
  const user = await requireUser(["STUDENT"]);
  const { slug } = await params;
  const body = reviewSchema.parse(await req.json());

  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course) throw new ApiError(404, "Course not found.");

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  if (!enrollment || !enrollment.completedAt) {
    throw new ApiError(403, "You can only review a course after completing it.");
  }

  const review = await prisma.review.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    update: { rating: body.rating, comment: body.comment },
    create: { userId: user.id, courseId: course.id, rating: body.rating, comment: body.comment },
  });

  return NextResponse.json({ review });
});
