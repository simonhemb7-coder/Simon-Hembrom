"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { formatPaise } from "@/lib/pricing";

export function EnrollButton({
  slug,
  isFree,
  priceInPaise,
}: {
  slug: string;
  isFree: boolean;
  priceInPaise: number;
}) {
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const router = useRouter();

  if (!isFree) {
    return (
      <Link
        href={`/checkout/${slug}`}
        className="inline-flex w-full items-center justify-center rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-espresso-soft sm:w-auto"
      >
        Buy now — {formatPaise(priceInPaise)}
      </Link>
    );
  }

  async function handleEnroll() {
    setLoading(true);
    try {
      const res = await fetch(`/api/courses/${slug}/enroll`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Could not enroll.", "error");
        return;
      }
      toast("You're enrolled! Let's get started.", "success");
      router.refresh();
    } catch {
      toast("Could not reach the server. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleEnroll}
      disabled={loading}
      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-ivory transition hover:bg-espresso-soft disabled:opacity-60 sm:w-auto"
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      Enroll for free
    </button>
  );
}
