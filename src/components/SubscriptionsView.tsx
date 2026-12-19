import { useState } from 'react';
import { AlertTriangle, CalendarClock, Loader2, Plus, Trash2 } from 'lucide-react';
import { formatMoney, getCurrencySymbol, getDaysFutureISO } from '../lib/finance';
import {
  BILLING_CYCLES,
  type BillingCycle,
  type CurrencyCode,
  SUB_CATEGORIES,
  SUB_USAGE,
  type SubCategory,
  type SubUsage,
  type Subscription,
} from '../types';

interface SubscriptionsViewProps {
  subscriptions: Subscription[];
  currency: CurrencyCode;
  onAdd: (payload: Omit<Subscription, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onToggleActive: (sub: Subscription) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function SubscriptionsView({
  subscriptions,
  currency,
  onAdd,
  onToggleActive,
  onDelete,
}: SubscriptionsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [monthlyCost, setMonthlyCost] = useState('');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('Monthly');
  const [renewalDate, setRenewalDate] = useState(getDaysFutureISO(15));
  const [usageFrequency, setUsageFrequency] = useState<SubUsage>('Weekly');
  const [category, setCategory] = useState<SubCategory>('Streaming');
  const [busy, setBusy] = useState(false);

  const sym = getCurrencySymbol(currency);
  const activeSubs = subscriptions.filter((s) => s.active);
  const totalMonthly = activeSubs.reduce((s, x) => s + x.monthlyCost, 0);
  const underused = activeSubs.filter((s) => s.usageFrequency === 'Rarely' || s.usageFrequency === 'Unused');
  const potentialSavings = underused.reduce((s, x) => s + x.monthlyCost, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cost = Number(monthlyCost);
    if (!name.trim() || !Number.isFinite(cost) || cost < 0) return;

    setBusy(true);
    try {
      await onAdd({
        name: name.trim(),
        monthlyCost: cost,
        billingCycle,
        renewalDate,
        usageFrequency,
        category,
        active: true,
      });
      setName('');
      setMonthlyCost('');
      setShowForm(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Monthly Subscription Cost</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatMoney(totalMonthly, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {formatMoney(totalMonthly * 12, currency)} / year across {activeSubs.length} active plans
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Rarely Used / Unused</p>
          <p className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {underused.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Flagged for review before renewal</p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
          <p className="text-xs font-medium text-emerald-800">Instant Savings Available</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatMoney(potentialSavings, currency)} / mo
          </p>
          <p className="text-xs text-emerald-800 mt-1 tabular-nums">
            {formatMoney(potentialSavings * 12, currency)} / year if paused
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="font-display font-semibold text-lg text-slate-900">Your Subscriptions</h2>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Add Subscription'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Service Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Netflix, Spotify, YouTube"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Cost ({sym})</label>
            <input
              type="number"
              required
              min={0}
              value={monthlyCost}
              onChange={(e) => setMonthlyCost(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Next Renewal Date</label>
            <input
              type="date"
              required
              value={renewalDate}
              onChange={(e) => setRenewalDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Billing Cycle</label>
            <select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {BILLING_CYCLES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SubCategory)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {SUB_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">How often do you use it?</label>
            <select
              value={usageFrequency}
              onChange={(e) => setUsageFrequency(e.target.value as SubUsage)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {SUB_USAGE.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Subscription
            </button>
          </div>
        </form>
      )}

      {subscriptions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <CalendarClock className="w-10 h-10 text-emerald-600/50 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-900">No subscriptions added yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Add Netflix, Spotify, YouTube Premium, gaming passes, or learning tools to catch unused renewals.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subscriptions.map((sub) => {
            const isLowUse = sub.active && (sub.usageFrequency === 'Rarely' || sub.usageFrequency === 'Unused');
            const daysLeft = Math.ceil(
              (new Date(sub.renewalDate + 'T00:00:00').getTime() - Date.now()) / 86400000
            );
            return (
              <div
                key={sub.id}
                className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                  isLowUse ? 'border-amber-300' : 'border-slate-200'
                } ${!sub.active ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      {sub.category} · {sub.billingCycle} · Usage: {sub.usageFrequency}
                    </p>
                    <h3 className="font-semibold text-slate-900 mt-1">{sub.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Renews {sub.renewalDate}
                      {daysLeft >= 0 && daysLeft <= 10 ? ` (${daysLeft} day(s) left)` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-lg text-slate-900 tabular-nums">
                      {formatMoney(sub.monthlyCost, currency)}
                    </p>
                    <p className="text-[11px] text-slate-500">per month</p>
                  </div>
                </div>

                {isLowUse && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Marked as {sub.usageFrequency.toLowerCase()}—pausing saves {formatMoney(sub.monthlyCost * 12, currency)}/year.
                  </p>
                )}

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleActive(sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      sub.active
                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    {sub.active ? 'Pause Plan' : 'Reactivate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(sub.id)}
                    aria-label={`Delete ${sub.name}`}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
