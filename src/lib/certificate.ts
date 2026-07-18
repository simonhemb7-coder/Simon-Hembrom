import { randomUUID } from "crypto";
import type { Prisma } from "@prisma/client";
import { computeCourseProgress, type CourseProgressResult } from "./progress";

type Tx = Prisma.TransactionClient;

function generateCertificateCode(): string {
  return `DU-CERT-${randomUUID().split("-")[0].toUpperCase()}`;
}

/**
 * Recomputes a student's progress for a course inside a transaction and, if
 * they've now hit 100% (all lessons + all module quizzes passed), marks the
 * enrollment complete and issues a certificate — atomically with whatever
 * progress write triggered this call.
 */
export async function evaluateCourseCompletion(
  tx: Tx,
  userId: string,
  courseId: string
): Promise<CourseProgressResult> {
  const course = await tx.course.findUniqueOrThrow({
    where: { id: courseId },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: { orderBy: { order: "asc" } },
          quiz: true,
        },
      },
    },
  });

  const [lessonProgress, quizAttempts] = await Promise.all([
    tx.lessonProgress.findMany({
      where: { userId, lesson: { module: { courseId } } },
      select: { lessonId: true, completed: true },
    }),
    tx.quizAttempt.findMany({
      where: { userId, quiz: { module: { courseId } } },
      select: { quizId: true, score: true, passed: true },
    }),
  ]);

  const progress = computeCourseProgress(
    course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      order: m.order,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, order: l.order })),
      quiz: m.quiz ? { id: m.quiz.id, title: m.quiz.title, passPercentage: m.quiz.passPercentage } : null,
    })),
    lessonProgress,
    quizAttempts
  );

  if (progress.isComplete) {
    await tx.enrollment.updateMany({
      where: { userId, courseId, completedAt: null },
      data: { completedAt: new Date() },
    });

    const existingCert = await tx.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!existingCert) {
      await tx.certificate.create({
        data: { userId, courseId, certificateCode: generateCertificateCode() },
      });
    }
  }

  return progress;
}
