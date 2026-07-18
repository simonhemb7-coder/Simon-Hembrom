"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { Loader2, ShieldCheck, XCircle, CreditCard, Smartphone, Landmark, Wallet } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { formatPaise } from "@/lib/pricing";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface CheckoutClientProps {
  slug: string;
  courseTitle: string;
  pricingPreview: { subtotalPaise: number; gstPaise: number; totalPaise: number };
}

type Stage = "idle" | "creating" | "awaiting" | "failed";

const methods = [
  { value: "upi", label: "UPI", icon: Smartphone },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "netbanking", label: "Netbanking", icon: Landmark },
  { value: "wallet", label: "Wallet", icon: Wallet },
] as const;

export function CheckoutClient({ slug, courseTitle, pricingPreview }: CheckoutClientProps) {
  const [stage, setStage] = useState<Stage>("idle");
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [isStub, setIsStub] = useState(false);
  const [method, setMethod] = useState<(typeof methods)[number]["value"]>("upi");
  const toast = useToast();
  const router = useRouter();

  async function startCheckout() {
    setStage("creating");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseSlug: slug }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Could not start checkout.", "error");
        setStage("idle");
        return;
      }
      setOrderNumber(data.orderNumber);
      setIsStub(data.isStub);

      if (data.isStub) {
        setStage("awaiting");
        return;
      }

      if (!window.Razorpay) {
        toast("Payment SDK is still loading — try again in a moment.", "error");
        setStage("idle");
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.pricing.totalPaise,
        currency: "INR",
        name: "Digital University",
        description: courseTitle,
        order_id: data.gatewayOrderId,
        theme: { color: "#C9A227" },
        handler: async (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) => {
          const verifyRes = await fetch(`/api/orders/${data.orderNumber}/verify`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              gatewayPaymentId: response.razorpay_payment_id,
              gatewaySignature: response.razorpay_signature,
            }),
          });
          if (verifyRes.ok) {
            toast("Payment verified — you're enrolled!", "success");
            router.push(`/orders/${data.orderNumber}`);
          } else {
            const err = await verifyRes.json();
            toast(err.error ?? "Payment verification failed.", "error");
            setStage("failed");
          }
        },
        modal: { ondismiss: () => setStage("idle") },
      });
      rzp.open();
      setStage("awaiting");
    } catch {
      toast("Could not reach the server. Please try again.", "error");
      setStage("idle");
    }
  }

  async function simulate(outcome: "success" | "failure") {
    if (!orderNumber) return;
    setStage("creating");
    try {
      const res = await fetch(`/api/orders/${orderNumber}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, method }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Something went wrong.", "error");
        setStage("awaiting");
        return;
      }
      if (data.status === "PAID") {
        toast("Payment verified — you're enrolled!", "success");
        router.push(`/orders/${orderNumber}`);
      } else {
        toast("Payment failed. No charge was made — you can retry.", "error");
        setStage("failed");
      }
    } catch {
      toast("Could not reach the server. Please try again.", "error");
      setStage("awaiting");
    }
  }

  return (
    <div className="rounded-2xl border border-espresso/10 bg-white p-6 shadow-sm">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <h2 className="mb-4 font-display text-lg font-semibold text-espresso">Order summary</h2>
      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-espresso-soft">{courseTitle}</dt>
          <dd className="font-medium text-espresso">{formatPaise(pricingPreview.subtotalPaise)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-espresso-soft">GST (18%)</dt>
          <dd className="font-medium text-espresso">{formatPaise(pricingPreview.gstPaise)}</dd>
        </div>
        <div className="flex justify-between border-t border-espresso/10 pt-2 text-base">
          <dt className="font-semibold text-espresso">Total</dt>
          <dd className="font-display font-semibold text-espresso">{formatPaise(pricingPreview.totalPaise)}</dd>
        </div>
      </dl>

      {stage === "idle" && (
        <button
          onClick={startCheckout}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-ivory hover:bg-espresso-soft"
        >
          <ShieldCheck size={16} /> Proceed to pay
        </button>
      )}

      {stage === "creating" && (
        <div className="mt-6 flex items-center justify-center gap-2 py-4 text-sm text-espresso-soft">
          <Loader2 size={18} className="animate-spin" /> Setting up secure checkout…
        </div>
      )}

      {stage === "awaiting" && isStub && (
        <div className="mt-6 rounded-xl border border-gold/40 bg-ivory-dim p-4">
          <p className="mb-1 text-sm font-semibold text-espresso">Test payment simulator</p>
          <p className="mb-3 text-xs text-espresso-soft">
            No live Razorpay keys are configured, so this stands in for the checkout widget. Order{" "}
            <span className="font-mono">{orderNumber}</span> is awaiting payment.
          </p>
          <div className="mb-3 grid grid-cols-4 gap-2">
            {methods.map((m) => (
              <button
                key={m.value}
                onClick={() => setMethod(m.value)}
                className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-xs ${
                  method === m.value ? "border-gold bg-white text-espresso" : "border-espresso/15 text-espresso-soft"
                }`}
              >
                <m.icon size={16} />
                {m.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => simulate("success")}
              className="flex-1 rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Simulate success
            </button>
            <button
              onClick={() => simulate("failure")}
              className="flex-1 rounded-full bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Simulate failure
            </button>
          </div>
        </div>
      )}

      {stage === "awaiting" && !isStub && (
        <div className="mt-6 flex items-center justify-center gap-2 py-4 text-sm text-espresso-soft">
          <Loader2 size={18} className="animate-spin" /> Waiting for payment confirmation…
        </div>
      )}

      {stage === "failed" && (
        <div className="mt-6 rounded-xl border border-red-300 bg-red-50 p-4 text-center">
          <XCircle className="mx-auto mb-2 text-red-500" size={24} />
          <p className="mb-3 text-sm text-red-700">Payment failed. No charge was made.</p>
          <button
            onClick={() => {
              setStage("idle");
              setOrderNumber(null);
            }}
            className="rounded-full bg-espresso px-5 py-2 text-sm font-medium text-ivory hover:bg-espresso-soft"
          >
            Retry payment
          </button>
        </div>
      )}

      <p className="mt-4 text-center text-xs text-espresso-soft">
        Payments are processed in Razorpay test mode. No real money moves.
      </p>
    </div>
  );
}
