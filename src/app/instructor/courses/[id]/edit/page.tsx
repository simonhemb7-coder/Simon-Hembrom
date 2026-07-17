import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { CourseEditor } from "./course-editor";

export const dynamic = "force-dynamic";

export default async function EditCoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?redirect=/instructor/courses/${id}/edit`);
  if (session.role !== "INSTRUCTOR") redirect("/dashboard");

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: { orderBy: { order: "asc" } },
          quiz: { include: { questions: { include: { choices: true }, orderBy: { order: "asc" } } } },
        },
      },
    },
  });
  if (!course) notFound();
  if (course.instructorId !== session.sub) redirect("/instructor");

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <CourseEditor
        course={course}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}
