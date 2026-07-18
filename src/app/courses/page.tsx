import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { getCatalog } from "@/lib/catalog";
import { CourseCard } from "@/components/CourseCard";
import { CourseFilters } from "@/components/CourseFilters";
import { EmptyState } from "@/components/EmptyState";

export const metadata = { title: "Course catalog — Digital University" };

interface PageProps {
  searchParams: Promise<{ q?: string; category?: string; difficulty?: string; sort?: string }>;
}

export default async function CoursesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const courses = await getCatalog(params);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-semibold text-espresso">Course catalog</h1>
        <p className="mt-1 text-sm text-espresso-soft">{courses.length} course{courses.length === 1 ? "" : "s"} available</p>
      </div>

      <Suspense fallback={<div className="h-24" />}>
        <CourseFilters />
      </Suspense>

      {courses.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={SearchX}
            title="No courses match your filters"
            description="Try a different search term or clear your filters to see the full catalog."
            actionHref="/courses"
            actionLabel="Clear filters"
          />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
