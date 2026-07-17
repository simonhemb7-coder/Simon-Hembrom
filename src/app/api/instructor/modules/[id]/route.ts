import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireRole } from "@/lib/api-auth";
import { getOwnedModule } from "@/lib/instructor";

const schema = z.object({ title: z.string().trim().min(2) });

export const PATCH = apiHandler(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const session = await requireRole("INSTRUCTOR");
    const { id } = await ctx.params;
    await getOwnedModule(id, session.sub);
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, "A module title is required.");
    const mod = await prisma.module.update({ where: { id }, data: { title: parsed.data.title } });
    return NextResponse.json({ module: mod });
  }
);

export const DELETE = apiHandler(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const session = await requireRole("INSTRUCTOR");
    const { id } = await ctx.params;
    await getOwnedModule(id, session.sub);
    await prisma.module.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  }
);
