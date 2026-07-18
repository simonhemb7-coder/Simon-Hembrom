import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";
import { loadQuizForAccess } from "@/lib/quiz-access";
import { quizAttemptSchema } from "@/lib/validation/quiz";
import { evaluateCourseCompletion } from "@/lib/certificate";

export const POST = withApi(async (req, { params }) => {
  const user = await requireUser(["STUDENT"]);
  const { quizId } = await params;
  const { answers } = quizAttemptSchema.parse(await req.json());
  const { quiz, courseId } = await loadQuizForAccess(user.id, quizId);

  if (answers.length !== quiz.questions.length) {
    throw new ApiError(400, "Answer every question before submitting.");
  }

  // Grade server-side from the stored correct indices — the client never sees these
  // until after the attempt is recorded, so a submitted score can't be forged.
  let correctCount = 0;
  const review = quiz.questions.map((q, i) => {
    const submitted = answers[i];
    const isCorrect = submitted === q.correctIndex;
    if (isCorrect) correctCount++;
    return {
      questionId: q.id,
      text: q.text,
      options: JSON.parse(q.options) as string[],
      submitted,
      correctIndex: q.correctIndex,
      isCorrect,
    };
  });
  const score = Math.round((correctCount / quiz.questions.length) * 100);
  const passed = score >= quiz.passPercentage;

  const previousAttempts = await prisma.quizAttempt.count({ where: { quizId: quiz.id, userId: user.id } });

  const result = await prisma.$transaction(async (tx) => {
    await tx.quizAttempt.create({
      data: {
        quizId: quiz.id,
        userId: user.id,
        attemptNumber: previousAttempts + 1,
        score,
        passed,
        answers: JSON.stringify(answers),
      },
    });
    const progress = await evaluateCourseCompletion(tx, user.id, courseId);
    const certificate = progress.isComplete
      ? await tx.certificate.findUnique({ where: { userId_courseId: { userId: user.id, courseId } } })
      : null;
    return { progress, certificate };
  });

  return NextResponse.json({
    score,
    passed,
    passPercentage: quiz.passPercentage,
    review,
    attemptNumber: previousAttempts + 1,
    courseCompleted: result.progress.isComplete,
    certificateCode: result.certificate?.certificateCode ?? null,
  });
});
