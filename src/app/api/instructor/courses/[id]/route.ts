import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";
import { requireCourseOwnership } from "@/lib/instructor-access";
import { courseUpdateSchema } from "@/lib/validation/instructor";

export const PATCH = withApi(async (req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { id } = await params;
  await requireCourseOwnership(user, id);
  const body = courseUpdateSchema.parse(await req.json());

  const data: Record<string, unknown> = { ...body };
  if (body.priceRupees !== undefined) {
    data.priceInPaise = body.isFree ? 0 : Math.round(body.priceRupees * 100);
  }
  delete data.priceRupees;

  const course = await prisma.course.update({ where: { id }, data });
  return NextResponse.json({ course });
});

export const DELETE = withApi(async (_req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { id } = await params;
  await requireCourseOwnership(user, id);

  const enrollmentCount = await prisma.enrollment.count({ where: { courseId: id } });
  if (enrollmentCount > 0) {
    throw new ApiError(409, "This course has enrolled students and can't be deleted. Unpublish it instead.");
  }

  await prisma.course.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});
