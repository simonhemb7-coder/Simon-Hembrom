import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, XCircle, Clock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatPaise } from "@/lib/pricing";

interface PageProps {
  params: Promise<{ orderNumber: string }>;
}

const statusMeta: Record<string, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  PAID: { label: "Paid", className: "bg-emerald-50 text-emerald-700 border-emerald-300", icon: CheckCircle2 },
  FAILED: { label: "Failed", className: "bg-red-50 text-red-700 border-red-300", icon: XCircle },
  CREATED: { label: "Pending", className: "bg-ivory-dim text-espresso-soft border-espresso/20", icon: Clock },
};

export default async function InvoicePage({ params }: PageProps) {
  const { orderNumber } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?redirect=/orders/${orderNumber}`);

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, user: { select: { name: true, email: true } } },
  });
  if (!order) notFound();
  if (order.userId !== user.id && user.role !== "ADMIN") notFound();

  const meta = statusMeta[order.status];
  const Icon = meta.icon;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link href="/orders" className="text-sm font-medium text-gold hover:underline">
        ← Order history
      </Link>

      <div className="mt-4 rounded-2xl border border-espresso/10 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-espresso/10 pb-6">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-espresso font-display text-sm font-bold text-gold-light">
              DU
            </div>
            <h1 className="mt-3 font-display text-xl font-semibold text-espresso">Invoice</h1>
            <p className="text-sm text-espresso-soft">{order.orderNumber}</p>
          </div>
          <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium ${meta.className}`}>
            <Icon size={14} /> {meta.label}
          </span>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-espresso-soft">Billed to</p>
            <p className="mt-1 font-medium text-espresso">{order.user.name}</p>
            <p className="text-espresso-soft">{order.user.email}</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-espresso-soft">Date</p>
            <p className="mt-1 font-medium text-espresso">
              {new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeStyle: "short" }).format(order.createdAt)}
            </p>
            {order.paymentMethod && (
              <p className="text-espresso-soft">Paid via {order.paymentMethod.toUpperCase()}</p>
            )}
          </div>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-espresso/10 text-left text-xs uppercase tracking-wide text-espresso-soft">
              <th className="py-2">Item</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-espresso/5">
                <td className="py-2.5 text-espresso">{item.titleSnapshot}</td>
                <td className="py-2.5 text-right text-espresso">{formatPaise(item.priceInPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-espresso-soft">Subtotal</span>
            <span className="text-espresso">{formatPaise(order.subtotalPaise)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-espresso-soft">GST (18%)</span>
            <span className="text-espresso">{formatPaise(order.gstPaise)}</span>
          </div>
          <div className="flex justify-between border-t border-espresso/10 pt-2 text-base">
            <span className="font-semibold text-espresso">Total</span>
            <span className="font-display font-semibold text-espresso">{formatPaise(order.totalPaise)}</span>
          </div>
        </div>

        {order.status === "FAILED" && order.failureReason && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{order.failureReason}</p>
        )}

        {order.gatewayPaymentId && (
          <p className="mt-6 text-xs text-espresso-soft">
            Gateway payment ref: <span className="font-mono">{order.gatewayPaymentId}</span>
          </p>
        )}
      </div>
    </div>
  );
}
