import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/api-auth";

/** Loads a course and throws 404/403 unless it belongs to the given instructor. */
export async function getOwnedCourse(courseId: string, instructorId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new ApiError(404, "Course not found.");
  if (course.instructorId !== instructorId) {
    throw new ApiError(403, "You don't own this course.");
  }
  return course;
}

/** Loads a module + its parent course and throws 404/403 unless owned by the instructor. */
export async function getOwnedModule(moduleId: string, instructorId: string) {
  const mod = await prisma.module.findUnique({
    where: { id: moduleId },
    include: { course: true },
  });
  if (!mod) throw new ApiError(404, "Module not found.");
  if (mod.course.instructorId !== instructorId) {
    throw new ApiError(403, "You don't own this course.");
  }
  return mod;
}

export async function getOwnedLesson(lessonId: string, instructorId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { module: { include: { course: true } } },
  });
  if (!lesson) throw new ApiError(404, "Lesson not found.");
  if (lesson.module.course.instructorId !== instructorId) {
    throw new ApiError(403, "You don't own this course.");
  }
  return lesson;
}

export async function getOwnedQuiz(quizId: string, instructorId: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { module: { include: { course: true } } },
  });
  if (!quiz) throw new ApiError(404, "Quiz not found.");
  if (quiz.module.course.instructorId !== instructorId) {
    throw new ApiError(403, "You don't own this course.");
  }
  return quiz;
}
