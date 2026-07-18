import Link from "next/link";
import { IndianRupee, ShoppingBag, Wallet } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCourseRevenue } from "@/lib/instructor-analytics";
import { formatPaise } from "@/lib/pricing";
import { EmptyState } from "@/components/EmptyState";

export const metadata = { title: "Revenue — Instructor Studio" };

export default async function InstructorRevenuePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const courses = await prisma.course.findMany({
    where: user.role === "ADMIN" ? {} : { instructorId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const rows = await Promise.all(courses.map(async (c) => ({ course: c, revenue: await getCourseRevenue(c.id) })));

  const totals = rows.reduce(
    (acc, r) => ({
      unitsSold: acc.unitsSold + r.revenue.unitsSold,
      grossRevenuePaise: acc.grossRevenuePaise + r.revenue.grossRevenuePaise,
      platformFeePaise: acc.platformFeePaise + r.revenue.platformFeePaise,
      payoutPaise: acc.payoutPaise + r.revenue.payoutPaise,
    }),
    { unitsSold: 0, grossRevenuePaise: 0, platformFeePaise: 0, payoutPaise: 0 }
  );

  if (courses.length === 0) {
    return <EmptyState icon={IndianRupee} title="No revenue yet" description="Revenue appears here once students start purchasing your courses." />;
  }

  return (
    <div>
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <ShoppingBag size={18} className="mb-2 text-gold" />
          <p className="font-display text-xl font-semibold text-espresso">{totals.unitsSold}</p>
          <p className="text-xs text-espresso-soft">Total units sold</p>
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <IndianRupee size={18} className="mb-2 text-gold" />
          <p className="font-display text-xl font-semibold text-espresso">{formatPaise(totals.grossRevenuePaise)}</p>
          <p className="text-xs text-espresso-soft">Gross revenue</p>
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <Wallet size={18} className="mb-2 text-gold" />
          <p className="font-display text-xl font-semibold text-espresso">{formatPaise(totals.payoutPaise)}</p>
          <p className="text-xs text-espresso-soft">Total payout balance</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-espresso/10 bg-white">
        <table className="w-full min-w-[600px] text-sm">
          <thead>
            <tr className="border-b border-espresso/10 bg-ivory-dim/50 text-left text-xs uppercase tracking-wide text-espresso-soft">
              <th className="px-4 py-3">Course</th>
              <th className="px-4 py-3">Units sold</th>
              <th className="px-4 py-3">Gross revenue</th>
              <th className="px-4 py-3">Platform fee</th>
              <th className="px-4 py-3">Payout</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ course, revenue }) => (
              <tr key={course.id} className="border-b border-espresso/5">
                <td className="px-4 py-3">
                  <Link href={`/instructor/courses/${course.id}/revenue`} className="font-medium text-espresso hover:text-gold">
                    {course.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-espresso-soft">{revenue.unitsSold}</td>
                <td className="px-4 py-3 text-espresso-soft">{formatPaise(revenue.grossRevenuePaise)}</td>
                <td className="px-4 py-3 text-espresso-soft">{formatPaise(revenue.platformFeePaise)}</td>
                <td className="px-4 py-3 font-medium text-espresso">{formatPaise(revenue.payoutPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
