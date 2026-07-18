import Link from "next/link";
import { redirect } from "next/navigation";
import { Receipt, CheckCircle2, XCircle, Clock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatPaise } from "@/lib/pricing";
import { EmptyState } from "@/components/EmptyState";

export const metadata = { title: "Order history — Digital University" };

const statusBadge: Record<string, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  PAID: { label: "Paid", className: "bg-emerald-50 text-emerald-700 border-emerald-300", icon: CheckCircle2 },
  FAILED: { label: "Failed", className: "bg-red-50 text-red-700 border-red-300", icon: XCircle },
  CREATED: { label: "Pending", className: "bg-ivory-dim text-espresso-soft border-espresso/20", icon: Clock },
};

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/orders");
  if (user.role !== "STUDENT") redirect(user.role === "ADMIN" ? "/admin" : "/instructor");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-espresso sm:text-3xl">Order history</h1>
      <p className="mt-1 mb-6 text-sm text-espresso-soft">Every purchase attempt, with invoices for successful ones.</p>

      {orders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No orders yet"
          description="When you purchase a course, it'll show up here with a downloadable invoice."
          actionHref="/courses"
          actionLabel="Browse courses"
        />
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => {
            const badge = statusBadge[order.status];
            const Icon = badge.icon;
            return (
              <Link
                key={order.id}
                href={`/orders/${order.orderNumber}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-espresso/10 bg-white p-4 hover:border-gold"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-espresso">
                    {order.items.map((i) => i.titleSnapshot).join(", ")}
                  </p>
                  <p className="text-xs text-espresso-soft">
                    {order.orderNumber} · {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(order.createdAt)}
                    {order.paymentMethod ? ` · ${order.paymentMethod.toUpperCase()}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-sm font-semibold text-espresso">{formatPaise(order.totalPaise)}</span>
                  <span className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${badge.className}`}>
                    <Icon size={12} /> {badge.label}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
