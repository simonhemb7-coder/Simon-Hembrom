import { prisma } from "./db";
import { computeCourseProgress, type CourseProgressResult } from "./progress";

export interface DashboardEnrollment {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  coverEmoji: string;
  coverColorFrom: string;
  coverColorTo: string;
  enrolledAt: Date;
  completedAt: Date | null;
  progress: CourseProgressResult;
  certificateCode: string | null;
}

export interface ActivityItem {
  type: "lesson" | "quiz";
  courseTitle: string;
  courseSlug: string;
  label: string;
  at: Date;
  passed?: boolean;
  score?: number;
}

export async function getStudentDashboard(userId: string) {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId },
    include: {
      course: {
        include: {
          modules: {
            orderBy: { order: "asc" },
            include: { lessons: { orderBy: { order: "asc" } }, quiz: true },
          },
        },
      },
    },
    orderBy: { enrolledAt: "desc" },
  });

  const courseIds = enrollments.map((e) => e.courseId);

  const [lessonProgressAll, quizAttemptsAll, certificates] = await Promise.all([
    prisma.lessonProgress.findMany({
      where: { userId, lesson: { module: { courseId: { in: courseIds } } }, completed: true },
      include: { lesson: { select: { title: true, moduleId: true } } },
      orderBy: { completedAt: "desc" },
    }),
    prisma.quizAttempt.findMany({
      where: { userId, quiz: { module: { courseId: { in: courseIds } } } },
      include: { quiz: { select: { title: true, moduleId: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.certificate.findMany({ where: { userId }, select: { courseId: true, certificateCode: true } }),
  ]);
  const certByCourse = new Map(certificates.map((c) => [c.courseId, c.certificateCode]));

  const items: DashboardEnrollment[] = enrollments.map((e) => {
    const moduleIds = new Set(e.course.modules.map((m) => m.id));
    const lp = lessonProgressAll
      .filter((l) => moduleIds.has(l.lesson.moduleId))
      .map((l) => ({ lessonId: l.lessonId, completed: l.completed }));
    const qa = quizAttemptsAll
      .filter((a) => moduleIds.has(a.quiz.moduleId))
      .map((a) => ({ quizId: a.quizId, score: a.score, passed: a.passed }));

    const progress = computeCourseProgress(
      e.course.modules.map((m) => ({
        id: m.id,
        title: m.title,
        order: m.order,
        lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, order: l.order })),
        quiz: m.quiz ? { id: m.quiz.id, title: m.quiz.title, passPercentage: m.quiz.passPercentage } : null,
      })),
      lp,
      qa
    );

    return {
      courseId: e.courseId,
      courseSlug: e.course.slug,
      courseTitle: e.course.title,
      coverEmoji: e.course.coverEmoji,
      coverColorFrom: e.course.coverColorFrom,
      coverColorTo: e.course.coverColorTo,
      enrolledAt: e.enrolledAt,
      completedAt: e.completedAt,
      progress,
      certificateCode: certByCourse.get(e.courseId) ?? null,
    };
  });

  const courseMeta = new Map(enrollments.map((e) => [e.courseId, { title: e.course.title, slug: e.course.slug }]));
  const lessonActivity: ActivityItem[] = lessonProgressAll
    .filter((l) => l.completedAt)
    .map((l) => {
      const courseId = enrollments.find((e) => e.course.modules.some((m) => m.id === l.lesson.moduleId))?.courseId;
      const meta = courseId ? courseMeta.get(courseId) : null;
      return {
        type: "lesson" as const,
        courseTitle: meta?.title ?? "Course",
        courseSlug: meta?.slug ?? "",
        label: `Completed "${l.lesson.title}"`,
        at: l.completedAt as Date,
      };
    });
  const quizActivity: ActivityItem[] = quizAttemptsAll.map((a) => {
    const courseId = enrollments.find((e) => e.course.modules.some((m) => m.id === a.quiz.moduleId))?.courseId;
    const meta = courseId ? courseMeta.get(courseId) : null;
    return {
      type: "quiz" as const,
      courseTitle: meta?.title ?? "Course",
      courseSlug: meta?.slug ?? "",
      label: `${a.passed ? "Passed" : "Attempted"} "${a.quiz.title}"`,
      at: a.createdAt,
      passed: a.passed,
      score: a.score,
    };
  });

  const activity = [...lessonActivity, ...quizActivity]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 8);

  const totalCertificates = certificates.length;
  const avgProgress = items.length
    ? Math.round(items.reduce((sum, i) => sum + i.progress.percent, 0) / items.length)
    : 0;

  return { enrollments: items, activity, totalCertificates, avgProgress };
}
