import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CURRENCY_META,
  type CurrencyCode,
  EXPENSE_CATEGORIES,
  type Expense,
  type ExpenseCategory,
  type RecurringLeak,
  type SavingsGoal,
  type SmartNotification,
  type Subscription,
  type UserProfile,
} from '../types';

export function formatMoney(amount: number, currency: CurrencyCode = 'INR', compact = false): string {
  const meta = CURRENCY_META[currency] || CURRENCY_META.INR;
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: compact && Math.abs(safe) >= 1000 ? 1 : 0,
      notation: compact && Math.abs(safe) >= 100000 ? 'compact' : 'standard',
    }).format(safe);
  } catch {
    return `${meta.symbol}${Math.round(safe).toLocaleString()}`;
  }
}

export function getCurrencySymbol(currency: CurrencyCode = 'INR'): string {
  return (CURRENCY_META[currency] || CURRENCY_META.INR).symbol;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysOffsetISO(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysFutureISO(daysAhead: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysAhead);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysLeftInMonth(): number {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(0, lastDay - now.getDate());
}

export function getCurrentMonthPrefix(): string {
  return getTodayISO().slice(0, 7);
}

export function getDefaultCategoryBudgets(monthlyAllowance: number): Record<ExpenseCategory, number> {
  const base = Math.max(monthlyAllowance, 1000);
  return {
    'Food & Snacks': Math.round(base * 0.24),
    'Coffee & Drinks': Math.round(base * 0.08),
    Transportation: Math.round(base * 0.1),
    Shopping: Math.round(base * 0.1),
    Entertainment: Math.round(base * 0.08),
    Subscriptions: Math.round(base * 0.06),
    Education: Math.round(base * 0.12),
    Accommodation: Math.round(base * 0.16),
    Other: Math.round(base * 0.06),
  };
}

export function normalizeExpenseLabel(description: string, category: ExpenseCategory): string {
  const clean = description
    .toLowerCase()
    .replace(/[0-9]+/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (clean.includes('coffee') || clean.includes('latte') || clean.includes('chai') || clean.includes('cafe') || clean.includes('starbucks')) {
    return 'Daily Coffee & Drinks';
  }
  if (clean.includes('zomato') || clean.includes('swiggy') || clean.includes('uber eats') || clean.includes('doordash') || clean.includes('delivery')) {
    return 'Food Delivery Orders';
  }
  if (clean.includes('snack') || clean.includes('canteen') || clean.includes('chips') || clean.includes('maggi') || clean.includes('burger')) {
    return 'Snacks Between Classes';
  }
  if (clean.includes('netflix') || clean.includes('spotify') || clean.includes('youtube') || clean.includes('prime') || clean.includes('hulu')) {
    return 'Streaming Subscriptions';
  }
  if (clean.includes('uber') || clean.includes('ola') || clean.includes('rapido') || clean.includes('lyft') || clean.includes('auto')) {
    return 'Ride-Hailing & Cab Trips';
  }
  if (clean.includes('amazon') || clean.includes('flipkart') || clean.includes('myntra') || clean.includes('app')) {
    return 'Online Shopping & Apps';
  }
  if (clean.includes('game') || clean.includes('steam') || clean.includes('playstation') || clean.includes('valorant')) {
    return 'Gaming & Digital Purchases';
  }

  const words = clean.split(' ').filter((w) => w.length > 2).slice(0, 3);
  if (words.length > 0) {
    return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }
  return category;
}

export function detectRecurringExpenses(expenses: Expense[]): RecurringLeak[] {
  const groups = new Map<string, { label: string; category: ExpenseCategory; items: Expense[] }>();

  for (const exp of expenses) {
    if (exp.category === 'Accommodation' || exp.category === 'Education') continue;
    const label = normalizeExpenseLabel(exp.description, exp.category);
    const key = `${label.toLowerCase()}__${exp.category}`;
    const current = groups.get(key);
    if (current) {
      current.items.push(exp);
    } else {
      groups.set(key, { label, category: exp.category, items: [exp] });
    }
  }

  const leaks: RecurringLeak[] = [];

  for (const [key, group] of groups.entries()) {
    const count = group.items.length;
    if (count < 2 && group.category !== 'Subscriptions' && group.category !== 'Coffee & Drinks') {
      continue;
    }

    const totalSpent = group.items.reduce((sum, item) => sum + item.amount, 0);
    const avgAmount = totalSpent / count;

    // Normalize timeframe across observed span (min 7 days, capped at 30 days)
    const dates = group.items.map((i) => new Date(i.date + 'T00:00:00').getTime()).filter(Number.isFinite);
    const spanDays =
      dates.length > 1
        ? Math.max(7, Math.min(30, Math.round((Math.max(...dates) - Math.min(...dates)) / 86400000) + 1))
        : 30;
    const monthlyMultiplier = count >= 2 && spanDays < 21 ? 30 / spanDays : 1;
    const monthlyTotal = Math.round(totalSpent * monthlyMultiplier);
    const weeklyTotal = Math.round(monthlyTotal / 4.33);
    const yearlyEstimate = monthlyTotal * 12;

    const estMonthlyCount = Math.max(count, Math.round(count * monthlyMultiplier));
    const suggestedTargetCount = Math.max(1, Math.floor(estMonthlyCount * 0.55));
    const savedVisits = Math.max(0, estMonthlyCount - suggestedTargetCount);
    const potentialMonthlySaving = Math.round(savedVisits * avgAmount);
    const potentialYearlySaving = potentialMonthlySaving * 12;

    leaks.push({
      key,
      label: group.label,
      category: group.category,
      count,
      avgAmount: Math.round(avgAmount),
      totalSpent: Math.round(totalSpent),
      weeklyTotal,
      monthlyTotal,
      yearlyEstimate,
      suggestedTargetCount,
      potentialMonthlySaving,
      potentialYearlySaving,
      sampleTransactions: group.items.slice(0, 5),
    });
  }

  return leaks.sort((a, b) => b.potentialMonthlySaving - a.potentialMonthlySaving);
}

export interface HealthScoreResult {
  score: number;
  label: 'Strong' | 'Steady' | 'Needs Focus' | 'At Risk';
  summary: string;
  factors: { name: string; score: number; max: number; note: string }[];
}

export function calculateFinancialHealthScore(
  profile: UserProfile,
  expenses: Expense[],
  goals: SavingsGoal[],
  subscriptions: Subscription[]
): HealthScoreResult {
  const monthPrefix = getCurrentMonthPrefix();
  const monthExpenses = expenses.filter((e) => e.date.startsWith(monthPrefix));
  const totalSpent = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const essentialSpent = monthExpenses.filter((e) => e.isEssential).reduce((s, e) => s + e.amount, 0);
  const allowance = Math.max(profile.monthlyAllowance, 1);

  const spendRatio = totalSpent / allowance;
  const budgetScore =
    spendRatio <= 0.65 ? 30 : spendRatio <= 0.85 ? 24 : spendRatio <= 1.0 ? 15 : 5;

  const totalGoalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const impliedSaved = Math.max(0, allowance - totalSpent);
  const savingsRate = Math.min(1, (impliedSaved + totalGoalSaved * 0.2) / allowance);
  const savingsScore = Math.round(Math.min(25, savingsRate * 65));

  const essentialRatio = totalSpent > 0 ? essentialSpent / totalSpent : 0.7;
  const mixScore =
    essentialRatio >= 0.65 ? 20 : essentialRatio >= 0.5 ? 14 : essentialRatio >= 0.35 ? 9 : 4;

  const unusedSubs = subscriptions.filter(
    (s) => s.active && (s.usageFrequency === 'Rarely' || s.usageFrequency === 'Unused')
  ).length;
  const subScore = Math.max(2, 15 - unusedSubs * 5);

  const streakScore = Math.min(10, Math.round(profile.streakDays * 1.5));

  const score = Math.max(0, Math.min(100, budgetScore + savingsScore + mixScore + subScore + streakScore));

  let label: HealthScoreResult['label'] = 'Strong';
  let summary = 'Your allowance pacing and saving habits are in great shape.';
  if (score < 45) {
    label = 'At Risk';
    summary = 'Spending is outpacing your allowance. Review recurring leaks and pause extras.';
  } else if (score < 65) {
    label = 'Needs Focus';
    summary = 'Small repeated expenses are eating into your savings target this month.';
  } else if (score < 82) {
    label = 'Steady';
    summary = 'Solid progress—trimming 1–2 non-essential habits can boost your score above 85.';
  }

  return {
    score,
    label,
    summary,
    factors: [
      {
        name: 'Budget Adherence',
        score: budgetScore,
        max: 30,
        note: `${Math.round(spendRatio * 100)}% of monthly allowance used`,
      },
      {
        name: 'Savings Momentum',
        score: savingsScore,
        max: 25,
        note: `${Math.round(Math.max(0, allowance - totalSpent))} unspent buffer`,
      },
      {
        name: 'Essential Ratio',
        score: mixScore,
        max: 20,
        note: `${Math.round(essentialRatio * 100)}% essential spending`,
      },
      {
        name: 'Subscription Hygiene',
        score: subScore,
        max: 15,
        note: unusedSubs === 0 ? 'All active plans used regularly' : `${unusedSubs} underused plan(s)`,
      },
      {
        name: 'Habit Streak',
        score: streakScore,
        max: 10,
        note: `${profile.streakDays}-day tracking streak`,
      },
    ],
  };
}

export function generateSmartNotifications(
  profile: UserProfile,
  expenses: Expense[],
  goals: SavingsGoal[],
  subscriptions: Subscription[],
  leaks: RecurringLeak[]
): SmartNotification[] {
  const list: SmartNotification[] = [];
  const today = getTodayISO();
  const symCurrency = profile.currency;

  const todaySpent = expenses.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);
  if (profile.dailyLimit > 0 && todaySpent >= profile.dailyLimit * 0.8) {
    list.push({
      id: 'daily-limit',
      tone: todaySpent >= profile.dailyLimit ? 'rose' : 'amber',
      title: todaySpent >= profile.dailyLimit ? 'Daily spending limit reached' : 'Daily limit almost reached',
      message: `You spent ${formatMoney(todaySpent, symCurrency)} today against your ${formatMoney(profile.dailyLimit, symCurrency)} daily limit.`,
    });
  }

  const weekAgo = getDaysOffsetISO(6);
  const weekSpent = expenses.filter((e) => e.date >= weekAgo).reduce((s, e) => s + e.amount, 0);
  if (profile.weeklyLimit > 0 && weekSpent < profile.weeklyLimit * 0.8) {
    const saved = Math.max(0, profile.weeklyLimit - weekSpent);
    list.push({
      id: 'weekly-saving',
      tone: 'emerald',
      title: `You saved ${formatMoney(saved, symCurrency)} this week`,
      message: `Staying under your ${formatMoney(profile.weeklyLimit, symCurrency)} weekly budget keeps you ahead of target.`,
    });
  }

  const upcomingSub = subscriptions.find((s) => {
    if (!s.active) return false;
    const diffDays = Math.ceil((new Date(s.renewalDate + 'T00:00:00').getTime() - Date.now()) / 86400000);
    return diffDays >= 0 && diffDays <= 7;
  });
  if (upcomingSub) {
    list.push({
      id: `sub-renew-${upcomingSub.id}`,
      tone: 'amber',
      title: `${upcomingSub.name} renewal coming up`,
      message: `${formatMoney(upcomingSub.monthlyCost, symCurrency)} renews on ${upcomingSub.renewalDate}. Usage: ${upcomingSub.usageFrequency}.`,
    });
  }

  const monthPrefix = getCurrentMonthPrefix();
  const catTotals = new Map<ExpenseCategory, number>();
  for (const e of expenses.filter((x) => x.date.startsWith(monthPrefix))) {
    catTotals.set(e.category, (catTotals.get(e.category) || 0) + e.amount);
  }
  for (const cat of EXPENSE_CATEGORIES) {
    const cap = profile.categoryBudgets?.[cat] || 0;
    const spent = catTotals.get(cat) || 0;
    if (cap > 0 && spent >= cap * 0.85) {
      list.push({
        id: `cat-cap-${cat}`,
        tone: spent > cap ? 'rose' : 'amber',
        title: spent > cap ? `${cat} budget exceeded` : `${cat} nearing cap`,
        message: `${formatMoney(spent, symCurrency)} spent of ${formatMoney(cap, symCurrency)} allocated.`,
        category: cat,
      });
    }
  }

  const nearGoal = goals.find((g) => !g.completed && g.targetAmount > 0 && g.currentAmount / g.targetAmount >= 0.75);
  if (nearGoal) {
    const remaining = Math.max(0, nearGoal.targetAmount - nearGoal.currentAmount);
    list.push({
      id: `goal-near-${nearGoal.id}`,
      tone: 'emerald',
      title: `Close to "${nearGoal.name}"`,
      message: `Only ${formatMoney(remaining, symCurrency)} left to reach ${formatMoney(nearGoal.targetAmount, symCurrency)}.`,
    });
  }

  if (leaks.length > 0 && leaks[0].potentialMonthlySaving > 0) {
    const top = leaks[0];
    list.push({
      id: `leak-${top.key}`,
      tone: 'slate',
      title: `Recurring pattern: ${top.label}`,
      message: `${top.count} purchases logged. Trimming back could save ${formatMoney(top.potentialMonthlySaving, symCurrency)}/month.`,
    });
  }

  return list.slice(0, 6);
}

export function exportExpensesCSV(expenses: Expense[], currency: CurrencyCode, fileName = 'pocketwise-report.csv'): void {
  const headers = ['Date', 'Description', 'Category', `Amount (${currency})`, 'Type', 'Payment Method'];
  const rows = expenses.map((e) => [
    e.date,
    `"${e.description.replace(/"/g, '""')}"`,
    `"${e.category}"`,
    e.amount.toFixed(2),
    e.isEssential ? 'Essential' : 'Non-Essential',
    e.paymentMethod,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportFinancialReportPDF(
  profile: UserProfile,
  expenses: Expense[],
  goals: SavingsGoal[],
  subscriptions: Subscription[],
  leaks: RecurringLeak[]
): void {
  const doc = new jsPDF();
  const sym = getCurrencySymbol(profile.currency);
  const fmt = (n: number) => `${profile.currency} ${Math.round(n).toLocaleString()}`;

  const monthPrefix = getCurrentMonthPrefix();
  const monthExpenses = expenses.filter((e) => e.date.startsWith(monthPrefix));
  const totalSpent = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const remaining = profile.monthlyAllowance - totalSpent;
  const totalSavings = goals.reduce((s, g) => s + g.currentAmount, 0);

  doc.setFillColor(5, 150, 105);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('PocketWise Financial Report', 14, 14);
  doc.setFontSize(10);
  doc.text(`${profile.displayName}  ·  Generated ${getTodayISO()}  ·  Currency: ${profile.currency} (${sym})`, 14, 22);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text('Monthly Snapshot', 14, 40);

  autoTable(doc, {
    startY: 44,
    head: [['Metric', 'Value']],
    body: [
      ['Monthly Allowance', fmt(profile.monthlyAllowance)],
      ['Total Spent (This Month)', fmt(totalSpent)],
      ['Remaining Balance', fmt(remaining)],
      ['Total Saved in Goals', fmt(totalSavings)],
      ['Active Monthly Subscriptions', fmt(subscriptions.filter((s) => s.active).reduce((a, s) => a + s.monthlyCost, 0))],
      ['Potential Recurring Savings / Mo', fmt(leaks.reduce((a, l) => a + l.potentialMonthlySaving, 0))],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42] },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 95;
  doc.setFontSize(12);
  doc.text('Recent Transactions', 14, afterSummaryY + 12);

  autoTable(doc, {
    startY: afterSummaryY + 16,
    head: [['Date', 'Description', 'Category', 'Type', 'Amount']],
    body: expenses.slice(0, 30).map((e) => [
      e.date,
      e.description,
      e.category,
      e.isEssential ? 'Essential' : 'Non-Essential',
      fmt(e.amount),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`pocketwise-report-${getTodayISO()}.pdf`);
}

export function buildSampleStudentDataset(currency: CurrencyCode) {
  const isINR = currency === 'INR';
  const scale = isINR ? 1 : 0.015;
  const r = (n: number) => Math.max(1, Math.round(n * scale));

  const expenses: Omit<Expense, 'id' | 'userId' | 'createdAt' | 'updatedAt'>[] = [
    { amount: r(60), category: 'Coffee & Drinks', description: 'Campus cafe iced coffee', date: getDaysOffsetISO(0), isEssential: false, paymentMethod: 'UPI' },
    { amount: r(240), category: 'Food & Snacks', description: 'Swiggy late night food delivery', date: getDaysOffsetISO(1), isEssential: false, paymentMethod: 'UPI' },
    { amount: r(60), category: 'Coffee & Drinks', description: 'Campus cafe iced coffee', date: getDaysOffsetISO(2), isEssential: false, paymentMethod: 'UPI' },
    { amount: r(45), category: 'Food & Snacks', description: 'Canteen samosa & snacks between classes', date: getDaysOffsetISO(2), isEssential: false, paymentMethod: 'Cash' },
    { amount: r(180), category: 'Transportation', description: 'Metro card weekly recharge', date: getDaysOffsetISO(3), isEssential: true, paymentMethod: 'Card' },
    { amount: r(60), category: 'Coffee & Drinks', description: 'Campus cafe iced coffee', date: getDaysOffsetISO(4), isEssential: false, paymentMethod: 'UPI' },
    { amount: r(290), category: 'Food & Snacks', description: 'Zomato biryani delivery order', date: getDaysOffsetISO(5), isEssential: false, paymentMethod: 'UPI' },
    { amount: r(650), category: 'Education', description: 'Data structures textbook & prints', date: getDaysOffsetISO(6), isEssential: true, paymentMethod: 'Card' },
    { amount: r(3200), category: 'Accommodation', description: 'Monthly hostel mess & utilities', date: getDaysOffsetISO(8), isEssential: true, paymentMethod: 'Bank Transfer' },
    { amount: r(890), category: 'Shopping', description: 'Amazon impulse gadgets & cable', date: getDaysOffsetISO(10), isEssential: false, paymentMethod: 'Card' },
  ];

  const goals: Omit<SavingsGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt'>[] = [
    { name: 'New Study Laptop', targetAmount: r(45000), currentAmount: r(18500), targetDate: getDaysFutureISO(150), category: 'Laptop', completed: false },
    { name: 'Goa Semester Break Trip', targetAmount: r(12000), currentAmount: r(9200), targetDate: getDaysFutureISO(45), category: 'Trip', completed: false },
    { name: 'Student Emergency Fund', targetAmount: r(15000), currentAmount: r(6000), targetDate: getDaysFutureISO(120), category: 'Emergency Fund', completed: false },
  ];

  const subscriptions: Omit<Subscription, 'id' | 'userId' | 'createdAt' | 'updatedAt'>[] = [
    { name: 'Spotify Student', monthlyCost: r(59), billingCycle: 'Monthly', renewalDate: getDaysFutureISO(4), usageFrequency: 'Daily', category: 'Music', active: true },
    { name: 'Netflix Basic', monthlyCost: r(199), billingCycle: 'Monthly', renewalDate: getDaysFutureISO(12), usageFrequency: 'Rarely', category: 'Streaming', active: true },
    { name: 'YouTube Premium', monthlyCost: r(89), billingCycle: 'Monthly', renewalDate: getDaysFutureISO(18), usageFrequency: 'Daily', category: 'Streaming', active: true },
    { name: 'Game Pass', monthlyCost: r(349), billingCycle: 'Monthly', renewalDate: getDaysFutureISO(6), usageFrequency: 'Unused', category: 'Gaming', active: true },
  ];

  return { expenses, goals, subscriptions };
}
