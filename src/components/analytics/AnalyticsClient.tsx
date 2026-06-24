"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import { TrendingUp, TrendingDown, PiggyBank, Flame, Trophy, Store } from "lucide-react";
import type { AnalyticsData } from "@/lib/analytics";
import { RANGES } from "@/lib/analytics";
import { CurrencyToggle, CategoryIcon, type Currency } from "@/components/ui";
import { formatUsd, formatInr, formatDateShort } from "@/lib/format";

function money(v: number, c: Currency, compact = false) {
  return c === "USD" ? formatUsd(v, { compact }) : formatInr(v, { compact });
}

export function AnalyticsClient({ data }: { data: AnalyticsData }) {
  const router = useRouter();
  const [currency, setCurrency] = useState<Currency>("USD");
  const t = data.totals;

  const income = currency === "USD" ? t.incomeUsd : t.incomeInr;
  const expense = currency === "USD" ? t.expenseUsd : t.expenseInr;
  const net = currency === "USD" ? t.netUsd : t.netInr;
  const stackData = currency === "USD" ? data.stack.usd : data.stack.inr;

  const burnSpent = currency === "USD" ? data.burn.spentUsd : data.burn.spentInr;
  const burnDaily = currency === "USD" ? data.burn.dailyUsd : data.burn.dailyInr;
  const burnProj = currency === "USD" ? data.burn.projectedUsd : data.burn.projectedInr;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Analytics</h1>
          <p className="mt-1 text-sm text-ink-soft">{data.count} transactions in range</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="input w-auto"
            value={data.rangeKey}
            onChange={(e) => router.push(`/analytics?range=${e.target.value}`)}
          >
            {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
          <CurrencyToggle value={currency} onChange={setCurrency} />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-3">
        <Kpi label="Income" value={money(income, currency)} icon={TrendingUp} tone="text-positive" />
        <Kpi label="Spending" value={money(expense, currency)} icon={TrendingDown} tone="text-negative" />
        <Kpi label="Net" value={money(net, currency)} icon={PiggyBank} tone={net >= 0 ? "text-positive" : "text-negative"} />
      </div>

      {/* Burn rate / projection */}
      <div className="card p-5">
        <div className="mb-1 flex items-center gap-2">
          <Flame size={16} className="text-amber-500" />
          <h2 className="text-sm font-semibold text-ink">This month's pace</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat label={`Spent (day ${data.burn.dayOfMonth}/${data.burn.daysInMonth})`} value={money(burnSpent, currency)} />
          <Stat label="Avg per day" value={money(burnDaily, currency)} />
          <Stat label="Projected month-end" value={money(burnProj, currency)} accent />
        </div>
        <p className="mt-3 text-xs text-ink-faint">
          At your current daily pace, you're on track to spend {money(burnProj, currency)} this month.
        </p>
      </div>

      {/* Spending by category over time */}
      <div className="card p-5">
        <h2 className="mb-3 text-sm font-semibold text-ink">Spending by category over time</h2>
        {stackData.length === 0 ? (
          <Empty />
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={stackData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "rgb(var(--ink-faint))", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "rgb(var(--ink-faint))", fontSize: 11 }} axisLine={false} tickLine={false}
                tickFormatter={(v) => money(v, currency, true)} width={56} />
              <Tooltip
                cursor={{ fill: "rgb(var(--surface-2))" }}
                contentStyle={{ background: "rgb(var(--surface))", border: "1px solid rgb(var(--border))", borderRadius: 12, fontSize: 12 }}
                formatter={(v: number, name: string) => [money(v, currency), name]}
              />
              {data.stack.categories.map((c) => (
                <Bar key={c.name} dataKey={c.name} stackId="a" fill={c.hex} maxBarSize={40}
                  radius={c.name === data.stack.categories[data.stack.categories.length - 1].name ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {data.stack.categories.map((c) => (
            <span key={c.name} className="inline-flex items-center gap-1.5 text-xs text-ink-soft">
              <span className="h-2 w-2 rounded-full" style={{ background: c.hex }} />
              {c.name}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Top merchants */}
        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Store size={16} className="text-brand" />
            <h2 className="text-sm font-semibold text-ink">Top merchants</h2>
          </div>
          {data.topMerchants.length === 0 ? <Empty /> : (
            <div className="flex flex-col divide-y divide-border">
              {data.topMerchants.map((m) => (
                <div key={m.description} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">{m.description}</div>
                    <div className="text-xs text-ink-faint">{m.count}×</div>
                  </div>
                  <div className="ml-auto font-semibold text-ink">
                    {money(currency === "USD" ? m.amountUsd : m.amountInr, currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Biggest expenses */}
        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Trophy size={16} className="text-amber-500" />
            <h2 className="text-sm font-semibold text-ink">Biggest expenses</h2>
          </div>
          {data.biggestExpenses.length === 0 ? <Empty /> : (
            <div className="flex flex-col divide-y divide-border">
              {data.biggestExpenses.map((e) => (
                <div key={e.id} className="flex items-center gap-3 py-2.5">
                  <CategoryIcon category={e.category} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">{e.description}</div>
                    <div className="text-xs text-ink-faint">{formatDateShort(e.date)} · {e.category}</div>
                  </div>
                  <div className="ml-auto font-semibold text-ink">
                    {money(currency === "USD" ? e.amountUsd : e.amountInr, currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, icon: Icon, tone }: { label: string; value: string; icon: any; tone: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</span>
        <Icon size={16} className={tone} />
      </div>
      <div className="mt-2 text-lg font-semibold tracking-tight text-ink sm:text-xl">{value}</div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-ink-faint">{label}</div>
      <div className={`mt-0.5 text-lg font-semibold ${accent ? "text-brand" : "text-ink"}`}>{value}</div>
    </div>
  );
}

function Empty() {
  return <div className="py-8 text-center text-sm text-ink-faint">No data in this range yet.</div>;
}
