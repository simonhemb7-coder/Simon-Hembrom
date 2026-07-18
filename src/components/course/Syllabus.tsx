import Link from "next/link";
import { Lock, CheckCircle2, Circle, PlayCircle, FileQuestion, Trophy } from "lucide-react";
import type { CourseProgressResult } from "@/lib/progress";

interface SyllabusModule {
  id: string;
  title: string;
  order: number;
  lessons: { id: string; title: string; order: number; durationMinutes: number }[];
  quiz: { id: string; title: string } | null;
}

export function Syllabus({
  slug,
  modules,
  progress,
  enrolled,
}: {
  slug: string;
  modules: SyllabusModule[];
  progress: CourseProgressResult | null;
  enrolled: boolean;
}) {
  const sorted = [...modules].sort((a, b) => a.order - b.order);

  return (
    <div className="flex flex-col gap-4">
      {sorted.map((mod, idx) => {
        const state = progress?.modules.find((m) => m.moduleId === mod.id);
        const locked = enrolled ? state?.status === "locked" : idx > 0 && !enrolled;
        const complete = state?.status === "complete";

        return (
          <div key={mod.id} className="overflow-hidden rounded-xl border border-espresso/10 bg-white">
            <div className="flex items-center justify-between border-b border-espresso/10 bg-ivory-dim/60 px-4 py-3">
              <div className="flex items-center gap-2">
                {complete ? (
                  <CheckCircle2 size={18} className="text-emerald-600" />
                ) : locked ? (
                  <Lock size={18} className="text-espresso-soft" />
                ) : (
                  <Circle size={18} className="text-gold" />
                )}
                <h3 className="font-display text-sm font-semibold text-espresso">
                  Module {idx + 1}: {mod.title}
                </h3>
              </div>
              {enrolled && (
                <span className="text-xs font-medium text-espresso-soft">
                  {locked ? "Locked" : complete ? "Complete" : "In progress"}
                </span>
              )}
            </div>

            <ul className="divide-y divide-espresso/5">
              {[...mod.lessons]
                .sort((a, b) => a.order - b.order)
                .map((lesson) => {
                  const lessonState = state?.lessons.find((l) => l.id === lesson.id);
                  const canOpen = enrolled && !locked;
                  const Icon = lessonState?.completed ? CheckCircle2 : locked ? Lock : PlayCircle;
                  const content = (
                    <div className="flex flex-1 items-center justify-between gap-2 px-4 py-3">
                      <span className="flex items-center gap-2 text-sm text-espresso">
                        <Icon
                          size={16}
                          className={lessonState?.completed ? "text-emerald-600" : locked ? "text-espresso-soft/50" : "text-gold"}
                        />
                        {lesson.title}
                      </span>
                      <span className="text-xs text-espresso-soft">{lesson.durationMinutes} min</span>
                    </div>
                  );
                  return (
                    <li key={lesson.id}>
                      {canOpen ? (
                        <Link href={`/learn/${slug}/${lesson.id}`} className="block hover:bg-ivory-dim/50">
                          {content}
                        </Link>
                      ) : (
                        <div className="opacity-60">{content}</div>
                      )}
                    </li>
                  );
                })}
              {mod.quiz && (
                <li>
                  {enrolled && !locked ? (
                    <Link href={`/learn/${slug}/quiz/${mod.quiz.id}`} className="block hover:bg-ivory-dim/50">
                      <div className="flex items-center justify-between gap-2 px-4 py-3">
                        <span className="flex items-center gap-2 text-sm font-medium text-espresso">
                          <FileQuestion size={16} className={state?.quiz?.passed ? "text-emerald-600" : "text-gold"} />
                          {mod.quiz.title}
                        </span>
                        {state?.quiz?.passed ? (
                          <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                            <Trophy size={13} /> Passed · {state.quiz.bestScore}%
                          </span>
                        ) : state?.quiz && state.quiz.attempts > 0 ? (
                          <span className="text-xs font-medium text-red-600">Best {state.quiz.bestScore}% · Retake</span>
                        ) : (
                          <span className="text-xs text-espresso-soft">Quiz</span>
                        )}
                      </div>
                    </Link>
                  ) : (
                    <div className="flex items-center justify-between gap-2 px-4 py-3 opacity-60">
                      <span className="flex items-center gap-2 text-sm font-medium text-espresso">
                        <FileQuestion size={16} className="text-espresso-soft/50" />
                        {mod.quiz.title}
                      </span>
                      <span className="text-xs text-espresso-soft">Quiz</span>
                    </div>
                  )}
                </li>
              )}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
