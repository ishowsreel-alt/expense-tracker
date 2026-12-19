export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AUD' | 'CAD';

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; label: string; locale: string }> = {
  INR: { symbol: '₹', label: 'Indian Rupee (INR)', locale: 'en-IN' },
  USD: { symbol: '$', label: 'US Dollar (USD)', locale: 'en-US' },
  EUR: { symbol: '€', label: 'Euro (EUR)', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'British Pound (GBP)', locale: 'en-GB' },
  AUD: { symbol: 'A$', label: 'Australian Dollar (AUD)', locale: 'en-AU' },
  CAD: { symbol: 'C$', label: 'Canadian Dollar (CAD)', locale: 'en-CA' },
};

export const EXPENSE_CATEGORIES = [
  'Food & Snacks',
  'Coffee & Drinks',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Subscriptions',
  'Education',
  'Accommodation',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const PAYMENT_METHODS = ['UPI', 'Card', 'Cash', 'Bank Transfer', 'Wallet'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const LIVING_TYPES = ['Hostel', 'Dorm', 'Shared Apartment', 'With Family', 'Off-Campus'] as const;
export type LivingType = (typeof LIVING_TYPES)[number];

export const GOAL_CATEGORIES = ['Laptop', 'Smartphone', 'Trip', 'Emergency Fund', 'College', 'Custom'] as const;
export type GoalCategory = (typeof GOAL_CATEGORIES)[number];

export const SUB_CATEGORIES = ['Streaming', 'Music', 'Gaming', 'Learning', 'Productivity', 'Other'] as const;
export type SubCategory = (typeof SUB_CATEGORIES)[number];

export const SUB_USAGE = ['Daily', 'Weekly', 'Rarely', 'Unused'] as const;
export type SubUsage = (typeof SUB_USAGE)[number];

export const BILLING_CYCLES = ['Monthly', 'Quarterly', 'Yearly'] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const GROUP_TYPES = ['Hostel Bill', 'Trip', 'Food Split', 'Study Group', 'Other'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  college: string;
  livingType: LivingType;
  currency: CurrencyCode;
  monthlyAllowance: number;
  weeklyAllowanceTarget: number;
  savingsTarget: number;
  emergencyFundTarget: number;
  dailyLimit: number;
  weeklyLimit: number;
  categoryBudgets: Record<ExpenseCategory, number>;
  points: number;
  streakDays: number;
  leaderboardPublic: boolean;
  onboardingComplete: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: string; // YYYY-MM-DD
  isEssential: boolean;
  paymentMethod: PaymentMethod;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  category: GoalCategory;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subscription {
  id: string;
  userId: string;
  name: string;
  monthlyCost: number;
  billingCycle: BillingCycle;
  renewalDate: string;
  usageFrequency: SubUsage;
  category: SubCategory;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChallengeProgress {
  id: string;
  userId: string;
  challengeKey: string;
  title: string;
  targetDays: number;
  progressDays: number;
  points: number;
  status: 'active' | 'completed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SplitParticipant {
  name: string;
  share: number;
  paid: number;
}

export interface GroupSplit {
  id: string;
  userId: string;
  title: string;
  groupType: GroupType;
  totalAmount: number;
  paidBy: string;
  participants: SplitParticipant[];
  settled: boolean;
  date: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  alias: string;
  points: number;
  streakDays: number;
  badgesCount: number;
  savingsRatePct: number;
  updatedAt?: unknown;
}

export interface RecurringLeak {
  key: string;
  label: string;
  category: ExpenseCategory;
  count: number;
  avgAmount: number;
  totalSpent: number;
  weeklyTotal: number;
  monthlyTotal: number;
  yearlyEstimate: number;
  suggestedTargetCount: number;
  potentialMonthlySaving: number;
  potentialYearlySaving: number;
  sampleTransactions: Expense[];
}

export interface SmartNotification {
  id: string;
  tone: 'emerald' | 'amber' | 'rose' | 'slate';
  title: string;
  message: string;
  category?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type AppPage =
  | 'landing'
  | 'signup'
  | 'login'
  | 'dashboard'
  | 'expenses'
  | 'budgets'
  | 'coach'
  | 'goals'
  | 'recurring'
  | 'subscriptions'
  | 'reports'
  | 'challenges'
  | 'profile';

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'Food & Snacks': '#059669',
  'Coffee & Drinks': '#d97706',
  Transportation: '#0284c7',
  Shopping: '#7c3aed',
  Entertainment: '#db2777',
  Subscriptions: '#4f46e5',
  Education: '#0f766e',
  Accommodation: '#0f172a',
  Other: '#64748b',
};

export interface ChallengeTemplate {
  key: string;
  title: string;
  description: string;
  frequency: 'Daily' | 'Weekly';
  targetDays: number;
  points: number;
  badgeName: string;
}

export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    key: 'no_spend_day',
    title: 'Zero Unnecessary Spend Day',
    description: 'Avoid all non-essential impulse purchases for one full day.',
    frequency: 'Daily',
    targetDays: 1,
    points: 60,
    badgeName: 'Impulse Guard',
  },
  {
    key: 'skip_coffee_3d',
    title: 'Brew at Home for 3 Days',
    description: 'Skip café coffee runs and save the difference toward your goal.',
    frequency: 'Daily',
    targetDays: 3,
    points: 120,
    badgeName: 'Roast Saver',
  },
  {
    key: 'save_daily_target',
    title: 'Save Daily Mini-Goal',
    description: 'Set aside a small fixed amount (like ₹100 / $5) every day for 5 days.',
    frequency: 'Daily',
    targetDays: 5,
    points: 150,
    badgeName: 'Steady Builder',
  },
  {
    key: 'no_food_delivery_wk',
    title: 'No Food Delivery Week',
    description: 'Use hostel mess, campus canteen, or home cooking all week.',
    frequency: 'Weekly',
    targetDays: 7,
    points: 250,
    badgeName: 'Delivery Detox',
  },
  {
    key: 'track_every_expense_7d',
    title: '7-Day Expense Tracking Streak',
    description: 'Log every single purchase—even tiny snacks—for 7 consecutive days.',
    frequency: 'Weekly',
    targetDays: 7,
    points: 200,
    badgeName: 'Ledger Pro',
  },
  {
    key: 'save_10pct_allowance',
    title: 'Save 10% of Allowance',
    description: 'Keep at least 10% of your monthly pocket money untouched.',
    frequency: 'Weekly',
    targetDays: 1,
    points: 300,
    badgeName: 'First 10%',
  },
];

export const GENERATED_ASSETS = {
  heroStudent: '/src/assets/images/hero_student_finance_1797666652718.jpg',
  goalLaptop: '/src/assets/images/goal_laptop_study_1797666655133.jpg',
  goalTrip: '/src/assets/images/goal_travel_trip_1797666658325.jpg',
};
