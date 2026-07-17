"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronLeft, ChevronRight, Award } from "lucide-react";
import { Button, LinkButton } from "@/components/ui";
import { useToast } from "@/components/toast";

export function LessonActions({
  lessonId,
  courseSlug,
  completed,
  prevHref,
  nextHref,
  isLastItem,
}: {
  lessonId: string;
  courseSlug: string;
  completed: boolean;
  prevHref: string | null;
  nextHref: string | null;
  isLastItem: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isCompleted, setIsCompleted] = useState(completed);

  async function handleComplete() {
    setLoading(true);
    try {
      const res = await fetch(`/api/lessons/${lessonId}/complete`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error ?? "Could not mark complete.", "error");
        return;
      }
      setIsCompleted(true);
      showToast("Lesson completed!", "success");
      router.refresh();
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-4">
      {!isCompleted && (
        <Button onClick={handleComplete} disabled={loading} className="w-full sm:w-auto">
          <CheckCircle2 className="h-4 w-4" /> {loading ? "Saving…" : "Mark complete"}
        </Button>
      )}
      <div className="flex items-center justify-between border-t border-espresso-100 pt-4">
        {prevHref ? (
          <Link
            href={prevHref}
            className="flex items-center gap-1 text-sm font-medium text-espresso-600 hover:text-espresso-900"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Link>
        ) : (
          <span />
        )}
        {isCompleted && nextHref && (
          <Link
            href={nextHref}
            className="flex items-center gap-1 text-sm font-medium text-gold-600 hover:text-gold-700"
          >
            Next <ChevronRight className="h-4 w-4" />
          </Link>
        )}
        {isCompleted && !nextHref && isLastItem && (
          <LinkButton href={`/courses/${courseSlug}`} size="sm">
            <Award className="h-4 w-4" /> Finish course
          </LinkButton>
        )}
      </div>
    </div>
  );
}
