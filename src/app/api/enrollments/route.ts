import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireUser } from "@/lib/api-auth";
import { EnrollmentSource } from "@prisma/client";

const schema = z.object({ courseId: z.string().min(1) });

// Enrolls the current student in a free course directly (no payment needed).
export const POST = apiHandler(async (req: NextRequest) => {
  const session = await requireUser();
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "courseId is required.");

  const course = await prisma.course.findUnique({ where: { id: parsed.data.courseId } });
  if (!course || !course.published) throw new ApiError(404, "Course not found.");
  if (!course.isFree) {
    throw new ApiError(400, "This course requires payment. Use checkout instead.");
  }

  const enrollment = await prisma.enrollment.upsert({
    where: { studentId_courseId: { studentId: session.sub, courseId: course.id } },
    update: {},
    create: { studentId: session.sub, courseId: course.id, source: EnrollmentSource.FREE },
  });

  return NextResponse.json({ enrollment });
});
