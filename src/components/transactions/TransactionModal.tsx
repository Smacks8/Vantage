"use client";

import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import { CATEGORIES } from "@/lib/constants";
import { formatInr } from "@/lib/format";

export type AccountOption = { id: string; name: string; type: string };

export type EditableTxn = {
  id: string;
  date: string;
  description: string;
  category: string;
  type: string;
  amountUsd: number;
  accountId: string;
};

type Props = {
  accounts: AccountOption[];
  initial?: EditableTxn | null;
  onClose: () => void;
  onSaved: () => void;
};

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function TransactionModal({ accounts, initial, onClose, onSaved }: Props) {
  const editing = Boolean(initial);
  const [type, setType] = useState<"EXPENSE" | "INCOME">(
    (initial?.type as "EXPENSE" | "INCOME") ?? "EXPENSE"
  );
  const [description, setDescription] = useState(initial?.description ?? "");
  const [amountUsd, setAmountUsd] = useState<string>(
    initial ? String(initial.amountUsd) : ""
  );
  const [category, setCategory] = useState(initial?.category ?? "Food");
  const [accountId, setAccountId] = useState(
    initial?.accountId ?? accounts[0]?.id ?? ""
  );
  const [date, setDate] = useState(
    initial ? initial.date.slice(0, 10) : todayKey()
  );

  const [rate, setRate] = useState<number | null>(null);
  const [rateLoading, setRateLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoryOptions = CATEGORIES.filter((c) => c.type === type);

  // Keep category valid when switching type.
  useEffect(() => {
    if (!categoryOptions.some((c) => c.name === category)) {
      setCategory(categoryOptions[0]?.name ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  // Fetch the rate for the chosen date (debounced) for the live preview.
  useEffect(() => {
    let cancelled = false;
    setRateLoading(true);
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(`/api/exchange-rate?date=${date}`);
        const data = await res.json();
        if (!cancelled) setRate(data.usdToInr ?? null);
      } catch {
        if (!cancelled) setRate(null);
      } finally {
        if (!cancelled) setRateLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [date]);

  const usdNum = parseFloat(amountUsd);
  const inrPreview =
    rate && Number.isFinite(usdNum) && usdNum > 0 ? usdNum * rate : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!Number.isFinite(usdNum) || usdNum <= 0) {
      setError("Enter a valid amount.");
      return;
    }
    if (!description.trim()) {
      setError("Add a description.");
      return;
    }
    if (!accountId) {
      setError("Pick an account.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        date,
        description: description.trim(),
        category,
        type,
        amountUsd: usdNum,
        accountId,
      };
      const res = await fetch(
        editing ? `/api/transactions/${initial!.id}` : "/api/transactions",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? "Save failed");
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="card relative z-10 w-full max-w-md animate-fade-up p-5 sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">
            {editing ? "Edit transaction" : "New transaction"}
          </h2>
          <button className="btn-ghost px-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {/* Type toggle */}
          <div className="grid grid-cols-2 gap-2">
            {(["EXPENSE", "INCOME"] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setType(tp)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                  type === tp
                    ? tp === "INCOME"
                      ? "border-positive bg-positive/10 text-positive"
                      : "border-brand bg-brand/10 text-brand"
                    : "border-border text-ink-soft hover:bg-surface-2"
                }`}
              >
                {tp === "INCOME" ? "Income" : "Expense"}
              </button>
            ))}
          </div>

          <div>
            <label className="label">Description</label>
            <input
              className="input"
              placeholder="e.g. Trader Joe's Groceries"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              autoFocus
            />
          </div>

          {/* Amount + live INR preview */}
          <div>
            <label className="label">Amount (USD)</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint">
                $
              </span>
              <input
                className="input pl-7"
                inputMode="decimal"
                placeholder="0.00"
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
              />
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-faint">
              {rateLoading ? (
                <>
                  <Loader2 size={12} className="animate-spin" /> fetching rate…
                </>
              ) : rate ? (
                <>
                  ≈{" "}
                  <span className="font-medium text-ink-soft">
                    {inrPreview ? formatInr(inrPreview) : "—"}
                  </span>
                  <span className="text-ink-faint">at ₹{rate.toFixed(2)}/$</span>
                </>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category</label>
              <select
                className="input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categoryOptions.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                className="input"
                value={date}
                max={todayKey()}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label">Account</label>
            <select
              className="input"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="rounded-xl bg-negative/10 px-3 py-2 text-xs font-medium text-negative">
              {error}
            </div>
          )}

          <div className="mt-1 flex gap-2">
            <button
              type="button"
              className="btn-outline flex-1"
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving && <Loader2 size={16} className="animate-spin" />}
              {editing ? "Save changes" : "Add transaction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
