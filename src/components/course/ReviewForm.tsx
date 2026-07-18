"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star, Loader2 } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";

export function ReviewForm({ slug }: { slug: string }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function submit() {
    if (rating === 0) {
      toast("Pick a star rating first.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/courses/${slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Could not submit review.", "error");
        return;
      }
      toast("Thanks for your review!", "success");
      router.refresh();
    } catch {
      toast("Could not reach the server. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-gold/30 bg-ivory-dim/60 p-4">
      <p className="mb-2 text-sm font-semibold text-espresso">Rate this course</p>
      <div className="mb-3 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onMouseEnter={() => setHoverRating(n)}
            onMouseLeave={() => setHoverRating(0)}
            onClick={() => setRating(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
          >
            <Star
              size={24}
              className={n <= (hoverRating || rating) ? "fill-gold text-gold" : "text-espresso/20"}
            />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="What did you learn? Would you recommend this course?"
        rows={3}
        className="mb-3 w-full rounded-lg border border-espresso/20 bg-white p-3 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
      />
      <button
        onClick={submit}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2 text-sm font-medium text-ivory hover:bg-espresso-soft disabled:opacity-60"
      >
        {loading && <Loader2 size={14} className="animate-spin" />}
        Submit review
      </button>
    </div>
  );
}
