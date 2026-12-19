import { useState } from 'react';
import { Award, Loader2, Plus, Target, Trash2 } from 'lucide-react';
import { formatMoney, getCurrencySymbol, getDaysFutureISO } from '../lib/finance';
import {
  type CurrencyCode,
  GENERATED_ASSETS,
  GOAL_CATEGORIES,
  type GoalCategory,
  type SavingsGoal,
} from '../types';

interface SavingsGoalsViewProps {
  goals: SavingsGoal[];
  currency: CurrencyCode;
  onAddGoal: (payload: Omit<SavingsGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onContribute: (goal: SavingsGoal, addAmount: number) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
}

export function SavingsGoalsView({
  goals,
  currency,
  onAddGoal,
  onContribute,
  onDeleteGoal,
}: SavingsGoalsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Laptop');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState(getDaysFutureISO(90));
  const [busy, setBusy] = useState(false);
  const [depositMap, setDepositMap] = useState<Record<string, string>>({});
  const [celebration, setCelebration] = useState<string | null>(null);

  const sym = getCurrencySymbol(currency);
  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount);
    const current = Math.max(0, Number(currentAmount) || 0);
    if (!name.trim() || !Number.isFinite(target) || target <= 0) return;

    setBusy(true);
    try {
      await onAddGoal({
        name: name.trim(),
        category,
        targetAmount: target,
        currentAmount: current,
        targetDate,
        completed: current >= target,
      });
      setName('');
      setTargetAmount('');
      setCurrentAmount('0');
      setShowForm(false);
    } finally {
      setBusy(false);
    }
  };

  const handleAddFunds = async (goal: SavingsGoal) => {
    const val = Number(depositMap[goal.id]);
    if (!Number.isFinite(val) || val <= 0) return;
    await onContribute(goal, val);
    setDepositMap((prev) => ({ ...prev, [goal.id]: '' }));
    if (goal.currentAmount + val >= goal.targetAmount && !goal.completed) {
      setCelebration(`Congratulations! You reached your "${goal.name}" savings goal!`);
    }
  };

  const getGoalImage = (cat: GoalCategory): string | null => {
    if (cat === 'Laptop' || cat === 'College') return GENERATED_ASSETS.goalLaptop;
    if (cat === 'Trip') return GENERATED_ASSETS.goalTrip;
    return null;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {celebration && (
        <div className="bg-emerald-600 text-white rounded-2xl p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 shrink-0" />
            <div>
              <p className="font-semibold">{celebration}</p>
              <p className="text-xs text-emerald-100 mt-0.5">
                Consistent small deposits beat big one-time saves. Set your next goal when ready!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCelebration(null)}
            className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Total Saved Toward Goals</p>
          <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-0.5">
            {formatMoney(totalSaved, currency)}
            <span className="text-sm font-medium text-slate-400">
              {' '}
              / {formatMoney(totalTarget, currency)}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Create Savings Goal'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Goal Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., New Study Laptop"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GoalCategory)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {GOAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target ({sym})</label>
            <input
              type="number"
              required
              min={1}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target Date</label>
            <input
              type="date"
              required
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">Already Saved ({sym})</label>
            <input
              type="number"
              min={0}
              value={currentAmount}
              onChange={(e) => setCurrentAmount(e.target.value)}
              className="w-full sm:w-48 px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div className="sm:col-span-2 flex items-end justify-end">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Goal
            </button>
          </div>
        </form>
      )}

      {goals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Target className="w-10 h-10 text-emerald-600/50 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-900">No savings goals yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Start with a laptop fund, trip budget, or emergency buffer and track every deposit.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {goals.map((goal) => {
            const pct = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
            const img = getGoalImage(goal.category);
            return (
              <div key={goal.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
                {img && (
                  <div className="h-36 overflow-hidden bg-slate-100">
                    <img
                      src={img}
                      alt={goal.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500">
                          {goal.category} · Due {goal.targetDate}
                        </p>
                        <h3 className="font-semibold text-slate-900 mt-1">{goal.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        aria-label={`Delete ${goal.name}`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {formatMoney(goal.currentAmount, currency)}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {pct}% of {formatMoney(goal.targetAmount, currency)}
                        </span>
                      </div>
                      <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {goal.completed || pct >= 100 ? (
                    <div className="pt-3 border-t border-slate-100 text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                      <Award className="w-4 h-4" />
                      Goal achieved!
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={depositMap[goal.id] || ''}
                        onChange={(e) =>
                          setDepositMap((prev) => ({ ...prev, [goal.id]: e.target.value }))
                        }
                        placeholder={`Add ${sym}`}
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-300 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddFunds(goal)}
                        className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap"
                      >
                        + Deposit
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
