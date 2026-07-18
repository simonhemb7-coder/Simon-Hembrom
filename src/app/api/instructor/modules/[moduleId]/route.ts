import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser } from "@/lib/api-utils";
import { requireModuleOwnership } from "@/lib/instructor-access";
import { moduleUpdateSchema } from "@/lib/validation/instructor";

export const PATCH = withApi(async (req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { moduleId } = await params;
  await requireModuleOwnership(user, moduleId);
  const body = moduleUpdateSchema.parse(await req.json());

  const mod = await prisma.module.update({ where: { id: moduleId }, data: body });
  return NextResponse.json({ module: mod });
});

export const DELETE = withApi(async (_req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { moduleId } = await params;
  await requireModuleOwnership(user, moduleId);

  await prisma.module.delete({ where: { id: moduleId } });
  return NextResponse.json({ ok: true });
});
