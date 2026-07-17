import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatPaise, formatDateTime } from "@/lib/format";
import { Badge, Card, EmptyState } from "@/components/ui";
import { Receipt } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const session = await getSession();
  if (!session || session.role !== "STUDENT") redirect("/login?redirect=/orders");

  const orders = await prisma.order.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
    include: { items: { include: { course: true } } },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-espresso-900">Order history</h1>

      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<Receipt className="h-10 w-10" />}
            title="No orders yet"
            description="Purchases you make will show up here with invoices."
          />
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <Card className="flex items-center justify-between p-4 hover:border-gold-300">
                <div>
                  <p className="font-medium text-espresso-800">
                    {order.items.map((i) => i.course.title).join(", ")}
                  </p>
                  <p className="text-sm text-espresso-400">{formatDateTime(order.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-espresso-900">
                    {formatPaise(order.totalPaise)}
                  </span>
                  <Badge tone={order.status === "PAID" ? "success" : order.status === "FAILED" ? "danger" : "neutral"}>
                    {order.status}
                  </Badge>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
