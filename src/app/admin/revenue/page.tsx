import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPlatformRevenue } from "@/lib/admin-analytics";
import { formatPaise, formatDateTime } from "@/lib/format";
import { Card, Badge, EmptyState } from "@/components/ui";
import { RevenueChart } from "./revenue-chart";
import { Receipt } from "lucide-react";
import type { Prisma, OrderStatus, PaymentMethod } from "@prisma/client";

export const dynamic = "force-dynamic";

type SearchParams = { status?: string; method?: string };

export default async function AdminRevenuePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session) redirect("/login?redirect=/admin/revenue");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const params = await searchParams;
  const revenue = await getPlatformRevenue();

  const where: Prisma.OrderWhereInput = {};
  if (params.status) where.status = params.status as OrderStatus;
  if (params.method) where.paymentMethod = params.method as PaymentMethod;

  const transactions = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { items: { include: { course: true } }, user: true },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-espresso-900">Revenue</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="GMV" value={formatPaise(revenue.gmvPaise)} />
        <Stat label="GST collected" value={formatPaise(revenue.gstPaise)} />
        <Stat label="Platform fees" value={formatPaise(revenue.platformFeePaise)} />
        <Stat label="Net sales" value={formatPaise(revenue.netSalesPaise)} />
      </div>

      <Card className="mt-8 p-5">
        <h2 className="font-serif text-lg font-semibold text-espresso-900">Revenue by category</h2>
        {revenue.revenueByCategory.length === 0 ? (
          <p className="mt-3 text-sm text-espresso-400">No paid transactions yet.</p>
        ) : (
          <div className="mt-4">
            <RevenueChart data={revenue.revenueByCategory} />
          </div>
        )}
      </Card>

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-semibold text-espresso-900">Transactions</h2>
          <form className="flex gap-2" action="/admin/revenue">
            <select
              name="status"
              defaultValue={params.status ?? ""}
              className="rounded-full border border-espresso-200 bg-white px-3 py-1.5 text-sm focus:border-gold-500 focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="PAID">Paid</option>
              <option value="FAILED">Failed</option>
              <option value="CREATED">Pending</option>
            </select>
            <select
              name="method"
              defaultValue={params.method ?? ""}
              className="rounded-full border border-espresso-200 bg-white px-3 py-1.5 text-sm focus:border-gold-500 focus:outline-none"
            >
              <option value="">All methods</option>
              <option value="CARD">Card</option>
              <option value="UPI">UPI</option>
              <option value="NETBANKING">Netbanking</option>
              <option value="WALLET">Wallet</option>
            </select>
            <button
              type="submit"
              className="rounded-full bg-espresso-900 px-4 py-1.5 text-sm font-medium text-gold-300"
            >
              Filter
            </button>
          </form>
        </div>

        {transactions.length === 0 ? (
          <div className="mt-4">
            <EmptyState icon={<Receipt className="h-10 w-10" />} title="No transactions match this filter" />
          </div>
        ) : (
          <Card className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-espresso-100 text-left text-espresso-400">
                  <th className="px-4 py-3 font-normal">Student</th>
                  <th className="px-4 py-3 font-normal">Course</th>
                  <th className="px-4 py-3 font-normal">Method</th>
                  <th className="px-4 py-3 font-normal">Amount</th>
                  <th className="px-4 py-3 font-normal">Status</th>
                  <th className="px-4 py-3 font-normal">Date</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-b border-espresso-50 last:border-0">
                    <td className="px-4 py-3 text-espresso-700">{t.user.name}</td>
                    <td className="px-4 py-3 text-espresso-600">
                      {t.items.map((i) => i.course.title).join(", ")}
                    </td>
                    <td className="px-4 py-3 text-espresso-600">{t.paymentMethod ?? "—"}</td>
                    <td className="px-4 py-3 font-medium text-espresso-900">
                      {formatPaise(t.totalPaise)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={t.status === "PAID" ? "success" : t.status === "FAILED" ? "danger" : "neutral"}>
                        {t.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-espresso-400">{formatDateTime(t.createdAt)}</td>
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <span className="text-xs text-espresso-400">{label}</span>
      <p className="mt-1 font-serif text-xl font-semibold text-espresso-900">{value}</p>
    </Card>
  );
}
