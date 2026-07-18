"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";

const statuses = ["PAID", "FAILED", "CREATED"];
const methods = ["upi", "card", "netbanking", "wallet"];

export function TransactionFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <select
        value={searchParams.get("status") ?? ""}
        onChange={(e) => updateParam("status", e.target.value || null)}
        className="rounded-full border border-espresso/20 bg-white px-3 py-1.5 text-sm text-espresso-soft outline-none focus:border-gold"
      >
        <option value="">All statuses</option>
        {statuses.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <select
        value={searchParams.get("method") ?? ""}
        onChange={(e) => updateParam("method", e.target.value || null)}
        className="rounded-full border border-espresso/20 bg-white px-3 py-1.5 text-sm text-espresso-soft outline-none focus:border-gold"
      >
        <option value="">All methods</option>
        {methods.map((m) => (
          <option key={m} value={m}>
            {m.toUpperCase()}
          </option>
        ))}
      </select>
      {(searchParams.get("status") || searchParams.get("method")) && (
        <button onClick={() => router.push(pathname)} className="text-sm font-medium text-gold hover:underline">
          Clear filters
        </button>
      )}
    </div>
  );
}
