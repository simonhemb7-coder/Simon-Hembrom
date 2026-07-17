"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Button } from "@/components/ui";
import { useToast } from "@/components/toast";

export function NewCourseForm({ categories }: { categories: { id: string; name: string }[] }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [difficulty, setDifficulty] = useState("BEGINNER");
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState("999");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/instructor/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          categoryId,
          difficulty,
          isFree,
          priceInPaise: isFree ? 0 : Math.round(parseFloat(price || "0") * 100),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create course.");
        return;
      }
      showToast("Course created — now add modules and lessons.", "success");
      router.push(`/instructor/courses/${data.course.id}/edit`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="mt-6 p-6">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
          Title
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
            placeholder="e.g. Advanced React Patterns"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
          Description
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
            Category
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
            Difficulty
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
            >
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </label>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-medium text-espresso-700">
            <input
              type="checkbox"
              checked={isFree}
              onChange={(e) => setIsFree(e.target.checked)}
              className="accent-gold-600"
            />
            This course is free
          </label>
        </div>
        {!isFree && (
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
            Price (INR)
            <input
              type="number"
              min={1}
              step="1"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
            />
          </label>
        )}
        <Button type="submit" disabled={loading} className="mt-2">
          {loading ? "Creating…" : "Create course"}
        </Button>
      </form>
    </Card>
  );
}
