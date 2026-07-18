import { prisma } from "@/lib/db";
import { formatPaise } from "@/lib/pricing";
import { CourseToggles } from "@/components/admin/CourseToggles";

export const metadata = { title: "Courses — Admin Console" };

export default async function AdminCoursesPage() {
  const courses = await prisma.course.findMany({
    include: {
      instructor: { select: { name: true } },
      _count: { select: { enrollments: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="overflow-x-auto rounded-xl border border-espresso/10 bg-white">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="border-b border-espresso/10 bg-ivory-dim/50 text-left text-xs uppercase tracking-wide text-espresso-soft">
            <th className="px-4 py-3">Course</th>
            <th className="px-4 py-3">Instructor</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Enrolled</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((c) => (
            <tr key={c.id} className="border-b border-espresso/5">
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-lg"
                    style={{ background: `linear-gradient(135deg, ${c.coverColorFrom}, ${c.coverColorTo})` }}
                  >
                    {c.coverEmoji}
                  </span>
                  <span className="font-medium text-espresso">{c.title}</span>
                </div>
              </td>
              <td className="px-4 py-3 text-espresso-soft">{c.instructor.name}</td>
              <td className="px-4 py-3 text-espresso-soft">{c.isFree ? "Free" : formatPaise(c.priceInPaise)}</td>
              <td className="px-4 py-3 text-espresso-soft">{c._count.enrollments}</td>
              <td className="px-4 py-3">
                <CourseToggles courseId={c.id} published={c.published} featured={c.featured} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
