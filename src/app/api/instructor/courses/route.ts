import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiHandler, ApiError, requireRole } from "@/lib/api-auth";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const createSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(10),
  categoryId: z.string().optional(),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  priceInPaise: z.number().int().min(0),
  isFree: z.boolean().optional(),
});

export const POST = apiHandler(async (req: Request) => {
  const session = await requireRole("INSTRUCTOR");
  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "Invalid course data.");
  }

  const baseSlug = slugify(parsed.data.title) || "course";
  let slug = baseSlug;
  let n = 1;
  while (await prisma.course.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${++n}`;
  }

  const course = await prisma.course.create({
    data: {
      title: parsed.data.title,
      slug,
      description: parsed.data.description,
      difficulty: parsed.data.difficulty,
      priceInPaise: parsed.data.isFree ? 0 : parsed.data.priceInPaise,
      isFree: Boolean(parsed.data.isFree),
      categoryId: parsed.data.categoryId || null,
      instructorId: session.sub,
      published: false,
    },
  });

  return NextResponse.json({ course });
});
