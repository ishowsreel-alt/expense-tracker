import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Repeat,
  ShieldCheck,
  Target,
  Trophy,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrandMark } from './BrandMark';
import { GENERATED_ASSETS } from '../types';

interface LandingPageProps {
  onStartManaging: () => void;
  onLogin: () => void;
  isAuthenticated: boolean;
}

const PREVIEW_WEEKLY = [
  { day: 'Mon', spent: 210, budget: 350 },
  { day: 'Tue', spent: 185, budget: 350 },
  { day: 'Wed', spent: 420, budget: 350 },
  { day: 'Thu', spent: 160, budget: 350 },
  { day: 'Fri', spent: 390, budget: 350 },
  { day: 'Sat', spent: 275, budget: 350 },
  { day: 'Sun', spent: 145, budget: 350 },
];

export function LandingPage({ onStartManaging, onLogin, isAuthenticated }: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [coffeePerWeek, setCoffeePerWeek] = useState(5);
  const [coffeePrice, setCoffeePrice] = useState(80);
  const [deliveryPerWeek, setDeliveryPerWeek] = useState(4);

  const leakCalc = useMemo(() => {
    const coffeeMonthly = Math.round(coffeePerWeek * 4.33 * coffeePrice);
    const deliveryMonthly = Math.round(deliveryPerWeek * 4.33 * 240);
    const totalMonthly = coffeeMonthly + deliveryMonthly;
    const cutCoffee = Math.max(1, Math.floor(coffeePerWeek * 0.4));
    const cutDelivery = Math.max(1, Math.floor(deliveryPerWeek * 0.35));
    const savedMonthly =
      Math.round((coffeePerWeek - cutCoffee) * 4.33 * coffeePrice) +
      Math.round((deliveryPerWeek - cutDelivery) * 4.33 * 240);
    return {
      totalMonthly,
      savedMonthly,
      savedYearly: savedMonthly * 12,
      cutCoffee,
      cutDelivery,
    };
  }, [coffeePerWeek, coffeePrice, deliveryPerWeek]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-md">
            <BrandMark />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#preview" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Preview
            </a>
            <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#leak-calculator" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Leak Detector
            </a>
            <a href="#coach" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              AI Coach
            </a>
          </nav>

          <button
            type="button"
            onClick={isAuthenticated ? onStartManaging : onLogin}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            {isAuthenticated ? 'Open Dashboard' : 'Start Managing'}
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-emerald-700 mb-4">
                Built for college students · Monthly allowance to real savings
              </p>
              <h1 className="font-display font-bold text-slate-900 tracking-tight leading-[1.08] text-[clamp(2.25rem,4.4vw,3.65rem)] max-w-2xl">
                Take Control of Your Money. Build Better Habits.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Small expenses add up. Learn where your money goes, stop unnecessary spending, and build a savings habit that lasts.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onStartManaging}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                >
                  Start Managing My Money
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>Supports INR, USD, EUR & GBP</span>
                <span aria-hidden="true">·</span>
                <span>Cloud-synced with Google Sign-In</span>
                <span aria-hidden="true">·</span>
                <span>Real AI spending advice</span>
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-100 min-h-[320px] lg:min-h-[460px]">
              {!heroImgFailed ? (
                <img
                  src={GENERATED_ASSETS.heroStudent}
                  alt="College student calmly managing her monthly budget at a sunlit desk"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-emerald-50 via-slate-50 to-slate-100 flex items-center justify-center p-10">
                  <Wallet className="w-16 h-16 text-emerald-600/40" />
                </div>
              )}

              {/* Scrim and live metric card */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-5 sm:p-6">
                <div className="grid grid-cols-3 gap-4 text-white">
                  <div>
                    <p className="text-xs text-slate-300">Monthly Allowance</p>
                    <p className="text-lg sm:text-xl font-semibold tabular-nums mt-0.5">₹12,000</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-300">Saved This Month</p>
                    <p className="text-lg sm:text-xl font-semibold tabular-nums text-emerald-300 mt-0.5">₹3,420</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-300">Health Score</p>
                    <p className="text-lg sm:text-xl font-semibold tabular-nums mt-0.5">86 / 100</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="py-5 pr-6">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">9 Categories</p>
              <p className="text-sm text-slate-500 mt-1">Tailored to hostel, food & study life</p>
            </div>
            <div className="py-5 lg:px-6">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">₹480–₹1,800</p>
              <p className="text-sm text-slate-500 mt-1">Typical monthly leak spotted early</p>
            </div>
            <div className="py-5 lg:px-6">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">6 Challenges</p>
              <p className="text-sm text-slate-500 mt-1">Daily & weekly saving streaks</p>
            </div>
            <div className="py-5 lg:pl-6">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">PDF & CSV</p>
              <p className="text-sm text-slate-500 mt-1">Instant monthly report exports</p>
            </div>
          </div>
        </section>

        {/* Interactive Dashboard Preview */}
        <section id="preview" className="bg-slate-50 border-y border-slate-200/80 py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-emerald-700 mb-2">Interactive Dashboard Preview</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                See where every rupee or dollar went this week
              </h2>
              <p className="text-slate-600 mt-2.5 text-base">
                One clear canvas combines weekly spending pace, savings goals, and recurring micro-expense warnings without cluttered bank jargon.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="font-semibold text-slate-900">Weekly Spending vs Daily Target</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Sample student allowance · ₹350 daily budget cap</p>
                  </div>
                  <p className="text-sm font-semibold text-emerald-700 tabular-nums">₹665 under weekly cap</p>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={PREVIEW_WEEKLY} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="previewSpendGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#059669" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="budget"
                        name="Daily Budget"
                        stroke="#94a3b8"
                        strokeDasharray="4 4"
                        fill="none"
                        strokeWidth={1.5}
                      />
                      <Area
                        type="monotone"
                        dataKey="spent"
                        name="Spent"
                        stroke="#059669"
                        fill="url(#previewSpendGrad)"
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
                <div>
                  <p className="text-xs font-medium text-amber-700">Recurring Expense Alert</p>
                  <h3 className="font-semibold text-slate-900 mt-1.5 leading-snug">
                    You spent ₹60 on coffee 18 times this month.
                  </h3>
                  <p className="text-sm text-slate-600 mt-2">
                    That adds up to <span className="font-semibold text-slate-900 tabular-nums">₹1,080</span>. Reducing this to 10 visits saves <span className="font-semibold text-emerald-700 tabular-nums">₹480/month</span> (₹5,760/year).
                  </p>
                </div>

                <div className="pt-5 border-t border-slate-100 space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-slate-900">Study Laptop Fund</span>
                      <span className="tabular-nums text-slate-600">₹18,500 / ₹45,000</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-600 rounded-full" style={{ width: '41%' }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-slate-900">Semester Break Trip</span>
                      <span className="tabular-nums text-slate-600">₹9,200 / ₹12,000</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-600 rounded-full" style={{ width: '77%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="features" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-emerald-700 mb-2">Core Capabilities</p>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
              Everything you need to stretch your pocket money further
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 border border-slate-200 rounded-2xl p-7 bg-white flex flex-col justify-between">
              <div>
                <Repeat className="w-6 h-6 text-emerald-600 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900">01. Recurring Expense Detector</h3>
                <p className="text-sm text-slate-600 mt-2 max-w-xl leading-relaxed">
                  Automatically groups repeated coffee runs, canteen snacks, late-night food delivery orders, ride-hailing trips, and micro app purchases so you see their real monthly and yearly impact.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Weekly leak</p>
                  <p className="font-semibold text-slate-900 tabular-nums mt-0.5">₹420 avg</p>
                </div>
                <div>
                  <p className="text-slate-500">Yearly projection</p>
                  <p className="font-semibold text-slate-900 tabular-nums mt-0.5">₹21,840</p>
                </div>
                <div>
                  <p className="text-slate-500">One-click plan</p>
                  <p className="font-semibold text-emerald-700 mt-0.5">Save 45%</p>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl p-7 bg-white flex flex-col justify-between">
              <div>
                <Bot className="w-6 h-6 text-emerald-600 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900">02. AI Budget Coach</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Ask real questions like &ldquo;Can I afford these shoes?&rdquo; or &ldquo;How do I save ₹2,000 this month?&rdquo; and get answers grounded in your actual spending log.
                </p>
              </div>
              <p className="mt-6 text-xs text-slate-500 pt-4 border-t border-slate-100">
                Personalized affordability verdicts
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl p-7 bg-white flex flex-col justify-between">
              <div>
                <Target className="w-6 h-6 text-emerald-600 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900">03. Savings Goals & Streaks</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Track goals for laptops, trips, or emergency funds with animated progress bars, daily challenges, earned badges, and an optional privacy-safe leaderboard.
                </p>
              </div>
              <p className="mt-6 text-xs text-slate-500 pt-4 border-t border-slate-100">
                Celebrate every milestone at 100%
              </p>
            </div>

            <div className="md:col-span-2 border border-slate-200 rounded-2xl p-7 bg-white flex flex-col justify-between">
              <div>
                <BarChart3 className="w-6 h-6 text-emerald-600 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900">04. Student Toolkit, Subscriptions & Reports</h3>
                <p className="text-sm text-slate-600 mt-2 max-w-xl leading-relaxed">
                  Split hostel bills or group trip budgets fairly, flag rarely-used Netflix or gaming subscriptions before they renew, calculate your emergency fund, and export PDF or CSV summaries anytime.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Hostel & trip split ledger
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Unused subscription alerts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> PDF & CSV exports
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Leak Calculator */}
        <section id="leak-calculator" className="bg-slate-900 text-white py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-emerald-400 mb-2">Interactive Leak Simulator</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white">
                How much do tiny habits cost in a semester?
              </h2>
              <p className="text-slate-300 mt-3 text-base leading-relaxed">
                Slide your typical weekly café drinks and food delivery orders to preview how much stays in your pocket with a realistic cutback.
              </p>

              <div className="mt-7 space-y-5">
                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-slate-200">Café coffee / drinks per week</span>
                    <span className="font-mono tabular-nums text-emerald-400">{coffeePerWeek}x</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    value={coffeePerWeek}
                    onChange={(e) => setCoffeePerWeek(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-slate-200">Average cup price</span>
                    <span className="font-mono tabular-nums text-emerald-400">₹{coffeePrice}</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={250}
                    step={10}
                    value={coffeePrice}
                    onChange={(e) => setCoffeePrice(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-slate-200">Food delivery orders per week (avg ₹240)</span>
                    <span className="font-mono tabular-nums text-emerald-400">{deliveryPerWeek}x</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    value={deliveryPerWeek}
                    onChange={(e) => setDeliveryPerWeek(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>
              </div>
            </div>

            <div className="lg:col-span-7 bg-slate-800/70 border border-slate-700 rounded-2xl p-7 sm:p-9">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-6 border-b border-slate-700">
                <div>
                  <p className="text-xs text-slate-400">Current monthly spend</p>
                  <p className="text-2xl font-bold tabular-nums text-white mt-1">
                    ₹{leakCalc.totalMonthly.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-emerald-400">Monthly savings potential</p>
                  <p className="text-2xl font-bold tabular-nums text-emerald-400 mt-1">
                    ₹{leakCalc.savedMonthly.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Yearly savings potential</p>
                  <p className="text-2xl font-bold tabular-nums text-white mt-1">
                    ₹{leakCalc.savedYearly.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-300 mt-5 leading-relaxed">
                Trimming coffee to <span className="font-semibold text-white">{leakCalc.cutCoffee}x/week</span> and food delivery to <span className="font-semibold text-white">{leakCalc.cutDelivery}x/week</span> frees up <span className="font-semibold text-emerald-400 tabular-nums">₹{leakCalc.savedYearly.toLocaleString('en-IN')}</span> over 12 months—enough to fund a semester trip or upgrade your study laptop.
              </p>
              <button
                type="button"
                onClick={onStartManaging}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-colors"
              >
                Track My Real Habits
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* AI Coach + Security Trust */}
        <section id="coach" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-sm font-medium text-emerald-700 mb-2">Smart Financial Coach</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                Practical advice using your actual budget—never lectures
              </h2>
              <p className="text-slate-600 mt-3 leading-relaxed">
                Ask how to save a specific amount before month-end, check whether a purchase fits your daily allowance, or spot which subscriptions are quietly draining your balance.
              </p>
              <div className="mt-6 flex items-center gap-6 text-sm text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Private owner-only data
                </span>
                <span className="inline-flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-emerald-600" />
                  Optional anonymous leaderboard
                </span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50 space-y-3.5">
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 max-w-[85%] ml-auto">
                How can I save ₹2,000 this month?
              </div>
              <div className="bg-emerald-600 text-white rounded-xl px-4 py-3.5 text-sm leading-relaxed max-w-[92%]">
                You can reach ₹2,000 easily without cutting essentials:
                <ul className="mt-2 space-y-1 text-emerald-50">
                  <li>• Pause your unused Game Pass (+₹349/mo)</li>
                  <li>• Limit food delivery from 4x to 2x/week (+₹1,050/mo)</li>
                  <li>• Make iced coffee at your hostel 3 days a week (+₹620/mo)</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <BrandMark />
          <p className="text-xs text-slate-500">
            PocketWise Student Budget Coach · Designed for healthier student money habits.
          </p>
          <button
            type="button"
            onClick={onStartManaging}
            className="text-sm font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
          >
            Start Managing My Money →
          </button>
        </div>
      </footer>
    </div>
  );
}
