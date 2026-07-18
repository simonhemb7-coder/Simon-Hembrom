import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Users, BarChart3 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CourseMetaEditor } from "@/components/instructor/CourseMetaEditor";
import { ModulesEditor } from "@/components/instructor/ModulesEditor";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CourseEditorPage({ params }: PageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: {
          lessons: { orderBy: { order: "asc" } },
          quiz: { include: { questions: { orderBy: { order: "asc" } } } },
        },
      },
    },
  });
  if (!course) notFound();
  if (user.role !== "ADMIN" && course.instructorId !== user.id) redirect("/instructor");

  const modulesForClient = course.modules.map((m) => ({
    id: m.id,
    title: m.title,
    order: m.order,
    lessons: m.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      content: l.content,
      durationMinutes: l.durationMinutes,
      videoUrl: l.videoUrl,
      order: l.order,
    })),
    quiz: m.quiz
      ? {
          id: m.quiz.id,
          title: m.quiz.title,
          passPercentage: m.quiz.passPercentage,
          questions: m.quiz.questions.map((q) => ({
            id: q.id,
            text: q.text,
            options: JSON.parse(q.options) as string[],
            correctIndex: q.correctIndex,
          })),
        }
      : null,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-xl text-3xl"
            style={{ background: `linear-gradient(135deg, ${course.coverColorFrom}, ${course.coverColorTo})` }}
          >
            {course.coverEmoji}
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-espresso">{course.title}</h2>
            <p className="text-xs text-espresso-soft">
              {course.published ? "Published" : "Unpublished"} · {course.category}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/instructor/courses/${course.id}/students`}
            className="flex items-center gap-1.5 rounded-full border border-espresso/15 px-3.5 py-2 text-sm font-medium text-espresso-soft hover:border-gold hover:text-gold"
          >
            <Users size={15} /> Students
          </Link>
          <Link
            href={`/instructor/courses/${course.id}/revenue`}
            className="flex items-center gap-1.5 rounded-full border border-espresso/15 px-3.5 py-2 text-sm font-medium text-espresso-soft hover:border-gold hover:text-gold"
          >
            <BarChart3 size={15} /> Revenue
          </Link>
        </div>
      </div>

      <CourseMetaEditor course={course} />
      <ModulesEditor courseId={course.id} initialModules={modulesForClient} />
    </div>
  );
}
