"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { Button } from "@/components/ui";
import { useToast } from "@/components/toast";

export function ReviewForm({
  courseId,
  existing,
}: {
  courseId: string;
  existing: { rating: number; comment: string } | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [rating, setRating] = useState(existing?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not submit review.", "error");
        return;
      }
      showToast(existing ? "Review updated!" : "Thanks for your review!", "success");
      router.refresh();
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <p className="text-sm font-medium text-espresso-700">
        {existing ? "Update your review" : "Rate this course"}
      </p>
      <div className="flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => {
          const value = i + 1;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              onMouseEnter={() => setHoverRating(value)}
              onMouseLeave={() => setHoverRating(0)}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
            >
              <Star
                className={`h-6 w-6 ${
                  value <= (hoverRating || rating)
                    ? "fill-gold-500 text-gold-500"
                    : "text-espresso-200"
                }`}
              />
            </button>
          );
        })}
      </div>
      <textarea
        required
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        placeholder="What did you think of this course?"
        className="rounded-lg border border-espresso-200 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
      />
      <Button type="submit" disabled={loading} size="sm" className="self-start">
        {loading ? "Saving…" : existing ? "Update review" : "Submit review"}
      </Button>
    </form>
  );
}
