"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, X, Repeat, Play, Power } from "lucide-react";
import { CategoryIcon, TypePill } from "@/components/ui";
import { CATEGORIES } from "@/lib/constants";
import { formatUsd, formatDate } from "@/lib/format";

export type AccountOption = { id: string; name: string; type: string };
export type RuleRow = {
  id: string;
  description: string;
  category: string;
  type: string;
  amountUsd: number;
  accountId: string;
  frequency: string;
  dayOfMonth: number;
  weekday: number;
  active: boolean;
  nextRunDate: string;
  account: { name: string };
};

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

function scheduleText(r: { frequency: string; dayOfMonth: number; weekday: number }) {
  return r.frequency === "WEEKLY"
    ? `Weekly on ${WEEKDAYS[r.weekday]}s`
    : `Monthly on the ${ordinal(r.dayOfMonth)}`;
}

export function RecurringClient({
  rules,
  accounts,
}: {
  rules: RuleRow[];
  accounts: AccountOption[];
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RuleRow | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  async function toggleActive(r: RuleRow) {
    setBusyId(r.id);
    try {
      await fetch(`/api/recurring/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !r.active }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function remove(r: RuleRow) {
    if (!confirm(`Delete the recurring rule "${r.description}"? Past transactions it created stay.`)) return;
    setBusyId(r.id);
    try {
      await fetch(`/api/recurring/${r.id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function runDue() {
    setRunning(true);
    try {
      const res = await fetch("/api/recurring/run", { method: "POST" });
      const d = await res.json().catch(() => ({}));
      router.refresh();
      alert(d.created ? `Added ${d.created} due transaction(s).` : "Nothing due right now.");
    } finally {
      setRunning(false);
    }
  }

  const noAccounts = accounts.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Recurring</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Templates that auto-add transactions on a schedule.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {rules.length > 0 && (
            <button className="btn-outline" onClick={runDue} disabled={running}>
              {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={15} />}
              Run due
            </button>
          )}
          <button
            className="btn-primary"
            onClick={() => { setEditing(null); setModalOpen(true); }}
            disabled={noAccounts}
            title={noAccounts ? "Add an account first" : undefined}
          >
            <Plus size={16} /> New rule
          </button>
        </div>
      </div>

      {noAccounts && (
        <div className="card p-4 text-sm text-ink-soft">
          Add an account on the Accounts page first — recurring rules post into one.
        </div>
      )}

      {rules.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 py-14 text-center">
          <Repeat size={24} className="text-ink-faint" />
          <p className="text-sm text-ink-soft">
            No recurring rules yet. Add one for rent, your stipend, or subscriptions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rules.map((r) => (
            <div key={r.id} className={`card group p-4 ${r.active ? "" : "opacity-60"}`}>
              <div className="flex items-start gap-3">
                <CategoryIcon category={r.category} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-ink">{r.description}</span>
                    <TypePill type={r.type} />
                  </div>
                  <div className="text-xs text-ink-faint">
                    {scheduleText(r)} · {r.account.name}
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-semibold ${r.type === "INCOME" ? "text-positive" : "text-ink"}`}>
                    {formatUsd(r.amountUsd)}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                <span className="text-xs text-ink-faint">
                  {r.active ? `Next: ${formatDate(r.nextRunDate)}` : "Paused"}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    className="btn-ghost px-2 py-1.5"
                    onClick={() => toggleActive(r)}
                    disabled={busyId === r.id}
                    title={r.active ? "Pause" : "Resume"}
                  >
                    <Power size={15} className={r.active ? "text-positive" : "text-ink-faint"} />
                  </button>
                  <button
                    className="btn-ghost px-2 py-1.5"
                    onClick={() => { setEditing(r); setModalOpen(true); }}
                    aria-label="Edit"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="btn-ghost px-2 py-1.5 hover:text-negative"
                    onClick={() => remove(r)}
                    disabled={busyId === r.id}
                    aria-label="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <RuleModal
          accounts={accounts}
          initial={editing}
          onClose={() => setModalOpen(false)}
          onSaved={() => { setModalOpen(false); router.refresh(); }}
        />
      )}
    </div>
  );
}

function RuleModal({
  accounts,
  initial,
  onClose,
  onSaved,
}: {
  accounts: AccountOption[];
  initial: RuleRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = Boolean(initial);
  const [type, setType] = useState<"EXPENSE" | "INCOME">((initial?.type as any) ?? "EXPENSE");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [amountUsd, setAmountUsd] = useState(initial ? String(initial.amountUsd) : "");
  const [category, setCategory] = useState(initial?.category ?? "Rent");
  const [accountId, setAccountId] = useState(initial?.accountId ?? accounts[0]?.id ?? "");
  const [frequency, setFrequency] = useState(initial?.frequency ?? "MONTHLY");
  const [dayOfMonth, setDayOfMonth] = useState(initial?.dayOfMonth ?? 1);
  const [weekday, setWeekday] = useState(initial?.weekday ?? 1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const catOptions = CATEGORIES.filter((c) => c.type === type);
  // keep the selected category valid when the type flips
  useEffect(() => {
    if (!catOptions.some((c) => c.name === category)) {
      setCategory(catOptions[0]?.name ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(amountUsd);
    if (!(amt > 0)) return setError("Enter a valid amount.");
    if (!description.trim()) return setError("Add a description.");
    if (!accountId) return setError("Pick an account.");
    setSaving(true);
    setError(null);
    try {
      const payload = { description: description.trim(), category, type, amountUsd: amt, accountId, frequency, dayOfMonth, weekday };
      const res = await fetch(editing ? `/api/recurring/${initial!.id}` : "/api/recurring", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      onSaved();
    } catch {
      setError("Could not save the rule.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} />
      <div className="card relative z-10 w-full max-w-md animate-fade-up p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">{editing ? "Edit rule" : "New recurring rule"}</h2>
          <button className="btn-ghost px-2" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-2">
            {(["EXPENSE", "INCOME"] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setType(tp)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${
                  type === tp
                    ? tp === "INCOME" ? "border-positive bg-positive/10 text-positive" : "border-brand bg-brand/10 text-brand"
                    : "border-border text-ink-soft hover:bg-surface-2"
                }`}
              >
                {tp === "INCOME" ? "Income" : "Expense"}
              </button>
            ))}
          </div>

          <div>
            <label className="label">Description</label>
            <input className="input" placeholder="e.g. Apartment Rent" value={description} onChange={(e) => setDescription(e.target.value)} autoFocus />
          </div>

          <div>
            <label className="label">Amount (USD)</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint">$</span>
              <input className="input pl-7" inputMode="decimal" placeholder="0.00" value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category</label>
              <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {catOptions.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Account</label>
              <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Frequency</label>
              <select className="input" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
                <option value="MONTHLY">Monthly</option>
                <option value="WEEKLY">Weekly</option>
              </select>
            </div>
            <div>
              <label className="label">{frequency === "WEEKLY" ? "Day of week" : "Day of month"}</label>
              {frequency === "WEEKLY" ? (
                <select className="input" value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
                  {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
              ) : (
                <select className="input" value={dayOfMonth} onChange={(e) => setDayOfMonth(Number(e.target.value))}>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>{ordinal(d)}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {error && <div className="rounded-xl bg-negative/10 px-3 py-2 text-xs font-medium text-negative">{error}</div>}

          <div className="mt-1 flex gap-2">
            <button type="button" className="btn-outline flex-1" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving && <Loader2 size={16} className="animate-spin" />}
              {editing ? "Save" : "Create rule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
