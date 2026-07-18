import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";
import { evaluateCourseCompletion } from "@/lib/certificate";
import { computeCourseProgress } from "@/lib/progress";

const bodySchema = z.object({ completed: z.boolean().default(true) });

export const POST = withApi(async (req, { params }) => {
  const user = await requireUser(["STUDENT"]);
  const { id } = await params;
  const { completed } = bodySchema.parse(await req.json().catch(() => ({})));

  const lesson = await prisma.lesson.findUnique({
    where: { id },
    include: { module: { include: { course: { select: { id: true, slug: true } } } } },
  });
  if (!lesson) throw new ApiError(404, "Lesson not found.");

  const courseId = lesson.module.course.id;

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
  });
  if (!enrollment) throw new ApiError(403, "You are not enrolled in this course.");

  // Defense in depth: verify the lesson's module is actually unlocked server-side,
  // not just hidden in the UI.
  const course = await prisma.course.findUniqueOrThrow({
    where: { id: courseId },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } }, quiz: true },
      },
    },
  });
  const [existingLessonProgress, existingQuizAttempts] = await Promise.all([
    prisma.lessonProgress.findMany({ where: { userId: user.id, lesson: { module: { courseId } } } }),
    prisma.quizAttempt.findMany({ where: { userId: user.id, quiz: { module: { courseId } } } }),
  ]);
  const currentProgress = computeCourseProgress(
    course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      order: m.order,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, order: l.order })),
      quiz: m.quiz ? { id: m.quiz.id, title: m.quiz.title, passPercentage: m.quiz.passPercentage } : null,
    })),
    existingLessonProgress,
    existingQuizAttempts
  );
  const moduleState = currentProgress.modules.find((m) => m.moduleId === lesson.moduleId);
  if (moduleState?.status === "locked") {
    throw new ApiError(403, "This module is locked. Complete the previous module first.");
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId: id } },
      update: { completed, completedAt: completed ? new Date() : null },
      create: { userId: user.id, lessonId: id, completed, completedAt: completed ? new Date() : null },
    });
    const progress = await evaluateCourseCompletion(tx, user.id, courseId);
    const certificate = progress.isComplete
      ? await tx.certificate.findUnique({ where: { userId_courseId: { userId: user.id, courseId } } })
      : null;
    return { progress, certificate };
  });

  return NextResponse.json({
    progress: result.progress,
    courseCompleted: result.progress.isComplete,
    certificateCode: result.certificate?.certificateCode ?? null,
  });
});
