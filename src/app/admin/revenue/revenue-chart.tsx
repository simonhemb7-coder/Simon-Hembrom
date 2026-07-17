"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export function RevenueChart({ data }: { data: { name: string; amountPaise: number }[] }) {
  const chartData = data.map((d) => ({ name: d.name, amount: Math.round(d.amountPaise / 100) }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e7dccd" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fill: "#6b4a35", fontSize: 12 }}
          axisLine={{ stroke: "#e7dccd" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fill: "#6b4a35", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `₹${v.toLocaleString("en-IN")}`}
        />
        <Tooltip
          formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Revenue"]}
          contentStyle={{
            borderRadius: 8,
            border: "1px solid #e7dccd",
            fontSize: 13,
          }}
        />
        <Bar dataKey="amount" fill="#c9a227" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
