import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NewCourseForm } from "./new-course-form";

export const dynamic = "force-dynamic";

export default async function NewCoursePage() {
  const session = await getSession();
  if (!session) redirect("/login?redirect=/instructor/courses/new");
  if (session.role !== "INSTRUCTOR") redirect("/dashboard");

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-espresso-900">Create a course</h1>
      <p className="mt-1 text-espresso-500">
        Start with the basics — you can add modules, lessons, and quizzes next.
      </p>
      <NewCourseForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}
