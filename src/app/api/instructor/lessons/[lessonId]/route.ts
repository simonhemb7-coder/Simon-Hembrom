import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser } from "@/lib/api-utils";
import { requireLessonOwnership } from "@/lib/instructor-access";
import { lessonUpdateSchema } from "@/lib/validation/instructor";

export const PATCH = withApi(async (req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { lessonId } = await params;
  await requireLessonOwnership(user, lessonId);
  const body = lessonUpdateSchema.parse(await req.json());

  const data = { ...body, videoUrl: body.videoUrl === "" ? null : body.videoUrl };
  const lesson = await prisma.lesson.update({ where: { id: lessonId }, data });
  return NextResponse.json({ lesson });
});

export const DELETE = withApi(async (_req, { params }) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const { lessonId } = await params;
  await requireLessonOwnership(user, lessonId);

  await prisma.lesson.delete({ where: { id: lessonId } });
  return NextResponse.json({ ok: true });
});
