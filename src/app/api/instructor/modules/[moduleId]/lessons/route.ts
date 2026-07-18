import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser } from "@/lib/api-utils";
import { requireModuleOwnership } from "@/lib/instructor-access";
import { lessonCreateSchema } from "@/lib/validation/instructor";

export const POST = withApi(async (req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { moduleId } = await params;
  await requireModuleOwnership(user, moduleId);
  const body = lessonCreateSchema.parse(await req.json());

  const last = await prisma.lesson.findFirst({ where: { moduleId }, orderBy: { order: "desc" } });
  const lesson = await prisma.lesson.create({
    data: {
      moduleId,
      title: body.title,
      content: body.content,
      durationMinutes: body.durationMinutes,
      videoUrl: body.videoUrl || null,
      order: (last?.order ?? -1) + 1,
    },
  });
  return NextResponse.json({ lesson }, { status: 201 });
});
