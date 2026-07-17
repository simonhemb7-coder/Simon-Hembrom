import { prisma } from "@/lib/prisma";
import { getCourseSyllabus } from "@/lib/course-progress";
import { PLATFORM_FEE_RATE } from "@/lib/utils";

export async function getCourseAnalytics(courseId: string) {
  const enrollments = await prisma.enrollment.findMany({ where: { courseId } });
  const enrollmentCount = enrollments.length;

  let totalPercent = 0;
  let completedCount = 0;
  for (const e of enrollments) {
    const { percent, isComplete } = await getCourseSyllabus(courseId, e.studentId);
    totalPercent += percent;
    if (isComplete) completedCount++;
  }
  const avgProgress = enrollmentCount === 0 ? 0 : Math.round(totalPercent / enrollmentCount);
  const completionRate =
    enrollmentCount === 0 ? 0 : Math.round((completedCount / enrollmentCount) * 100);

  const attempts = await prisma.quizAttempt.findMany({
    where: { quiz: { module: { courseId } } },
  });
  const avgQuizScore =
    attempts.length === 0
      ? 0
      : Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length);

  return { enrollmentCount, avgProgress, completionRate, avgQuizScore };
}

export async function getCourseRevenue(courseId: string) {
  const paidItems = await prisma.orderItem.findMany({
    where: { courseId, order: { status: "PAID" } },
    include: { order: true },
  });
  const unitsSold = paidItems.length;
  const grossRevenuePaise = paidItems.reduce((s, i) => s + i.unitPriceInPaise, 0);
  const platformFeePaise = Math.round(grossRevenuePaise * PLATFORM_FEE_RATE);
  const payoutPaise = grossRevenuePaise - platformFeePaise;
  return { unitsSold, grossRevenuePaise, platformFeePaise, payoutPaise };
}
