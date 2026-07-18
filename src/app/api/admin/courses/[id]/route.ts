import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";

const bodySchema = z.object({
  published: z.boolean().optional(),
  featured: z.boolean().optional(),
});

export const PATCH = withApi(async (req, { params }) => {
  await requireUser(["ADMIN"]);
  const { id } = await params;
  const body = bodySchema.parse(await req.json());

  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Course not found.");

  const course = await prisma.course.update({ where: { id }, data: body });
  return NextResponse.json({ course });
});
