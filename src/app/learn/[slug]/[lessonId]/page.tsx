import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Clock, FileQuestion, Lock } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { computeCourseProgress } from "@/lib/progress";
import { MarkCompleteButton } from "@/components/course/MarkCompleteButton";

interface PageProps {
  params: Promise<{ slug: string; lessonId: string }>;
}

export default async function LessonPage({ params }: PageProps) {
  const { slug, lessonId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?redirect=/learn/${slug}/${lessonId}`);
  if (user.role !== "STUDENT") redirect(`/courses/${slug}`);

  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { order: "asc" },
        include: { lessons: { orderBy: { order: "asc" } }, quiz: true },
      },
    },
  });
  if (!course) notFound();

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  if (!enrollment) redirect(`/courses/${slug}`);

  const [lessonProgress, quizAttempts] = await Promise.all([
    prisma.lessonProgress.findMany({ where: { userId: user.id, lesson: { module: { courseId: course.id } } } }),
    prisma.quizAttempt.findMany({ where: { userId: user.id, quiz: { module: { courseId: course.id } } } }),
  ]);
  const progress = computeCourseProgress(
    course.modules.map((m) => ({
      id: m.id,
      title: m.title,
      order: m.order,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, order: l.order })),
      quiz: m.quiz ? { id: m.quiz.id, title: m.quiz.title, passPercentage: m.quiz.passPercentage } : null,
    })),
    lessonProgress,
    quizAttempts
  );

  const currentModule = course.modules.find((m) => m.lessons.some((l) => l.id === lessonId));
  const lesson = currentModule?.lessons.find((l) => l.id === lessonId);
  if (!currentModule || !lesson) notFound();

  const moduleState = progress.modules.find((m) => m.moduleId === currentModule.id);
  if (!moduleState || moduleState.status === "locked") redirect(`/courses/${slug}`);

  // Flatten every lesson in course order for prev/next navigation.
  const flatLessons = course.modules
    .sort((a, b) => a.order - b.order)
    .flatMap((m) => m.lessons.map((l) => ({ ...l, moduleId: m.id })));
  const idx = flatLessons.findIndex((l) => l.id === lessonId);
  const prevLesson = idx > 0 ? flatLessons[idx - 1] : null;
  const nextLesson = idx < flatLessons.length - 1 ? flatLessons[idx + 1] : null;
  const nextLessonModuleState = nextLesson ? progress.modules.find((m) => m.moduleId === nextLesson.moduleId) : null;
  const nextLessonLocked = nextLesson ? nextLessonModuleState?.status === "locked" : false;

  const lessonCompleted = moduleState.lessons.find((l) => l.id === lessonId)?.completed ?? false;
  const allLessonsInModuleDone = moduleState.lessons.every((l) => l.completed);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <div>
        <Link href={`/courses/${slug}`} className="text-sm font-medium text-gold hover:underline">
          ← Back to {course.title}
        </Link>
        <p className="mt-2 text-xs font-medium uppercase tracking-wide text-espresso-soft">{currentModule.title}</p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-espresso">{lesson.title}</h1>
        <p className="mt-1 flex items-center gap-1 text-sm text-espresso-soft">
          <Clock size={14} /> {lesson.durationMinutes} min
        </p>
      </div>

      <article className="rounded-2xl border border-espresso/10 bg-white p-6 text-sm leading-relaxed text-espresso-soft">
        <p className="whitespace-pre-line">{lesson.content}</p>
      </article>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <MarkCompleteButton lessonId={lesson.id} completed={lessonCompleted} courseSlug={slug} />

        {currentModule.quiz && allLessonsInModuleDone && (
          <Link
            href={`/learn/${slug}/quiz/${currentModule.quiz.id}`}
            className="flex items-center gap-1.5 rounded-full border border-gold bg-ivory-dim px-4 py-2 text-sm font-medium text-espresso hover:bg-gold/10"
          >
            <FileQuestion size={15} /> Take module quiz
          </Link>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-espresso/10 pt-5">
        {prevLesson ? (
          <Link
            href={`/learn/${slug}/${prevLesson.id}`}
            className="flex items-center gap-1 text-sm font-medium text-espresso-soft hover:text-gold"
          >
            <ChevronLeft size={16} /> {prevLesson.title}
          </Link>
        ) : (
          <span />
        )}
        {nextLesson &&
          (nextLessonLocked ? (
            <span className="flex items-center gap-1 text-sm font-medium text-espresso-soft/50">
              <Lock size={14} /> Locked
            </span>
          ) : (
            <Link
              href={`/learn/${slug}/${nextLesson.id}`}
              className="flex items-center gap-1 text-sm font-medium text-espresso-soft hover:text-gold"
            >
              {nextLesson.title} <ChevronRight size={16} />
            </Link>
          ))}
      </div>
    </div>
  );
}
