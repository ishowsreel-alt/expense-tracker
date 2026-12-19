import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AiCoachView } from './components/AiCoachView';
import { AppShell } from './components/AppShell';
import { AuthPage } from './components/AuthPage';
import { BudgetPlannerView } from './components/BudgetPlannerView';
import { ChallengesView } from './components/ChallengesView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExpenseModal } from './components/ExpenseModal';
import { ExpenseTrackerView } from './components/ExpenseTrackerView';
import { LandingPage } from './components/LandingPage';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { RecurringDetectorView } from './components/RecurringDetectorView';
import { ReportsView } from './components/ReportsView';
import { SavingsGoalsView } from './components/SavingsGoalsView';
import { SubscriptionsView } from './components/SubscriptionsView';
import {
  addExpense,
  addGoal,
  addGroupSplit,
  addSubscription,
  createUserProfile,
  getUserProfile,
  listChallenges,
  listExpenses,
  listGoals,
  listGroupSplits,
  listLeaderboard,
  listSubscriptions,
  removeExpense,
  removeGoal,
  removeGroupSplit,
  removeLeaderboardEntry,
  removeSubscription,
  seedSampleStudentData,
  syncLeaderboardEntry,
  toggleSplitSettled,
  updateExpense,
  updateGoal,
  updateSubscription,
  updateUserProfile,
  upsertChallenge,
} from './lib/dataService';
import { auth, testConnection } from './lib/firebase';
import {
  detectRecurringExpenses,
  generateSmartNotifications,
  getDefaultCategoryBudgets,
} from './lib/finance';
import type {
  AppPage,
  ChallengeProgress,
  ChallengeTemplate,
  CurrencyCode,
  Expense,
  ExpenseCategory,
  GroupSplit,
  LeaderboardEntry,
  LivingType,
  PaymentMethod,
  SavingsGoal,
  Subscription,
  UserProfile,
} from './types';

function makeFallbackProfile(u: User): UserProfile {
  return {
    uid: u.uid,
    displayName: u.displayName || u.email?.split('@')[0] || 'Student',
    email: u.email || '',
    college: '',
    livingType: 'Hostel',
    currency: 'INR',
    monthlyAllowance: 12000,
    weeklyAllowanceTarget: 2770,
    savingsTarget: 2400,
    emergencyFundTarget: 36000,
    dailyLimit: 320,
    weeklyLimit: 2200,
    categoryBudgets: getDefaultCategoryBudgets(12000),
    points: 100,
    streakDays: 1,
    leaderboardPublic: false,
    onboardingComplete: false,
  };
}

function PocketWiseApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [page, setPage] = useState<AppPage>('landing');
  const [dataLoading, setDataLoading] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [challenges, setChallenges] = useState<ChallengeProgress[]>([]);
  const [splits, setSplits] = useState<GroupSplit[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const signupHintsRef = useRef<{
    displayName: string;
    currency: CurrencyCode;
    monthlyAllowance: number;
    livingType: LivingType;
    college: string;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setExpenses([]);
        setGoals([]);
        setSubscriptions([]);
        setChallenges([]);
        setSplits([]);
        setLeaderboard([]);
      }
    });
    return unsub;
  }, []);

  const loadWorkspaceData = useCallback(async (u: User) => {
    setDataLoading(true);
    try {
      if (!u.emailVerified) {
        setProfile(makeFallbackProfile(u));
        return;
      }

      let loadedProfile = await getUserProfile(u.uid);
      if (!loadedProfile) {
        const hints = signupHintsRef.current;
        loadedProfile = await createUserProfile({
          uid: u.uid,
          displayName: hints?.displayName || u.displayName || u.email?.split('@')[0] || 'Student',
          email: u.email || '',
          currency: hints?.currency || 'INR',
          monthlyAllowance: hints?.monthlyAllowance,
          livingType: hints?.livingType || 'Hostel',
          college: hints?.college || '',
        });
        signupHintsRef.current = null;
      }
      setProfile(loadedProfile);

      const [exps, gls, subs, chls, spls, lb] = await Promise.all([
        listExpenses(u.uid),
        listGoals(u.uid),
        listSubscriptions(u.uid),
        listChallenges(u.uid),
        listGroupSplits(u.uid),
        listLeaderboard(),
      ]);

      setExpenses(exps);
      setGoals(gls);
      setSubscriptions(subs);
      setChallenges(chls);
      setSplits(spls);
      setLeaderboard(lb);
    } catch (err) {
      console.error('Failed to load workspace:', err);
      showToast('Some data could not be loaded. Please try refreshing.');
    } finally {
      setDataLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (authReady && user) {
      loadWorkspaceData(user);
      setPage((prev) => (prev === 'landing' || prev === 'login' || prev === 'signup' ? 'dashboard' : prev));
    }
  }, [authReady, user, loadWorkspaceData]);

  const leaks = useMemo(() => detectRecurringExpenses(expenses), [expenses]);
  const notifications = useMemo(
    () => (profile ? generateSmartNotifications(profile, expenses, goals, subscriptions, leaks) : []),
    [profile, expenses, goals, subscriptions, leaks]
  );

  // Handlers
  const handleSaveExpense = async (payload: {
    amount: number;
    category: ExpenseCategory;
    description: string;
    date: string;
    isEssential: boolean;
    paymentMethod: PaymentMethod;
  }) => {
    if (!user) return;
    if (!user.emailVerified) {
      showToast('Please verify your email address to save expenses to the cloud.');
      return;
    }
    if (editingExpense) {
      await updateExpense(user.uid, editingExpense.id, payload);
      setExpenses((prev) =>
        prev.map((e) => (e.id === editingExpense.id ? { ...e, ...payload } : e))
      );
      showToast('Expense updated.');
    } else {
      const created = await addExpense(user.uid, payload);
      setExpenses((prev) => [created, ...prev]);
      showToast('Expense logged.');
    }
    setEditingExpense(null);
  };

  const handleDeleteExpense = async (id: string) => {
    if (!user || !user.emailVerified) return;
    await removeExpense(user.uid, id);
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast('Expense deleted.');
  };

  const handleLoadSampleData = async () => {
    if (!user || !profile || !user.emailVerified) return;
    setSampleLoading(true);
    try {
      await seedSampleStudentData(user.uid, profile.currency);
      await loadWorkspaceData(user);
      showToast('Sample student dataset loaded.');
    } finally {
      setSampleLoading(false);
    }
  };

  const handleSaveBudget = async (updates: {
    monthlyAllowance: number;
    weeklyAllowanceTarget: number;
    savingsTarget: number;
    emergencyFundTarget: number;
    dailyLimit: number;
    weeklyLimit: number;
    categoryBudgets: Record<ExpenseCategory, number>;
  }) => {
    if (!user || !profile || !user.emailVerified) return;
    await updateUserProfile(user.uid, updates);
    setProfile({ ...profile, ...updates });
    showToast('Budget updated.');
  };

  const handleAddGoal = async (payload: Omit<SavingsGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    if (!user || !user.emailVerified) return;
    const created = await addGoal(user.uid, payload);
    setGoals((prev) => [created, ...prev]);
    showToast('Savings goal added.');
  };

  const handleContributeGoal = async (goal: SavingsGoal, addAmount: number) => {
    if (!user || !user.emailVerified) return;
    const nextAmount = goal.currentAmount + addAmount;
    const completed = nextAmount >= goal.targetAmount;
    await updateGoal(user.uid, goal.id, { currentAmount: nextAmount, completed });
    setGoals((prev) =>
      prev.map((g) => (g.id === goal.id ? { ...g, currentAmount: nextAmount, completed } : g))
    );
    showToast(completed ? `Goal "${goal.name}" completed!` : 'Deposit added.');
  };

  const handleDeleteGoal = async (id: string) => {
    if (!user || !user.emailVerified) return;
    await removeGoal(user.uid, id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
    showToast('Goal removed.');
  };

  const handleAddSubscription = async (
    payload: Omit<Subscription, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !user.emailVerified) return;
    const created = await addSubscription(user.uid, payload);
    setSubscriptions((prev) => [created, ...prev]);
    showToast('Subscription added.');
  };

  const handleToggleSubActive = async (sub: Subscription) => {
    if (!user || !user.emailVerified) return;
    await updateSubscription(user.uid, sub.id, { active: !sub.active });
    setSubscriptions((prev) => prev.map((s) => (s.id === sub.id ? { ...s, active: !s.active } : s)));
    showToast(sub.active ? `${sub.name} paused.` : `${sub.name} reactivated.`);
  };

  const handleDeleteSubscription = async (id: string) => {
    if (!user || !user.emailVerified) return;
    await removeSubscription(user.uid, id);
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
    showToast('Subscription deleted.');
  };

  const handleAdvanceChallenge = async (tpl: ChallengeTemplate, existing?: ChallengeProgress) => {
    if (!user || !profile || !user.emailVerified) return;
    const nextDays = Math.min(tpl.targetDays, (existing?.progressDays || 0) + 1);
    const completed = nextDays >= tpl.targetDays;
    const updated = await upsertChallenge(user.uid, existing, {
      challengeKey: tpl.key,
      title: tpl.title,
      targetDays: tpl.targetDays,
      progressDays: nextDays,
      points: tpl.points,
      status: completed ? 'completed' : 'active',
    });

    const nextChallenges = existing
      ? challenges.map((c) => (c.id === existing.id ? updated : c))
      : [...challenges, updated];
    setChallenges(nextChallenges);

    const addedPoints = completed && existing?.status !== 'completed' ? tpl.points : 15;
    const nextPoints = profile.points + addedPoints;
    const nextStreak = profile.streakDays + (completed ? 1 : 0);
    await updateUserProfile(user.uid, { points: nextPoints, streakDays: nextStreak });
    setProfile({ ...profile, points: nextPoints, streakDays: nextStreak });

    if (profile.leaderboardPublic) {
      await syncLeaderboardEntry({
        uid: user.uid,
        alias: profile.displayName.split(' ')[0] || 'Student',
        points: nextPoints,
        streakDays: nextStreak,
        badgesCount: nextChallenges.filter((c) => c.status === 'completed').length,
        savingsRatePct: 20,
      });
      setLeaderboard(await listLeaderboard());
    }

    showToast(completed ? `Badge unlocked: ${tpl.badgeName} (+${tpl.points} pts)!` : `Progress logged (+${addedPoints} pts).`);
  };

  const handleToggleLeaderboardPrivacy = async (isPublic: boolean) => {
    if (!user || !profile || !user.emailVerified) return;
    await updateUserProfile(user.uid, { leaderboardPublic: isPublic });
    setProfile({ ...profile, leaderboardPublic: isPublic });
    if (isPublic) {
      await syncLeaderboardEntry({
        uid: user.uid,
        alias: profile.displayName.split(' ')[0] || 'Student',
        points: profile.points,
        streakDays: profile.streakDays,
        badgesCount: challenges.filter((c) => c.status === 'completed').length,
        savingsRatePct: 20,
      });
    } else {
      await removeLeaderboardEntry(user.uid);
    }
    setLeaderboard(await listLeaderboard());
  };

  const handleAddSplit = async (payload: Omit<GroupSplit, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    if (!user || !user.emailVerified) return;
    const created = await addGroupSplit(user.uid, payload);
    setSplits((prev) => [created, ...prev]);
    showToast('Group split saved.');
  };

  const handleToggleSplitSettled = async (id: string, settled: boolean) => {
    if (!user || !user.emailVerified) return;
    await toggleSplitSettled(user.uid, id, settled);
    setSplits((prev) => prev.map((s) => (s.id === id ? { ...s, settled } : s)));
  };

  const handleDeleteSplit = async (id: string) => {
    if (!user || !user.emailVerified) return;
    await removeGroupSplit(user.uid, id);
    setSplits((prev) => prev.filter((s) => s.id !== id));
    showToast('Split deleted.');
  };

  const handleSaveProfile = async (updates: Partial<UserProfile>) => {
    if (!user || !profile || !user.emailVerified) return;
    await updateUserProfile(user.uid, updates);
    const merged = { ...profile, ...updates };
    setProfile(merged);
    if (updates.leaderboardPublic === false) {
      await removeLeaderboardEntry(user.uid);
    } else if (merged.leaderboardPublic) {
      await syncLeaderboardEntry({
        uid: user.uid,
        alias: merged.displayName.split(' ')[0] || 'Student',
        points: merged.points,
        streakDays: merged.streakDays,
        badgesCount: challenges.filter((c) => c.status === 'completed').length,
        savingsRatePct: 20,
      });
    }
    showToast('Settings saved.');
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setPage('landing');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
      </div>
    );
  }

  // Public views
  if (!user || page === 'landing') {
    if (page === 'login' || page === 'signup') {
      return (
        <AuthPage
          mode={page}
          onSwitchMode={(m) => setPage(m)}
          onBack={() => setPage('landing')}
          onAuthComplete={(hints) => {
            if (hints) signupHintsRef.current = hints;
            setPage('dashboard');
          }}
        />
      );
    }
    return (
      <LandingPage
        isAuthenticated={Boolean(user)}
        onStartManaging={() => setPage(user ? 'dashboard' : 'signup')}
        onLogin={() => setPage(user ? 'dashboard' : 'login')}
      />
    );
  }

  if (dataLoading || !profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center gap-3 text-slate-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
        Loading your budget workspace...
      </div>
    );
  }

  return (
    <>
      <AppShell
        activePage={page}
        onNavigate={setPage}
        profile={profile}
        notifications={notifications}
        onQuickAddExpense={() => {
          setEditingExpense(null);
          setExpenseModalOpen(true);
        }}
        onSignOut={handleSignOut}
      >
        {page === 'dashboard' && (
          <DashboardView
            profile={profile}
            expenses={expenses}
            goals={goals}
            subscriptions={subscriptions}
            leaks={leaks}
            onNavigate={setPage}
            onQuickAddExpense={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            onLoadSampleData={handleLoadSampleData}
            sampleLoading={sampleLoading}
          />
        )}

        {page === 'expenses' && (
          <ExpenseTrackerView
            expenses={expenses}
            currency={profile.currency}
            onAdd={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            onEdit={(exp) => {
              setEditingExpense(exp);
              setExpenseModalOpen(true);
            }}
            onDelete={handleDeleteExpense}
          />
        )}

        {page === 'budgets' && (
          <BudgetPlannerView
            profile={profile}
            expenses={expenses}
            splits={splits}
            onSaveBudget={handleSaveBudget}
            onAddSplit={handleAddSplit}
            onToggleSplitSettled={handleToggleSplitSettled}
            onDeleteSplit={handleDeleteSplit}
          />
        )}

        {page === 'recurring' && (
          <RecurringDetectorView
            leaks={leaks}
            currency={profile.currency}
            onNavigate={setPage}
          />
        )}

        {page === 'coach' && (
          <AiCoachView
            profile={profile}
            expenses={expenses}
            goals={goals}
            subscriptions={subscriptions}
            leaks={leaks}
          />
        )}

        {page === 'goals' && (
          <SavingsGoalsView
            goals={goals}
            currency={profile.currency}
            onAddGoal={handleAddGoal}
            onContribute={handleContributeGoal}
            onDeleteGoal={handleDeleteGoal}
          />
        )}

        {page === 'subscriptions' && (
          <SubscriptionsView
            subscriptions={subscriptions}
            currency={profile.currency}
            onAdd={handleAddSubscription}
            onToggleActive={handleToggleSubActive}
            onDelete={handleDeleteSubscription}
          />
        )}

        {page === 'reports' && (
          <ReportsView
            profile={profile}
            expenses={expenses}
            goals={goals}
            subscriptions={subscriptions}
            leaks={leaks}
          />
        )}

        {page === 'challenges' && (
          <ChallengesView
            profile={profile}
            progress={challenges}
            leaderboard={leaderboard}
            onAdvanceChallenge={handleAdvanceChallenge}
            onToggleLeaderboardPrivacy={handleToggleLeaderboardPrivacy}
          />
        )}

        {page === 'profile' && (
          <ProfileSettingsView
            profile={profile}
            emailVerified={user.emailVerified}
            onSaveProfile={handleSaveProfile}
            onSignOut={handleSignOut}
          />
        )}
      </AppShell>

      <ExpenseModal
        open={expenseModalOpen}
        currency={profile.currency}
        initial={editingExpense}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-medium shadow-lg animate-fade-in"
        >
          {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PocketWiseApp />
    </ErrorBoundary>
  );
}
