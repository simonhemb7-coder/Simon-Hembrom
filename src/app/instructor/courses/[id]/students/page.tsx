import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCourseStudentProgress } from "@/lib/instructor-analytics";
import { EmptyState } from "@/components/EmptyState";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CourseStudentsPage({ params }: PageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) notFound();
  if (user.role !== "ADMIN" && course.instructorId !== user.id) redirect("/instructor");

  const rows = await getCourseStudentProgress(id);
  rows.sort((a, b) => b.percent - a.percent);

  return (
    <div>
      <Link href={`/instructor/courses/${id}`} className="mb-4 flex items-center gap-1 text-sm font-medium text-gold hover:underline">
        <ArrowLeft size={14} /> Back to {course.title}
      </Link>
      <h2 className="mb-4 font-display text-xl font-semibold text-espresso">Student progress</h2>

      {rows.length === 0 ? (
        <EmptyState icon={Users} title="No students yet" description="Once students enroll, their progress will show up here." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-espresso/10 bg-white">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-espresso/10 bg-ivory-dim/50 text-left text-xs uppercase tracking-wide text-espresso-soft">
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Enrolled</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Avg quiz score</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.studentId} className="border-b border-espresso/5">
                  <td className="px-4 py-3">
                    <p className="font-medium text-espresso">{r.name}</p>
                    <p className="text-xs text-espresso-soft">{r.email}</p>
                  </td>
                  <td className="px-4 py-3 text-espresso-soft">
                    {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(r.enrolledAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ivory-dim">
                        <div className="h-full rounded-full bg-gold" style={{ width: `${r.percent}%` }} />
                      </div>
                      <span className="text-xs text-espresso-soft">{r.percent}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-espresso-soft">{r.avgQuizScore != null ? `${r.avgQuizScore}%` : "—"}</td>
                  <td className="px-4 py-3">
                    {r.completedAt ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">Completed</span>
                    ) : (
                      <span className="rounded-full bg-ivory-dim px-2.5 py-1 text-xs font-medium text-espresso-soft">In progress</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
