"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Check, X, Pencil, Loader2, PiggyBank } from "lucide-react";
import type { BudgetData } from "@/lib/budgets";
import { CategoryIcon } from "@/components/ui";
import { formatUsd, formatInr } from "@/lib/format";

function barColor(pct: number | null): string {
  if (pct === null) return "bg-ink-faint/40";
  if (pct > 100) return "bg-negative";
  if (pct >= 80) return "bg-amber-500";
  return "bg-positive";
}

export function BudgetsClient({ data }: { data: BudgetData }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addCat, setAddCat] = useState(data.availableCategories[0] ?? "");
  const [addAmt, setAddAmt] = useState("");

  async function save(category: string, amountUsd: number) {
    setSaving(true);
    try {
      await fetch("/api/budgets", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, amountUsd }),
      });
      setEditing(null);
      setAdding(false);
      setAddAmt("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const totalPct =
    data.totalBudgetUsd > 0
      ? Math.round((data.totalSpentUsd / data.totalBudgetUsd) * 100)
      : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Budgets</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Monthly limits in USD · {data.monthLabel}
          </p>
        </div>
        {data.availableCategories.length > 0 && (
          <button className="btn-primary" onClick={() => setAdding((v) => !v)}>
            <Plus size={16} /> Set a budget
          </button>
        )}
      </div>

      {/* Overall this-month summary */}
      <div className="card p-5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-ink">Total budget</span>
          <span className="text-sm text-ink-soft">
            <span className="font-semibold text-ink">{formatUsd(data.totalSpentUsd)}</span>{" "}
            of {formatUsd(data.totalBudgetUsd)}
          </span>
        </div>
        <Bar pct={totalPct} />
        <div className="mt-1.5 flex justify-between text-xs text-ink-faint">
          <span>{formatInr(data.totalSpentInr, { compact: true })} spent</span>
          <span>
            {totalPct === null
              ? "No budgets set yet"
              : totalPct > 100
              ? `${totalPct - 100}% over budget`
              : `${100 - totalPct}% remaining`}
          </span>
        </div>
      </div>

      {/* Add-budget inline form */}
      {adding && (
        <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label">Category</label>
            <select className="input" value={addCat} onChange={(e) => setAddCat(e.target.value)}>
              {data.availableCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="label">Monthly budget (USD)</label>
            <input
              className="input"
              inputMode="decimal"
              placeholder="0.00"
              value={addAmt}
              onChange={(e) => setAddAmt(e.target.value)}
            />
          </div>
          <button
            className="btn-primary"
            disabled={saving || !addCat || !(parseFloat(addAmt) > 0)}
            onClick={() => save(addCat, parseFloat(addAmt))}
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            Save
          </button>
        </div>
      )}

      {/* Budget rows */}
      {data.items.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 py-14 text-center">
          <PiggyBank size={24} className="text-ink-faint" />
          <p className="text-sm text-ink-soft">
            No budgets or spending yet this month. Set a budget to start tracking.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {data.items.map((it) => (
            <div key={it.category} className="card p-4">
              <div className="flex items-center gap-3">
                <CategoryIcon category={it.category} />
                <div className="font-medium text-ink">{it.category}</div>
                <div className="ml-auto flex items-center gap-2">
                  {editing === it.category ? (
                    <>
                      <span className="text-ink-faint">$</span>
                      <input
                        autoFocus
                        className="input w-28 py-1.5"
                        inputMode="decimal"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                      />
                      <button
                        className="btn-ghost px-2 py-1.5 text-positive"
                        onClick={() => save(it.category, parseFloat(value))}
                        disabled={saving}
                      >
                        <Check size={16} />
                      </button>
                      <button className="btn-ghost px-2 py-1.5" onClick={() => setEditing(null)}>
                        <X size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-sm text-ink-soft">
                        <span className="font-semibold text-ink">{formatUsd(it.spentUsd)}</span>
                        {it.budgetUsd !== null && <> of {formatUsd(it.budgetUsd)}</>}
                      </span>
                      <button
                        className="btn-ghost px-2 py-1.5"
                        onClick={() => {
                          setEditing(it.category);
                          setValue(it.budgetUsd ? String(it.budgetUsd) : "");
                        }}
                        aria-label="Edit budget"
                      >
                        <Pencil size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-3">
                <Bar pct={it.pct} />
                <div className="mt-1.5 flex justify-between text-xs text-ink-faint">
                  <span>{formatInr(it.spentInr, { compact: true })} spent</span>
                  <span>
                    {it.budgetUsd === null
                      ? "No budget set"
                      : it.pct! > 100
                      ? `${formatUsd(it.spentUsd - it.budgetUsd)} over`
                      : `${formatUsd(it.budgetUsd - it.spentUsd)} left`}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Bar({ pct }: { pct: number | null }) {
  const width = pct === null ? 0 : Math.min(100, pct);
  return (
    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
      <div
        className={`h-full rounded-full transition-all ${barColor(pct)}`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}
