import { prisma } from "@/lib/prisma";
import { getCourseSyllabus } from "@/lib/course-progress";
import { GST_RATE, PLATFORM_FEE_RATE } from "@/lib/utils";

export async function getPlatformStats() {
  const [studentCount, instructorCount, courseCount, enrollments] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "INSTRUCTOR" } }),
    prisma.course.count(),
    prisma.enrollment.findMany({ select: { studentId: true, courseId: true } }),
  ]);

  let completedCount = 0;
  for (const e of enrollments) {
    const { isComplete } = await getCourseSyllabus(e.courseId, e.studentId);
    if (isComplete) completedCount++;
  }
  const completionRate =
    enrollments.length === 0 ? 0 : Math.round((completedCount / enrollments.length) * 100);

  return {
    studentCount,
    instructorCount,
    courseCount,
    enrollmentCount: enrollments.length,
    completionRate,
  };
}

export async function getPlatformRevenue() {
  const paidOrders = await prisma.order.findMany({
    where: { status: "PAID" },
    include: { items: { include: { course: { include: { category: true } } } } },
  });

  const gmvPaise = paidOrders.reduce((s, o) => s + o.totalPaise, 0);
  const gstPaise = paidOrders.reduce((s, o) => s + o.gstPaise, 0);
  const netSalesPaise = paidOrders.reduce((s, o) => s + o.subtotalPaise, 0);
  const platformFeePaise = Math.round(netSalesPaise * PLATFORM_FEE_RATE);

  const byCategory = new Map<string, number>();
  const byCourse = new Map<string, { title: string; amount: number }>();
  for (const order of paidOrders) {
    for (const item of order.items) {
      const catName = item.course.category?.name ?? "Uncategorized";
      byCategory.set(catName, (byCategory.get(catName) ?? 0) + item.unitPriceInPaise);
      const existing = byCourse.get(item.courseId);
      byCourse.set(item.courseId, {
        title: item.course.title,
        amount: (existing?.amount ?? 0) + item.unitPriceInPaise,
      });
    }
  }

  return {
    gmvPaise,
    gstPaise,
    netSalesPaise,
    platformFeePaise,
    revenueByCategory: Array.from(byCategory.entries()).map(([name, amountPaise]) => ({
      name,
      amountPaise,
    })),
    revenueByCourse: Array.from(byCourse.values())
      .sort((a, b) => b.amount - a.amount)
      .map((c) => ({ title: c.title, amountPaise: c.amount })),
    gstRate: GST_RATE,
  };
}
