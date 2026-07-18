"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Loader2, X } from "lucide-react";
import { useToast } from "@/components/providers/ToastProvider";
import { CATEGORIES, DIFFICULTIES } from "@/lib/constants";
import type { Course } from "@prisma/client";

const difficultyLabel: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export function CourseMetaEditor({ course }: { course: Course }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(course.title);
  const [subtitle, setSubtitle] = useState(course.subtitle ?? "");
  const [description, setDescription] = useState(course.description);
  const [category, setCategory] = useState(course.category);
  const [difficulty, setDifficulty] = useState(course.difficulty);
  const [isFree, setIsFree] = useState(course.isFree);
  const [priceRupees, setPriceRupees] = useState(course.priceInPaise / 100);
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const router = useRouter();

  async function save() {
    setLoading(true);
    try {
      const res = await fetch(`/api/instructor/courses/${course.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, subtitle, description, category, difficulty, isFree, priceRupees }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Could not save changes.", "error");
        return;
      }
      toast("Course details updated.", "success");
      setEditing(false);
      router.refresh();
    } catch {
      toast("Could not reach the server. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  if (!editing) {
    return (
      <div className="rounded-xl border border-espresso/10 bg-white p-4">
        <div className="flex items-start justify-between">
          <p className="max-w-2xl text-sm text-espresso-soft">{course.description}</p>
          <button
            onClick={() => setEditing(true)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-espresso/15 px-3 py-1.5 text-xs font-medium text-espresso-soft hover:border-gold hover:text-gold"
          >
            <Pencil size={13} /> Edit details
          </button>
        </div>
        <p className="mt-2 text-xs text-espresso-soft">
          {difficultyLabel[course.difficulty]} · {course.isFree ? "Free" : `₹${(course.priceInPaise / 100).toFixed(0)}`}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gold/40 bg-ivory-dim/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-espresso">Edit course details</p>
        <button onClick={() => setEditing(false)} className="text-espresso-soft hover:text-espresso">
          <X size={16} />
        </button>
      </div>
      <div className="flex flex-col gap-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="rounded-lg border border-espresso/20 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
        />
        <input
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Subtitle"
          className="rounded-lg border border-espresso/20 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="rounded-lg border border-espresso/20 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-espresso/20 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
            className="rounded-lg border border-espresso/20 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {difficultyLabel[d]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-sm text-espresso-soft">
            <input type="checkbox" checked={isFree} onChange={(e) => setIsFree(e.target.checked)} className="accent-gold" />
            Free course
          </label>
          {!isFree && (
            <input
              type="number"
              min={0}
              value={priceRupees}
              onChange={(e) => setPriceRupees(Number(e.target.value))}
              className="w-28 rounded-lg border border-espresso/20 bg-white px-3 py-2 text-sm outline-none focus:border-gold"
            />
          )}
        </div>
        <button
          onClick={save}
          disabled={loading}
          className="flex items-center justify-center gap-2 self-start rounded-full bg-espresso px-5 py-2 text-sm font-medium text-ivory hover:bg-espresso-soft disabled:opacity-60"
        >
          {loading && <Loader2 size={14} className="animate-spin" />}
          Save changes
        </button>
      </div>
    </div>
  );
}
