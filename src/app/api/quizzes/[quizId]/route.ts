import { NextResponse } from "next/server";
import { withApi, requireUser } from "@/lib/api-utils";
import { loadQuizForAccess } from "@/lib/quiz-access";

export const GET = withApi(async (_req, { params }) => {
  const user = await requireUser(["STUDENT"]);
  const { quizId } = await params;
  const { quiz, courseSlug } = await loadQuizForAccess(user.id, quizId);

  return NextResponse.json({
    courseSlug,
    quiz: {
      id: quiz.id,
      title: quiz.title,
      passPercentage: quiz.passPercentage,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        text: q.text,
        order: q.order,
        options: JSON.parse(q.options) as string[],
      })),
    },
  });
});
