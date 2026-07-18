"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";

function Toggle({ on, onClick, loading, label }: { on: boolean; onClick: () => void; loading: boolean; label: string }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      aria-label={label}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-60 ${
        on ? "bg-gold" : "bg-espresso/20"
      }`}
    >
      {loading ? (
        <Loader2 size={12} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-spin text-white" />
      ) : (
        <span className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow transition ${on ? "translate-x-6" : "translate-x-1"}`} />
      )}
    </button>
  );
}

export function CourseToggles({ courseId, published, featured }: { courseId: string; published: boolean; featured: boolean }) {
  const [loadingField, setLoadingField] = useState<"published" | "featured" | null>(null);
  const toast = useToast();
  const router = useRouter();

  async function toggle(field: "published" | "featured", currentValue: boolean) {
    setLoadingField(field);
    try {
      const res = await fetch(`/api/admin/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: !currentValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Could not update course.", "error");
        return;
      }
      toast(
        field === "published"
          ? !currentValue
            ? "Course published."
            : "Course unpublished."
          : !currentValue
            ? "Course featured."
            : "Course unfeatured.",
        "success"
      );
      router.refresh();
    } catch {
      toast("Could not reach the server. Please try again.", "error");
    } finally {
      setLoadingField(null);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <Toggle on={published} loading={loadingField === "published"} onClick={() => toggle("published", published)} label="Toggle published" />
        <span className="text-xs text-espresso-soft">Published</span>
      </div>
      <div className="flex items-center gap-2">
        <Toggle on={featured} loading={loadingField === "featured"} onClick={() => toggle("featured", featured)} label="Toggle featured" />
        <span className="text-xs text-espresso-soft">Featured</span>
      </div>
    </div>
  );
}
