import { prisma } from "./db";
import { ApiError } from "./api-utils";
import { computeCourseProgress } from "./progress";

/**
 * Loads a quiz by id and re-derives access server-side: the student must be
 * enrolled, the quiz's module must be unlocked, and every lesson in it must
 * already be complete. Throws ApiError otherwise — never trust the client's
 * idea of what's unlocked.
 */
export async function loadQuizForAccess(userId: string, quizId: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: { orderBy: { order: "asc" } },
      module: { include: { course: { select: { id: true, slug: true } } } },
    },
  });
  if (!quiz) throw new ApiError(404, "Quiz not found.");

  const courseId = quiz.module.course.id;
  const moduleId = quiz.module.id;

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (!enrollment) throw new ApiError(403, "You are not enrolled in this course.");

  const course = await prisma.course.findUniqueOrThrow({
    where: { id: courseId },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } }, quiz: true },
      },
    },
  });
  const [lessonProgress, quizAttempts] = await Promise.all([
    prisma.lessonProgress.findMany({ where: { userId, lesson: { module: { courseId } } } }),
    prisma.quizAttempt.findMany({ where: { userId, quiz: { module: { courseId } } } }),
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
  const moduleState = progress.modules.find((m) => m.moduleId === moduleId);
  if (!moduleState || moduleState.status === "locked") {
    throw new ApiError(403, "This module is locked. Complete the previous module first.");
  }
  if (!moduleState.lessons.every((l) => l.completed)) {
    throw new ApiError(403, "Finish all lessons in this module before taking the quiz.");
  }

  return { quiz, courseId, courseSlug: quiz.module.course.slug };
}
