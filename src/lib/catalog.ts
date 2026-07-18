import type { Difficulty, Prisma } from "@prisma/client";
import { prisma } from "./db";
import { CATEGORIES, DIFFICULTIES } from "./constants";

export interface CatalogFilters {
  q?: string;
  category?: string;
  difficulty?: string;
  sort?: string;
}

export interface CatalogCourseCard {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  category: string;
  difficulty: Difficulty;
  priceInPaise: number;
  isFree: boolean;
  isBundle: boolean;
  featured: boolean;
  coverColorFrom: string;
  coverColorTo: string;
  coverEmoji: string;
  instructorName: string;
  enrollmentCount: number;
  avgRating: number | null;
  reviewCount: number;
}

export async function getCatalog(filters: CatalogFilters): Promise<CatalogCourseCard[]> {
  const where: Prisma.CourseWhereInput = { published: true };

  if (filters.q) {
    where.OR = [
      { title: { contains: filters.q } },
      { description: { contains: filters.q } },
      { subtitle: { contains: filters.q } },
    ];
  }
  if (filters.category && (CATEGORIES as readonly string[]).includes(filters.category)) {
    where.category = filters.category;
  }
  if (filters.difficulty && (DIFFICULTIES as readonly string[]).includes(filters.difficulty)) {
    where.difficulty = filters.difficulty as Difficulty;
  }

  const courses = await prisma.course.findMany({
    where,
    include: {
      instructor: { select: { name: true } },
      _count: { select: { enrollments: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const ratings = await prisma.review.groupBy({
    by: ["courseId"],
    _avg: { rating: true },
    _count: { rating: true },
    where: { courseId: { in: courses.map((c) => c.id) } },
  });
  const ratingMap = new Map(ratings.map((r) => [r.courseId, { avg: r._avg.rating, count: r._count.rating }]));

  let cards: CatalogCourseCard[] = courses.map((c) => ({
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

  if (filters.sort === "popular") {
    cards = [...cards].sort((a, b) => b.enrollmentCount - a.enrollmentCount);
  } else if (filters.sort === "rating") {
    cards = [...cards].sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0));
  }
  // "newest" is the default query order already.

  return cards;
}
