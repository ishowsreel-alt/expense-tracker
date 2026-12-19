import { useState } from 'react';
import { sendEmailVerification } from 'firebase/auth';
import { Check, Loader2, LogOut, Mail, ShieldCheck } from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  CURRENCY_META,
  type CurrencyCode,
  LIVING_TYPES,
  type LivingType,
  type UserProfile,
} from '../types';

interface ProfileSettingsViewProps {
  profile: UserProfile;
  emailVerified: boolean;
  onSaveProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onSignOut: () => void;
}

export function ProfileSettingsView({
  profile,
  emailVerified,
  onSaveProfile,
  onSignOut,
}: ProfileSettingsViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [college, setCollege] = useState(profile.college);
  const [livingType, setLivingType] = useState<LivingType>(profile.livingType);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [monthlyAllowance, setMonthlyAllowance] = useState(String(profile.monthlyAllowance));
  const [savingsTarget, setSavingsTarget] = useState(String(profile.savingsTarget));
  const [leaderboardPublic, setLeaderboardPublic] = useState(profile.leaderboardPublic);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      const m = Math.max(0, Number(monthlyAllowance) || 0);
      const sv = Math.max(0, Number(savingsTarget) || 0);
      await onSaveProfile({
        displayName: displayName.trim() || profile.displayName,
        college: college.trim(),
        livingType,
        currency,
        monthlyAllowance: m,
        weeklyAllowanceTarget: Math.round(m / 4.33),
        savingsTarget: sv,
        dailyLimit: Math.round(Math.max(0, m - sv) / 30),
        weeklyLimit: Math.round(Math.max(0, m - sv) / 4.33),
        leaderboardPublic,
      });
      setNotice('Profile and preferences saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      setNotice('Verification email sent. Check your inbox and reload once verified.');
    } catch {
      setNotice('Could not send email right now. Please try again in a minute.');
    }
  };

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      {!emailVerified && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Mail className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Verify your email address</p>
              <p className="text-xs text-amber-800 mt-0.5">
                Cloud database saves require a verified email address. Check your inbox or resend the link.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResendVerification}
            className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 whitespace-nowrap"
          >
            Resend Link
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="font-display font-semibold text-lg text-slate-900">Student Profile</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Personalize your allowance, currency, and campus details.
          </p>
        </div>

        {notice && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 inline-flex items-center gap-2">
            <Check className="w-4 h-4" />
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={profile.email}
              disabled
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">College / University</label>
            <input
              type="text"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="e.g., IIT Delhi / UCLA"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Living Situation</label>
            <select
              value={livingType}
              onChange={(e) => setLivingType(e.target.value as LivingType)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {LIVING_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Preferred Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCY_META[code].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Allowance</label>
            <input
              type="number"
              min={0}
              value={monthlyAllowance}
              onChange={(e) => setMonthlyAllowance(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Savings Target</label>
            <input
              type="number"
              min={0}
              value={savingsTarget}
              onChange={(e) => setSavingsTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100 text-sm cursor-pointer">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <div>
              <p className="font-medium text-slate-900">Public Leaderboard Visibility</p>
              <p className="text-xs text-slate-500">
                Only your first name/alias, points, and streak are visible—never your email or budget.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={leaderboardPublic}
            onChange={(e) => setLeaderboardPublic(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 shrink-0"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
