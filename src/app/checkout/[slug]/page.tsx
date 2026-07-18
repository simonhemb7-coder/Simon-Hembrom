import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { computeOrderPricing } from "@/lib/pricing";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function CheckoutPage({ params }: PageProps) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?redirect=/checkout/${slug}`);
  if (user.role !== "STUDENT") redirect(`/courses/${slug}`);

  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course || !course.published) notFound();
  if (course.isFree) redirect(`/courses/${slug}`);

  const existing = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
  });
  if (existing) redirect(`/courses/${slug}`);

  const pricingPreview = computeOrderPricing(course.priceInPaise);

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <h1 className="mb-1 font-display text-2xl font-semibold text-espresso">Checkout</h1>
      <p className="mb-6 text-sm text-espresso-soft">Complete your purchase to unlock this course instantly.</p>
      <CheckoutClient slug={course.slug} courseTitle={course.title} pricingPreview={pricingPreview} />
    </div>
  );
}
