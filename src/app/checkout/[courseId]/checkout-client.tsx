"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { CreditCard, ShieldCheck, CheckCircle2, XCircle } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { formatPaise } from "@/lib/format";
import { useToast } from "@/components/toast";

type Course = {
  id: string;
  title: string;
  slug: string;
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
};

type Phase = "idle" | "processing" | "awaiting_stub_choice" | "success" | "failed";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: unknown) => void) => void;
    };
  }
}

export function CheckoutClient({
  course,
  studentName,
  studentEmail,
}: {
  course: Course;
  studentName: string;
  studentEmail: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [phase, setPhase] = useState<Phase>("idle");
  const [failureReason, setFailureReason] = useState<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [stubOrderId, setStubOrderId] = useState<string | null>(null);

  async function startPayment() {
    setPhase("processing");
    setFailureReason(null);
    try {
      const createRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: course.id }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) {
        setPhase("failed");
        setFailureReason(createData.error ?? "Could not start checkout.");
        return;
      }

      if (createData.stub) {
        setStubOrderId(createData.order.id);
        setPhase("awaiting_stub_choice");
      } else {
        openRazorpay(createData);
      }
    } catch {
      setPhase("failed");
      setFailureReason("Network error. Please try again.");
    }
  }

  async function runStubPayment(orderId: string, succeed: boolean) {
    setPhase("processing");
    try {
      if (!succeed) {
        await verify({ orderId, failed: true, reason: "Simulated payment failure (test mode)" });
        return;
      }
      const payRes = await fetch("/api/orders/stub-pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const payData = await payRes.json();
      if (!payRes.ok) {
        setPhase("failed");
        setFailureReason(payData.error ?? "Simulated payment failed.");
        return;
      }
      await verify({
        orderId,
        gatewayPaymentId: payData.gatewayPaymentId,
        signature: payData.signature,
        paymentMethod: "UPI",
      });
    } catch {
      setPhase("failed");
      setFailureReason("Network error. Please try again.");
    }
  }

  function openRazorpay(createData: {
    order: { id: string; totalPaise: number; gatewayOrderId: string };
    razorpayKeyId: string | null;
  }) {
    if (!scriptReady || !window.Razorpay) {
      setPhase("failed");
      setFailureReason("Payment widget failed to load. Please try again.");
      return;
    }
    const rzp = new window.Razorpay({
      key: createData.razorpayKeyId,
      amount: createData.order.totalPaise,
      currency: "INR",
      name: "Digital University",
      description: course.title,
      order_id: createData.order.gatewayOrderId,
      prefill: { name: studentName, email: studentEmail },
      theme: { color: "#1e150d" },
      handler: async (response: unknown) => {
        const r = response as {
          razorpay_payment_id: string;
          razorpay_signature: string;
        };
        await verify({
          orderId: createData.order.id,
          gatewayPaymentId: r.razorpay_payment_id,
          signature: r.razorpay_signature,
          paymentMethod: "CARD",
        });
      },
      modal: {
        ondismiss: async () => {
          await verify({
            orderId: createData.order.id,
            failed: true,
            reason: "Checkout closed before completing payment",
          });
        },
      },
    });
    rzp.open();
  }

  async function verify(
    body:
      | { orderId: string; failed: true; reason: string }
      | { orderId: string; gatewayPaymentId: string; signature: string; paymentMethod: string }
  ) {
    const res = await fetch("/api/orders/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (res.ok && data.status === "PAID") {
      setPhase("success");
      showToast("Payment successful — course unlocked!", "success");
      router.refresh();
    } else {
      setPhase("failed");
      setFailureReason(
        "reason" in body ? body.reason : data.error ?? "Payment could not be verified."
      );
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setScriptReady(true)}
        strategy="lazyOnload"
      />
      <h1 className="font-serif text-2xl font-semibold text-espresso-900">Checkout</h1>
      <Card className="mt-6 p-6">
        <h2 className="font-medium text-espresso-800">{course.title}</h2>
        <dl className="mt-4 flex flex-col gap-2 text-sm">
          <Row label="Course price" value={formatPaise(course.subtotalPaise)} />
          <Row label="GST (18%)" value={formatPaise(course.gstPaise)} />
          <div className="border-t border-espresso-100 pt-2">
            <Row label="Total payable" value={formatPaise(course.totalPaise)} bold />
          </div>
        </dl>

        {phase === "success" ? (
          <div className="mt-6 flex flex-col items-center gap-3 text-center">
            <CheckCircle2 className="h-12 w-12 text-success" />
            <p className="font-medium text-espresso-800">Payment verified. You&apos;re enrolled!</p>
            <Button onClick={() => router.push(`/courses/${course.slug}`)}>Start learning</Button>
          </div>
        ) : phase === "awaiting_stub_choice" && stubOrderId ? (
          <div className="mt-6 flex flex-col gap-3 rounded-lg border border-dashed border-gold-300 bg-gold-100/40 p-4">
            <p className="text-sm text-espresso-600">
              No live Razorpay keys are configured, so this is a simulated test-mode payment.
              Choose an outcome to exercise the same server-side verification path a real
              payment would go through.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => runStubPayment(stubOrderId, true)} className="flex-1">
                Simulate successful payment
              </Button>
              <Button
                variant="secondary"
                onClick={() => runStubPayment(stubOrderId, false)}
                className="flex-1"
              >
                Simulate failed payment
              </Button>
            </div>
          </div>
        ) : phase === "failed" ? (
          <div className="mt-6 flex flex-col items-center gap-3 text-center">
            <XCircle className="h-12 w-12 text-danger" />
            <p className="font-medium text-espresso-800">Payment failed</p>
            <p className="text-sm text-espresso-500">{failureReason}</p>
            <Button onClick={startPayment}>Try again</Button>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-3">
            <Button onClick={startPayment} disabled={phase === "processing"} className="w-full">
              <CreditCard className="h-4 w-4" />
              {phase === "processing" ? "Processing…" : `Pay ${formatPaise(course.totalPaise)}`}
            </Button>
            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-espresso-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Secured by Razorpay (test mode). Card details
              are never seen or stored by this app.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-espresso-500">{label}</dt>
      <dd className={bold ? "font-semibold text-espresso-900" : "text-espresso-700"}>{value}</dd>
    </div>
  );
}
