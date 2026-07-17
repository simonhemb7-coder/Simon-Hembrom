import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCourseSyllabus } from "@/lib/course-progress";
import { Card, Badge, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CourseStudentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?redirect=/instructor/courses/${id}/students`);
  if (session.role !== "INSTRUCTOR") redirect("/dashboard");

  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) notFound();
  if (course.instructorId !== session.sub) redirect("/instructor");

  const enrollments = await prisma.enrollment.findMany({
    where: { courseId: id },
    orderBy: { enrolledAt: "desc" },
    include: { student: { select: { id: true, name: true, email: true } } },
  });

  const rows = await Promise.all(
    enrollments.map(async (e) => ({
      enrollment: e,
      progress: await getCourseSyllabus(id, e.studentId),
    }))
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href={`/instructor/courses/${id}/edit`} className="text-sm text-espresso-500 hover:text-espresso-800">
        ← Back to course
      </Link>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-espresso-900">{course.title}</h1>
      <p className="text-espresso-500">Student progress</p>

      {rows.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<Users className="h-10 w-10" />}
            title="No students enrolled yet"
            description="Once students enroll, their progress will appear here."
          />
        </div>
      ) : (
        <Card className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-espresso-100 text-left text-espresso-400">
                <th className="px-4 py-3 font-normal">Student</th>
                <th className="px-4 py-3 font-normal">Enrolled</th>
                <th className="px-4 py-3 font-normal">Progress</th>
                <th className="px-4 py-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ enrollment, progress }) => (
                <tr key={enrollment.id} className="border-b border-espresso-50 last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-medium text-espresso-800">{enrollment.student.name}</p>
                    <p className="text-xs text-espresso-400">{enrollment.student.email}</p>
                  </td>
                  <td className="px-4 py-3 text-espresso-600">{formatDate(enrollment.enrolledAt)}</td>
                  <td className="px-4 py-3 text-espresso-600">{progress.percent}%</td>
                  <td className="px-4 py-3">
                    <Badge tone={progress.isComplete ? "success" : "gold"}>
                      {progress.isComplete ? "Completed" : "In progress"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
