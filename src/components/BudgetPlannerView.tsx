import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Loader2,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  formatMoney,
  getCurrencySymbol,
  getCurrentMonthPrefix,
  getTodayISO,
} from '../lib/finance';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
  GROUP_TYPES,
  type GroupSplit,
  type GroupType,
  type UserProfile,
} from '../types';

interface BudgetPlannerViewProps {
  profile: UserProfile;
  expenses: Expense[];
  splits: GroupSplit[];
  onSaveBudget: (updates: {
    monthlyAllowance: number;
    weeklyAllowanceTarget: number;
    savingsTarget: number;
    emergencyFundTarget: number;
    dailyLimit: number;
    weeklyLimit: number;
    categoryBudgets: Record<ExpenseCategory, number>;
  }) => Promise<void>;
  onAddSplit: (payload: Omit<GroupSplit, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onToggleSplitSettled: (id: string, settled: boolean) => Promise<void>;
  onDeleteSplit: (id: string) => Promise<void>;
}

export function BudgetPlannerView({
  profile,
  expenses,
  splits,
  onSaveBudget,
  onAddSplit,
  onToggleSplitSettled,
  onDeleteSplit,
}: BudgetPlannerViewProps) {
  const [tab, setTab] = useState<'planner' | 'splits' | 'emergency'>('planner');
  const [monthlyAllowance, setMonthlyAllowance] = useState(String(profile.monthlyAllowance));
  const [savingsTarget, setSavingsTarget] = useState(String(profile.savingsTarget));
  const [dailyLimit, setDailyLimit] = useState(String(profile.dailyLimit));
  const [weeklyLimit, setWeeklyLimit] = useState(String(profile.weeklyLimit));
  const [catCaps, setCatCaps] = useState<Record<ExpenseCategory, number>>({ ...profile.categoryBudgets });
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  // Group Split state
  const [splitTitle, setSplitTitle] = useState('');
  const [splitType, setSplitType] = useState<GroupType>('Hostel Bill');
  const [splitAmount, setSplitAmount] = useState('');
  const [splitPaidBy, setSplitPaidBy] = useState(profile.displayName.split(' ')[0] || 'Me');
  const [splitMembers, setSplitMembers] = useState('Me, Rohan, Priya');
  const [splitBusy, setSplitBusy] = useState(false);

  // Emergency calculator state
  const [monthlyEssential, setMonthlyEssential] = useState(
    String(Math.round(profile.monthlyAllowance * 0.55))
  );
  const [monthsCover, setMonthsCover] = useState(3);

  const currency = profile.currency;
  const sym = getCurrencySymbol(currency);
  const monthPrefix = getCurrentMonthPrefix();

  const spentByCategory = useMemo(() => {
    const map: Record<ExpenseCategory, number> = {
      'Food & Snacks': 0,
      'Coffee & Drinks': 0,
      Transportation: 0,
      Shopping: 0,
      Entertainment: 0,
      Subscriptions: 0,
      Education: 0,
      Accommodation: 0,
      Other: 0,
    };
    for (const e of expenses) {
      if (e.date.startsWith(monthPrefix)) {
        map[e.category] += e.amount;
      }
    }
    return map;
  }, [expenses, monthPrefix]);

  const totalAllocated = useMemo(
    () => EXPENSE_CATEGORIES.reduce((s, c) => s + (Number(catCaps[c]) || 0), 0),
    [catCaps]
  );

  const handleSave = async () => {
    setSaving(true);
    setSavedNotice('');
    try {
      const m = Math.max(0, Number(monthlyAllowance) || 0);
      const sv = Math.max(0, Number(savingsTarget) || 0);
      const dl = Math.max(0, Number(dailyLimit) || 0);
      const wl = Math.max(0, Number(weeklyLimit) || 0);
      const emerg = Math.max(0, Number(monthlyEssential) || 0) * monthsCover;
      await onSaveBudget({
        monthlyAllowance: m,
        weeklyAllowanceTarget: Math.round(m / 4.33),
        savingsTarget: sv,
        emergencyFundTarget: emerg,
        dailyLimit: dl,
        weeklyLimit: wl,
        categoryBudgets: catCaps,
      });
      setSavedNotice('Budget plan saved to your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(splitAmount);
    const names = splitMembers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    if (!splitTitle.trim() || !Number.isFinite(amount) || amount <= 0 || names.length === 0) return;

    const perPerson = Number((amount / names.length).toFixed(2));
    const participants = names.map((name) => ({
      name: name.slice(0, 40),
      share: perPerson,
      paid: name.toLowerCase() === splitPaidBy.trim().toLowerCase() ? amount : 0,
    }));

    setSplitBusy(true);
    try {
      await onAddSplit({
        title: splitTitle.trim(),
        groupType: splitType,
        totalAmount: amount,
        paidBy: splitPaidBy.trim() || names[0],
        participants,
        settled: false,
        date: getTodayISO(),
      });
      setSplitTitle('');
      setSplitAmount('');
    } finally {
      setSplitBusy(false);
    }
  };

  const emergencyTarget = Math.max(0, Number(monthlyEssential) || 0) * monthsCover;
  const monthlyEmergencySave = Math.round(emergencyTarget / 6);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        {[
          { id: 'planner' as const, label: 'Budget Planner' },
          { id: 'splits' as const, label: 'Group Splits & Hostel Bills' },
          { id: 'emergency' as const, label: 'Emergency Calculator' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'planner' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display font-semibold text-lg text-slate-900">Allowance & Spending Limits</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure realistic daily, weekly, and monthly caps to avoid end-of-month crunches.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Budget Plan
              </button>
            </div>

            {savedNotice && (
              <div className="mb-5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 inline-flex items-center gap-2">
                <Check className="w-4 h-4" />
                {savedNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Monthly Allowance ({sym})
                </label>
                <input
                  type="number"
                  min={0}
                  value={monthlyAllowance}
                  onChange={(e) => setMonthlyAllowance(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Monthly Savings Allocation ({sym})
                </label>
                <input
                  type="number"
                  min={0}
                  value={savingsTarget}
                  onChange={(e) => setSavingsTarget(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Daily Spending Limit ({sym})
                </label>
                <input
                  type="number"
                  min={0}
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Weekly Spending Limit ({sym})
                </label>
                <input
                  type="number"
                  min={0}
                  value={weeklyLimit}
                  onChange={(e) => setWeeklyLimit(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Total category allocation:{' '}
                <strong className="text-slate-900 tabular-nums">{formatMoney(totalAllocated, currency)}</strong>
              </span>
              {totalAllocated > Number(monthlyAllowance) && (
                <span className="text-amber-700 inline-flex items-center gap-1 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Allocated exceeds monthly allowance by{' '}
                  {formatMoney(totalAllocated - Number(monthlyAllowance), currency)}
                </span>
              )}
            </div>
          </div>

          {/* Category-wise Allocation Cards */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h3 className="font-semibold text-slate-900 mb-1">Category-Wise Budget Caps</h3>
            <p className="text-xs text-slate-500 mb-5">
              Adjust any category cap and track this month&apos;s live spending progress.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {EXPENSE_CATEGORIES.map((cat) => {
                const cap = Number(catCaps[cat]) || 0;
                const spent = spentByCategory[cat] || 0;
                const pct = cap > 0 ? Math.min(100, (spent / cap) * 100) : 0;
                const over = cap > 0 && spent > cap;
                const warn = cap > 0 && !over && spent >= cap * 0.8;
                return (
                  <div key={cat} className="border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{cat}</span>
                      <input
                        type="number"
                        min={0}
                        value={cap}
                        onChange={(e) =>
                          setCatCaps((prev) => ({ ...prev, [cat]: Math.max(0, Number(e.target.value) || 0) }))
                        }
                        aria-label={`${cat} budget cap`}
                        className="w-24 px-2.5 py-1 rounded-md border border-slate-300 text-right text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          over ? 'bg-rose-600' : warn ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 tabular-nums">
                        {formatMoney(spent, currency)} spent
                      </span>
                      <span
                        className={`tabular-nums font-medium ${
                          over ? 'text-rose-700' : warn ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {over
                          ? `Over by ${formatMoney(spent - cap, currency)}`
                          : `${formatMoney(Math.max(0, cap - spent), currency)} left`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'splits' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateSplit}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              <h2 className="font-display font-semibold text-lg text-slate-900">Split a Shared Expense</h2>
            </div>
            <p className="text-xs text-slate-500">
              Divide hostel electricity, groceries, dinner bills, or trip bookings equally among roommates.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bill Title</label>
              <input
                type="text"
                required
                value={splitTitle}
                onChange={(e) => setSplitTitle(e.target.value)}
                placeholder="e.g., Hostel Wi-Fi & Electricity"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                <select
                  value={splitType}
                  onChange={(e) => setSplitType(e.target.value as GroupType)}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {GROUP_TYPES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Total ({sym})</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={splitAmount}
                  onChange={(e) => setSplitAmount(e.target.value)}
                  placeholder="1500"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Who Paid?</label>
              <input
                type="text"
                required
                value={splitPaidBy}
                onChange={(e) => setSplitPaidBy(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Participants (comma separated, max 10)
              </label>
              <input
                type="text"
                required
                value={splitMembers}
                onChange={(e) => setSplitMembers(e.target.value)}
                placeholder="Me, Rohan, Priya"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={splitBusy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
            >
              {splitBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Split
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {splits.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <p className="text-sm font-medium text-slate-900">No group splits yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Add a hostel bill or trip cost on the left to automatically calculate per-person shares.
                </p>
              </div>
            ) : (
              splits.map((s) => {
                const perShare = s.participants.length > 0 ? s.totalAmount / s.participants.length : s.totalAmount;
                return (
                  <div key={s.id} className="bg-white border border-slate-200 rounded-2xl p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-slate-500">
                          {s.groupType} · {s.date} · Paid by {s.paidBy}
                        </p>
                        <h3 className="font-semibold text-slate-900 mt-1">{s.title}</h3>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold text-slate-900 tabular-nums">
                          {formatMoney(s.totalAmount, currency)}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatMoney(perShare, currency)} each
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-600">
                        {s.participants.map((p) => p.name).join(', ')}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleSplitSettled(s.id, !s.settled)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                            s.settled
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {s.settled ? 'Settled' : 'Mark Settled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSplit(s.id)}
                          aria-label={`Delete ${s.title}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'emergency' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl space-y-6">
          <div>
            <h2 className="font-display font-semibold text-lg text-slate-900">
              Student Emergency Fund Calculator
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Build a safety cushion for unexpected laptop repairs, medical costs, exam fees, or travel home.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Essential Monthly Expenses ({sym}) — Hostel, Food, Travel, Books
              </label>
              <input
                type="number"
                min={0}
                value={monthlyEssential}
                onChange={(e) => setMonthlyEssential(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Months of Safety Buffer</span>
                <span className="tabular-nums text-emerald-700">{monthsCover} months</span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                value={monthsCover}
                onChange={(e) => setMonthsCover(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100">
            <div className="bg-slate-50 rounded-xl p-4">
              <p className="text-xs text-slate-500">Recommended Emergency Target</p>
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {formatMoney(emergencyTarget, currency)}
              </p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-4">
              <p className="text-xs text-emerald-800">To build it in 6 months, save</p>
              <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {formatMoney(monthlyEmergencySave, currency)} / mo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save as My Emergency Goal
          </button>
        </div>
      )}
    </div>
  );
}
