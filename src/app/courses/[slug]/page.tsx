import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCourseSyllabus, isEnrolled } from "@/lib/course-progress";
import { formatPaise, formatDate } from "@/lib/format";
import { Badge, Card, LinkButton, ProgressBar } from "@/components/ui";
import { EnrollActions } from "./enroll-actions";
import { ReviewForm } from "./review-form";
import {
  BookOpen,
  Lock,
  CheckCircle2,
  PlayCircle,
  Star,
  Users,
  Award,
  Layers,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getSession();

  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      instructor: { select: { id: true, name: true, bio: true } },
      category: true,
      reviews: { include: { student: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      bundleItems: { select: { id: true, title: true, slug: true, priceInPaise: true } },
      _count: { select: { enrollments: true } },
    },
  });
  if (!course || (!course.published && session?.role !== "ADMIN" && session?.sub !== course.instructorId)) {
    notFound();
  }

  const enrolled = session?.role === "STUDENT" ? await isEnrolled(session.sub, course.id) : false;
  const { syllabus, percent, isComplete, nextItem } = await getCourseSyllabus(
    course.id,
    session?.role === "STUDENT" ? session.sub : null
  );
  const certificate =
    enrolled && isComplete
      ? await prisma.certificate.findUnique({ where: { studentId_courseId: { studentId: session!.sub, courseId: course.id } } })
      : null;

  const avgRating =
    course.reviews.length > 0
      ? course.reviews.reduce((s, r) => s + r.rating, 0) / course.reviews.length
      : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {course.category && <Badge>{course.category.name}</Badge>}
          <Badge tone="gold">{course.difficulty.toLowerCase()}</Badge>
          {course.isBundle && <Badge tone="success">Bundle</Badge>}
          {!course.published && <Badge tone="danger">Unpublished (preview)</Badge>}
        </div>
        <h1 className="font-serif text-3xl font-semibold text-espresso-900 sm:text-4xl">
          {course.title}
        </h1>
        <p className="max-w-2xl text-espresso-600">{course.description}</p>
        <div className="flex flex-wrap items-center gap-4 text-sm text-espresso-500">
          <span>
            By <span className="font-medium text-espresso-800">{course.instructor.name}</span>
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-4 w-4" /> {course._count.enrollments} enrolled
          </span>
          <span className="flex items-center gap-1">
            <Star className="h-4 w-4 fill-gold-500 text-gold-500" />
            {course.reviews.length > 0 ? `${avgRating.toFixed(1)} (${course.reviews.length})` : "No reviews yet"}
          </span>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {course.isBundle && course.bundleItems.length > 0 && (
            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-espresso-900">
                <Layers className="h-5 w-5 text-gold-600" /> Included in this bundle
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {course.bundleItems.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/courses/${c.slug}`}
                      className="flex items-center justify-between rounded-lg border border-espresso-100 px-3 py-2 text-sm hover:border-gold-300"
                    >
                      <span>{c.title}</span>
                      <span className="text-espresso-400">{formatPaise(c.priceInPaise)} value</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-espresso-900">
                <BookOpen className="h-5 w-5 text-gold-600" /> Syllabus
              </h2>
              {enrolled && (
                <span className="text-sm font-medium text-espresso-600">{percent}% complete</span>
              )}
            </div>
            {enrolled && (
              <div className="mt-3">
                <ProgressBar value={percent} />
              </div>
            )}
            <div className="mt-4 flex flex-col gap-5">
              {syllabus.map((mod, mi) => (
                <div key={mod.id}>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-espresso-400">
                    Module {mi + 1}: {mod.title}
                  </h3>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {mod.items.map((item) => {
                      const href =
                        item.kind === "lesson"
                          ? `/courses/${course.slug}/lessons/${item.id}`
                          : `/courses/${course.slug}/quiz/${item.id}`;
                      const canOpen = enrolled && item.unlocked;
                      const label =
                        item.kind === "lesson" ? item.title : `Quiz: ${item.title}`;
                      const content = (
                        <div className="flex items-center justify-between rounded-lg border border-espresso-100 px-3 py-2.5 text-sm">
                          <span className="flex items-center gap-2">
                            {item.completed ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                            ) : canOpen ? (
                              <PlayCircle className="h-4 w-4 shrink-0 text-gold-600" />
                            ) : (
                              <Lock className="h-4 w-4 shrink-0 text-espresso-300" />
                            )}
                            <span className={canOpen || item.completed ? "text-espresso-800" : "text-espresso-400"}>
                              {label}
                            </span>
                          </span>
                          {item.kind === "lesson" ? (
                            <span className="text-espresso-400">{item.durationMin} min</span>
                          ) : (
                            <span className="text-espresso-400">
                              {item.questionCount} question{item.questionCount === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>
                      );
                      return (
                        <li key={item.id}>
                          {canOpen ? <Link href={href}>{content}</Link> : content}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              {syllabus.length === 0 && (
                <p className="text-sm text-espresso-400">Curriculum coming soon.</p>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-serif text-lg font-semibold text-espresso-900">
              Student reviews
            </h2>
            {course.reviews.length === 0 ? (
              <p className="mt-2 text-sm text-espresso-400">
                No reviews yet — be the first to finish and review this course.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-4">
                {course.reviews.map((r) => (
                  <li key={r.id} className="border-b border-espresso-100 pb-4 last:border-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-espresso-800">{r.student.name}</span>
                      <span className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${i < r.rating ? "fill-gold-500 text-gold-500" : "text-espresso-200"}`}
                          />
                        ))}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-espresso-600">{r.comment}</p>
                    <p className="mt-1 text-xs text-espresso-400">{formatDate(r.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
            {enrolled && isComplete && session && (
              <div className="mt-5 border-t border-espresso-100 pt-5">
                <ReviewForm
                  courseId={course.id}
                  existing={
                    course.reviews.find((r) => r.studentId === session.sub)
                      ? {
                          rating: course.reviews.find((r) => r.studentId === session.sub)!.rating,
                          comment: course.reviews.find((r) => r.studentId === session.sub)!.comment,
                        }
                      : null
                  }
                />
              </div>
            )}
          </Card>
        </div>

        <div>
          <Card className="sticky top-20 p-5">
            <p className="font-serif text-3xl font-semibold text-espresso-900">
              {course.isFree ? "Free" : formatPaise(course.priceInPaise)}
            </p>
            <div className="mt-4">
              {certificate ? (
                <LinkButton href={`/courses/${course.slug}/certificate`} className="w-full">
                  <Award className="h-4 w-4" /> View certificate
                </LinkButton>
              ) : enrolled ? (
                nextItem ? (
                  <LinkButton
                    href={
                      nextItem.kind === "lesson"
                        ? `/courses/${course.slug}/lessons/${nextItem.id}`
                        : `/courses/${course.slug}/quiz/${nextItem.id}`
                    }
                    className="w-full"
                  >
                    <PlayCircle className="h-4 w-4" /> Continue learning
                  </LinkButton>
                ) : (
                  <p className="text-center text-sm text-espresso-500">You&apos;re all caught up.</p>
                )
              ) : (
                <EnrollActions
                  courseId={course.id}
                  courseSlug={course.slug}
                  isFree={course.isFree}
                  isLoggedIn={Boolean(session)}
                  isStudent={session?.role === "STUDENT"}
                />
              )}
            </div>
            <dl className="mt-5 flex flex-col gap-2 border-t border-espresso-100 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-espresso-500">Level</dt>
                <dd className="font-medium text-espresso-800 capitalize">
                  {course.difficulty.toLowerCase()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-espresso-500">Lessons</dt>
                <dd className="font-medium text-espresso-800">
                  {syllabus.reduce((s, m) => s + m.items.filter((i) => i.kind === "lesson").length, 0)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-espresso-500">Instructor</dt>
                <dd className="font-medium text-espresso-800">{course.instructor.name}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
