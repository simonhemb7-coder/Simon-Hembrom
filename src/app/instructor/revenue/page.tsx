import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCourseRevenue } from "@/lib/instructor-analytics";
import { formatPaise } from "@/lib/format";
import { Card, EmptyState } from "@/components/ui";
import { PLATFORM_FEE_RATE } from "@/lib/utils";
import { Wallet, TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function InstructorRevenuePage() {
  const session = await getSession();
  if (!session) redirect("/login?redirect=/instructor/revenue");
  if (session.role !== "INSTRUCTOR") redirect("/dashboard");

  const courses = await prisma.course.findMany({
    where: { instructorId: session.sub },
    orderBy: { createdAt: "desc" },
  });

  const revenues = await Promise.all(courses.map((c) => getCourseRevenue(c.id)));

  const totals = revenues.reduce(
    (acc, r) => ({
      unitsSold: acc.unitsSold + r.unitsSold,
      gross: acc.gross + r.grossRevenuePaise,
      fee: acc.fee + r.platformFeePaise,
      payout: acc.payout + r.payoutPaise,
    }),
    { unitsSold: 0, gross: 0, fee: 0, payout: 0 }
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-espresso-900">Revenue</h1>
      <p className="mt-1 text-espresso-500">
        Platform fee is {Math.round(PLATFORM_FEE_RATE * 100)}% of gross revenue on paid enrollments.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <SummaryStat icon={<TrendingUp className="h-4 w-4" />} label="Units sold" value={String(totals.unitsSold)} />
        <SummaryStat icon={<Wallet className="h-4 w-4" />} label="Gross revenue" value={formatPaise(totals.gross)} />
        <SummaryStat icon={<Wallet className="h-4 w-4" />} label="Platform fee" value={formatPaise(totals.fee)} />
        <SummaryStat icon={<Wallet className="h-4 w-4" />} label="Payout balance" value={formatPaise(totals.payout)} />
      </div>

      {courses.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No courses yet" description="Revenue will appear once you publish and sell courses." />
        </div>
      ) : (
        <Card className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-espresso-100 text-left text-espresso-400">
                <th className="px-4 py-3 font-normal">Course</th>
                <th className="px-4 py-3 font-normal">Units sold</th>
                <th className="px-4 py-3 font-normal">Gross</th>
                <th className="px-4 py-3 font-normal">Platform fee</th>
                <th className="px-4 py-3 font-normal">Payout</th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c, i) => (
                <tr key={c.id} className="border-b border-espresso-50 last:border-0">
                  <td className="px-4 py-3 font-medium text-espresso-800">{c.title}</td>
                  <td className="px-4 py-3 text-espresso-600">{revenues[i].unitsSold}</td>
                  <td className="px-4 py-3 text-espresso-600">{formatPaise(revenues[i].grossRevenuePaise)}</td>
                  <td className="px-4 py-3 text-espresso-600">{formatPaise(revenues[i].platformFeePaise)}</td>
                  <td className="px-4 py-3 font-medium text-espresso-900">
                    {formatPaise(revenues[i].payoutPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

function SummaryStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="p-4">
      <span className="flex items-center gap-1.5 text-xs text-espresso-400">
        {icon} {label}
      </span>
      <p className="mt-1 font-serif text-xl font-semibold text-espresso-900">{value}</p>
    </Card>
  );
}
