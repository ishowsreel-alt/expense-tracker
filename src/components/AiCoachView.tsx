import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Loader2,
  Send,
  ShoppingBag,
} from 'lucide-react';
import {
  formatMoney,
  getCurrencySymbol,
  getCurrentMonthPrefix,
  getDaysLeftInMonth,
} from '../lib/finance';
import {
  type ChatMessage,
  EXPENSE_CATEGORIES,
  type Expense,
  type RecurringLeak,
  type SavingsGoal,
  type Subscription,
  type UserProfile,
} from '../types';

interface AiCoachViewProps {
  profile: UserProfile;
  expenses: Expense[];
  goals: SavingsGoal[];
  subscriptions: Subscription[];
  leaks: RecurringLeak[];
}

interface AffordabilityResult {
  verdict: 'affordable' | 'cautious' | 'skip';
  headline: string;
  reasoning: string;
  dailyBudgetImpact: string;
  savingPlan: string;
}

export function AiCoachView({ profile, expenses, goals, subscriptions, leaks }: AiCoachViewProps) {
  const currency = profile.currency;
  const sym = getCurrencySymbol(currency);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi ${profile.displayName.split(' ')[0] || 'there'}! I have analyzed your latest allowance, transactions, subscriptions, and recurring patterns. Ask me anything about saving more this month or test whether a purchase fits your budget.`,
      timestamp: 'Just now',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Affordability checker state
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [affordBusy, setAffordBusy] = useState(false);
  const [affordError, setAffordError] = useState('');
  const [affordResult, setAffordResult] = useState<AffordabilityResult | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const financialContext = useMemo(() => {
    const monthPrefix = getCurrentMonthPrefix();
    const monthExpenses = expenses.filter((e) => e.date.startsWith(monthPrefix));
    const totalSpent = monthExpenses.reduce((s, e) => s + e.amount, 0);
    const essentialSpent = monthExpenses.filter((e) => e.isEssential).reduce((s, e) => s + e.amount, 0);
    const nonEssentialSpent = totalSpent - essentialSpent;
    const totalSavings = goals.reduce((s, g) => s + g.currentAmount, 0);
    const dayOfMonth = Math.max(1, new Date().getDate());

    return {
      studentName: profile.displayName,
      currency: profile.currency,
      currencySymbol: sym,
      monthlyAllowance: profile.monthlyAllowance,
      totalSpent,
      remainingBalance: profile.monthlyAllowance - totalSpent,
      totalSavings,
      dailyAverage: Math.round(totalSpent / dayOfMonth),
      dailyLimit: profile.dailyLimit,
      daysRemainingInMonth: getDaysLeftInMonth(),
      savingsTarget: profile.savingsTarget,
      essentialSpent,
      nonEssentialSpent,
      categoryBreakdown: EXPENSE_CATEGORIES.map((category) => ({
        category,
        spent: monthExpenses.filter((e) => e.category === category).reduce((s, e) => s + e.amount, 0),
        budget: profile.categoryBudgets?.[category] || 0,
      })).filter((c) => c.spent > 0 || c.budget > 0),
      recurringLeaks: leaks.slice(0, 6).map((l) => ({
        label: l.label,
        count: l.count,
        monthlyTotal: l.monthlyTotal,
        yearlyEstimate: l.yearlyEstimate,
        potentialMonthlySaving: l.potentialMonthlySaving,
      })),
      subscriptions: subscriptions
        .filter((s) => s.active)
        .map((s) => ({
          name: s.name,
          monthlyCost: s.monthlyCost,
          usageFrequency: s.usageFrequency,
        })),
      goals: goals.map((g) => ({
        name: g.name,
        targetAmount: g.targetAmount,
        currentAmount: g.currentAmount,
        targetDate: g.targetDate,
      })),
      recentExpenses: expenses.slice(0, 15).map((e) => ({
        description: e.description,
        category: e.category,
        amount: e.amount,
        date: e.date,
        isEssential: e.isEssential,
      })),
    };
  }, [profile, expenses, goals, subscriptions, leaks, sym]);

  // Live computed data-backed observations
  const quickInsights = useMemo(() => {
    const insights: string[] = [];
    const foodBudget = profile.categoryBudgets?.['Food & Snacks'] || 0;
    const foodSpent = financialContext.categoryBreakdown.find((c) => c.category === 'Food & Snacks')?.spent || 0;
    if (foodBudget > 0 && foodSpent > 0) {
      insights.push(`You have used ${Math.round((foodSpent / foodBudget) * 100)}% of your Food & Snacks budget this month.`);
    }
    if (leaks.length > 0) {
      insights.push(
        `Small recurring purchases add up to ${formatMoney(leaks.reduce((s, l) => s + l.monthlyTotal, 0), currency)}/month.`
      );
    }
    const unusedSubTotal = subscriptions
      .filter((s) => s.active && (s.usageFrequency === 'Rarely' || s.usageFrequency === 'Unused'))
      .reduce((s, x) => s + x.monthlyCost, 0);
    if (unusedSubTotal > 0) {
      insights.push(`You can save ${formatMoney(unusedSubTotal, currency)}/month by cancelling rarely-used subscriptions.`);
    }
    if (insights.length === 0) {
      insights.push(
        `At your current pace, you have ${formatMoney(financialContext.remainingBalance, currency)} left for ${financialContext.daysRemainingInMonth} days.`
      );
    }
    return insights.slice(0, 3);
  }, [financialContext, leaks, subscriptions, profile.categoryBudgets, currency]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/coach/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          context: financialContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach AI coach.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setLoading(false);
    }
  };

  const handleAffordabilityCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(itemPrice);
    if (!itemName.trim() || !Number.isFinite(price) || price <= 0) return;

    setAffordBusy(true);
    setAffordError('');
    setAffordResult(null);

    try {
      const res = await fetch('/api/coach/affordability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: itemName.trim(),
          price,
          context: financialContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate purchase.');
      }
      setAffordResult(data as AffordabilityResult);
    } catch (err) {
      setAffordError(err instanceof Error ? err.message : 'Could not evaluate purchase.');
    } finally {
      setAffordBusy(false);
    }
  };

  const quickPrompts = [
    `How can I save ${formatMoney(currency === 'INR' ? 2000 : 100, currency)} this month?`,
    'Where am I wasting money right now?',
    'How much should I spend daily for the rest of the month?',
    'How can I reduce my food expenses?',
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
      {/* Main Chat Panel */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl flex flex-col min-h-[600px] max-h-[76vh]">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-sm text-slate-900">PocketWise AI Coach</h2>
            <p className="text-xs text-slate-500">
              Grounded in your {expenses.length} transactions & {formatMoney(profile.monthlyAllowance, currency)} monthly allowance
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-900'
                }`}
              >
                {msg.content}
                <p
                  className={`text-[10px] mt-1.5 ${
                    msg.role === 'user' ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {msg.timestamp}
                </p>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 text-slate-600 rounded-2xl px-4 py-3 text-sm inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                Analyzing your real budget data...
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-xs font-medium text-slate-700 transition-colors disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about your spending, savings, or allowance..."
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Right Insights + Affordability Checker */}
      <div className="lg:col-span-4 space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h3 className="font-semibold text-sm text-slate-900 mb-3">Live Spending Observations</h3>
          <ul className="space-y-3">
            {quickInsights.map((ins, i) => (
              <li key={i} className="text-xs text-slate-700 leading-relaxed pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                {ins}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <h3 className="font-semibold text-sm text-slate-900">Can I Afford This?</h3>
          </div>
          <p className="text-xs text-slate-500">
            Check the impact of an impulse purchase before tapping buy.
          </p>

          <form onSubmit={handleAffordabilityCheck} className="space-y-3">
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Item (e.g., Running shoes)"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <input
              type="number"
              required
              min={1}
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
              placeholder={`Price (${sym})`}
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="submit"
              disabled={affordBusy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60"
            >
              {affordBusy && <Loader2 className="w-4 h-4 animate-spin" />}
              Evaluate Purchase
            </button>
          </form>

          {affordError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
              {affordError}
            </p>
          )}

          {affordResult && (
            <div
              className={`rounded-xl p-4 border text-xs space-y-2 ${
                affordResult.verdict === 'affordable'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : affordResult.verdict === 'cautious'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <p className="font-semibold flex items-center gap-1.5 uppercase tracking-wide text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {affordResult.verdict === 'affordable'
                  ? 'Safe to Buy'
                  : affordResult.verdict === 'cautious'
                  ? 'Wait & Plan'
                  : 'Skip for Now'}
              </p>
              <p className="font-semibold text-sm">{affordResult.headline}</p>
              <p className="leading-relaxed opacity-90">{affordResult.reasoning}</p>
              <p className="pt-2 border-t border-current/10">
                <strong>Budget impact:</strong> {affordResult.dailyBudgetImpact}
              </p>
              <p>
                <strong>Saving plan:</strong> {affordResult.savingPlan}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
