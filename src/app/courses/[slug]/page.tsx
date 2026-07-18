import Link from "next/link";
import { notFound } from "next/navigation";
import { Star, Users, BarChart3, Trophy, Gift } from "lucide-react";
import { getCourseDetail } from "@/lib/course-detail";
import { getCurrentUser } from "@/lib/auth";
import { formatPaise } from "@/lib/pricing";
import { Syllabus } from "@/components/course/Syllabus";
import { EnrollButton } from "@/components/course/EnrollButton";
import { ReviewForm } from "@/components/course/ReviewForm";

const difficultyLabel: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function CourseDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const detail = await getCourseDetail(slug, user?.id ?? null);

  if (!detail || (!detail.course.published && user?.role !== "ADMIN" && user?.id !== detail.course.instructorId)) {
    notFound();
  }

  const { course, avgRating, reviewCount, enrollmentCount, enrollment, progress, hasReviewed, certificateCode } = detail;
  const isStudent = user?.role === "STUDENT";
  const isCompleted = !!enrollment?.completedAt;

  return (
    <div className="pb-16">
      <div
        className="px-4 py-10 sm:px-6"
        style={{ background: `linear-gradient(135deg, ${course.coverColorFrom}, ${course.coverColorTo})` }}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-5xl backdrop-blur">
            {course.coverEmoji}
          </div>
          <div className="flex-1 text-ivory">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="rounded-full bg-white/20 px-2.5 py-1">{course.category}</span>
              <span className="rounded-full bg-white/20 px-2.5 py-1">{difficultyLabel[course.difficulty]}</span>
              {course.isBundle && (
                <span className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1">
                  <Gift size={12} /> Bundle
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-semibold sm:text-3xl">{course.title}</h1>
            {course.subtitle && <p className="mt-1.5 text-sm text-ivory/85 sm:text-base">{course.subtitle}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-ivory/90">
              <span className="flex items-center gap-1">
                <Users size={15} /> {enrollmentCount} enrolled
              </span>
              {avgRating != null && (
                <span className="flex items-center gap-1">
                  <Star size={15} className="fill-gold-light text-gold-light" />
                  {avgRating.toFixed(1)} ({reviewCount} reviews)
                </span>
              )}
              <span className="flex items-center gap-1">by {course.instructor.name}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-3">
        <div className="flex flex-col gap-8 lg:col-span-2">
          <section>
            <h2 className="mb-2 font-display text-xl font-semibold text-espresso">About this course</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-espresso-soft">{course.description}</p>
          </section>

          {course.isBundle ? (
            <section>
              <h2 className="mb-3 font-display text-xl font-semibold text-espresso">This bundle unlocks</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {course.bundleIncludes.map((b) => (
                  <Link
                    key={b.includedCourse.id}
                    href={`/courses/${b.includedCourse.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-espresso/10 bg-white p-3 hover:border-gold"
                  >
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-2xl"
                      style={{ background: `linear-gradient(135deg, ${b.includedCourse.coverColorFrom}, ${b.includedCourse.coverColorTo})` }}
                    >
                      {b.includedCourse.coverEmoji}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-espresso">{b.includedCourse.title}</p>
                      <p className="text-xs text-espresso-soft">Individually {formatPaise(b.includedCourse.priceInPaise)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-espresso">Syllabus</h2>
                {progress && (
                  <span className="flex items-center gap-1 text-sm font-medium text-espresso-soft">
                    <BarChart3 size={15} /> {progress.percent}% complete
                  </span>
                )}
              </div>
              <Syllabus slug={course.slug} modules={course.modules} progress={progress} enrolled={!!enrollment} />
            </section>
          )}

          <section>
            <h2 className="mb-3 font-display text-xl font-semibold text-espresso">Reviews</h2>
            {isStudent && isCompleted && !hasReviewed && <ReviewForm slug={course.slug} />}
            {course.reviews.length === 0 ? (
              <p className="mt-3 text-sm text-espresso-soft">No reviews yet. Be the first to share your experience.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-4">
                {course.reviews.map((r) => (
                  <li key={r.id} className="rounded-xl border border-espresso/10 bg-white p-4">
                    <div className="mb-1 flex items-center gap-2">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white"
                        style={{ backgroundColor: r.user.avatarColor }}
                      >
                        {r.user.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="text-sm font-medium text-espresso">{r.user.name}</span>
                      <span className="flex items-center gap-0.5 text-gold">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} size={13} className={i < r.rating ? "fill-gold text-gold" : "text-espresso/15"} />
                        ))}
                      </span>
                    </div>
                    <p className="text-sm text-espresso-soft">{r.comment}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-20 lg:h-fit">
          <div className="rounded-2xl border border-espresso/10 bg-white p-5 shadow-sm">
            <p className="mb-4 font-display text-2xl font-semibold text-espresso">
              {course.isFree ? "Free" : formatPaise(course.priceInPaise)}
            </p>

            {!user && (
              <Link
                href={`/login?redirect=/courses/${course.slug}`}
                className="block w-full rounded-full bg-espresso px-6 py-3 text-center text-sm font-semibold text-ivory hover:bg-espresso-soft"
              >
                Sign in to enroll
              </Link>
            )}

            {user && !isStudent && (
              <p className="rounded-lg bg-ivory-dim px-3 py-2 text-center text-xs text-espresso-soft">
                Signed in as {user.role.toLowerCase()} — enrollment is for students.
              </p>
            )}

            {user && isStudent && !enrollment && (
              <EnrollButton slug={course.slug} isFree={course.isFree} priceInPaise={course.priceInPaise} />
            )}

            {user && isStudent && enrollment && !isCompleted && (
              <Link
                href={progress?.nextLesson ? `/learn/${course.slug}/${progress.nextLesson.lessonId}` : `/courses/${course.slug}`}
                className="block w-full rounded-full bg-espresso px-6 py-3 text-center text-sm font-semibold text-ivory hover:bg-espresso-soft"
              >
                Continue learning
              </Link>
            )}

            {user && isStudent && isCompleted && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
                  <Trophy size={16} /> Course completed
                </div>
                {certificateCode && (
                  <Link
                    href={`/certificates/${certificateCode}`}
                    className="block w-full rounded-full bg-gold px-6 py-3 text-center text-sm font-semibold text-espresso hover:bg-gold-light"
                  >
                    View certificate
                  </Link>
                )}
              </div>
            )}

            <dl className="mt-5 flex flex-col gap-2 border-t border-espresso/10 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-espresso-soft">Instructor</dt>
                <dd className="font-medium text-espresso">{course.instructor.name}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-espresso-soft">Level</dt>
                <dd className="font-medium text-espresso">{difficultyLabel[course.difficulty]}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-espresso-soft">Category</dt>
                <dd className="font-medium text-espresso">{course.category}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
