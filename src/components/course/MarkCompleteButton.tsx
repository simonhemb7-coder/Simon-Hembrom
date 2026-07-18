"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Trophy } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";

export function MarkCompleteButton({
  lessonId,
  completed,
  courseSlug,
}: {
  lessonId: string;
  completed: boolean;
  courseSlug: string;
}) {
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function toggle() {
    setLoading(true);
    try {
      const res = await fetch(`/api/lessons/${lessonId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !completed }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Could not update progress.", "error");
        return;
      }
      if (!completed) {
        if (data.courseCompleted) {
          toast("Lesson complete — you've finished the whole course!", "success");
        } else {
          toast("Lesson marked complete.", "success");
        }
      }
      router.refresh();
      if (data.courseCompleted && data.certificateCode) {
        setTimeout(() => router.push(`/certificates/${data.certificateCode}`), 900);
      }
    } catch {
      toast("Could not reach the server. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
        completed ? "border border-emerald-600/40 bg-emerald-50 text-emerald-700" : "bg-espresso text-ivory hover:bg-espresso-soft"
      }`}
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : completed ? <Trophy size={16} /> : <CheckCircle2 size={16} />}
      {completed ? "Completed" : "Mark complete"}
    </button>
  );
}
