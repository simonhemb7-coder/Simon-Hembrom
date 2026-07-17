import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireRole } from "@/lib/api-auth";
import { getOwnedModule } from "@/lib/instructor";

const questionSchema = z.object({
  text: z.string().trim().min(3),
  choices: z
    .array(z.object({ text: z.string().trim().min(1), isCorrect: z.boolean() }))
    .min(2)
    .max(6)
    .refine((choices) => choices.filter((c) => c.isCorrect).length === 1, {
      message: "Each question needs exactly one correct choice.",
    }),
});

const schema = z.object({
  title: z.string().trim().min(2),
  passScore: z.number().int().min(1).max(100),
  questions: z.array(questionSchema).min(1),
});

// Creates the module's quiz, or replaces it wholesale if one already exists
// (simplest consistent model for a nested questions+choices editor).
export const POST = apiHandler(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const session = await requireRole("INSTRUCTOR");
    const { id } = await ctx.params;
    await getOwnedModule(id, session.sub);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Invalid quiz data.");
    }

    const existing = await prisma.quiz.findUnique({ where: { moduleId: id } });
    if (existing) {
      await prisma.quiz.delete({ where: { id: existing.id } });
    }

    const quiz = await prisma.quiz.create({
      data: {
        title: parsed.data.title,
        passScore: parsed.data.passScore,
        moduleId: id,
        questions: {
          create: parsed.data.questions.map((q, qi) => ({
            text: q.text,
            order: qi,
            choices: {
              create: q.choices.map((c, ci) => ({
                text: c.text,
                isCorrect: c.isCorrect,
                order: ci,
              })),
            },
          })),
        },
      },
      include: { questions: { include: { choices: true } } },
    });

    return NextResponse.json({ quiz });
  }
);
