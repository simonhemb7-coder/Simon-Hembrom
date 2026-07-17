import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCourseAnalytics } from "@/lib/instructor-analytics";
import { Card, Badge, LinkButton, EmptyState } from "@/components/ui";
import { formatPaise } from "@/lib/format";
import { Plus, Users, TrendingUp, Award, BookOpen } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function InstructorHomePage() {
  const session = await getSession();
  if (!session) redirect("/login?redirect=/instructor");
  if (session.role !== "INSTRUCTOR") redirect(session.role === "ADMIN" ? "/admin" : "/dashboard");

  const courses = await prisma.course.findMany({
    where: { instructorId: session.sub },
    orderBy: { createdAt: "desc" },
    include: { category: true },
  });

  const analytics = await Promise.all(courses.map((c) => getCourseAnalytics(c.id)));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-espresso-900">My courses</h1>
          <p className="mt-1 text-espresso-500">Manage your curriculum and track student outcomes.</p>
        </div>
        <div className="hidden gap-2 sm:flex">
          <LinkButton href="/instructor/revenue" variant="secondary">
            <TrendingUp className="h-4 w-4" /> Revenue
          </LinkButton>
          <LinkButton href="/instructor/courses/new">
            <Plus className="h-4 w-4" /> New course
          </LinkButton>
        </div>
      </div>

      <div className="mt-4 flex gap-2 sm:hidden">
        <LinkButton href="/instructor/revenue" variant="secondary" className="flex-1">
          Revenue
        </LinkButton>
        <LinkButton href="/instructor/courses/new" className="flex-1">
          New course
        </LinkButton>
      </div>

      {courses.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<BookOpen className="h-10 w-10" />}
            title="You haven't created a course yet"
            description="Start building your curriculum — students will find it in the catalog once published."
            action={<LinkButton href="/instructor/courses/new">Create your first course</LinkButton>}
          />
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-4">
          {courses.map((course, i) => {
            const a = analytics[i];
            return (
              <Card key={course.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/instructor/courses/${course.id}/edit`}
                        className="font-serif text-lg font-semibold text-espresso-900 hover:text-gold-700"
                      >
                        {course.title}
                      </Link>
                      <Badge tone={course.published ? "success" : "neutral"}>
                        {course.published ? "Published" : "Draft"}
                      </Badge>
                      {course.featured && <Badge tone="gold">Featured</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-espresso-500">
                      {course.category?.name ?? "Uncategorized"} · {course.isFree ? "Free" : formatPaise(course.priceInPaise)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <LinkButton href={`/instructor/courses/${course.id}/students`} size="sm" variant="secondary">
                      <Users className="h-3.5 w-3.5" /> Students
                    </LinkButton>
                    <LinkButton href={`/instructor/courses/${course.id}/edit`} size="sm">
                      Manage
                    </LinkButton>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-espresso-100 pt-4 sm:grid-cols-4">
                  <Stat icon={<Users className="h-4 w-4" />} label="Enrolled" value={a.enrollmentCount} />
                  <Stat icon={<TrendingUp className="h-4 w-4" />} label="Avg. progress" value={`${a.avgProgress}%`} />
                  <Stat icon={<Award className="h-4 w-4" />} label="Avg. quiz score" value={`${a.avgQuizScore}%`} />
                  <Stat icon={<BookOpen className="h-4 w-4" />} label="Completion rate" value={`${a.completionRate}%`} />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-1.5 text-xs text-espresso-400">
        {icon} {label}
      </span>
      <span className="font-serif text-lg font-semibold text-espresso-900">{value}</span>
    </div>
  );
}
