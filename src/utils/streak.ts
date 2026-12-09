import { UserProfile } from '../types/ecg';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousLocalDateKey(date: Date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return getLocalDateKey(prev);
}

/**
 * Normalizes persisted streak fields against the local calendar day:
 * - Never practiced => dailyStreak: 0 (inactive)
 * - Practiced today (or future TZ boundary) => active, preserved
 * - Practiced yesterday => active (pending today's session), preserved
 * - Missed >= 1 full calendar day => resets dailyStreak to 0
 */
export function normalizeStreakProfile(
  profile: UserProfile,
  now: Date = new Date()
): UserProfile {
  const today = getLocalDateKey(now);
  const yesterday = getPreviousLocalDateKey(now);
  const effectiveDate = profile.lastStreakDate ?? profile.lastDailyChallengeDate;
  const dailyDoneToday =
    Boolean(profile.lastDailyChallengeDate && profile.lastDailyChallengeDate >= today) &&
    profile.dailyChallengeCompleted;

  if (!effectiveDate) {
    return {
      ...profile,
      dailyStreak: 0,
      lastStreakDate: null,
      dailyChallengeCompleted: false,
    };
  }

  if (effectiveDate >= today) {
    return {
      ...profile,
      dailyStreak: Math.max(1, profile.dailyStreak),
      lastStreakDate: effectiveDate,
      dailyChallengeCompleted: dailyDoneToday,
    };
  }

  if (effectiveDate === yesterday) {
    return {
      ...profile,
      dailyStreak: Math.max(1, profile.dailyStreak),
      lastStreakDate: yesterday,
      dailyChallengeCompleted: false,
    };
  }

  return {
    ...profile,
    dailyStreak: 0,
    dailyChallengeCompleted: false,
  };
}

/**
 * Activates or increments the daily streak at most once per local calendar day.
 */
export function advanceStreakForToday(
  profile: UserProfile,
  now: Date = new Date()
): UserProfile {
  const normalized = normalizeStreakProfile(profile, now);
  const today = getLocalDateKey(now);
  const yesterday = getPreviousLocalDateKey(now);
  const effectiveDate = normalized.lastStreakDate ?? normalized.lastDailyChallengeDate;

  if (effectiveDate && effectiveDate >= today) {
    return {
      ...normalized,
      dailyStreak: Math.max(1, normalized.dailyStreak),
      lastStreakDate: effectiveDate,
    };
  }

  if (effectiveDate === yesterday) {
    return {
      ...normalized,
      dailyStreak: normalized.dailyStreak + 1,
      lastStreakDate: today,
    };
  }

  return {
    ...normalized,
    dailyStreak: 1,
    lastStreakDate: today,
  };
}

export interface StreakStatus {
  days: number;
  isActive: boolean;
  completedToday: boolean;
  pendingToday: boolean;
  dailyChallengeDoneToday: boolean;
}

export function getStreakStatus(
  profile: UserProfile,
  now: Date = new Date()
): StreakStatus {
  const normalized = normalizeStreakProfile(profile, now);
  const today = getLocalDateKey(now);
  const effectiveDate = normalized.lastStreakDate ?? normalized.lastDailyChallengeDate;
  const completedToday = Boolean(effectiveDate && effectiveDate >= today && normalized.dailyStreak > 0);
  const isActive = normalized.dailyStreak > 0;
  return {
    days: normalized.dailyStreak,
    isActive,
    completedToday,
    pendingToday: isActive && !completedToday,
    dailyChallengeDoneToday:
      Boolean(normalized.lastDailyChallengeDate && normalized.lastDailyChallengeDate >= today) &&
      normalized.dailyChallengeCompleted,
  };
}
