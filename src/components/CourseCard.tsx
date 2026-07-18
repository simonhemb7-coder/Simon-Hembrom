import Link from "next/link";
import { Star, Users } from "lucide-react";
import type { CatalogCourseCard } from "@/lib/catalog";
import { formatPaise } from "@/lib/pricing";

const difficultyLabel: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export function CourseCard({ course }: { course: CatalogCourseCard }) {
  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-espresso/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div
        className="flex h-32 items-center justify-center text-4xl"
        style={{ background: `linear-gradient(135deg, ${course.coverColorFrom}, ${course.coverColorTo})` }}
      >
        <span>{course.coverEmoji}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-espresso-soft">
          <span className="rounded-full bg-ivory-dim px-2 py-0.5">{course.category}</span>
          <span className="rounded-full bg-ivory-dim px-2 py-0.5">{difficultyLabel[course.difficulty]}</span>
          {course.isBundle && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-espresso">Bundle</span>}
        </div>
        <h3 className="font-display text-base font-semibold leading-snug text-espresso group-hover:text-gold">
          {course.title}
        </h3>
        {course.subtitle && <p className="line-clamp-2 text-sm text-espresso-soft">{course.subtitle}</p>}
        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="flex items-center gap-3 text-xs text-espresso-soft">
            <span className="flex items-center gap-1">
              <Users size={13} />
              {course.enrollmentCount}
            </span>
            {course.avgRating != null && (
              <span className="flex items-center gap-1">
                <Star size={13} className="fill-gold text-gold" />
                {course.avgRating.toFixed(1)}
                <span className="text-espresso-soft/70">({course.reviewCount})</span>
              </span>
            )}
          </div>
          <span className="font-display text-sm font-semibold text-espresso">
            {course.isFree ? "Free" : formatPaise(course.priceInPaise)}
          </span>
        </div>
      </div>
    </Link>
  );
}
