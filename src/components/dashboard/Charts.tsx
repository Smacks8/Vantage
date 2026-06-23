"use client";

import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import type { MonthPoint, CategorySlice } from "@/lib/queries";
import { categoryColor } from "@/lib/constants";
import { formatUsd, formatInr } from "@/lib/format";

type Currency = "USD" | "INR";

function fmt(v: number, c: Currency, compact = false) {
  return c === "USD"
    ? formatUsd(v, { compact })
    : formatInr(v, { compact });
}

const axisStyle = { fill: "rgb(var(--ink-faint))", fontSize: 11 };

function TooltipBox({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string; color: string }[];
}) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 shadow-card">
      <div className="mb-1.5 text-xs font-semibold text-ink">{title}</div>
      <div className="flex flex-col gap-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-2 text-xs">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: r.color }}
            />
            <span className="text-ink-soft">{r.label}</span>
            <span className="ml-auto font-medium text-ink">{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CashflowChart({
  data,
  currency,
}: {
  data: MonthPoint[];
  currency: Currency;
}) {
  const incomeKey = currency === "USD" ? "incomeUsd" : "incomeInr";
  const expenseKey = currency === "USD" ? "expenseUsd" : "expenseInr";

  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="rgb(var(--border))"
          vertical={false}
        />
        <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} />
        <YAxis
          tick={axisStyle}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => fmt(v, currency, true)}
          width={56}
        />
        <Tooltip
          cursor={{ fill: "rgb(var(--surface-2))" }}
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as MonthPoint;
            const inc = currency === "USD" ? p.incomeUsd : p.incomeInr;
            const exp = currency === "USD" ? p.expenseUsd : p.expenseInr;
            return (
              <TooltipBox
                title={String(label)}
                rows={[
                  { label: "Income", value: fmt(inc, currency), color: "rgb(var(--positive))" },
                  { label: "Spending", value: fmt(exp, currency), color: "rgb(var(--negative))" },
                  { label: "Net", value: fmt(inc - exp, currency), color: "rgb(var(--brand))" },
                ]}
              />
            );
          }}
        />
        <Bar dataKey={incomeKey} fill="rgb(var(--positive))" radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Bar dataKey={expenseKey} fill="rgb(var(--negative))" radius={[4, 4, 0, 0]} maxBarSize={28} opacity={0.85} />
        <Line
          type="monotone"
          dataKey={(d: MonthPoint) =>
            currency === "USD" ? d.incomeUsd - d.expenseUsd : d.incomeInr - d.expenseInr
          }
          stroke="rgb(var(--brand))"
          strokeWidth={2.5}
          dot={{ r: 3, fill: "rgb(var(--brand))" }}
          name="Net"
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function CategoryDonut({
  data,
  currency,
}: {
  data: CategorySlice[];
  currency: Currency;
}) {
  const top = data.slice(0, 8);
  return (
    <ResponsiveContainer width="100%" height={230}>
      <PieChart>
        <Pie
          data={top}
          dataKey={currency === "USD" ? "amountUsd" : "amountInr"}
          nameKey="category"
          innerRadius={62}
          outerRadius={95}
          paddingAngle={2}
          stroke="none"
        >
          {top.map((c) => (
            <Cell key={c.category} fill={categoryColor(c.category)} />
          ))}
        </Pie>
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as CategorySlice;
            return (
              <TooltipBox
                title={p.category}
                rows={[
                  {
                    label: `${p.pct}% of spend`,
                    value: fmt(currency === "USD" ? p.amountUsd : p.amountInr, currency),
                    color: categoryColor(p.category),
                  },
                ]}
              />
            );
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function RateArea({
  data,
}: {
  data: { date: string; rate: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={70}>
      <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="rateFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--brand))" stopOpacity={0.4} />
            <stop offset="100%" stopColor="rgb(var(--brand))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const p = payload[0].payload as { date: string; rate: number };
            return (
              <TooltipBox
                title={p.date}
                rows={[{ label: "USD→INR", value: `₹${p.rate.toFixed(2)}`, color: "rgb(var(--brand))" }]}
              />
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="rate"
          stroke="rgb(var(--brand))"
          strokeWidth={2}
          fill="url(#rateFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
