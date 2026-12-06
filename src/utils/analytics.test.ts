import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PERSISTED_DATA } from '../persistence/db';
import { computeUserAnalytics } from './analytics';

test('Empty user data produces zero progress and null accuracy rather than fabricated numbers', () => {
  const stats = computeUserAnalytics(INITIAL_PERSISTED_DATA);
  assert.equal(stats.overallProgressPercent, 0);
  assert.equal(stats.averageAccuracyPercent, null);
  assert.equal(stats.averageResponseTimeSec, null);
  assert.equal(stats.lessonsCompletedCount, 0);
  assert.equal(stats.examCount, 0);
});

test('Analytics accurately aggregates real exam and rhythm practice records', () => {
  const stats = computeUserAnalytics({
    ...INITIAL_PERSISTED_DATA,
    completedLessons: ['n1_anatomia', 'n1_despolarizacion'],
    rhythmPractice: {
      nsr: { rhythmId: 'nsr', attempts: 2, correct: 2, lastPracticedAt: 1000, avgResponseTimeSec: 4.5 },
      afib: { rhythmId: 'afib', attempts: 2, correct: 1, lastPracticedAt: 2000, avgResponseTimeSec: 8.5 },
    },
    examHistory: [
      {
        id: 'ex1',
        timestamp: 3000,
        mode: 'basico',
        modeLabel: 'Examen Básico',
        totalQuestions: 5,
        correctCount: 4,
        incorrectCount: 1,
        percentage: 80,
        elapsedSec: 50,
        categoryBreakdown: { Sinusales: { correct: 4, total: 5 } },
        incorrectTopics: ['Bloqueos Auriculoventriculares'],
      },
    ],
  });

  assert.equal(stats.lessonsCompletedCount, 2);
  assert.equal(stats.rhythmsPracticedCount, 2);
  assert.equal(stats.rhythmsMasteredCount, 1); // only nsr >= 75%
  assert.equal(stats.averageAccuracyPercent, 78); // (4+2+1)/(5+2+2) = 7/9 = 78%
  assert.equal(stats.recurringErrors[0].topic, 'Bloqueos Auriculoventriculares');
  assert.ok(stats.overallProgressPercent > 0);
});
