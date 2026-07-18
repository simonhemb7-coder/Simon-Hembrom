import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser } from "@/lib/api-utils";
import { requireModuleOwnership } from "@/lib/instructor-access";
import { quizUpsertSchema } from "@/lib/validation/instructor";

// Create-or-replace: editing a quiz replaces its question set wholesale,
// which also clears past attempts for it so scores stay meaningful against
// the current questions.
export const PUT = withApi(async (req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { moduleId } = await params;
  await requireModuleOwnership(user, moduleId);
  const body = quizUpsertSchema.parse(await req.json());

  for (const q of body.questions) {
    if (q.correctIndex >= q.options.length) {
      return NextResponse.json({ error: `"${q.text}" has an invalid correct answer.` }, { status: 400 });
    }
  }

  const existing = await prisma.quiz.findUnique({ where: { moduleId } });

  const quiz = await prisma.$transaction(async (tx) => {
    if (existing) {
      await tx.quizAttempt.deleteMany({ where: { quizId: existing.id } });
      await tx.question.deleteMany({ where: { quizId: existing.id } });
      return tx.quiz.update({
        where: { id: existing.id },
        data: {
          title: body.title,
          passPercentage: body.passPercentage,
          questions: {
            create: body.questions.map((q, i) => ({
              text: q.text,
              order: i,
              options: JSON.stringify(q.options),
              correctIndex: q.correctIndex,
            })),
          },
        },
        include: { questions: true },
      });
    }
    return tx.quiz.create({
      data: {
        moduleId,
        title: body.title,
        passPercentage: body.passPercentage,
        questions: {
          create: body.questions.map((q, i) => ({
            text: q.text,
            order: i,
            options: JSON.stringify(q.options),
            correctIndex: q.correctIndex,
          })),
        },
      },
      include: { questions: true },
    });
  });

  return NextResponse.json({ quiz });
});

export const DELETE = withApi(async (_req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { moduleId } = await params;
  await requireModuleOwnership(user, moduleId);

  await prisma.quiz.deleteMany({ where: { moduleId } });
  return NextResponse.json({ ok: true });
});
