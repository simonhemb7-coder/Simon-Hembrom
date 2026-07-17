import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireRole } from "@/lib/api-auth";
import { getOwnedCourse } from "@/lib/instructor";

const schema = z.object({ title: z.string().trim().min(2) });

export const POST = apiHandler(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const session = await requireRole("INSTRUCTOR");
    const { id } = await ctx.params;
    await getOwnedCourse(id, session.sub);

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, "A module title is required.");

    const count = await prisma.module.count({ where: { courseId: id } });
    const mod = await prisma.module.create({
      data: { title: parsed.data.title, order: count, courseId: id },
    });
    return NextResponse.json({ module: mod });
  }
);
