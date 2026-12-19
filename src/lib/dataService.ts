import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  buildSampleStudentDataset,
  getDefaultCategoryBudgets,
} from './finance';
import type {
  ChallengeProgress,
  CurrencyCode,
  Expense,
  GroupSplit,
  LeaderboardEntry,
  LivingType,
  SavingsGoal,
  Subscription,
  UserProfile,
} from '../types';

export function makeDocId(prefix = 'id'): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rand}`;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  currency?: CurrencyCode;
  monthlyAllowance?: number;
  college?: string;
  livingType?: LivingType;
  savingsTarget?: number;
}): Promise<UserProfile> {
  const currency = params.currency || 'INR';
  const defaultAllowance = currency === 'INR' ? 12000 : 800;
  const monthlyAllowance =
    typeof params.monthlyAllowance === 'number' && params.monthlyAllowance > 0
      ? params.monthlyAllowance
      : defaultAllowance;
  const savingsTarget =
    typeof params.savingsTarget === 'number' && params.savingsTarget >= 0
      ? params.savingsTarget
      : Math.round(monthlyAllowance * 0.2);

  const profileData = {
    uid: params.uid,
    displayName: params.displayName.trim().slice(0, 80) || 'Student',
    email: params.email.trim().slice(0, 160),
    college: (params.college || '').trim().slice(0, 100),
    livingType: params.livingType || 'Hostel',
    currency,
    monthlyAllowance,
    weeklyAllowanceTarget: Math.round(monthlyAllowance / 4.33),
    savingsTarget,
    emergencyFundTarget: Math.round(monthlyAllowance * 3),
    dailyLimit: Math.round((monthlyAllowance - savingsTarget) / 30),
    weeklyLimit: Math.round((monthlyAllowance - savingsTarget) / 4.33),
    categoryBudgets: getDefaultCategoryBudgets(monthlyAllowance),
    points: 100,
    streakDays: 1,
    leaderboardPublic: true,
    onboardingComplete: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', params.uid), profileData);
    return profileData as UserProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${params.uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'college'
      | 'livingType'
      | 'currency'
      | 'monthlyAllowance'
      | 'weeklyAllowanceTarget'
      | 'savingsTarget'
      | 'emergencyFundTarget'
      | 'dailyLimit'
      | 'weeklyLimit'
      | 'categoryBudgets'
      | 'points'
      | 'streakDays'
      | 'leaderboardPublic'
      | 'onboardingComplete'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Expenses ---
export async function listExpenses(uid: string): Promise<Expense[]> {
  const path = `users/${uid}/expenses`;
  try {
    const q = query(collection(db, 'users', uid, 'expenses'), orderBy('date', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Expense);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addExpense(
  uid: string,
  input: Omit<Expense, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<Expense> {
  const id = makeDocId('exp');
  const record = {
    id,
    userId: uid,
    amount: Math.max(0.01, Number(input.amount)),
    category: input.category,
    description: input.description.trim().slice(0, 140),
    date: input.date,
    isEssential: Boolean(input.isEssential),
    paymentMethod: input.paymentMethod,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'expenses', id), record);
    return record as Expense;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/expenses/${id}`);
  }
}

export async function updateExpense(
  uid: string,
  id: string,
  updates: Partial<Pick<Expense, 'amount' | 'category' | 'description' | 'date' | 'isEssential' | 'paymentMethod'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'expenses', id), {
      ...updates,
      ...(updates.description !== undefined ? { description: updates.description.trim().slice(0, 140) } : {}),
      ...(updates.amount !== undefined ? { amount: Math.max(0.01, Number(updates.amount)) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/expenses/${id}`);
  }
}

export async function removeExpense(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/expenses/${id}`);
  }
}

// --- Goals ---
export async function listGoals(uid: string): Promise<SavingsGoal[]> {
  try {
    const q = query(collection(db, 'users', uid, 'goals'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavingsGoal);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/goals`);
  }
}

export async function addGoal(
  uid: string,
  input: Omit<SavingsGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<SavingsGoal> {
  const id = makeDocId('goal');
  const record = {
    id,
    userId: uid,
    name: input.name.trim().slice(0, 80),
    targetAmount: Math.max(1, Number(input.targetAmount)),
    currentAmount: Math.max(0, Number(input.currentAmount)),
    targetDate: input.targetDate,
    category: input.category,
    completed: Number(input.currentAmount) >= Number(input.targetAmount),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'goals', id), record);
    return record as SavingsGoal;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/goals/${id}`);
  }
}

export async function updateGoal(
  uid: string,
  id: string,
  updates: Partial<Pick<SavingsGoal, 'name' | 'targetAmount' | 'currentAmount' | 'targetDate' | 'category' | 'completed'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'goals', id), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/goals/${id}`);
  }
}

export async function removeGoal(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'goals', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/goals/${id}`);
  }
}

