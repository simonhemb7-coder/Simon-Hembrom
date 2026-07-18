export interface ModuleProgressState {
  moduleId: string;
  title: string;
  order: number;
  status: "locked" | "in-progress" | "complete";
  lessons: { id: string; title: string; order: number; completed: boolean }[];
  quiz: { id: string; title: string; passed: boolean; bestScore: number | null; attempts: number } | null;
}

export interface CourseProgressResult {
  totalLessons: number;
  completedLessons: number;
  percent: number;
  isComplete: boolean;
  modules: ModuleProgressState[];
  nextLesson: { moduleId: string; lessonId: string; title: string } | null;
}

interface ModuleInput {
  id: string;
  title: string;
  order: number;
  lessons: { id: string; title: string; order: number }[];
  quiz: { id: string; title: string; passPercentage: number } | null;
}

/**
 * Pure function computing per-module lock/complete state, overall %, and the
 * next lesson to resume — from raw progress rows. Module N+1 stays locked
 * until module N's lessons are all done AND its quiz (if any) is passed.
 */
export function computeCourseProgress(
  modulesInput: ModuleInput[],
  lessonProgressList: { lessonId: string; completed: boolean }[],
  quizAttempts: { quizId: string; score: number; passed: boolean }[]
): CourseProgressResult {
  const completedLessonIds = new Set(lessonProgressList.filter((lp) => lp.completed).map((lp) => lp.lessonId));

  const attemptsByQuiz = new Map<string, { score: number; passed: boolean }[]>();
  for (const a of quizAttempts) {
    const arr = attemptsByQuiz.get(a.quizId) ?? [];
    arr.push(a);
    attemptsByQuiz.set(a.quizId, arr);
  }

  const sortedModules = [...modulesInput].sort((a, b) => a.order - b.order);

  let totalLessons = 0;
  let completedLessons = 0;
  let previousModuleComplete = true;
  let allComplete = true;
  let nextLesson: CourseProgressResult["nextLesson"] = null;
  const modules: ModuleProgressState[] = [];

  for (const mod of sortedModules) {
    const lessons = [...mod.lessons]
      .sort((a, b) => a.order - b.order)
      .map((l) => ({ id: l.id, title: l.title, order: l.order, completed: completedLessonIds.has(l.id) }));

    totalLessons += lessons.length;
    completedLessons += lessons.filter((l) => l.completed).length;

    const allLessonsDone = lessons.length > 0 && lessons.every((l) => l.completed);

    let quizState: ModuleProgressState["quiz"] = null;
    let quizPassed = true;
    if (mod.quiz) {
      const attempts = attemptsByQuiz.get(mod.quiz.id) ?? [];
      const bestScore = attempts.length ? Math.max(...attempts.map((a) => a.score)) : null;
      const passed = attempts.some((a) => a.passed);
      quizPassed = passed;
      quizState = { id: mod.quiz.id, title: mod.quiz.title, passed, bestScore, attempts: attempts.length };
    }

    const moduleComplete = allLessonsDone && quizPassed;
    if (!moduleComplete) allComplete = false;

    const status: ModuleProgressState["status"] = !previousModuleComplete
      ? "locked"
      : moduleComplete
        ? "complete"
        : "in-progress";

    if (status !== "locked" && !nextLesson) {
      const firstIncomplete = lessons.find((l) => !l.completed);
      if (firstIncomplete) {
        nextLesson = { moduleId: mod.id, lessonId: firstIncomplete.id, title: firstIncomplete.title };
      }
    }

    modules.push({ moduleId: mod.id, title: mod.title, order: mod.order, status, lessons, quiz: quizState });
    previousModuleComplete = moduleComplete;
  }

  const percent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

  return {
    totalLessons,
    completedLessons,
    percent,
    isComplete: allComplete && totalLessons > 0,
    modules,
    nextLesson,
  };
}
