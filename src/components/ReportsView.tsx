import { useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  exportExpensesCSV,
  exportFinancialReportPDF,
  formatMoney,
  getCurrentMonthPrefix,
  getDaysOffsetISO,
  getTodayISO,
} from '../lib/finance';
import {
  EXPENSE_CATEGORIES,
  type Expense,
  type RecurringLeak,
  type SavingsGoal,
  type Subscription,
  type UserProfile,
} from '../types';

interface ReportsViewProps {
  profile: UserProfile;
  expenses: Expense[];
  goals: SavingsGoal[];
  subscriptions: Subscription[];
  leaks: RecurringLeak[];
}

export function ReportsView({ profile, expenses, goals, subscriptions, leaks }: ReportsViewProps) {
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const currency = profile.currency;

  const filteredExpenses = useMemo(() => {
    if (range === 'daily') {
      const today = getTodayISO();
      return expenses.filter((e) => e.date === today);
    }
    if (range === 'weekly') {
      const weekAgo = getDaysOffsetISO(6);
      return expenses.filter((e) => e.date >= weekAgo);
    }
    const prefix = getCurrentMonthPrefix();
    return expenses.filter((e) => e.date.startsWith(prefix));
  }, [expenses, range]);

  const totalSpent = filteredExpenses.reduce((s, e) => s + e.amount, 0);
  const essential = filteredExpenses.filter((e) => e.isEssential).reduce((s, e) => s + e.amount, 0);
  const nonEssential = totalSpent - essential;
  const recurringMonthly = leaks.reduce((s, l) => s + l.monthlyTotal, 0);
  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);

  const comparisonData = useMemo(() => {
    const prefix = getCurrentMonthPrefix();
    const monthExp = expenses.filter((e) => e.date.startsWith(prefix));
    return EXPENSE_CATEGORIES.map((cat) => {
      const actual = monthExp.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0);
      const budget = profile.categoryBudgets?.[cat] || 0;
      return {
        category: cat.split(' ')[0],
        fullName: cat,
        budget: Math.round(budget),
        actual: Math.round(actual),
      };
    }).filter((row) => row.budget > 0 || row.actual > 0);
  }, [expenses, profile.categoryBudgets]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          {(['daily', 'weekly', 'monthly'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md capitalize transition-colors ${
                range === r ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r} Report
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              exportExpensesCSV(filteredExpenses, currency, `pocketwise-${range}-${getTodayISO()}.csv`)
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-900 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => exportFinancialReportPDF(profile, expenses, goals, subscriptions, leaks)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
          >
            <FileText className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Period Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500 capitalize">{range} Total Spent</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatMoney(totalSpent, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{filteredExpenses.length} transaction(s)</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Essential vs Non-Essential</p>
          <p className="font-display text-lg font-bold text-slate-900 tabular-nums mt-1.5">
            {formatMoney(essential, currency)} / {formatMoney(nonEssential, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {totalSpent > 0 ? Math.round((essential / totalSpent) * 100) : 0}% essential share
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Recurring Leaks (Est. / Mo)</p>
          <p className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {formatMoney(recurringMonthly, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{leaks.length} detected habit(s)</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Cumulative Goal Savings</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatMoney(totalSaved, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{goals.length} active goal(s)</p>
        </div>
      </div>

      {/* Budget vs Actual Chart */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="mb-4">
          <h2 className="font-display font-semibold text-lg text-slate-900">
            Monthly Budget vs Actual Spending
          </h2>
          <p className="text-xs text-slate-500">Compare allocated caps against real expenses per category</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v) => formatMoney(Number(v ?? 0), currency)}
                contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
              />
              <Bar dataKey="budget" name="Budget Cap" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="actual" name="Actual Spent" fill="#059669" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-sm text-slate-900">Category Performance Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500 text-left">
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5 text-right">Budget Cap</th>
                <th className="py-3 px-5 text-right">Actual Spent</th>
                <th className="py-3 px-5 text-right">Variance</th>
                <th className="py-3 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisonData.map((row) => {
                const variance = row.budget - row.actual;
                const over = variance < 0;
                return (
                  <tr key={row.fullName} className="hover:bg-slate-50/60">
                    <td className="py-3 px-5 font-medium text-slate-900">{row.fullName}</td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-600">
                      {formatMoney(row.budget, currency)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatMoney(row.actual, currency)}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono tabular-nums font-medium ${
                        over ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {over ? '-' : '+'}
                      {formatMoney(Math.abs(variance), currency)}
                    </td>
                    <td className="py-3 px-5 text-right text-xs font-medium">
                      <span className={over ? 'text-rose-700' : 'text-emerald-700'}>
                        {over ? 'Over budget' : 'On track'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
