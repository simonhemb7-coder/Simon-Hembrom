import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser } from "@/lib/api-utils";
import { requireCourseOwnership } from "@/lib/instructor-access";
import { moduleCreateSchema } from "@/lib/validation/instructor";

export const POST = withApi(async (req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { id } = await params;
  await requireCourseOwnership(user, id);
  const body = moduleCreateSchema.parse(await req.json());

  const last = await prisma.module.findFirst({ where: { courseId: id }, orderBy: { order: "desc" } });
  const mod = await prisma.module.create({
    data: { courseId: id, title: body.title, order: (last?.order ?? -1) + 1 },
  });
  return NextResponse.json({ module: mod }, { status: 201 });
});
