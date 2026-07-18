import { prisma } from "./db";

export interface PlatformStats {
  totalStudents: number;
  totalInstructors: number;
  totalCourses: number;
  totalEnrollments: number;
  completionRate: number;
}

export async function getPlatformStats(): Promise<PlatformStats> {
  const [totalStudents, totalInstructors, totalCourses, totalEnrollments, completedEnrollments] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.user.count({ where: { role: "INSTRUCTOR" } }),
    prisma.course.count(),
    prisma.enrollment.count(),
    prisma.enrollment.count({ where: { completedAt: { not: null } } }),
  ]);
  const completionRate = totalEnrollments ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0;
  return { totalStudents, totalInstructors, totalCourses, totalEnrollments, completionRate };
}

export interface PlatformRevenue {
  gmvPaise: number;
  gstCollectedPaise: number;
  platformFeesPaise: number;
  totalCollectedPaise: number;
}

export async function getPlatformRevenue(): Promise<PlatformRevenue> {
  const agg = await prisma.order.aggregate({
    where: { status: "PAID" },
    _sum: { subtotalPaise: true, gstPaise: true, totalPaise: true, platformFeePaise: true },
  });
  return {
    gmvPaise: agg._sum.subtotalPaise ?? 0,
    gstCollectedPaise: agg._sum.gstPaise ?? 0,
    platformFeesPaise: agg._sum.platformFeePaise ?? 0,
    totalCollectedPaise: agg._sum.totalPaise ?? 0,
  };
}

export interface CategoryRevenue {
  category: string;
  revenuePaise: number;
}

export async function getRevenueByCategory(): Promise<CategoryRevenue[]> {
  const items = await prisma.orderItem.findMany({
    where: { order: { status: "PAID" } },
    include: { course: { select: { category: true } } },
  });
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item.course.category, (map.get(item.course.category) ?? 0) + item.priceInPaise);
  }
  return [...map.entries()]
    .map(([category, revenuePaise]) => ({ category, revenuePaise }))
    .sort((a, b) => b.revenuePaise - a.revenuePaise);
}

export interface CourseRevenueRow {
  courseId: string;
  title: string;
  revenuePaise: number;
  unitsSold: number;
}

export async function getRevenueByCourse(): Promise<CourseRevenueRow[]> {
  const items = await prisma.orderItem.findMany({
    where: { order: { status: "PAID" } },
    include: { course: { select: { id: true, title: true } } },
  });
  const map = new Map<string, CourseRevenueRow>();
  for (const item of items) {
    const existing = map.get(item.courseId);
    if (existing) {
      existing.revenuePaise += item.priceInPaise;
      existing.unitsSold += 1;
    } else {
      map.set(item.courseId, { courseId: item.courseId, title: item.course.title, revenuePaise: item.priceInPaise, unitsSold: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.revenuePaise - a.revenuePaise);
}
