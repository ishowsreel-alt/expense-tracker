import { Award, CheckCircle2, Flame, Shield, Trophy } from 'lucide-react';
import {
  CHALLENGE_TEMPLATES,
  type ChallengeProgress,
  type ChallengeTemplate,
  type LeaderboardEntry,
  type UserProfile,
} from '../types';

interface ChallengesViewProps {
  profile: UserProfile;
  progress: ChallengeProgress[];
  leaderboard: LeaderboardEntry[];
  onAdvanceChallenge: (tpl: ChallengeTemplate, existing?: ChallengeProgress) => Promise<void>;
  onToggleLeaderboardPrivacy: (isPublic: boolean) => Promise<void>;
}

export function ChallengesView({
  profile,
  progress,
  leaderboard,
  onAdvanceChallenge,
  onToggleLeaderboardPrivacy,
}: ChallengesViewProps) {
  const byKey = new Map(progress.map((p) => [p.challengeKey, p]));
  const completedCount = progress.filter((p) => p.status === 'completed').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Rewards Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 text-white rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Total Points</p>
            <p className="font-display text-3xl font-bold tabular-nums mt-0.5">{profile.points}</p>
          </div>
          <Trophy className="w-8 h-8 text-emerald-400" />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Current Streak</p>
            <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-0.5">
              {profile.streakDays} <span className="text-sm font-medium text-slate-400">days</span>
            </p>
          </div>
          <Flame className="w-8 h-8 text-amber-500" />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Badges Earned</p>
            <p className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-0.5">
              {completedCount} <span className="text-sm font-medium text-slate-400">/ {CHALLENGE_TEMPLATES.length}</span>
            </p>
          </div>
          <Award className="w-8 h-8 text-emerald-600" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Challenge List */}
        <div className="lg:col-span-8 space-y-4">
          <h2 className="font-display font-semibold text-lg text-slate-900">
            Daily & Weekly Saving Challenges
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CHALLENGE_TEMPLATES.map((tpl) => {
              const p = byKey.get(tpl.key);
              const doneDays = p?.progressDays || 0;
              const isCompleted = p?.status === 'completed';
              const pct = Math.min(100, Math.round((doneDays / tpl.targetDays) * 100));

              return (
                <div
                  key={tpl.key}
                  className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                    isCompleted ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <p className="text-xs text-slate-500">
                      {tpl.frequency} · +{tpl.points} pts · Badge: {tpl.badgeName}
                    </p>
                    <h3 className="font-semibold text-slate-900 mt-1">{tpl.title}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{tpl.description}</p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-500">Progress</span>
                        <span className="font-mono tabular-nums text-slate-900 font-medium">
                          {doneDays} / {tpl.targetDays} day(s)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {isCompleted ? (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        Challenge Completed · Badge Unlocked
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAdvanceChallenge(tpl, p)}
                        className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
                      >
                        {doneDays === 0 ? 'Start & Log Day 1' : `Log Day ${doneDays + 1}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Privacy-safe Leaderboard */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display font-semibold text-base text-slate-900">
                  Student Leaderboard
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ranks by habit points & streak only—never shows email or amounts.
                </p>
              </div>
              <Shield className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
            </div>

            <label className="flex items-center justify-between gap-3 py-2.5 border-y border-slate-100 text-xs cursor-pointer">
              <span className="font-medium text-slate-700">Appear on leaderboard</span>
              <input
                type="checkbox"
                checked={profile.leaderboardPublic}
                onChange={(e) => onToggleLeaderboardPrivacy(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
            </label>

            {leaderboard.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Complete a challenge to appear on the savings leaderboard.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {leaderboard.map((entry, idx) => {
                  const isMe = entry.uid === profile.uid;
                  return (
                    <div
                      key={entry.uid}
                      className={`py-2.5 flex items-center justify-between gap-3 text-sm ${
                        isMe ? 'font-semibold text-emerald-800' : 'text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs text-slate-400 w-5 tabular-nums">
                          #{idx + 1}
                        </span>
                        <span className="truncate">
                          {entry.alias}
                          {isMe ? ' (You)' : ''}
                        </span>
                      </div>
                      <span className="font-mono text-xs tabular-nums shrink-0">
                        {entry.points} pts · {entry.streakDays}d
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
