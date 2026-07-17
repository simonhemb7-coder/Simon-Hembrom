import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireRole } from "@/lib/api-auth";
import { getOwnedModule } from "@/lib/instructor";

const schema = z.object({
  title: z.string().trim().min(2),
  content: z.string().trim().min(10),
  durationMin: z.number().int().min(1).max(600).default(10),
  videoUrl: z.string().trim().url().optional().or(z.literal("")),
});

export const POST = apiHandler(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const session = await requireRole("INSTRUCTOR");
    const { id } = await ctx.params;
    await getOwnedModule(id, session.sub);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Invalid lesson data.");
    }

    const count = await prisma.lesson.count({ where: { moduleId: id } });
    const lesson = await prisma.lesson.create({
      data: {
        title: parsed.data.title,
        content: parsed.data.content,
        durationMin: parsed.data.durationMin,
        videoUrl: parsed.data.videoUrl || null,
        order: count,
        moduleId: id,
      },
    });
    return NextResponse.json({ lesson });
  }
);
