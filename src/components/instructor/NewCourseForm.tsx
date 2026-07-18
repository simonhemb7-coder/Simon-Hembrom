"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { CATEGORIES, DIFFICULTIES } from "@/lib/constants";

const difficultyLabel: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export function NewCourseForm() {
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [difficulty, setDifficulty] = useState<string>("BEGINNER");
  const [isFree, setIsFree] = useState(false);
  const [priceRupees, setPriceRupees] = useState(999);
  const [coverEmoji, setCoverEmoji] = useState("🎓");
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/instructor/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subtitle: subtitle || undefined,
          description,
          category,
          difficulty,
          isFree,
          priceRupees: isFree ? 0 : priceRupees,
          coverEmoji,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Could not create course.", "error");
        return;
      }
      toast("Course created — now add modules and lessons.", "success");
      router.push(`/instructor/courses/${data.course.id}`);
    } catch {
      toast("Could not reach the server. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4 rounded-2xl border border-espresso/10 bg-white p-6">
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-espresso-soft">Title</label>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded-lg border border-espresso/20 px-3.5 py-2.5 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-espresso-soft">Subtitle (optional)</label>
        <input
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className="rounded-lg border border-espresso/20 px-3.5 py-2.5 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-espresso-soft">Description</label>
        <textarea
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-lg border border-espresso/20 px-3.5 py-2.5 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-espresso-soft">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-espresso/20 px-3.5 py-2.5 text-sm outline-none focus:border-gold"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-espresso-soft">Difficulty</label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-lg border border-espresso/20 px-3.5 py-2.5 text-sm outline-none focus:border-gold"
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {difficultyLabel[d]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          id="isFree"
          type="checkbox"
          checked={isFree}
          onChange={(e) => setIsFree(e.target.checked)}
          className="accent-gold"
        />
        <label htmlFor="isFree" className="text-sm text-espresso-soft">
          This course is free
        </label>
      </div>
      {!isFree && (
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-espresso-soft">Price (₹)</label>
          <input
            type="number"
            min={0}
            required={!isFree}
            value={priceRupees}
            onChange={(e) => setPriceRupees(Number(e.target.value))}
            className="rounded-lg border border-espresso/20 px-3.5 py-2.5 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
          />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-espresso-soft">Cover emoji</label>
        <input
          value={coverEmoji}
          onChange={(e) => setCoverEmoji(e.target.value)}
          maxLength={4}
          className="w-20 rounded-lg border border-espresso/20 px-3.5 py-2.5 text-center text-lg outline-none focus:border-gold"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="mt-2 flex items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-semibold text-ivory hover:bg-espresso-soft disabled:opacity-60"
      >
        {loading && <Loader2 size={16} className="animate-spin" />}
        Create course
      </button>
      <p className="text-xs text-espresso-soft">
        New courses start unpublished. An admin reviews and publishes them once you&apos;re happy with the content.
      </p>
    </form>
  );
}
