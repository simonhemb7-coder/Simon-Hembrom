"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, RotateCcw } from "lucide-react";
import { Button, LinkButton } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

type Choice = { id: string; text: string };
type Question = { id: string; text: string; choices: Choice[] };

type Result = {
  score: number;
  passed: boolean;
  passScore: number;
  correctCount: number;
  totalQuestions: number;
};

export function QuizForm({
  quizId,
  questions,
  courseSlug,
  nextHref,
  alreadyPassed,
}: {
  quizId: string;
  questions: Question[];
  passScore: number;
  courseSlug: string;
  nextHref: string | null;
  alreadyPassed: boolean;
}) {
  const { showToast } = useToast();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  const allAnswered = questions.every((q) => answers[q.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/quizzes/${quizId}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not submit quiz.", "error");
        return;
      }
      setResult(data);
      showToast(
        data.passed ? "Quiz passed! 🎉" : "Not quite — you can retake the quiz.",
        data.passed ? "success" : "error"
      );
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  function retake() {
    setAnswers({});
    setResult(null);
  }

  if (result) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        {result.passed ? (
          <CheckCircle2 className="h-14 w-14 text-success" />
        ) : (
          <XCircle className="h-14 w-14 text-danger" />
        )}
        <h2 className="font-serif text-2xl font-semibold text-espresso-900">
          {result.passed ? "You passed!" : "Not quite there yet"}
        </h2>
        <p className="text-espresso-600">
          You scored {result.score}% ({result.correctCount}/{result.totalQuestions} correct).
          Passing score is {result.passScore}%.
        </p>
        <div className="flex gap-3">
          {!result.passed && (
            <Button variant="secondary" onClick={retake}>
              <RotateCcw className="h-4 w-4" /> Retake quiz
            </Button>
          )}
          {result.passed && nextHref && <LinkButton href={nextHref}>Continue</LinkButton>}
          {result.passed && !nextHref && (
            <LinkButton href={`/courses/${courseSlug}`}>Back to course</LinkButton>
          )}
        </div>
      </div>
    );
  }

  if (alreadyPassed) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <CheckCircle2 className="h-14 w-14 text-success" />
        <h2 className="font-serif text-xl font-semibold text-espresso-900">
          You&apos;ve already passed this quiz
        </h2>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={retake}>
            Retake for practice
          </Button>
          {nextHref && <LinkButton href={nextHref}>Continue</LinkButton>}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {questions.map((q, qi) => (
        <fieldset key={q.id}>
          <legend className="font-medium text-espresso-800">
            {qi + 1}. {q.text}
          </legend>
          <div className="mt-2 flex flex-col gap-2">
            {q.choices.map((c) => (
              <label
                key={c.id}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm",
                  answers[q.id] === c.id
                    ? "border-gold-500 bg-gold-100"
                    : "border-espresso-200 hover:border-espresso-400"
                )}
              >
                <input
                  type="radio"
                  name={q.id}
                  value={c.id}
                  checked={answers[q.id] === c.id}
                  onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: c.id }))}
                  className="accent-gold-600"
                />
                {c.text}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <Button type="submit" disabled={!allAnswered || loading} className="w-full sm:w-auto">
        {loading ? "Submitting…" : "Submit quiz"}
      </Button>
    </form>
  );
}
