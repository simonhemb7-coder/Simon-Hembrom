import { prisma } from "@/lib/prisma";

export type SyllabusItem =
  | {
      kind: "lesson";
      id: string;
      moduleId: string;
      title: string;
      durationMin: number;
      order: number;
      completed: boolean;
      unlocked: boolean;
    }
  | {
      kind: "quiz";
      id: string;
      moduleId: string;
      title: string;
      questionCount: number;
      passScore: number;
      completed: boolean;
      unlocked: boolean;
      lastScore: number | null;
    };

export type ModuleSyllabus = {
  id: string;
  title: string;
  order: number;
  items: SyllabusItem[];
};

/** Builds the full course syllabus with per-item lock/complete state for a given student. */
export async function getCourseSyllabus(courseId: string, studentId: string | null) {
  const modules = await prisma.module.findMany({
    where: { courseId },
    orderBy: { order: "asc" },
    include: {
      lessons: { orderBy: { order: "asc" } },
      quiz: { include: { questions: true } },
    },
  });

  const lessonIds = modules.flatMap((m) => m.lessons.map((l) => l.id));
  const quizIds = modules.map((m) => m.quiz?.id).filter((id): id is string => Boolean(id));

  const [progressRows, attempts] = studentId
    ? await Promise.all([
        prisma.lessonProgress.findMany({
          where: { studentId, lessonId: { in: lessonIds } },
        }),
        prisma.quizAttempt.findMany({
          where: { studentId, quizId: { in: quizIds } },
          orderBy: { attemptedAt: "desc" },
        }),
      ])
    : [[], []];

  const completedLessonIds = new Set(
    progressRows.filter((p) => p.completed).map((p) => p.lessonId)
  );
  const passedQuizIds = new Set(
    attempts.filter((a) => a.passed).map((a) => a.quizId)
  );
  const latestScoreByQuiz = new Map<string, number>();
  for (const a of attempts) {
    if (!latestScoreByQuiz.has(a.quizId)) latestScoreByQuiz.set(a.quizId, a.score);
  }

  let previousCompleted = true; // first item always unlocked
  const syllabus: ModuleSyllabus[] = [];

  for (const mod of modules) {
    const items: SyllabusItem[] = [];
    for (const lesson of mod.lessons) {
      const completed = completedLessonIds.has(lesson.id);
      items.push({
        kind: "lesson",
        id: lesson.id,
        moduleId: mod.id,
        title: lesson.title,
        durationMin: lesson.durationMin,
        order: lesson.order,
        completed,
        unlocked: previousCompleted,
      });
      previousCompleted = completed;
    }
    if (mod.quiz) {
      const completed = passedQuizIds.has(mod.quiz.id);
      items.push({
        kind: "quiz",
        id: mod.quiz.id,
        moduleId: mod.id,
        title: mod.quiz.title,
        questionCount: mod.quiz.questions.length,
        passScore: mod.quiz.passScore,
        completed,
        unlocked: previousCompleted,
        lastScore: latestScoreByQuiz.get(mod.quiz.id) ?? null,
      });
      previousCompleted = completed;
    }
    syllabus.push({ id: mod.id, title: mod.title, order: mod.order, items });
  }

  const allItems = syllabus.flatMap((m) => m.items);
  const totalItems = allItems.length;
  const completedItems = allItems.filter((i) => i.completed).length;
  const percent = totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);
  const nextItem = allItems.find((i) => i.unlocked && !i.completed) ?? null;

  return { syllabus, totalItems, completedItems, percent, nextItem, isComplete: totalItems > 0 && completedItems === totalItems };
}

export async function isEnrolled(studentId: string, courseId: string) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  return Boolean(enrollment);
}

export async function ensureCertificate(studentId: string, courseId: string) {
  const existing = await prisma.certificate.findUnique({
    where: { studentId_courseId: { studentId, courseId } },
  });
  if (existing) return existing;
  const code = `DU-${courseId.slice(-6).toUpperCase()}-${studentId.slice(-6).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
  return prisma.certificate.create({
    data: { studentId, courseId, certificateCode: code },
  });
}
