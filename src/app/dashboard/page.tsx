import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCourseSyllabus } from "@/lib/course-progress";
import { Card, ProgressBar, EmptyState, LinkButton, Badge } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { BookOpen, Award, PlayCircle, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login?redirect=/dashboard");
  if (session.role !== "STUDENT") redirect(session.role === "ADMIN" ? "/admin" : "/instructor");

  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: session.sub },
    orderBy: { enrolledAt: "desc" },
    include: { course: { include: { instructor: { select: { name: true } } } } },
  });

  const withProgress = await Promise.all(
    enrollments.map(async (e) => ({
      enrollment: e,
      progress: await getCourseSyllabus(e.courseId, session.sub),
    }))
  );

  const certificates = await prisma.certificate.findMany({
    where: { studentId: session.sub },
    include: { course: { select: { title: true, slug: true } } },
  });

  const recentProgress = await prisma.lessonProgress.findMany({
    where: { studentId: session.sub, completed: true },
    orderBy: { completedAt: "desc" },
    take: 5,
    include: { lesson: { include: { module: { include: { course: true } } } } },
  });

  const inProgress = withProgress.filter((w) => !w.progress.isComplete);
  const completed = withProgress.filter((w) => w.progress.isComplete);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-espresso-900">
        Welcome back, {session.name.split(" ")[0]}
      </h1>
      <p className="mt-1 text-espresso-500">Here&apos;s where you left off.</p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section>
            <h2 className="font-serif text-lg font-semibold text-espresso-900">
              Continue learning
            </h2>
            {inProgress.length === 0 ? (
              <div className="mt-3">
                <EmptyState
                  icon={<BookOpen className="h-10 w-10" />}
                  title="No courses in progress"
                  description="Browse the catalog and enroll in your first course."
                  action={<LinkButton href="/courses">Browse courses</LinkButton>}
                />
              </div>
            ) : (
              <div className="mt-3 flex flex-col gap-3">
                {inProgress.map(({ enrollment, progress }) => (
                  <Card key={enrollment.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <Link
                        href={`/courses/${enrollment.course.slug}`}
                        className="font-medium text-espresso-900 hover:text-gold-700"
                      >
                        {enrollment.course.title}
                      </Link>
                      <span className="text-sm text-espresso-500">{progress.percent}%</span>
                    </div>
                    <div className="mt-2">
                      <ProgressBar value={progress.percent} />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="text-espresso-400">
                        by {enrollment.course.instructor.name}
                      </span>
                      {progress.nextItem && (
                        <Link
                          href={
                            progress.nextItem.kind === "lesson"
                              ? `/courses/${enrollment.course.slug}/lessons/${progress.nextItem.id}`
                              : `/courses/${enrollment.course.slug}/quiz/${progress.nextItem.id}`
                          }
                          className="flex items-center gap-1 font-medium text-gold-600 hover:text-gold-700"
                        >
                          <PlayCircle className="h-4 w-4" /> Continue
                        </Link>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {completed.length > 0 && (
            <section>
              <h2 className="font-serif text-lg font-semibold text-espresso-900">Completed</h2>
              <div className="mt-3 flex flex-col gap-3">
                {completed.map(({ enrollment }) => (
                  <Card key={enrollment.id} className="flex items-center justify-between p-4">
                    <span className="font-medium text-espresso-900">
                      {enrollment.course.title}
                    </span>
                    <Badge tone="success">Completed</Badge>
                  </Card>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="font-serif text-lg font-semibold text-espresso-900">
              Recent activity
            </h2>
            {recentProgress.length === 0 ? (
              <p className="mt-2 text-sm text-espresso-400">No activity yet.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {recentProgress.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center gap-2 rounded-lg border border-espresso-100 bg-white px-3 py-2 text-sm"
                  >
                    <Clock className="h-4 w-4 text-espresso-300" />
                    <span className="text-espresso-700">
                      Completed <span className="font-medium">{p.lesson.title}</span> in{" "}
                      {p.lesson.module.course.title}
                    </span>
                    <span className="ml-auto text-xs text-espresso-400">
                      {p.completedAt ? formatDateTime(p.completedAt) : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-espresso-900">
              <Award className="h-5 w-5 text-gold-600" /> Certificates
            </h2>
            {certificates.length === 0 ? (
              <p className="mt-2 text-sm text-espresso-400">
                Complete a course to earn your first certificate.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {certificates.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/courses/${c.course.slug}/certificate`}
                      className="flex items-center justify-between rounded-lg border border-espresso-100 px-3 py-2 text-sm hover:border-gold-300"
                    >
                      {c.course.title}
                      <Award className="h-4 w-4 text-gold-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <LinkButton href="/orders" variant="secondary" className="w-full">
            View order history
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
