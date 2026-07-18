"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { useState, useTransition } from "react";
import { CATEGORIES, DIFFICULTIES, SORT_OPTIONS } from "@/lib/constants";

const difficultyLabel: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export function CourseFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [, startTransition] = useTransition();

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateParam("q", q || null);
        }}
        className="relative"
      >
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-espresso-soft" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search courses..."
          className="w-full rounded-full border border-espresso/20 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
        />
      </form>

      <div className="flex flex-wrap gap-2">
        <select
          value={searchParams.get("category") ?? ""}
          onChange={(e) => updateParam("category", e.target.value || null)}
          className="rounded-full border border-espresso/20 bg-white px-3 py-1.5 text-sm text-espresso-soft outline-none focus:border-gold"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={searchParams.get("difficulty") ?? ""}
          onChange={(e) => updateParam("difficulty", e.target.value || null)}
          className="rounded-full border border-espresso/20 bg-white px-3 py-1.5 text-sm text-espresso-soft outline-none focus:border-gold"
        >
          <option value="">All levels</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {difficultyLabel[d]}
            </option>
          ))}
        </select>

        <select
          value={searchParams.get("sort") ?? "newest"}
          onChange={(e) => updateParam("sort", e.target.value)}
          className="rounded-full border border-espresso/20 bg-white px-3 py-1.5 text-sm text-espresso-soft outline-none focus:border-gold"
        >
          {SORT_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              Sort: {s.label}
            </option>
          ))}
        </select>

        {(searchParams.get("q") || searchParams.get("category") || searchParams.get("difficulty")) && (
          <button
            onClick={() => {
              setQ("");
              router.push(pathname);
            }}
            className="rounded-full border border-transparent px-3 py-1.5 text-sm font-medium text-gold hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
