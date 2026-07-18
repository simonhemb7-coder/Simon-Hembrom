import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { withApi, requireUser, ApiError } from "@/lib/api-utils";
import { courseCreateSchema } from "@/lib/validation/instructor";
import { slugify } from "@/lib/instructor-access";

export const POST = withApi(async (req) => {
  const user = await requireUser(["INSTRUCTOR", "ADMIN"]);
  const body = courseCreateSchema.parse(await req.json());

  const baseSlug = slugify(body.title);
  if (!baseSlug) throw new ApiError(400, "Please choose a title with letters or numbers.");
  let slug = baseSlug;
  let suffix = 1;
  while (await prisma.course.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${++suffix}`;
  }

  const course = await prisma.course.create({
    data: {
      slug,
      title: body.title,
      subtitle: body.subtitle || null,
      description: body.description,
      category: body.category,
      difficulty: body.difficulty,
      priceInPaise: body.isFree ? 0 : Math.round(body.priceRupees * 100),
      isFree: body.isFree,
      coverEmoji: body.coverEmoji,
      coverColorFrom: body.coverColorFrom,
      coverColorTo: body.coverColorTo,
      instructorId: user.id,
      published: false,
      featured: false,
    },
  });

  return NextResponse.json({ course }, { status: 201 });
});
