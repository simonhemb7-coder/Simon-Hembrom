import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireUser } from "@/lib/api-auth";
import { getCourseSyllabus } from "@/lib/course-progress";

const schema = z.object({
  courseId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(1).max(2000),
});

export const POST = apiHandler(async (req: Request) => {
  const session = await requireUser();
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "A 1-5 rating and comment are required.");

  const { isComplete } = await getCourseSyllabus(parsed.data.courseId, session.sub);
  if (!isComplete) {
    throw new ApiError(403, "Complete the course before leaving a review.");
  }

  const review = await prisma.review.upsert({
    where: { studentId_courseId: { studentId: session.sub, courseId: parsed.data.courseId } },
    update: { rating: parsed.data.rating, comment: parsed.data.comment },
    create: {
      studentId: session.sub,
      courseId: parsed.data.courseId,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    },
  });

  return NextResponse.json({ review });
});
