import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isEnrolled } from "@/lib/course-progress";
import { computeGst } from "@/lib/utils";
import { CheckoutClient } from "./checkout-client";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?redirect=/checkout/${courseId}`);
  if (session.role !== "STUDENT") redirect("/dashboard");

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course || !course.published) notFound();
  if (course.isFree) redirect(`/courses/${course.slug}`);

  if (await isEnrolled(session.sub, course.id)) {
    redirect(`/courses/${course.slug}`);
  }

  const { gstPaise, totalPaise } = computeGst(course.priceInPaise);

  return (
    <CheckoutClient
      course={{
        id: course.id,
        title: course.title,
        slug: course.slug,
        subtotalPaise: course.priceInPaise,
        gstPaise,
        totalPaise,
      }}
      studentName={session.name}
      studentEmail={session.email}
    />
  );
}
