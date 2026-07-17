import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireUser } from "@/lib/api-auth";
import { isEnrolled, ensureCertificate, getCourseSyllabus } from "@/lib/course-progress";

const schema = z.object({
  answers: z.record(z.string(), z.string()),
});

// Auto-grades server-side from the questions' stored correct choices.
// The client only ever sends { questionId: choiceId } — never a score.
export const POST = apiHandler(
  async (req: Request, ctx: { params: Promise<{ quizId: string }> }) => {
    const session = await requireUser();
    const { quizId } = await ctx.params;
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, "Invalid answers payload.");

    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        module: { include: { course: true } },
        questions: { include: { choices: true } },
      },
    });
    if (!quiz) throw new ApiError(404, "Quiz not found.");

    const courseId = quiz.module.course.id;
    const enrolled = await isEnrolled(session.sub, courseId);
    if (!enrolled) {
      throw new ApiError(403, "You must be enrolled in this course to do that.");
    }

    let correctCount = 0;
    for (const question of quiz.questions) {
      const submittedChoiceId = parsed.data.answers[question.id];
      const correctChoice = question.choices.find((c) => c.isCorrect);
      if (submittedChoiceId && correctChoice && submittedChoiceId === correctChoice.id) {
        correctCount++;
      }
    }
    const score =
      quiz.questions.length === 0 ? 0 : Math.round((correctCount / quiz.questions.length) * 100);
    const passed = score >= quiz.passScore;

    const attempt = await prisma.quizAttempt.create({
      data: {
        studentId: session.sub,
        quizId,
        score,
        passed,
        answersJson: JSON.stringify(parsed.data.answers),
      },
    });

    if (passed) {
      const { isComplete } = await getCourseSyllabus(courseId, session.sub);
      if (isComplete) {
        await ensureCertificate(session.sub, courseId);
      }
    }

    return NextResponse.json({
      score,
      passed,
      passScore: quiz.passScore,
      correctCount,
      totalQuestions: quiz.questions.length,
      attemptId: attempt.id,
    });
  }
);
