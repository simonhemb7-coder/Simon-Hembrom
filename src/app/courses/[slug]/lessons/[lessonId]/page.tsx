import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCourseSyllabus, isEnrolled } from "@/lib/course-progress";
import { Card, Badge } from "@/components/ui";
import { LessonActions } from "./lesson-actions";
import { Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const session = await getSession();
  if (!session || session.role !== "STUDENT") {
    redirect(`/login?redirect=/courses/${slug}/lessons/${lessonId}`);
  }

  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course) notFound();

  const enrolled = await isEnrolled(session.sub, course.id);
  if (!enrolled) redirect(`/courses/${slug}`);

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { module: true },
  });
  if (!lesson || lesson.module.courseId !== course.id) notFound();

  const { syllabus } = await getCourseSyllabus(course.id, session.sub);
  const flat = syllabus.flatMap((m) => m.items);
  const currentIndex = flat.findIndex((i) => i.kind === "lesson" && i.id === lessonId);
  const current = flat[currentIndex];
  if (!current || !current.unlocked) redirect(`/courses/${slug}`);

  const prev = currentIndex > 0 ? flat[currentIndex - 1] : null;
  const next = currentIndex < flat.length - 1 ? flat[currentIndex + 1] : null;
  const nextHref = next
    ? next.unlocked || current.completed
      ? next.kind === "lesson"
        ? `/courses/${slug}/lessons/${next.id}`
        : `/courses/${slug}/quiz/${next.id}`
      : null
    : null;
  const prevHref = prev
    ? prev.kind === "lesson"
      ? `/courses/${slug}/lessons/${prev.id}`
      : `/courses/${slug}/quiz/${prev.id}`
    : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Badge>{lesson.module.title}</Badge>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-espresso-900">
        {lesson.title}
      </h1>
      <p className="mt-1 flex items-center gap-1 text-sm text-espresso-500">
        <Clock className="h-4 w-4" /> {lesson.durationMin} min
      </p>

      <Card className="mt-6 p-6">
        {lesson.videoUrl && (
          <div className="mb-4 aspect-video overflow-hidden rounded-lg bg-espresso-900">
            <video src={lesson.videoUrl} controls className="h-full w-full" />
          </div>
        )}
        <div className="whitespace-pre-wrap text-espresso-700 leading-relaxed">
          {lesson.content}
        </div>
      </Card>

      <LessonActions
        lessonId={lesson.id}
        courseSlug={slug}
        completed={current.completed}
        prevHref={prevHref}
        nextHref={nextHref}
        isLastItem={!next}
      />
    </div>
  );
}
