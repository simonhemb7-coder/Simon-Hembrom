import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatPaise } from "@/lib/format";
import { Card } from "@/components/ui";
import { CourseToggles } from "./course-toggles";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage() {
  const session = await getSession();
  if (!session) redirect("/login?redirect=/admin/courses");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const courses = await prisma.course.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      instructor: { select: { name: true } },
      category: true,
      _count: { select: { enrollments: true } },
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-espresso-900">Courses</h1>
      <p className="mt-1 text-espresso-500">Publish, unpublish, or feature courses across the platform.</p>

      <Card className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-espresso-100 text-left text-espresso-400">
              <th className="px-4 py-3 font-normal">Course</th>
              <th className="px-4 py-3 font-normal">Instructor</th>
              <th className="px-4 py-3 font-normal">Price</th>
              <th className="px-4 py-3 font-normal">Enrolled</th>
              <th className="px-4 py-3 font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.id} className="border-b border-espresso-50 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium text-espresso-800">{c.title}</p>
                  <p className="text-xs text-espresso-400">{c.category?.name ?? "Uncategorized"}</p>
                </td>
                <td className="px-4 py-3 text-espresso-600">{c.instructor.name}</td>
                <td className="px-4 py-3 text-espresso-600">
                  {c.isFree ? "Free" : formatPaise(c.priceInPaise)}
                </td>
                <td className="px-4 py-3 text-espresso-600">{c._count.enrollments}</td>
                <td className="px-4 py-3">
                  <CourseToggles courseId={c.id} published={c.published} featured={c.featured} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