// --- Subscriptions ---
export async function listSubscriptions(uid: string): Promise<Subscription[]> {
  try {
    const q = query(collection(db, 'users', uid, 'subscriptions'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Subscription);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/subscriptions`);
  }
}

export async function addSubscription(
  uid: string,
  input: Omit<Subscription, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<Subscription> {
  const id = makeDocId('sub');
  const record = {
    id,
    userId: uid,
    name: input.name.trim().slice(0, 80),
    monthlyCost: Math.max(0, Number(input.monthlyCost)),
    billingCycle: input.billingCycle,
    renewalDate: input.renewalDate,
    usageFrequency: input.usageFrequency,
    category: input.category,
    active: Boolean(input.active),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'subscriptions', id), record);
    return record as Subscription;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/subscriptions/${id}`);
  }
}

export async function updateSubscription(
  uid: string,
  id: string,
  updates: Partial<
    Pick<
      Subscription,
      'name' | 'monthlyCost' | 'billingCycle' | 'renewalDate' | 'usageFrequency' | 'category' | 'active'
    >
  >
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'subscriptions', id), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/subscriptions/${id}`);
  }
}

export async function removeSubscription(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'subscriptions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/subscriptions/${id}`);
  }
}

// --- Challenges ---
export async function listChallenges(uid: string): Promise<ChallengeProgress[]> {
  try {
    const q = query(collection(db, 'users', uid, 'challenges'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChallengeProgress);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/challenges`);
  }
}

export async function upsertChallenge(
  uid: string,
  existing: ChallengeProgress | undefined,
  data: { challengeKey: string; title: string; targetDays: number; progressDays: number; points: number; status: 'active' | 'completed' }
): Promise<ChallengeProgress> {
  if (existing) {
    try {
      await updateDoc(doc(db, 'users', uid, 'challenges', existing.id), {
        progressDays: data.progressDays,
        status: data.status,
        updatedAt: serverTimestamp(),
      });
      return { ...existing, progressDays: data.progressDays, status: data.status };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/challenges/${existing.id}`);
    }
  } else {
    const id = makeDocId('chl');
    const record = {
      id,
      userId: uid,
      challengeKey: data.challengeKey,
      title: data.title.slice(0, 100),
      targetDays: data.targetDays,
      progressDays: data.progressDays,
      points: data.points,
      status: data.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'challenges', id), record);
      return record as ChallengeProgress;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/challenges/${id}`);
    }
  }
}

// --- Group Splits ---
export async function listGroupSplits(uid: string): Promise<GroupSplit[]> {
  try {
    const q = query(collection(db, 'users', uid, 'groupSplits'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GroupSplit);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/groupSplits`);
  }
}

export async function addGroupSplit(
  uid: string,
  input: Omit<GroupSplit, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<GroupSplit> {
  const id = makeDocId('spl');
  const record = {
    id,
    userId: uid,
    title: input.title.trim().slice(0, 80),
    groupType: input.groupType,
    totalAmount: Math.max(0.01, Number(input.totalAmount)),
    paidBy: input.paidBy.trim().slice(0, 60),
    participants: input.participants.slice(0, 10),
    settled: Boolean(input.settled),
    date: input.date,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'groupSplits', id), record);
    return record as GroupSplit;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/groupSplits/${id}`);
  }
}

export async function toggleSplitSettled(uid: string, id: string, settled: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'groupSplits', id), {
      settled,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/groupSplits/${id}`);
  }
}

export async function removeGroupSplit(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'groupSplits', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/groupSplits/${id}`);
  }
}

// --- Leaderboard (Strictly non-PII) ---
export async function syncLeaderboardEntry(entry: Omit<LeaderboardEntry, 'updatedAt'>): Promise<void> {
  try {
    await setDoc(doc(db, 'leaderboard', entry.uid), {
      uid: entry.uid,
      alias: entry.alias.trim().slice(0, 40) || 'Student Saver',
      points: Math.max(0, Math.round(entry.points)),
      streakDays: Math.max(0, Math.round(entry.streakDays)),
      badgesCount: Math.max(0, Math.min(50, Math.round(entry.badgesCount))),
      savingsRatePct: Math.max(0, Math.min(100, Math.round(entry.savingsRatePct))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `leaderboard/${entry.uid}`);
  }
}

export async function removeLeaderboardEntry(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'leaderboard', uid));
  } catch {
    // Non-fatal if doc doesn't exist
  }
}

export async function listLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const q = query(collection(db, 'leaderboard'), orderBy('points', 'desc'), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LeaderboardEntry);
  } catch {
    return [];
  }
}

// --- User-triggered sample data loader (batched, bounded) ---
export async function seedSampleStudentData(uid: string, currency: CurrencyCode): Promise<void> {
  const sample = buildSampleStudentDataset(currency);
  const batch = writeBatch(db);

  for (const exp of sample.expenses) {
    const id = makeDocId('exp');
    batch.set(doc(db, 'users', uid, 'expenses', id), {
      id,
      userId: uid,
      ...exp,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const goal of sample.goals) {
    const id = makeDocId('goal');
    batch.set(doc(db, 'users', uid, 'goals', id), {
      id,
      userId: uid,
      ...goal,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const sub of sample.subscriptions) {
    const id = makeDocId('sub');
    batch.set(doc(db, 'users', uid, 'subscriptions', id), {
      id,
      userId: uid,
      ...sub,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}
