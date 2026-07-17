import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireRole } from "@/lib/api-auth";
import { getOwnedLesson } from "@/lib/instructor";

const schema = z.object({
  title: z.string().trim().min(2).optional(),
  content: z.string().trim().min(10).optional(),
  durationMin: z.number().int().min(1).max(600).optional(),
  videoUrl: z.string().trim().url().optional().or(z.literal("")),
});

export const PATCH = apiHandler(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const session = await requireRole("INSTRUCTOR");
    const { id } = await ctx.params;
    await getOwnedLesson(id, session.sub);
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, "Invalid lesson update.");
    const lesson = await prisma.lesson.update({
      where: { id },
      data: {
        ...parsed.data,
        videoUrl: parsed.data.videoUrl === "" ? null : parsed.data.videoUrl,
      },
    });
    return NextResponse.json({ lesson });
  }
);

export const DELETE = apiHandler(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const session = await requireRole("INSTRUCTOR");
    const { id } = await ctx.params;
    await getOwnedLesson(id, session.sub);
    await prisma.lesson.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  }
);
