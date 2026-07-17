import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCourseSyllabus, isEnrolled } from "@/lib/course-progress";
import { Badge, Card } from "@/components/ui";
import { QuizForm } from "./quiz-form";

export const dynamic = "force-dynamic";

export default async function QuizPage({
  params,
}: {
  params: Promise<{ slug: string; quizId: string }>;
}) {
  const { slug, quizId } = await params;
  const session = await getSession();
  if (!session || session.role !== "STUDENT") {
    redirect(`/login?redirect=/courses/${slug}/quiz/${quizId}`);
  }

  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course) notFound();

  const enrolled = await isEnrolled(session.sub, course.id);
  if (!enrolled) redirect(`/courses/${slug}`);

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      module: true,
      questions: {
        orderBy: { order: "asc" },
        include: { choices: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!quiz || quiz.module.courseId !== course.id) notFound();

  const { syllabus } = await getCourseSyllabus(course.id, session.sub);
  const flat = syllabus.flatMap((m) => m.items);
  const currentIndex = flat.findIndex((i) => i.kind === "quiz" && i.id === quizId);
  const current = flat[currentIndex];
  if (!current || !current.unlocked) redirect(`/courses/${slug}`);
  const next = currentIndex < flat.length - 1 ? flat[currentIndex + 1] : null;
  const nextHref = next
    ? next.kind === "lesson"
      ? `/courses/${slug}/lessons/${next.id}`
      : `/courses/${slug}/quiz/${next.id}`
    : null;

  // Never send `isCorrect` to the client — grading happens only on the server.
  const questionsForClient = quiz.questions.map((q) => ({
    id: q.id,
    text: q.text,
    choices: q.choices.map((c) => ({ id: c.id, text: c.text })),
  }));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Badge>{quiz.module.title}</Badge>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-espresso-900">{quiz.title}</h1>
      <p className="mt-1 text-sm text-espresso-500">
        {quiz.questions.length} question{quiz.questions.length === 1 ? "" : "s"} · Pass with{" "}
        {quiz.passScore}% or higher
      </p>

      <Card className="mt-6 p-6">
        <QuizForm
          quizId={quiz.id}
          questions={questionsForClient}
          passScore={quiz.passScore}
          courseSlug={slug}
          nextHref={nextHref}
          alreadyPassed={current.completed}
        />
      </Card>
    </div>
  );
}
