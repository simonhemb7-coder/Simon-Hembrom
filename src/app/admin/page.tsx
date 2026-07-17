import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPlatformStats, getPlatformRevenue } from "@/lib/admin-analytics";
import { formatPaise } from "@/lib/format";
import { Card, LinkButton } from "@/components/ui";
import { Users, GraduationCap, BookOpen, CheckCircle2, TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await getSession();
  if (!session) redirect("/login?redirect=/admin");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const [stats, revenue, recentOrders] = await Promise.all([
    getPlatformStats(),
    getPlatformRevenue(),
    prisma.order.findMany({
      where: { status: "PAID" },
      orderBy: { paidAt: "desc" },
      take: 5,
      include: { items: { include: { course: true } }, user: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-semibold text-espresso-900">Admin overview</h1>
        <div className="flex gap-2">
          <LinkButton href="/admin/courses" variant="secondary">
            Courses
          </LinkButton>
          <LinkButton href="/admin/revenue">Revenue</LinkButton>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Stat icon={<Users className="h-4 w-4" />} label="Students" value={stats.studentCount} />
        <Stat icon={<GraduationCap className="h-4 w-4" />} label="Instructors" value={stats.instructorCount} />
        <Stat icon={<BookOpen className="h-4 w-4" />} label="Courses" value={stats.courseCount} />
        <Stat icon={<Users className="h-4 w-4" />} label="Enrollments" value={stats.enrollmentCount} />
        <Stat icon={<CheckCircle2 className="h-4 w-4" />} label="Completion rate" value={`${stats.completionRate}%`} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat icon={<TrendingUp className="h-4 w-4" />} label="GMV" value={formatPaise(revenue.gmvPaise)} />
        <Stat icon={<TrendingUp className="h-4 w-4" />} label="GST collected" value={formatPaise(revenue.gstPaise)} />
        <Stat icon={<TrendingUp className="h-4 w-4" />} label="Platform fees" value={formatPaise(revenue.platformFeePaise)} />
        <Stat icon={<TrendingUp className="h-4 w-4" />} label="Net sales" value={formatPaise(revenue.netSalesPaise)} />
      </div>

      <section className="mt-8">
        <h2 className="font-serif text-lg font-semibold text-espresso-900">Recent transactions</h2>
        {recentOrders.length === 0 ? (
          <p className="mt-2 text-sm text-espresso-400">No transactions yet.</p>
        ) : (
          <Card className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[500px] text-sm">
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id} className="border-b border-espresso-50 last:border-0">
                    <td className="px-4 py-3 text-espresso-700">{o.user.name}</td>
                    <td className="px-4 py-3 text-espresso-600">
                      {o.items.map((i) => i.course.title).join(", ")}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-espresso-900">
                      {formatPaise(o.totalPaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <Card className="p-4">
      <span className="flex items-center gap-1.5 text-xs text-espresso-400">
        {icon} {label}
      </span>
      <p className="mt-1 font-serif text-xl font-semibold text-espresso-900">{value}</p>
    </Card>
  );
}
