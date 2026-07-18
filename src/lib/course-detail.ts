import { prisma } from "./db";
import { computeCourseProgress, type CourseProgressResult } from "./progress";

export async function getCourseDetail(slug: string, userId: string | null) {
  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      instructor: { select: { id: true, name: true, bio: true, avatarColor: true } },
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: { orderBy: { order: "asc" } },
          quiz: { include: { questions: { orderBy: { order: "asc" } } } },
        },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, avatarColor: true } } },
      },
      bundleIncludes: {
        include: {
          includedCourse: {
            select: { id: true, slug: true, title: true, coverEmoji: true, coverColorFrom: true, coverColorTo: true, priceInPaise: true },
          },
        },
      },
      _count: { select: { enrollments: true } },
    },
  });

  if (!course) return null;

  const avgRating =
    course.reviews.length > 0
      ? course.reviews.reduce((sum, r) => sum + r.rating, 0) / course.reviews.length
      : null;

  let enrollment: { enrolledAt: Date; completedAt: Date | null } | null = null;
  let progress: CourseProgressResult | null = null;
  let hasReviewed = false;
  let certificateCode: string | null = null;

  if (userId) {
    enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: course.id } },
      select: { enrolledAt: true, completedAt: true },
    });

    if (enrollment) {
      const [lessonProgress, quizAttempts, review, certificate] = await Promise.all([
        prisma.lessonProgress.findMany({
          where: { userId, lesson: { module: { courseId: course.id } } },
          select: { lessonId: true, completed: true },
        }),
        prisma.quizAttempt.findMany({
          where: { userId, quiz: { module: { courseId: course.id } } },
          select: { quizId: true, score: true, passed: true },
        }),
        prisma.review.findUnique({ where: { userId_courseId: { userId, courseId: course.id } } }),
        prisma.certificate.findUnique({ where: { userId_courseId: { userId, courseId: course.id } } }),
      ]);

      progress = computeCourseProgress(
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
      hasReviewed = !!review;
      certificateCode = certificate?.certificateCode ?? null;
    }
  }

  return {
    course,
    avgRating,
    reviewCount: course.reviews.length,
    enrollmentCount: course._count.enrollments,
    enrollment,
    progress,
    hasReviewed,
    certificateCode,
  };
}

export type CourseDetail = NonNullable<Awaited<ReturnType<typeof getCourseDetail>>>;
