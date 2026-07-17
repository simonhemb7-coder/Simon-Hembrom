import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, Badge, EmptyState } from "@/components/ui";
import { formatPaise } from "@/lib/format";
import { Search, Star, Users, BookOpen } from "lucide-react";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

type SearchParams = {
  q?: string;
  category?: string;
  difficulty?: string;
  sort?: string;
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  const where: Prisma.CourseWhereInput = { published: true };
  if (params.q) {
    where.OR = [
      { title: { contains: params.q } },
      { description: { contains: params.q } },
    ];
  }
  if (params.category) {
    where.category = { slug: params.category };
  }
  if (params.difficulty) {
    where.difficulty = params.difficulty as Prisma.EnumDifficultyFilter["equals"];
  }

  let orderBy: Prisma.CourseOrderByWithRelationInput = { createdAt: "desc" };
  if (params.sort === "popular") orderBy = { enrollments: { _count: "desc" } };

  const courses = await prisma.course.findMany({
    where,
    orderBy,
    include: {
      instructor: { select: { name: true } },
      category: true,
      reviews: { select: { rating: true } },
      _count: { select: { enrollments: true } },
    },
  });

  let sorted = courses;
  if (params.sort === "rating") {
    sorted = [...courses].sort((a, b) => avgRating(b.reviews) - avgRating(a.reviews));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold text-espresso-900">
          Course catalog
        </h1>
        <p className="text-espresso-500">
          {sorted.length} course{sorted.length === 1 ? "" : "s"} available
        </p>
      </div>

      <form className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center" action="/courses">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-300" />
          <input
            type="search"
            name="q"
            defaultValue={params.q}
            placeholder="Search courses…"
            className="w-full rounded-full border border-espresso-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-gold-500 focus:outline-none"
          />
        </div>
        <select
          name="category"
          defaultValue={params.category ?? ""}
          className="rounded-full border border-espresso-200 bg-white px-4 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="difficulty"
          defaultValue={params.difficulty ?? ""}
          className="rounded-full border border-espresso-200 bg-white px-4 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
        >
          <option value="">All levels</option>
          <option value="BEGINNER">Beginner</option>
          <option value="INTERMEDIATE">Intermediate</option>
          <option value="ADVANCED">Advanced</option>
        </select>
        <select
          name="sort"
          defaultValue={params.sort ?? "newest"}
          className="rounded-full border border-espresso-200 bg-white px-4 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
        >
          <option value="newest">Newest</option>
          <option value="popular">Most popular</option>
          <option value="rating">Top rated</option>
        </select>
        <button
          type="submit"
          className="rounded-full bg-espresso-900 px-5 py-2.5 text-sm font-medium text-gold-300 hover:bg-espresso-800"
        >
          Apply
        </button>
      </form>

      {sorted.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<BookOpen className="h-10 w-10" />}
            title="No courses match your search"
            description="Try a different keyword, category, or difficulty level."
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((course) => (
            <Link key={course.id} href={`/courses/${course.slug}`}>
              <Card className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
                <div className="flex h-32 items-center justify-center bg-gradient-to-br from-espresso-800 to-espresso-900 text-gold-300">
                  <BookOpen className="h-10 w-10" />
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {course.category && <Badge>{course.category.name}</Badge>}
                    <Badge tone="gold">{course.difficulty.toLowerCase()}</Badge>
                    {course.isBundle && <Badge tone="success">Bundle</Badge>}
                  </div>
                  <h3 className="font-serif text-lg font-semibold leading-snug text-espresso-900">
                    {course.title}
                  </h3>
                  <p className="line-clamp-2 text-sm text-espresso-500">
                    {course.description}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-2 text-sm text-espresso-500">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {course._count.enrollments}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                      {course.reviews.length > 0 ? avgRating(course.reviews).toFixed(1) : "New"}
                    </span>
                    <span className="font-semibold text-espresso-900">
                      {course.isFree ? "Free" : formatPaise(course.priceInPaise)}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function avgRating(reviews: { rating: number }[]) {
  if (reviews.length === 0) return 0;
  return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
}
