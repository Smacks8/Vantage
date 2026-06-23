"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Pencil, Trash2, Filter } from "lucide-react";
import {
  TransactionModal,
  type AccountOption,
  type EditableTxn,
} from "./TransactionModal";
import { CategoryIcon, TypePill, CurrencyToggle, type Currency } from "@/components/ui";
import { formatUsd, formatInr, formatDate } from "@/lib/format";
import { CATEGORY_NAMES } from "@/lib/constants";

export type TxnRow = {
  id: string;
  date: string;
  description: string;
  category: string;
  type: string;
  amountUsd: number;
  amountInr: number;
  exchangeRate: number;
  accountId: string;
  account: { name: string; type: string };
};

export function TransactionsClient({
  transactions,
  accounts,
}: {
  transactions: TxnRow[];
  accounts: AccountOption[];
}) {
  const router = useRouter();
  const [currency, setCurrency] = useState<Currency>("USD");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EditableTxn | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [type, setType] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const [accountId, setAccountId] = useState("ALL");

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (type !== "ALL" && t.type !== type) return false;
      if (category !== "ALL" && t.category !== category) return false;
      if (accountId !== "ALL" && t.accountId !== accountId) return false;
      if (q && !t.description.toLowerCase().includes(q.toLowerCase()))
        return false;
      return true;
    });
  }, [transactions, type, category, accountId, q]);

  const totals = useMemo(() => {
    let inc = 0,
      exp = 0;
    for (const t of filtered) {
      const v = currency === "USD" ? t.amountUsd : t.amountInr;
      if (t.type === "INCOME") inc += v;
      else exp += v;
    }
    return { inc, exp, net: inc - exp };
  }, [filtered, currency]);

  function money(v: number) {
    return currency === "USD" ? formatUsd(v) : formatInr(v);
  }

  function openNew() {
    setEditing(null);
    setModalOpen(true);
  }
  function openEdit(t: TxnRow) {
    setEditing({
      id: t.id,
      date: t.date,
      description: t.description,
      category: t.category,
      type: t.type,
      amountUsd: t.amountUsd,
      accountId: t.accountId,
    });
    setModalOpen(true);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this transaction? This can't be undone.")) return;
    setDeletingId(id);
    try {
      await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  const hasFilters =
    q !== "" || type !== "ALL" || category !== "ALL" || accountId !== "ALL";

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {filtered.length} of {transactions.length} shown
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CurrencyToggle value={currency} onChange={setCurrency} />
          <button className="btn-primary" onClick={openNew}>
            <Plus size={16} /> Add
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-3">
        <SummaryCell label="Income" value={money(totals.inc)} tone="text-positive" />
        <SummaryCell label="Spending" value={money(totals.exp)} tone="text-negative" />
        <SummaryCell
          label="Net"
          value={money(totals.net)}
          tone={totals.net >= 0 ? "text-positive" : "text-negative"}
        />
      </div>

      {/* Filters */}
      <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            className="input pl-9"
            placeholder="Search description…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select className="input sm:w-auto" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="ALL">All types</option>
            <option value="EXPENSE">Expense</option>
            <option value="INCOME">Income</option>
          </select>
          <select
            className="input sm:w-auto"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="ALL">All categories</option>
            {CATEGORY_NAMES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className="input sm:w-auto"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            <option value="ALL">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <Filter size={22} className="text-ink-faint" />
            <p className="text-sm text-ink-soft">
              {hasFilters
                ? "No transactions match these filters."
                : "No transactions yet — add your first one."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-ink-faint">
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Category</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Account</th>
                  <th className="hidden px-4 py-3 font-medium lg:table-cell">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-2 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => {
                  const income = t.type === "INCOME";
                  return (
                    <tr
                      key={t.id}
                      className="group border-b border-border/60 transition-colors last:border-0 hover:bg-surface-2"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <CategoryIcon category={t.category} />
                          <div className="min-w-0">
                            <div className="truncate font-medium text-ink">
                              {t.description}
                            </div>
                            <div className="text-xs text-ink-faint sm:hidden">
                              {t.category} · {formatDate(t.date)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <span className="text-ink-soft">{t.category}</span>
                      </td>
                      <td className="hidden px-4 py-3 text-ink-soft md:table-cell">
                        {t.account.name}
                      </td>
                      <td className="hidden px-4 py-3 text-ink-soft lg:table-cell">
                        {formatDate(t.date)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div
                          className={`font-semibold ${
                            income ? "text-positive" : "text-ink"
                          }`}
                        >
                          {income ? "+" : "−"}
                          {money(currency === "USD" ? t.amountUsd : t.amountInr)}
                        </div>
                        <div className="text-xs text-ink-faint">
                          {currency === "USD"
                            ? formatInr(t.amountInr, { compact: true })
                            : formatUsd(t.amountUsd, { compact: true })}
                        </div>
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            className="btn-ghost px-2 py-1.5"
                            onClick={() => openEdit(t)}
                            aria-label="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="btn-ghost px-2 py-1.5 hover:text-negative"
                            onClick={() => handleDelete(t.id)}
                            disabled={deletingId === t.id}
                            aria-label="Delete"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <TransactionModal
          accounts={accounts}
          initial={editing}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function SummaryCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="card p-3.5">
      <div className="text-xs uppercase tracking-wide text-ink-faint">{label}</div>
      <div className={`mt-1 text-lg font-semibold ${tone}`}>{value}</div>
    </div>
  );
}
