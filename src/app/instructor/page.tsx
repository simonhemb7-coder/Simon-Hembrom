import Link from "next/link";
import { Users, TrendingUp, Award, CheckCircle2, BookPlus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCourseAnalyticsSummary } from "@/lib/instructor-analytics";
import { EmptyState } from "@/components/EmptyState";

export const metadata = { title: "My courses — Instructor Studio" };

export default async function InstructorCoursesPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const courses = await prisma.course.findMany({
    where: user.role === "ADMIN" ? {} : { instructorId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const withAnalytics = await Promise.all(
    courses.map(async (c) => ({ course: c, analytics: await getCourseAnalyticsSummary(c.id) }))
  );

  if (courses.length === 0) {
    return (
      <EmptyState
        icon={BookPlus}
        title="No courses yet"
        description="Create your first course to start building your syllabus and reaching students."
        actionHref="/instructor/courses/new"
        actionLabel="Create a course"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {withAnalytics.map(({ course, analytics }) => (
        <Link
          key={course.id}
          href={`/instructor/courses/${course.id}`}
          className="flex flex-col gap-3 rounded-xl border border-espresso/10 bg-white p-4 hover:border-gold"
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-2xl"
              style={{ background: `linear-gradient(135deg, ${course.coverColorFrom}, ${course.coverColorTo})` }}
            >
              {course.coverEmoji}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-espresso">{course.title}</p>
              <p className="flex items-center gap-1.5 text-xs text-espresso-soft">
                <span className={`h-1.5 w-1.5 rounded-full ${course.published ? "bg-emerald-500" : "bg-amber-400"}`} />
                {course.published ? "Published" : "Awaiting admin publish"}
                {course.featured && " · Featured"}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 border-t border-espresso/10 pt-3 text-center">
            <div>
              <Users size={14} className="mx-auto mb-1 text-gold" />
              <p className="text-sm font-semibold text-espresso">{analytics.enrollmentCount}</p>
              <p className="text-[10px] text-espresso-soft">Enrolled</p>
            </div>
            <div>
              <TrendingUp size={14} className="mx-auto mb-1 text-gold" />
              <p className="text-sm font-semibold text-espresso">{analytics.avgProgressPercent}%</p>
              <p className="text-[10px] text-espresso-soft">Avg progress</p>
            </div>
            <div>
              <Award size={14} className="mx-auto mb-1 text-gold" />
              <p className="text-sm font-semibold text-espresso">{analytics.avgQuizScore ?? "—"}%</p>
              <p className="text-[10px] text-espresso-soft">Avg quiz</p>
            </div>
            <div>
              <CheckCircle2 size={14} className="mx-auto mb-1 text-gold" />
              <p className="text-sm font-semibold text-espresso">{analytics.completionRate}%</p>
              <p className="text-[10px] text-espresso-soft">Completion</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
