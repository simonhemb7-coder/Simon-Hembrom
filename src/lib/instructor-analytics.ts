import { prisma } from "./db";
import { computeCourseProgress } from "./progress";

async function loadCourseWithProgressData(courseId: string) {
  const course = await prisma.course.findUniqueOrThrow({
    where: { id: courseId },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } }, quiz: true },
      },
      enrollments: { include: { user: { select: { id: true, name: true, email: true } } } },
    },
  });
  const studentIds = course.enrollments.map((e) => e.userId);
  const [lessonProgressAll, quizAttemptsAll] = await Promise.all([
    prisma.lessonProgress.findMany({ where: { userId: { in: studentIds }, lesson: { module: { courseId } } } }),
    prisma.quizAttempt.findMany({ where: { userId: { in: studentIds }, quiz: { module: { courseId } } } }),
  ]);
  return { course, lessonProgressAll, quizAttemptsAll };
}

export interface StudentProgressRow {
  studentId: string;
  name: string;
  email: string;
  enrolledAt: Date;
  completedAt: Date | null;
  percent: number;
  avgQuizScore: number | null;
}

export async function getCourseStudentProgress(courseId: string): Promise<StudentProgressRow[]> {
  const { course, lessonProgressAll, quizAttemptsAll } = await loadCourseWithProgressData(courseId);
  const moduleInputs = course.modules.map((m) => ({
    id: m.id,
    title: m.title,
    order: m.order,
    lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, order: l.order })),
    quiz: m.quiz ? { id: m.quiz.id, title: m.quiz.title, passPercentage: m.quiz.passPercentage } : null,
  }));

  return course.enrollments.map((e) => {
    const lp = lessonProgressAll.filter((l) => l.userId === e.userId).map((l) => ({ lessonId: l.lessonId, completed: l.completed }));
    const qa = quizAttemptsAll.filter((a) => a.userId === e.userId).map((a) => ({ quizId: a.quizId, score: a.score, passed: a.passed }));
    const progress = computeCourseProgress(moduleInputs, lp, qa);
    const avgQuizScore = qa.length ? Math.round(qa.reduce((s, a) => s + a.score, 0) / qa.length) : null;
    return {
      studentId: e.userId,
      name: e.user.name,
      email: e.user.email,
      enrolledAt: e.enrolledAt,
      completedAt: e.completedAt,
      percent: progress.percent,
      avgQuizScore,
    };
  });
}

export interface CourseAnalyticsSummary {
  enrollmentCount: number;
  avgProgressPercent: number;
  avgQuizScore: number | null;
  completionRate: number;
}

export async function getCourseAnalyticsSummary(courseId: string): Promise<CourseAnalyticsSummary> {
  const rows = await getCourseStudentProgress(courseId);
  const enrollmentCount = rows.length;
  const avgProgressPercent = enrollmentCount ? Math.round(rows.reduce((s, r) => s + r.percent, 0) / enrollmentCount) : 0;
  const scores = rows.map((r) => r.avgQuizScore).filter((s): s is number => s != null);
  const avgQuizScore = scores.length ? Math.round(scores.reduce((s, x) => s + x, 0) / scores.length) : null;
  const completionRate = enrollmentCount ? Math.round((rows.filter((r) => r.completedAt).length / enrollmentCount) * 100) : 0;
  return { enrollmentCount, avgProgressPercent, avgQuizScore, completionRate };
}

export interface CourseRevenueSummary {
  unitsSold: number;
  grossRevenuePaise: number;
  platformFeePaise: number;
  payoutPaise: number;
}

export async function getCourseRevenue(courseId: string): Promise<CourseRevenueSummary> {
  const paidOrders = await prisma.order.findMany({
    where: { status: "PAID", items: { some: { courseId } } },
    include: { items: { where: { courseId } } },
  });
  let unitsSold = 0;
  let grossRevenuePaise = 0;
  let platformFeePaise = 0;
  let payoutPaise = 0;
  for (const order of paidOrders) {
    for (const item of order.items) {
      unitsSold += 1;
      grossRevenuePaise += item.priceInPaise;
    }
    // Each order is always for a single course (a bundle is itself one line item),
    // so the whole order's fee/payout belongs to the course it's for.
    platformFeePaise += order.platformFeePaise;
    payoutPaise += order.instructorPayoutPaise;
  }
  return { unitsSold, grossRevenuePaise, platformFeePaise, payoutPaise };
}
