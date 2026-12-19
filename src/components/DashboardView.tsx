import { useMemo } from 'react';
import {
  ArrowRight,
  Bot,
  Loader2,
  Plus,
  Repeat,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculateFinancialHealthScore,
  formatMoney,
  getCurrentMonthPrefix,
  getDaysOffsetISO,
} from '../lib/finance';
import {
  type AppPage,
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  type Expense,
  type RecurringLeak,
  type SavingsGoal,
  type Subscription,
  type UserProfile,
} from '../types';

interface DashboardViewProps {
  profile: UserProfile;
  expenses: Expense[];
  goals: SavingsGoal[];
  subscriptions: Subscription[];
  leaks: RecurringLeak[];
  onNavigate: (page: AppPage) => void;
  onQuickAddExpense: () => void;
  onLoadSampleData: () => Promise<void>;
  sampleLoading: boolean;
}

export function DashboardView({
  profile,
  expenses,
  goals,
  subscriptions,
  leaks,
  onNavigate,
  onQuickAddExpense,
  onLoadSampleData,
  sampleLoading,
}: DashboardViewProps) {
  const monthPrefix = getCurrentMonthPrefix();
  const currency = profile.currency;

  const stats = useMemo(() => {
    const monthExpenses = expenses.filter((e) => e.date.startsWith(monthPrefix));
    const totalSpent = monthExpenses.reduce((s, e) => s + e.amount, 0);
    const remaining = profile.monthlyAllowance - totalSpent;
    const totalGoalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
    const totalGoalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
    const dayOfMonth = Math.max(1, new Date().getDate());
    const dailyAvg = totalSpent / dayOfMonth;
    const budgetPct = profile.monthlyAllowance > 0 ? Math.min(100, (totalSpent / profile.monthlyAllowance) * 100) : 0;
    const goalPct = totalGoalTarget > 0 ? Math.min(100, (totalGoalSaved / totalGoalTarget) * 100) : 0;

    return {
      monthExpenses,
      totalSpent,
      remaining,
      totalGoalSaved,
      totalGoalTarget,
      dailyAvg,
      budgetPct,
      goalPct,
    };
  }, [expenses, goals, monthPrefix, profile.monthlyAllowance]);

  const health = useMemo(
    () => calculateFinancialHealthScore(profile, expenses, goals, subscriptions),
    [profile, expenses, goals, subscriptions]
  );

  // Chart 1: Weekly spending trend (last 7 days)
  const weeklyData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const iso = getDaysOffsetISO(i);
      const dt = new Date(iso + 'T00:00:00');
      const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
      const spent = expenses.filter((e) => e.date === iso).reduce((s, e) => s + e.amount, 0);
      days.push({ label, spent: Math.round(spent), limit: Math.round(profile.dailyLimit || 0) });
    }
    return days;
  }, [expenses, profile.dailyLimit]);

  // Chart 2: Monthly spending breakdown by category
  const categoryData = useMemo(() => {
    return EXPENSE_CATEGORIES.map((cat) => {
      const value = stats.monthExpenses
        .filter((e) => e.category === cat)
        .reduce((s, e) => s + e.amount, 0);
      return { name: cat, value: Math.round(value), color: CATEGORY_COLORS[cat] };
    })
      .filter((c) => c.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [stats.monthExpenses]);

  // Chart 3: Income vs Expenses (last 4 weeks)
  const incomeVsExpenseData = useMemo(() => {
    const weeklyIncome = Math.round(profile.monthlyAllowance / 4);
    const weeks = [];
    for (let w = 3; w >= 0; w--) {
      const start = getDaysOffsetISO((w + 1) * 7 - 1);
      const end = getDaysOffsetISO(w * 7);
      const spent = expenses
        .filter((e) => e.date >= start && e.date <= end)
        .reduce((s, e) => s + e.amount, 0);
      weeks.push({
        week: w === 0 ? 'This Wk' : `${w}w ago`,
        allowance: weeklyIncome,
        spent: Math.round(spent),
      });
    }
    return weeks;
  }, [expenses, profile.monthlyAllowance]);

  // Chart 4: Savings growth trajectory
  const savingsGrowthData = useMemo(() => {
    const monthlySavedEst = Math.max(0, Math.round(profile.monthlyAllowance - stats.totalSpent));
    const current = stats.totalGoalSaved;
    const months = ['M-3', 'M-2', 'M-1', 'Now', 'Next Mo', '+2 Mo'];
    const base = Math.max(0, current - monthlySavedEst * 1.5);
    return months.map((label, idx) => ({
      label,
      savings: Math.max(
        0,
        Math.round(idx <= 3 ? base + (current - base) * (idx / 3) : current + (monthlySavedEst || profile.savingsTarget) * (idx - 3))
      ),
    }));
  }, [profile.monthlyAllowance, profile.savingsTarget, stats.totalGoalSaved, stats.totalSpent]);

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Good morning' : greetingHour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = profile.displayName.split(' ')[0] || 'Student';
  const topLeak = leaks[0];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting + Financial Health Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-emerald-700 mb-1">
            {profile.livingType} · {profile.currency} · {profile.streakDays}-day streak
          </p>
          <h2 className="font-display font-bold text-2xl text-slate-900 tracking-tight">
            {greeting}, {firstName}
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-xl">{health.summary}</p>
        </div>

        <div className="flex items-center gap-5 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-6">
          <div>
            <p className="text-xs text-slate-500">Financial Health</p>
            <p className="font-display font-bold text-3xl text-slate-900 tabular-nums leading-tight mt-0.5">
              {health.score}
              <span className="text-sm font-medium text-slate-400"> / 100</span>
            </p>
            <p
              className={`text-xs font-medium mt-0.5 ${
                health.score >= 80
                  ? 'text-emerald-700'
                  : health.score >= 60
                  ? 'text-amber-700'
                  : 'text-rose-700'
              }`}
            >
              {health.label}
            </p>
          </div>
          <div className="w-16 h-16 relative flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#e2e8f0" strokeWidth="6" />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke={health.score >= 80 ? '#059669' : health.score >= 60 ? '#d97706' : '#dc2626'}
                strokeWidth="6"
                strokeDasharray={`${(health.score / 100) * 163.36} 163.36`}
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Empty State Helper Banner (Load real sample dataset or log first expense) */}
      {expenses.length === 0 && (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-slate-900">Start tracking your pocket money</h3>
            <p className="text-sm text-slate-600 mt-1">
              Log your first expense manually, or load a sample college student dataset (10 transactions, 3 goals, 4 subscriptions) to explore charts and the recurring leak detector right away.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onQuickAddExpense}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Log First Expense
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              disabled={sampleLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-sm font-medium hover:bg-emerald-50 transition-colors disabled:opacity-60"
            >
              {sampleLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Load Sample Data
            </button>
          </div>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Monthly Allowance</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1.5">
            {formatMoney(profile.monthlyAllowance, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Weekly target {formatMoney(profile.weeklyAllowanceTarget, currency)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Spent</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1.5">
            {formatMoney(stats.totalSpent, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            {Math.round(stats.budgetPct)}% of monthly allowance
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Remaining Balance</p>
          <p
            className={`font-display text-2xl font-bold tabular-nums mt-1.5 ${
              stats.remaining < 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {formatMoney(stats.remaining, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 inline-flex items-center gap-1">
            {stats.remaining >= 0 ? (
              <>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                Safe buffer remaining
              </>
            ) : (
              <>
                <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
                Over monthly budget
              </>
            )}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Savings</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1.5">
            {formatMoney(stats.totalGoalSaved, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            {Math.round(stats.goalPct)}% across {goals.length} goal(s)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:col-span-2 xl:col-span-1">
          <p className="text-xs font-medium text-slate-500">Daily Average</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1.5">
            {formatMoney(stats.dailyAvg, currency)}
          </p>
          <p className="text-xs text-slate-500 mt-2 tabular-nums">
            Limit {formatMoney(profile.dailyLimit, currency)} / day
          </p>
        </div>
      </div>

      {/* Progress Bars Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-semibold text-slate-900">Monthly Budget Progress</span>
            <span className="tabular-nums text-slate-600">
              {formatMoney(stats.totalSpent, currency)} / {formatMoney(profile.monthlyAllowance, currency)}
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                stats.budgetPct >= 100
                  ? 'bg-rose-600'
                  : stats.budgetPct >= 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
              }`}
              style={{ width: `${Math.min(100, stats.budgetPct)}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {stats.budgetPct >= 100
              ? 'You exceeded your monthly budget—ask your AI Coach for a recovery plan.'
              : stats.budgetPct >= 80
              ? 'Approaching your monthly cap—slow down non-essential spending.'
              : 'Pacing comfortably inside your allowance.'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-semibold text-slate-900">Savings Goals Progress</span>
            <span className="tabular-nums text-slate-600">
              {formatMoney(stats.totalGoalSaved, currency)} / {formatMoney(stats.totalGoalTarget || profile.savingsTarget, currency)}
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, stats.goalPct)}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => onNavigate('goals')}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 mt-2 inline-flex items-center gap-1"
          >
            Manage goals <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900">Weekly Spending Trend</h3>
              <p className="text-xs text-slate-500">Last 7 days compared against your daily cap</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => formatMoney(Number(v ?? 0), currency)}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="limit" name="Daily Limit" stroke="#94a3b8" strokeDasharray="4 4" fill="none" strokeWidth={1.5} />
                <Area type="monotone" dataKey="spent" name="Spent" stroke="#059669" fill="url(#dashSpendGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-900">Monthly Spending Breakdown</h3>
            <p className="text-xs text-slate-500">Where your money went this month</p>
          </div>
          {categoryData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              No monthly expenses logged yet.
            </div>
          ) : (
            <div className="h-64 flex flex-col sm:flex-row items-center gap-4">
              <div className="w-44 h-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={44} outerRadius={70} paddingAngle={2}>
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatMoney(Number(v ?? 0), currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full space-y-2 overflow-y-auto max-h-56 pr-1">
                {categoryData.map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700 truncate">
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 font-medium ml-2">
                      {formatMoney(cat.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-900">Allowance vs Expenses</h3>
            <p className="text-xs text-slate-500">Weekly comparison over the past 4 weeks</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeVsExpenseData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => formatMoney(Number(v ?? 0), currency)}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="allowance" name="Weekly Allowance" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="spent" name="Spent" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-900">Savings Growth Projection</h3>
            <p className="text-xs text-slate-500">Trajectory based on current monthly pacing</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={savingsGrowthData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => formatMoney(Number(v ?? 0), currency)}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="savings"
                  name="Total Saved"
                  stroke="#0f172a"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#059669', strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Actionable Insights Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-amber-700 inline-flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5" /> Top Recurring Leak
            </p>
            {topLeak ? (
              <>
                <h3 className="font-semibold text-slate-900 mt-1.5">{topLeak.label}</h3>
                <p className="text-sm text-slate-600 mt-1">
                  {topLeak.count} transactions logged (~{formatMoney(topLeak.monthlyTotal, currency)}/mo). Cutting back saves up to{' '}
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatMoney(topLeak.potentialMonthlySaving, currency)}/month
                  </span>
                  .
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-600 mt-1.5">
                Keep logging purchases—we will automatically spot repeating micro-expenses here.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('recurring')}
            className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-900 whitespace-nowrap shrink-0 transition-colors"
          >
            Inspect Leaks
          </button>
        </div>

        <div className="bg-slate-900 text-white rounded-2xl p-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" /> AI Budget Coach
            </p>
            <h3 className="font-semibold mt-1.5">Need a plan for the rest of the month?</h3>
            <p className="text-sm text-slate-300 mt-1">
              Ask where you are overspending or test whether an upcoming purchase fits your budget.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('coach')}
            className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors"
          >
            Ask Coach
          </button>
        </div>
      </div>
    </div>
  );
}
