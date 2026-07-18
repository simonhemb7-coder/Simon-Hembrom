import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShoppingBag, IndianRupee, Percent, Wallet } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCourseRevenue } from "@/lib/instructor-analytics";
import { formatPaise } from "@/lib/pricing";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CourseRevenuePage({ params }: PageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const course = await prisma.course.findUnique({ where: { id } });
  if (!course) notFound();
  if (user.role !== "ADMIN" && course.instructorId !== user.id) redirect("/instructor");

  const revenue = await getCourseRevenue(id);

  const cards = [
    { label: "Units sold", value: revenue.unitsSold.toString(), icon: ShoppingBag },
    { label: "Gross revenue", value: formatPaise(revenue.grossRevenuePaise), icon: IndianRupee },
    { label: "Platform fee (20%)", value: formatPaise(revenue.platformFeePaise), icon: Percent },
    { label: "Your payout", value: formatPaise(revenue.payoutPaise), icon: Wallet },
  ];

  return (
    <div>
      <Link href={`/instructor/courses/${id}`} className="mb-4 flex items-center gap-1 text-sm font-medium text-gold hover:underline">
        <ArrowLeft size={14} /> Back to {course.title}
      </Link>
      <h2 className="mb-4 font-display text-xl font-semibold text-espresso">Revenue</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-espresso/10 bg-white p-4">
            <c.icon size={18} className="mb-2 text-gold" />
            <p className="font-display text-lg font-semibold text-espresso">{c.value}</p>
            <p className="text-xs text-espresso-soft">{c.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
