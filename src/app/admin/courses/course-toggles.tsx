"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui";
import { useToast } from "@/components/toast";

export function CourseToggles({
  courseId,
  published,
  featured,
}: {
  courseId: string;
  published: boolean;
  featured: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  async function toggle(field: "published" | "featured", value: boolean) {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data.error ?? "Could not update course.", "error");
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        disabled={loading}
        onClick={() => toggle("published", !published)}
        className="disabled:opacity-50"
      >
        <Badge tone={published ? "success" : "neutral"}>
          {published ? "Published" : "Draft"}
        </Badge>
      </button>
      <button
        disabled={loading}
        onClick={() => toggle("featured", !featured)}
        className="disabled:opacity-50"
      >
        <Badge tone={featured ? "gold" : "neutral"}>{featured ? "Featured" : "Not featured"}</Badge>
      </button>
    </div>
  );
}
