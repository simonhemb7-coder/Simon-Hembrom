"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface Datum {
  label: string;
  revenueRupees: number;
}

const GOLD = "#C9A227";
const ESPRESSO = "#2E2318";

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { value: number; payload: Datum }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-espresso/10 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-espresso">{payload[0].payload.label}</p>
      <p className="text-espresso-soft">₹{payload[0].value.toLocaleString("en-IN")}</p>
    </div>
  );
}

export function RevenueBarChart({ data }: { data: Datum[] }) {
  if (data.length === 0) {
    return <p className="py-10 text-center text-sm text-espresso-soft">No revenue data yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#2E231815" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: ESPRESSO }} interval={0} angle={-20} textAnchor="end" height={60} />
        <YAxis tick={{ fontSize: 11, fill: ESPRESSO }} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "#C9A22715" }} />
        <Bar dataKey="revenueRupees" fill={GOLD} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
