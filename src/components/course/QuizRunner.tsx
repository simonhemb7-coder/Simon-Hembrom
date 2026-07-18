"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Loader2, RotateCcw, Trophy, AlertTriangle } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";

interface Question {
  id: string;
  text: string;
  order: number;
  options: string[];
}

interface QuizData {
  courseSlug: string;
  quiz: { id: string; title: string; passPercentage: number; questions: Question[] };
}

interface AttemptResult {
  score: number;
  passed: boolean;
  passPercentage: number;
  review: { questionId: string; text: string; options: string[]; submitted: number; correctIndex: number; isCorrect: boolean }[];
  courseCompleted: boolean;
  certificateCode: string | null;
}

export function QuizRunner({ slug, quizId }: { slug: string; quizId: string }) {
  const [data, setData] = useState<QuizData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/quizzes/${quizId}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Could not load quiz.");
        if (!cancelled) setData(json);
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [quizId]);

  async function submit() {
    if (!data) return;
    if (Object.keys(answers).length !== data.quiz.questions.length) {
      toast("Answer every question before submitting.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const orderedAnswers = data.quiz.questions.map((q) => answers[q.id]);
      const res = await fetch(`/api/quizzes/${quizId}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: orderedAnswers }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error ?? "Could not submit quiz.", "error");
        return;
      }
      setResult(json);
      toast(json.passed ? "Quiz passed!" : "Not quite — you can retake it.", json.passed ? "success" : "error");
      router.refresh();
    } catch {
      toast("Could not reach the server. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  function retake() {
    setAnswers({});
    setResult(null);
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <AlertTriangle className="mx-auto mb-3 text-red-500" size={32} />
        <p className="text-espresso-soft">{error}</p>
        <Link href={`/courses/${slug}`} className="mt-4 inline-block text-sm font-medium text-gold hover:underline">
          ← Back to course
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="animate-spin text-gold" size={28} />
      </div>
    );
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div
          className={`mb-6 flex flex-col items-center rounded-2xl border p-8 text-center ${
            result.passed ? "border-emerald-300 bg-emerald-50" : "border-red-300 bg-red-50"
          }`}
        >
          {result.passed ? (
            <Trophy size={40} className="mb-3 text-emerald-600" />
          ) : (
            <XCircle size={40} className="mb-3 text-red-500" />
          )}
          <h1 className="font-display text-2xl font-semibold text-espresso">
            {result.passed ? "You passed!" : "Not quite there"}
          </h1>
          <p className="mt-1 text-espresso-soft">
            Score: <span className="font-semibold text-espresso">{result.score}%</span> (pass mark {result.passPercentage}%)
          </p>
          {result.courseCompleted && result.certificateCode ? (
            <Link
              href={`/certificates/${result.certificateCode}`}
              className="mt-4 rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-espresso hover:bg-gold-light"
            >
              View your certificate
            </Link>
          ) : result.passed ? (
            <Link
              href={`/courses/${slug}`}
              className="mt-4 rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-ivory hover:bg-espresso-soft"
            >
              Back to course
            </Link>
          ) : (
            <button
              onClick={retake}
              className="mt-4 flex items-center gap-2 rounded-full bg-espresso px-6 py-2.5 text-sm font-semibold text-ivory hover:bg-espresso-soft"
            >
              <RotateCcw size={15} /> Retake quiz
            </button>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {result.review.map((q, i) => (
            <div key={q.questionId} className="rounded-xl border border-espresso/10 bg-white p-4">
              <p className="mb-2 text-sm font-medium text-espresso">
                {i + 1}. {q.text}
              </p>
              <ul className="flex flex-col gap-1.5">
                {q.options.map((opt, oi) => {
                  const isCorrect = oi === q.correctIndex;
                  const isSubmitted = oi === q.submitted;
                  return (
                    <li
                      key={oi}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                        isCorrect
                          ? "bg-emerald-50 text-emerald-800"
                          : isSubmitted
                            ? "bg-red-50 text-red-700"
                            : "text-espresso-soft"
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 size={15} className="text-emerald-600" />
                      ) : isSubmitted ? (
                        <XCircle size={15} className="text-red-500" />
                      ) : (
                        <span className="w-[15px]" />
                      )}
                      {opt}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-espresso">{data.quiz.title}</h1>
      <p className="mt-1 mb-6 text-sm text-espresso-soft">
        {data.quiz.questions.length} questions · pass mark {data.quiz.passPercentage}%
      </p>

      <div className="flex flex-col gap-5">
        {data.quiz.questions.map((q, i) => (
          <fieldset key={q.id} className="rounded-xl border border-espresso/10 bg-white p-4">
            <legend className="mb-2 px-1 text-sm font-medium text-espresso">
              {i + 1}. {q.text}
            </legend>
            <div className="flex flex-col gap-1.5">
              {q.options.map((opt, oi) => (
                <label
                  key={oi}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    answers[q.id] === oi ? "border-gold bg-ivory-dim" : "border-espresso/10 hover:bg-ivory-dim/50"
                  }`}
                >
                  <input
                    type="radio"
                    name={q.id}
                    checked={answers[q.id] === oi}
                    onChange={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                    className="accent-gold"
                  />
                  {opt}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <button
        onClick={submit}
        disabled={submitting}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-ivory hover:bg-espresso-soft disabled:opacity-60 sm:w-auto"
      >
        {submitting && <Loader2 size={16} className="animate-spin" />}
        Submit quiz
      </button>
    </div>
  );
}
