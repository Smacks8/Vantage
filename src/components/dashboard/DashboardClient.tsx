"use client";

import { useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
} from "lucide-react";
import type { DashboardData } from "@/lib/queries";
import { formatUsd, formatInr, formatDateShort } from "@/lib/format";
import { CashflowChart, CategoryDonut, RateArea } from "./Charts";
import {
  CurrencyToggle,
  CategoryIcon,
  AccountIcon,
  type Currency,
} from "@/components/ui";
import { accountTypeLabel } from "@/lib/constants";

function money(v: number, c: Currency, compact = false) {
  return c === "USD" ? formatUsd(v, { compact }) : formatInr(v, { compact });
}

export function DashboardClient({ data }: { data: DashboardData }) {
  const [currency, setCurrency] = useState<Currency>("USD");
  const t = data.totals;

  const income = currency === "USD" ? t.incomeUsd : t.incomeInr;
  const expense = currency === "USD" ? t.expenseUsd : t.expenseInr;
  const net = currency === "USD" ? t.netUsd : t.netInr;

  const kpis = [
    {
      label: "Total Income",
      value: money(income, currency),
      icon: TrendingUp,
      tone: "positive" as const,
      sub: currency === "USD" ? formatInr(t.incomeInr, { compact: true }) : formatUsd(t.incomeUsd, { compact: true }),
    },
    {
      label: "Total Spending",
      value: money(expense, currency),
      icon: TrendingDown,
      tone: "negative" as const,
      sub: currency === "USD" ? formatInr(t.expenseInr, { compact: true }) : formatUsd(t.expenseUsd, { compact: true }),
    },
    {
      label: "Net Saved",
      value: money(net, currency),
      icon: PiggyBank,
      tone: net >= 0 ? ("positive" as const) : ("negative" as const),
      sub: currency === "USD" ? formatInr(t.netInr, { compact: true }) : formatUsd(t.netUsd, { compact: true }),
    },
    {
      label: "Savings Rate",
      value: `${t.savingsRate}%`,
      icon: Wallet,
      tone: "brand" as const,
      sub: `of income kept`,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Overview
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {data.counts.transactions} transactions across{" "}
            {data.counts.accounts} accounts · USD spending, INR equivalent.
          </p>
        </div>
        <CurrencyToggle value={currency} onChange={setCurrency} />
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k, i) => {
          const Icon = k.icon;
          const toneColor =
            k.tone === "positive"
              ? "text-positive"
              : k.tone === "negative"
              ? "text-negative"
              : "text-brand";
          return (
            <div
              key={k.label}
              className="card animate-fade-up p-4"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-ink-faint">
                  {k.label}
                </span>
                <Icon size={16} className={toneColor} />
              </div>
              <div className="mt-2 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {k.value}
              </div>
              <div className="mt-0.5 text-xs text-ink-faint">≈ {k.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card animate-fade-up p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">
              Monthly cash flow
            </h2>
            <div className="flex items-center gap-3 text-xs text-ink-faint">
              <Legend color="rgb(var(--positive))" label="Income" />
              <Legend color="rgb(var(--negative))" label="Spending" />
              <Legend color="rgb(var(--brand))" label="Net" />
            </div>
          </div>
          <CashflowChart data={data.monthly} currency={currency} />
        </div>

        <div className="card animate-fade-up p-5">
          <h2 className="mb-1 text-sm font-semibold text-ink">
            Spending by category
          </h2>
          <div className="relative">
            <CategoryDonut data={data.categories} currency={currency} />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs text-ink-faint">Total spend</span>
              <span className="text-lg font-semibold text-ink">
                {money(expense, currency, true)}
              </span>
            </div>
          </div>
          <div className="mt-2 flex flex-col gap-1.5">
            {data.categories.slice(0, 4).map((c) => (
              <div key={c.category} className="flex items-center gap-2 text-xs">
                <CategoryIcon category={c.category} size={12} />
                <span className="text-ink-soft">{c.category}</span>
                <span className="ml-auto font-medium text-ink">
                  {money(currency === "USD" ? c.amountUsd : c.amountInr, currency, true)}
                </span>
                <span className="w-9 text-right text-ink-faint">{c.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Accounts + rate */}
        <div className="flex flex-col gap-4">
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-ink">Accounts</h2>
            <div className="flex flex-col gap-2.5">
              {data.accountBalances.map((a) => (
                <div key={a.id} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-ink-soft">
                    <AccountIcon type={a.type} size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">
                      {a.name}
                    </div>
                    <div className="text-xs text-ink-faint">
                      {accountTypeLabel(a.type)} · {a.txnCount} txns
                    </div>
                  </div>
                  <div className="ml-auto text-right">
                    <div
                      className={`text-sm font-semibold ${
                        a.balanceUsd >= 0 ? "text-ink" : "text-negative"
                      }`}
                    >
                      {money(currency === "USD" ? a.balanceUsd : a.balanceInr, currency)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">USD → INR</h2>
              {data.rate.latest && (
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-semibold text-ink">
                    ₹{data.rate.latest.toFixed(2)}
                  </span>
                  <span
                    className={`inline-flex items-center text-xs font-medium ${
                      data.rate.changePct >= 0 ? "text-positive" : "text-negative"
                    }`}
                  >
                    {data.rate.changePct >= 0 ? (
                      <ArrowUpRight size={12} />
                    ) : (
                      <ArrowDownRight size={12} />
                    )}
                    {Math.abs(data.rate.changePct).toFixed(2)}%
                  </span>
                </div>
              )}
            </div>
            <div className="mt-2">
              <RateArea data={data.rate.trend} />
            </div>
            <p className="mt-1 text-xs text-ink-faint">
              Cached daily rate · last {data.rate.trend.length} days
            </p>
          </div>
        </div>

        {/* Recent transactions */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">
              Recent transactions
            </h2>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
            >
              View all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="flex flex-col divide-y divide-border">
            {data.recent.map((tx) => {
              const income = tx.type === "INCOME";
              return (
                <div key={tx.id} className="flex items-center gap-3 py-2.5">
                  <CategoryIcon category={tx.category} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">
                      {tx.description}
                    </div>
                    <div className="text-xs text-ink-faint">
                      {formatDateShort(tx.date)} · {tx.accountName}
                    </div>
                  </div>
                  <div className="ml-auto text-right">
                    <div
                      className={`text-sm font-semibold ${
                        income ? "text-positive" : "text-ink"
                      }`}
                    >
                      {income ? "+" : "−"}
                      {money(
                        currency === "USD" ? tx.amountUsd : tx.amountInr,
                        currency
                      )}
                    </div>
                    <div className="text-xs text-ink-faint">
                      {currency === "USD"
                        ? formatInr(tx.amountInr, { compact: true })
                        : formatUsd(tx.amountUsd, { compact: true })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}
