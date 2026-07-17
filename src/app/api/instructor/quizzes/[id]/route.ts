import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiHandler, requireRole } from "@/lib/api-auth";
import { getOwnedQuiz } from "@/lib/instructor";

export const DELETE = apiHandler(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const session = await requireRole("INSTRUCTOR");
    const { id } = await ctx.params;
    await getOwnedQuiz(id, session.sub);
    await prisma.quiz.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  }
);
