import { prisma } from "./db";
import { ApiError } from "./api-utils";
import type { PublicUser } from "./auth";

/** Loads a course and throws 404/403 unless the caller owns it (or is an admin). */
export async function requireCourseOwnership(user: PublicUser, courseId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new ApiError(404, "Course not found.");
  if (user.role !== "ADMIN" && course.instructorId !== user.id) {
    throw new ApiError(403, "You don't have permission to manage this course.");
  }
  return course;
}

export async function requireModuleOwnership(user: PublicUser, moduleId: string) {
  const mod = await prisma.module.findUnique({ where: { id: moduleId }, include: { course: true } });
  if (!mod) throw new ApiError(404, "Module not found.");
  if (user.role !== "ADMIN" && mod.course.instructorId !== user.id) {
    throw new ApiError(403, "You don't have permission to manage this course.");
  }
  return mod;
}

export async function requireLessonOwnership(user: PublicUser, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { module: { include: { course: true } } },
  });
  if (!lesson) throw new ApiError(404, "Lesson not found.");
  if (user.role !== "ADMIN" && lesson.module.course.instructorId !== user.id) {
    throw new ApiError(403, "You don't have permission to manage this course.");
  }
  return lesson;
}

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
