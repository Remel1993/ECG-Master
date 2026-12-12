import test from 'node:test';
import assert from 'node:assert/strict';
import { auditEcg500Catalog } from './ecg500Audit';
import {
  ECG_500_CATALOG,
  ECG_TEMPORAL_SEQUENCES,
  buildEcg500ExamQuestions,
  filterEcg500Catalog,
  getEcg500ById,
} from '../data/ecg500';

test('1100-ECG Master Library passes full structural, clinical, bibliography, and signal synthesis audit', () => {
  const report = auditEcg500Catalog();
  assert.equal(report.totalCount, 1100, `Expected 1100 ECGs, got ${report.totalCount}`);
  assert.equal(report.uniqueParamSignatures, 1100, `Expected 1100 unique parameterized traces, got ${report.uniqueParamSignatures}`);
  assert.deepEqual(report.categoryCounts, {
    sinusales: 101,
    supraventriculares: 163,
    ventriculares: 145,
    conduccion: 117,
    isquemia: 213,
    electrolitos: 112,
    sindromes: 149,
    emergencias: 100,
  });
  assert.deepEqual(report.errors, [], `Audit errors: ${report.errors.slice(0, 10).join(' | ')}`);
  assert.equal(report.valid, true);
});

test('1100-ECG filtering and lookup resolve categories, difficulty levels, and clinical text accurately', () => {
  assert.equal(filterEcg500Catalog({ categoryId: 'todas', level: 'todos', query: '' }).length, 1100);

  const wellens = filterEcg500Catalog({ query: 'Wellens' });
  assert.ok(wellens.length >= 4);
  assert.ok(wellens.some((r) => r.categoryId === 'isquemia'));

  const sinusoidal = filterEcg500Catalog({ categoryId: 'electrolitos', query: 'sinusoidal' });
  assert.ok(sinusoidal.length >= 3);
  assert.ok(sinusoidal.some((r) => r.id === 'ECG-350'));

  const sample = getEcg500ById('ECG-500');
  assert.ok(sample);
  assert.equal(sample.categoryId, 'emergencias');

  const everyday = getEcg500ById('ECG-1100');
  assert.ok(everyday);
  assert.equal(everyday.params.rhythmId, 'calibration_error_gain_double');

  assert.equal(ECG_TEMPORAL_SEQUENCES.length, 30, `Expected 30 temporal progressions, got ${ECG_TEMPORAL_SEQUENCES.length}`);
  for (const seq of ECG_TEMPORAL_SEQUENCES) {
    for (const st of seq.stages) {
      assert.ok(getEcg500ById(st.ecgId), `Missing stage record ${st.ecgId}`);
    }
  }
});

test('6-mode 1000-ECG training quiz builder produces valid randomized questions with unique options and shockable checks', () => {
  const modes = ['examen', 'aleatorio', 'casos', 'emergencias', 'experto', 'rapido'] as const;
  for (const mode of modes) {
    const questions = buildEcg500ExamQuestions(mode, 10, 'todas', 'todos');
    assert.equal(questions.length, 10, `Expected 10 questions for mode ${mode}`);
    for (const q of questions) {
      assert.equal(q.options.length, 4, `Expected 4 options in ${q.id}`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4, `Invalid correctIndex in ${q.id}`);
      const uniqueOpts = new Set(q.options.map((o) => o.trim().toLowerCase()));
      assert.equal(uniqueOpts.size, 4, `Duplicate option in ${q.id}: ${q.options.join(' | ')}`);
      assert.equal(q.hideHeartRate, true);
    }
  }

  const emergencyQuestions = buildEcg500ExamQuestions('emergencias', 8, 'emergencias', 'todos');
  assert.ok(emergencyQuestions.some((q) => q.isShockableQuestion));
  assert.equal(
    ECG_500_CATALOG.filter((r) => r.categoryId === 'emergencias' && typeof r.shockable === 'boolean')
      .length,
    100
  );
});
