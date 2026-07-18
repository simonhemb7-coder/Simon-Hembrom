import Link from "next/link";
import { BookOpen, Award, Users, ShieldCheck, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getPlatformStats } from "@/lib/admin-analytics";
import { CourseCard } from "@/components/CourseCard";

export default async function Home() {
  const [featuredCourses, stats] = await Promise.all([
    prisma.course.findMany({
      where: { published: true, featured: true },
      include: { instructor: { select: { name: true } }, _count: { select: { enrollments: true } } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
    getPlatformStats(),
  ]);

  const ratings = await prisma.review.groupBy({
    by: ["courseId"],
    _avg: { rating: true },
    _count: { rating: true },
    where: { courseId: { in: featuredCourses.map((c) => c.id) } },
  });
  const ratingMap = new Map(ratings.map((r) => [r.courseId, { avg: r._avg.rating, count: r._count.rating }]));

  const cards = featuredCourses.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    category: c.category,
    difficulty: c.difficulty,
    priceInPaise: c.priceInPaise,
    isFree: c.isFree,
    isBundle: c.isBundle,
    featured: c.featured,
    coverColorFrom: c.coverColorFrom,
    coverColorTo: c.coverColorTo,
    coverEmoji: c.coverEmoji,
    instructorName: c.instructor.name,
    enrollmentCount: c._count.enrollments,
    avgRating: ratingMap.get(c.id)?.avg ?? null,
    reviewCount: ratingMap.get(c.id)?.count ?? 0,
  }));

  return (
    <div className="flex flex-col">
      <section className="border-b border-espresso/10 bg-gradient-to-b from-ivory-dim to-ivory px-4 py-16 text-center sm:py-24">
        <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-espresso font-display text-xl font-bold text-gold-light">
          DU
        </span>
        <h1 className="mx-auto max-w-2xl font-display text-3xl font-semibold leading-tight text-espresso sm:text-5xl">
          Learn without limits.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-espresso-soft sm:text-base">
          Real courses, real certificates, real progress tracking — from beginner primers to advanced tracks, taught by working practitioners.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/courses"
            className="flex items-center gap-1.5 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-ivory hover:bg-espresso-soft"
          >
            Browse courses <ArrowRight size={15} />
          </Link>
          <Link
            href="/register"
            className="rounded-full border border-espresso/20 px-6 py-3 text-sm font-semibold text-espresso hover:border-gold hover:text-gold"
          >
            Create a free account
          </Link>
        </div>

        <div className="mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: "Students", value: stats.totalStudents, icon: Users },
            { label: "Courses", value: stats.totalCourses, icon: BookOpen },
            { label: "Instructors", value: stats.totalInstructors, icon: ShieldCheck },
            { label: "Completion rate", value: `${stats.completionRate}%`, icon: Award },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-espresso/10 bg-white/60 p-4">
              <s.icon size={16} className="mx-auto mb-1.5 text-gold" />
              <p className="font-display text-lg font-semibold text-espresso">{s.value}</p>
              <p className="text-xs text-espresso-soft">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {cards.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-espresso">Featured courses</h2>
            <Link href="/courses" className="flex items-center gap-1 text-sm font-medium text-gold hover:underline">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>
      )}

      <section className="border-t border-espresso/10 bg-ivory-dim px-4 py-14 sm:px-6">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 sm:grid-cols-3">
          {[
            {
              title: "Learn at your pace",
              body: "Track lessons, modules, and quizzes with progress that's saved automatically as you go.",
              icon: BookOpen,
            },
            {
              title: "Earn real certificates",
              body: "Complete every lesson and pass every module quiz to unlock a verifiable certificate.",
              icon: Award,
            },
            {
              title: "Secure by design",
              body: "Role-based access is enforced on the server for every action — not just hidden in the UI.",
              icon: ShieldCheck,
            },
          ].map((f) => (
            <div key={f.title} className="text-center sm:text-left">
              <f.icon size={22} className="mx-auto mb-3 text-gold sm:mx-0" />
              <h3 className="font-display text-lg font-semibold text-espresso">{f.title}</h3>
              <p className="mt-1.5 text-sm text-espresso-soft">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
