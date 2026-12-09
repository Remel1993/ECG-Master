import { ACADEMY_LESSONS } from '../data/academy';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { DifficultyLevel, PersistedUserData, RhythmCategory, RhythmId } from '../types/ecg';

export interface UserAnalyticsSummary {
  overallProgressPercent: number;
  lessonsCompletedCount: number;
  totalLessonsCount: number;
  rhythmsPracticedCount: number;
  rhythmsMasteredCount: number;
  totalRhythmsCount: number;
  examCount: number;
  averageAccuracyPercent: number | null;
  averageResponseTimeSec: number | null;
  scenariosCompletedCount: number;
  categoryMastery: Array<{
    category: RhythmCategory;
    practiced: number;
    total: number;
    accuracyPercent: number | null;
  }>;
  recurringErrors: Array<{
    topic: string;
    count: number;
  }>;
  pendingRhythms: Array<{
    id: RhythmId;
    name: string;
    category: RhythmCategory;
    attempts: number;
    correct: number;
    accuracyPercent: number | null;
    isFailed: boolean;
  }>;
  allPendingRhythmIds: RhythmId[];
  failedRhythmIds: RhythmId[];
  totalPendingCount: number;
  computedLevel: DifficultyLevel;
}

const CATEGORIES: RhythmCategory[] = [
  'Sinusales',
  'Auriculares',
  'Supraventriculares',
  'Ventriculares',
  'Bloqueos',
  'Otros',
];

/**
 * Computes real user statistics exclusively from persisted user actions (never fabricated).
 */
export function computeUserAnalytics(data: PersistedUserData): UserAnalyticsSummary {
  const totalLessonsCount = ACADEMY_LESSONS.length;
  const lessonsCompletedCount = data.completedLessons.length;
  const totalRhythmsCount = RHYTHM_CATALOG.length;

  const practiceValues = Object.values(data.rhythmPractice);
  const rhythmsPracticedCount = practiceValues.filter((r) => r.attempts > 0).length;
  const rhythmsMasteredCount = practiceValues.filter(
    (r) => r.attempts >= 1 && r.correct / r.attempts >= 0.75
  ).length;

  const examCount = data.examHistory.length;
  const scenariosCompletedCount = data.scenarioHistory.length;

  // Real accuracy across exams and rhythm practice
  let totalCorrect = 0;
  let totalQuestions = 0;
  for (const exam of data.examHistory) {
    totalCorrect += exam.correctCount;
    totalQuestions += exam.totalQuestions;
  }
  for (const rp of practiceValues) {
    totalCorrect += rp.correct;
    totalQuestions += rp.attempts;
  }

  const averageAccuracyPercent =
    totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : null;

  // Average response time across exams and rhythm exercises
  const examTimes = data.examHistory.map((e) =>
    e.totalQuestions > 0 ? e.elapsedSec / e.totalQuestions : 0
  );
  const practiceTimes = practiceValues
    .filter((rp) => rp.attempts > 0 && rp.avgResponseTimeSec > 0)
    .map((rp) => rp.avgResponseTimeSec);
  const allTimes = [...examTimes, ...practiceTimes].filter((t) => t > 0);
  const averageResponseTimeSec =
    allTimes.length > 0
      ? Number((allTimes.reduce((a, b) => a + b, 0) / allTimes.length).toFixed(1))
      : null;

  // Category breakdown
  const categoryMastery = CATEGORIES.map((category) => {
    const rhythmsInCat = RHYTHM_CATALOG.filter((r) => r.category === category);
    let catAttempts = 0;
    let catCorrect = 0;
    let catPracticed = 0;
    for (const r of rhythmsInCat) {
      const rec = data.rhythmPractice[r.id];
      if (rec && rec.attempts > 0) {
        catPracticed++;
        catAttempts += rec.attempts;
        catCorrect += rec.correct;
      }
    }
    return {
      category,
      practiced: catPracticed,
      total: rhythmsInCat.length,
      accuracyPercent: catAttempts > 0 ? Math.round((catCorrect / catAttempts) * 100) : null,
    };
  });

  // Recurring errors from exam history
  const errorCounts: Record<string, number> = {};
  for (const exam of data.examHistory) {
    for (const topic of exam.incorrectTopics) {
      errorCounts[topic] = (errorCounts[topic] ?? 0) + 1;
    }
  }
  const recurringErrors = Object.entries(errorCounts)
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  // Rhythms pending mastery: prioritize failed/low-accuracy rhythms before unpracticed ones
  const allPendingMapped = RHYTHM_CATALOG.filter((r) => {
    const rec = data.rhythmPractice[r.id];
    return !rec || rec.attempts === 0 || rec.correct / rec.attempts < 0.75;
  }).map((r) => {
    const rec = data.rhythmPractice[r.id];
    const attempts = rec?.attempts ?? 0;
    const correct = rec?.correct ?? 0;
    const accuracyPercent = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
    const isFailed = attempts > 0 && correct / attempts < 0.75;
    return {
      id: r.id,
      name: r.name,
      category: r.category,
      attempts,
      correct,
      accuracyPercent,
      isFailed,
    };
  });

  allPendingMapped.sort((a, b) => {
    if (a.isFailed !== b.isFailed) return a.isFailed ? -1 : 1;
    if (a.isFailed && b.isFailed) {
      return (a.accuracyPercent ?? 0) - (b.accuracyPercent ?? 0);
    }
    return 0;
  });

  const failedRhythmIds = allPendingMapped.filter((r) => r.isFailed).map((r) => r.id);
  const allPendingRhythmIds = allPendingMapped.map((r) => r.id);
  const totalPendingCount = allPendingMapped.length;
  const pendingRhythms = allPendingMapped.slice(0, 8);

  // Overall progress: 40% lessons + 40% rhythms mastered + 20% scenarios/exams (capped at 100)
  const lessonRatio = totalLessonsCount > 0 ? lessonsCompletedCount / totalLessonsCount : 0;
  const rhythmRatio = totalRhythmsCount > 0 ? rhythmsMasteredCount / totalRhythmsCount : 0;
  const activityRatio = Math.min(1, (examCount + scenariosCompletedCount) / 6);
  const overallProgressPercent = Math.round(
    lessonRatio * 40 + rhythmRatio * 40 + activityRatio * 20
  );

  let computedLevel: DifficultyLevel = 'Básico';
  if (overallProgressPercent >= 75 && (averageAccuracyPercent ?? 0) >= 80) {
    computedLevel = 'Experto';
  } else if (overallProgressPercent >= 45) {
    computedLevel = 'Avanzado';
  } else if (overallProgressPercent >= 20) {
    computedLevel = 'Intermedio';
  }

  return {
    overallProgressPercent,
    lessonsCompletedCount,
    totalLessonsCount,
    rhythmsPracticedCount,
    rhythmsMasteredCount,
    totalRhythmsCount,
    examCount,
    averageAccuracyPercent,
    averageResponseTimeSec,
    scenariosCompletedCount,
    categoryMastery,
    recurringErrors,
    pendingRhythms,
    allPendingRhythmIds,
    failedRhythmIds,
    totalPendingCount,
    computedLevel,
  };
}
