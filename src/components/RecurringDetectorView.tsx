import { useState } from 'react';
import { ArrowRight, Repeat, TrendingDown } from 'lucide-react';
import { formatMoney } from '../lib/finance';
import type { AppPage, CurrencyCode, RecurringLeak } from '../types';

interface RecurringDetectorViewProps {
  leaks: RecurringLeak[];
  currency: CurrencyCode;
  onNavigate: (page: AppPage) => void;
}

export function RecurringDetectorView({ leaks, currency, onNavigate }: RecurringDetectorViewProps) {
  const [targets, setTargets] = useState<Record<string, number>>({});

  const totalMonthlyLeak = leaks.reduce((s, l) => s + l.monthlyTotal, 0);
  const totalYearlyLeak = totalMonthlyLeak * 12;
  const totalPotentialMonthly = leaks.reduce((s, l) => {
    const chosen = targets[l.key] ?? l.suggestedTargetCount;
    const estMonthlyCount = Math.max(l.count, Math.round(l.monthlyTotal / Math.max(1, l.avgAmount)));
    const saved = Math.max(0, estMonthlyCount - chosen) * l.avgAmount;
    return s + Math.round(saved);
  }, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Detected Monthly Repeat Spend</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatMoney(totalMonthlyLeak, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">{leaks.length} recurring pattern(s) tracked</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Estimated Yearly Cost</p>
          <p className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {formatMoney(totalYearlyLeak, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-1">If current frequency continues</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
          <p className="text-xs font-medium text-emerald-800">Potential Monthly Savings</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {formatMoney(totalPotentialMonthly, currency)}
          </p>
          <p className="text-xs text-emerald-800 mt-1 tabular-nums">
            {formatMoney(totalPotentialMonthly * 12, currency)} saved per year
          </p>
        </div>
      </div>

      {leaks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Repeat className="w-10 h-10 text-emerald-600/50 mx-auto mb-3" />
          <h2 className="font-semibold text-slate-900">No recurring micro-expenses detected yet</h2>
          <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
            As you log coffee runs, snacks between classes, food deliveries, or digital purchases, PocketWise automatically detects repeated spending clusters and calculates how much cutting back saves.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('expenses')}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
          >
            Go to Expense Tracker <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {leaks.map((leak) => {
            const estMonthlyCount = Math.max(
              leak.count,
              Math.round(leak.monthlyTotal / Math.max(1, leak.avgAmount))
            );
            const targetCount = targets[leak.key] ?? leak.suggestedTargetCount;
            const savedCount = Math.max(0, estMonthlyCount - targetCount);
            const monthlySaved = Math.round(savedCount * leak.avgAmount);
            const yearlySaved = monthlySaved * 12;

            return (
              <div key={leak.key} className="bg-white border border-slate-200 rounded-2xl p-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="flex-1">
                    <p className="text-xs font-medium text-amber-700 mb-1">
                      {leak.category} · {leak.count} transaction(s) logged
                    </p>
                    <h3 className="font-display font-semibold text-lg text-slate-900">
                      {leak.label}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      You spend an average of{' '}
                      <strong className="text-slate-900 tabular-nums">
                        {formatMoney(leak.avgAmount, currency)}
                      </strong>{' '}
                      per order (~{estMonthlyCount}x/month ={' '}
                      <strong className="text-slate-900 tabular-nums">
                        {formatMoney(leak.monthlyTotal, currency)}
                      </strong>
                      ). Reducing this to{' '}
                      <strong className="text-emerald-700 tabular-nums">{targetCount}x/month</strong>{' '}
                      could save you{' '}
                      <strong className="text-emerald-700 tabular-nums">
                        {formatMoney(monthlySaved, currency)}
                      </strong>{' '}
                      every month.
                    </p>

                    <div className="mt-5 max-w-md">
                      <div className="flex justify-between text-xs text-slate-600 mb-1.5">
                        <span>Adjust monthly target</span>
                        <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                          {targetCount}x / mo (down from {estMonthlyCount}x)
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={estMonthlyCount}
                        value={targetCount}
                        onChange={(e) =>
                          setTargets((prev) => ({ ...prev, [leak.key]: Number(e.target.value) }))
                        }
                        className="w-full accent-emerald-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-4 lg:w-72 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-6">
                    <div>
                      <p className="text-xs text-slate-500">Weekly</p>
                      <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatMoney(leak.weeklyTotal, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Monthly</p>
                      <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatMoney(leak.monthlyTotal, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Yearly Est.</p>
                      <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatMoney(leak.yearlyEstimate, currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-emerald-700 inline-flex items-center gap-1">
                        <TrendingDown className="w-3 h-3" /> Save / Yr
                      </p>
                      <p className="font-mono font-bold text-emerald-700 tabular-nums mt-0.5">
                        {formatMoney(yearlySaved, currency)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
