import { Suspense } from "react";
import { IndianRupee, Receipt, Percent, Wallet, CheckCircle2, XCircle, Clock } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatPaise } from "@/lib/pricing";
import { getPlatformRevenue, getRevenueByCategory, getRevenueByCourse } from "@/lib/admin-analytics";
import { RevenueBarChart } from "@/components/admin/RevenueCharts";
import { TransactionFilters } from "@/components/admin/TransactionFilters";
import { EmptyState } from "@/components/EmptyState";

export const metadata = { title: "Revenue — Admin Console" };

const statusBadge: Record<string, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  PAID: { label: "Paid", className: "bg-emerald-50 text-emerald-700 border-emerald-300", icon: CheckCircle2 },
  FAILED: { label: "Failed", className: "bg-red-50 text-red-700 border-red-300", icon: XCircle },
  CREATED: { label: "Pending", className: "bg-ivory-dim text-espresso-soft border-espresso/20", icon: Clock },
};

interface PageProps {
  searchParams: Promise<{ status?: string; method?: string }>;
}

export default async function AdminRevenuePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [revenue, byCategory, byCourse] = await Promise.all([
    getPlatformRevenue(),
    getRevenueByCategory(),
    getRevenueByCourse(),
  ]);

  const transactions = await prisma.order.findMany({
    where: {
      ...(params.status ? { status: params.status as "PAID" | "FAILED" | "CREATED" } : {}),
      ...(params.method ? { paymentMethod: params.method } : {}),
    },
    include: { items: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const cards = [
    { label: "GMV", value: formatPaise(revenue.gmvPaise), icon: IndianRupee },
    { label: "GST collected", value: formatPaise(revenue.gstCollectedPaise), icon: Receipt },
    { label: "Platform fees", value: formatPaise(revenue.platformFeesPaise), icon: Percent },
    { label: "Total collected", value: formatPaise(revenue.totalCollectedPaise), icon: Wallet },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-espresso/10 bg-white p-4">
            <c.icon size={18} className="mb-2 text-gold" />
            <p className="font-display text-lg font-semibold text-espresso sm:text-xl">{c.value}</p>
            <p className="text-xs text-espresso-soft">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <h3 className="mb-2 font-display text-base font-semibold text-espresso">Revenue by category</h3>
          <RevenueBarChart data={byCategory.map((c) => ({ label: c.category, revenueRupees: Math.round(c.revenuePaise / 100) }))} />
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <h3 className="mb-2 font-display text-base font-semibold text-espresso">Revenue by course</h3>
          <RevenueBarChart
            data={byCourse.slice(0, 8).map((c) => ({ label: c.title.length > 18 ? c.title.slice(0, 18) + "…" : c.title, revenueRupees: Math.round(c.revenuePaise / 100) }))}
          />
        </div>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-espresso">Transactions</h3>
          <Suspense fallback={<div className="h-9" />}>
            <TransactionFilters />
          </Suspense>
        </div>

        {transactions.length === 0 ? (
          <EmptyState icon={Receipt} title="No transactions match your filters" description="Try clearing the filters to see all transactions." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-espresso/10 bg-white">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-espresso/10 bg-ivory-dim/50 text-left text-xs uppercase tracking-wide text-espresso-soft">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => {
                  const badge = statusBadge[t.status];
                  const Icon = badge.icon;
                  return (
                    <tr key={t.id} className="border-b border-espresso/5">
                      <td className="px-4 py-3 font-mono text-xs text-espresso-soft">{t.orderNumber}</td>
                      <td className="px-4 py-3">
                        <p className="text-espresso">{t.user.name}</p>
                        <p className="text-xs text-espresso-soft">{t.user.email}</p>
                      </td>
                      <td className="px-4 py-3 text-espresso-soft">{t.items.map((i) => i.titleSnapshot).join(", ")}</td>
                      <td className="px-4 py-3 text-espresso-soft">{t.paymentMethod?.toUpperCase() ?? "—"}</td>
                      <td className="px-4 py-3 font-medium text-espresso">{formatPaise(t.totalPaise)}</td>
                      <td className="px-4 py-3">
                        <span className={`flex w-fit items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${badge.className}`}>
                          <Icon size={12} /> {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-espresso-soft">
                        {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(t.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
