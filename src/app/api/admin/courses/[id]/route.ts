import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireRole } from "@/lib/api-auth";

const schema = z.object({
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
});

export const PATCH = apiHandler(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    await requireRole("ADMIN");
    const { id } = await ctx.params;
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, "Invalid update payload.");

    const course = await prisma.course.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ course });
  }
);
