import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatPaise, formatDateTime } from "@/lib/format";
import { Badge, Card, LinkButton } from "@/components/ui";
import { GraduationCap } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/login?redirect=/orders/${id}`);

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { course: true } }, user: true },
  });
  if (!order || order.userId !== session.sub) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-semibold text-espresso-900">Invoice</h1>
        <Badge tone={order.status === "PAID" ? "success" : order.status === "FAILED" ? "danger" : "neutral"}>
          {order.status}
        </Badge>
      </div>

      <Card className="mt-6 p-6 print:shadow-none">
        <div className="flex items-center justify-between border-b border-espresso-100 pb-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-6 w-6 text-gold-600" />
            <span className="font-serif text-lg font-semibold text-espresso-900">
              Digital University
            </span>
          </div>
          <div className="text-right text-sm text-espresso-500">
            <p>Invoice #{order.id.slice(-8).toUpperCase()}</p>
            <p>{formatDateTime(order.createdAt)}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-espresso-400">Billed to</p>
            <p className="font-medium text-espresso-800">{order.user.name}</p>
            <p className="text-espresso-600">{order.user.email}</p>
          </div>
          <div className="text-right">
            <p className="text-espresso-400">Payment method</p>
            <p className="font-medium text-espresso-800">{order.paymentMethod ?? "—"}</p>
            {order.gatewayPaymentId && (
              <p className="text-xs text-espresso-400">Ref: {order.gatewayPaymentId}</p>
            )}
          </div>
        </div>

        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="border-b border-espresso-100 text-left text-espresso-400">
              <th className="pb-2 font-normal">Item</th>
              <th className="pb-2 text-right font-normal">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-b border-espresso-50">
                <td className="py-2 text-espresso-800">{item.course.title}</td>
                <td className="py-2 text-right text-espresso-800">
                  {formatPaise(item.unitPriceInPaise)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-espresso-500">Subtotal</dt>
            <dd>{formatPaise(order.subtotalPaise)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-espresso-500">GST (18%)</dt>
            <dd>{formatPaise(order.gstPaise)}</dd>
          </div>
          <div className="flex justify-between border-t border-espresso-100 pt-1.5 font-semibold text-espresso-900">
            <dt>Total</dt>
            <dd>{formatPaise(order.totalPaise)}</dd>
          </div>
        </dl>

        {order.status === "FAILED" && order.failureReason && (
          <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {order.failureReason}
          </p>
        )}
      </Card>

      <div className="mt-6 flex justify-center gap-3 print:hidden">
        <LinkButton href="/orders" variant="secondary">
          Back to orders
        </LinkButton>
        {order.status === "FAILED" && (
          <LinkButton href={`/checkout/${order.items[0]?.courseId}`}>Retry payment</LinkButton>
        )}
      </div>
    </div>
  );
}
