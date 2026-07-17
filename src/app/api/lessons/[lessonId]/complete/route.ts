import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireUser } from "@/lib/api-auth";
import { isEnrolled } from "@/lib/course-progress";

export const POST = apiHandler(
  async (_req: Request, ctx: { params: Promise<{ lessonId: string }> }) => {
    const session = await requireUser();
    const { lessonId } = await ctx.params;

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { include: { course: true } } },
    });
    if (!lesson) throw new ApiError(404, "Lesson not found.");

    const enrolled = await isEnrolled(session.sub, lesson.module.course.id);
    if (!enrolled) {
      throw new ApiError(403, "You must be enrolled in this course to do that.");
    }

    await prisma.lessonProgress.upsert({
      where: { studentId_lessonId: { studentId: session.sub, lessonId } },
      update: { completed: true, completedAt: new Date() },
      create: { studentId: session.sub, lessonId, completed: true, completedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  }
);
