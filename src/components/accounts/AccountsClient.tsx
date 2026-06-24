"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, X, AlertTriangle } from "lucide-react";
import { AccountIcon, CurrencyToggle, type Currency } from "@/components/ui";
import { ACCOUNT_TYPES, accountTypeLabel } from "@/lib/constants";
import { formatUsd, formatInr } from "@/lib/format";

export type AccountCard = {
  id: string;
  name: string;
  type: string;
  txnCount: number;
  balanceUsd: number;
  balanceInr: number;
};

export function AccountsClient({ accounts }: { accounts: AccountCard[] }) {
  const router = useRouter();
  const [currency, setCurrency] = useState<Currency>("USD");
  const [editing, setEditing] = useState<AccountCard | null>(null);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  const totalTxns = accounts.reduce((sum, a) => sum + a.txnCount, 0);

  function money(usd: number, inr: number) {
    return currency === "USD" ? formatUsd(usd) : formatInr(inr);
  }

  async function handleClearAll() {
    if (
      !confirm(
        `This permanently deletes ALL ${accounts.length} account(s) and ${totalTxns} transaction(s) and cannot be undone. Continue?`
      )
    )
      return;
    setClearing(true);
    try {
      await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear" }),
      });
      router.refresh();
    } finally {
      setClearing(false);
    }
  }

  async function handleDelete(a: AccountCard) {
    if (
      !confirm(
        `Delete "${a.name}"? Its ${a.txnCount} transaction(s) will also be removed.`
      )
    )
      return;
    setBusyId(a.id);
    try {
      await fetch(`/api/accounts/${a.id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Accounts
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {accounts.length} account{accounts.length === 1 ? "" : "s"} · balance
            = income − spending
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CurrencyToggle value={currency} onChange={setCurrency} />
          <button className="btn-primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> New account
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {accounts.map((a) => (
          <div key={a.id} className="card group relative p-5">
            <div className="flex items-start justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <AccountIcon type={a.type} size={20} />
              </span>
              <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  className="btn-ghost px-2 py-1.5"
                  onClick={() => setEditing(a)}
                  aria-label="Edit account"
                >
                  <Pencil size={15} />
                </button>
                <button
                  className="btn-ghost px-2 py-1.5 hover:text-negative"
                  onClick={() => handleDelete(a)}
                  disabled={busyId === a.id}
                  aria-label="Delete account"
                >
                  {busyId === a.id ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                </button>
              </div>
            </div>
            <div className="mt-4">
              <div className="text-sm font-semibold text-ink">{a.name}</div>
              <div className="text-xs text-ink-faint">
                {accountTypeLabel(a.type)} · {a.txnCount} transactions
              </div>
            </div>
            <div className="mt-3 border-t border-border pt-3">
              <div className="text-xs uppercase tracking-wide text-ink-faint">
                Net balance
              </div>
              <div
                className={`mt-0.5 text-xl font-semibold ${
                  a.balanceUsd >= 0 ? "text-ink" : "text-negative"
                }`}
              >
                {money(a.balanceUsd, a.balanceInr)}
              </div>
              <div className="text-xs text-ink-faint">
                {currency === "USD"
                  ? formatInr(a.balanceInr, { compact: true })
                  : formatUsd(a.balanceUsd, { compact: true })}{" "}
                equivalent
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Danger zone — clear everything to start fresh */}
      {accounts.length > 0 && (
        <div className="card flex flex-col gap-3 border-negative/30 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-negative/10 text-negative">
              <AlertTriangle size={18} />
            </span>
            <div>
              <div className="text-sm font-semibold text-ink">
                Clear all my data
              </div>
              <div className="text-xs text-ink-soft">
                Deletes every account and transaction so you can start fresh
                (e.g. after exploring the sample data). This can&apos;t be undone.
              </div>
            </div>
          </div>
          <button
            className="btn shrink-0 border border-negative/40 bg-negative/10 text-negative hover:bg-negative/20"
            onClick={handleClearAll}
            disabled={clearing}
          >
            {clearing ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
            Clear everything
          </button>
        </div>
      )}

      {(adding || editing) && (
        <AccountModal
          initial={editing}
          onClose={() => {
            setAdding(false);
            setEditing(null);
          }}
          onSaved={() => {
            setAdding(false);
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function AccountModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: AccountCard | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = Boolean(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState(initial?.type ?? ACCOUNT_TYPES[0].value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Give the account a name.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        editing ? `/api/accounts/${initial!.id}` : "/api/accounts",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), type }),
        }
      );
      if (!res.ok) throw new Error("Save failed");
      onSaved();
    } catch {
      setError("Could not save the account.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} />
      <div className="card relative z-10 w-full max-w-sm animate-fade-up p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">
            {editing ? "Edit account" : "New account"}
          </h2>
          <button className="btn-ghost px-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <div>
            <label className="label">Name</label>
            <input
              className="input"
              placeholder="e.g. Chase Checking"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div>
            <label className="label">Type</label>
            <select
              className="input"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {ACCOUNT_TYPES.map((tp) => (
                <option key={tp.value} value={tp.value}>
                  {tp.label}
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
            <button type="button" className="btn-outline flex-1" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving && <Loader2 size={16} className="animate-spin" />}
              {editing ? "Save" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
