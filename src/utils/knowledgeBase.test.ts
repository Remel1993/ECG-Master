import test from 'node:test';
import assert from 'node:assert/strict';
import { RHYTHM_CATALOG } from '../data/rhythms';
import { auditRhythmCatalog } from './rhythmQualityAudit';
import { searchRhythmsSmart } from './rhythmSearch';
import {
  classifyEcgTopics,
  extractTextPagesFromPlainText,
  searchBibliographyDocuments,
} from './docExtractor';
import { UploadedBibliographyDoc } from '../types/ecg';
import { ACADEMY_LESSONS } from '../data/academy';
import { BIBLIOGRAPHY_CLINICAL_RULES, getBibliographySourceById } from '../data/bibliography';
import { EXAM_QUESTION_BANK } from '../data/evaluations';
import {
  WHITEBOARD_BASIC_STRIP_RHYTHM_IDS,
  getWhiteboardBasicRhythmIds,
} from '../data/whiteboardClasses';
import { DEFAULT_ECG_PARAMS, generateLeadSeries } from '../engine/ecgMath';

function countRPeaks(series: Float32Array, sampleRate: number, thresholdMv = 0.45): number[] {
  const minDistanceSamples = Math.round(0.24 * sampleRate);
  const peaks: number[] = [];
  for (let i = 1; i < series.length - 1; i++) {
    if (series[i] > thresholdMv && series[i] >= series[i - 1] && series[i] >= series[i + 1]) {
      if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minDistanceSamples) {
        peaks.push(i);
      }
    }
  }
  return peaks;
}

test('Automated rhythm catalog quality audit passes with zero errors across all 259 patterns', () => {
  const report = auditRhythmCatalog(RHYTHM_CATALOG);
  assert.equal(report.totalCount, 259, `Expected 259 rhythms, got ${report.totalCount}`);
  assert.deepEqual(report.errors, [], `Quality audit found errors: ${report.errors.join(' | ')}`);
  assert.equal(report.valid, true);
});

test('Academy curriculum contains 25 modules across 5 levels with 100+ questions and valid rhythm references', () => {
  assert.equal(ACADEMY_LESSONS.length, 25);
  const validRhythmIds = new Set(RHYTHM_CATALOG.map((r) => r.id));
  const lessonIds = new Set<string>();
  const questionIds = new Set<string>();
  let totalQuestions = 0;

  for (const lvl of [1, 2, 3, 4, 5] as const) {
    const count = ACADEMY_LESSONS.filter((l) => l.level === lvl).length;
    assert.equal(count, 5, `Expected 5 lessons in level ${lvl}, got ${count}`);
  }

  for (const lesson of ACADEMY_LESSONS) {
    assert.ok(!lessonIds.has(lesson.id), `Duplicate lesson id: ${lesson.id}`);
    lessonIds.add(lesson.id);
    assert.ok(lesson.explanation.length >= 5, `Expected >= 5 theory paragraphs in ${lesson.id}`);
    assert.ok(lesson.questions.length >= 4, `Expected >= 4 questions in ${lesson.id}`);
    if (lesson.rhythmExample.rhythmId) {
      assert.ok(validRhythmIds.has(lesson.rhythmExample.rhythmId), `Invalid rhythmId in ${lesson.id}`);
    }
    for (const ex of lesson.examples ?? []) {
      if (ex.params.rhythmId) {
        assert.ok(validRhythmIds.has(ex.params.rhythmId), `Invalid example rhythmId in ${lesson.id}/${ex.id}`);
      }
    }
    for (const q of lesson.questions) {
      assert.ok(!questionIds.has(q.id), `Duplicate question id: ${q.id}`);
      questionIds.add(q.id);
      assert.ok(q.options.length >= 4, `Expected >= 4 options in ${q.id}`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length, `Invalid correctIndex in ${q.id}`);
      totalQuestions++;
    }
  }
  assert.ok(totalQuestions >= 100, `Expected >= 100 academy questions, got ${totalQuestions}`);
});

test('No duplicate prompts exist in Academy lessons or Evaluation question bank', () => {
  const academyPrompts = new Set<string>();
  for (const lesson of ACADEMY_LESSONS) {
    for (const q of lesson.questions) {
      const normalized = q.prompt.trim().toLowerCase();
      assert.ok(!academyPrompts.has(normalized), `Duplicate Academy prompt in ${q.id}`);
      academyPrompts.add(normalized);
    }
  }

  const examPrompts = new Set<string>();
  for (const q of EXAM_QUESTION_BANK) {
    const normalized = q.prompt.trim().toLowerCase();
    assert.ok(!examPrompts.has(normalized), `Duplicate Exam prompt in ${q.id}`);
    examPrompts.add(normalized);
    assert.equal(q.options.length, 4, `Expected 4 options in ${q.id}`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length, `Invalid correctIndex in ${q.id}`);
    const uniqueOpts = new Set(q.options.map((o) => o.trim().toLowerCase()));
    assert.equal(uniqueOpts.size, 4, `Duplicate option found in ${q.id}`);
  }
});

test('Square-counting heart rate exercises enforce static strip, hidden FC, and exact grid/QRS math', () => {
  const fcExamQuestions = EXAM_QUESTION_BANK.filter((q) => q.modes.includes('calculo_fc'));
  assert.equal(fcExamQuestions.length, 12, 'Expected 12 square-counting HR exam questions');

  const n2Lesson = ACADEMY_LESSONS.find((l) => l.id === 'n2_fc_regularidad');
  assert.ok(n2Lesson, 'Expected n2_fc_regularidad lesson');
  const academyFcQuestions = n2Lesson.questions.filter((q) => Boolean(q.rhythmPreview));
  assert.equal(academyFcQuestions.length, 4, 'Expected 4 static square-counting HR questions in Academy n2_fc_regularidad');

  const allFcExercises = [
    ...fcExamQuestions.map((q) => ({ id: q.id, params: q.ecgParams, staticStrip: q.staticStrip, hideHeartRate: q.hideHeartRate, alignFirstRToGrid: q.alignFirstRToGrid, sixSecondMode: q.sixSecondMode })),
    ...academyFcQuestions.map((q) => ({ id: q.id, params: q.rhythmPreview!, staticStrip: q.staticStrip, hideHeartRate: q.hideHeartRate, alignFirstRToGrid: q.alignFirstRToGrid, sixSecondMode: q.sixSecondMode })),
  ];

  const sampleRate = 500;
  for (const item of allFcExercises) {
    assert.equal(item.staticStrip, true, `${item.id} must use a static ECG strip`);
    assert.equal(item.hideHeartRate, true, `${item.id} must hide heart rate`);
    const fullParams = { ...DEFAULT_ECG_PARAMS, ...item.params };

    if (item.sixSecondMode) {
      const series = generateLeadSeries('II', fullParams, 6.0, sampleRate, 0);
      const peaks = countRPeaks(series, sampleRate, 0.45);
      const expectedCount = Math.round(fullParams.heartRate / 10);
      assert.equal(peaks.length, expectedCount, `${item.id}: expected ${expectedCount} QRS in 6.0 s, got ${peaks.length}`);
    } else if (item.alignFirstRToGrid) {
      const prMs = fullParams.prIntervalMs ?? 160;
      const startOffsetSec = (0.045 + prMs / 1000 + 0.024) - 0.2;
      const series = generateLeadSeries('II', fullParams, 3.6, sampleRate, startOffsetSec);
      const peaks = countRPeaks(series, sampleRate, 0.45);
      assert.ok(peaks.length >= 2, `${item.id}: expected at least 2 R peaks`);
      const firstRSec = peaks[0] / sampleRate;
      const rrSec = (peaks[1] - peaks[0]) / sampleRate;
      const expectedRrSec = 60 / fullParams.heartRate;
      assert.ok(
        Math.abs(firstRSec - 0.2) <= 0.012,
        `${item.id}: first R peak at ${firstRSec.toFixed(3)}s, expected 0.200s (1st 5mm grid line)`
      );
      assert.ok(
        Math.abs(rrSec - expectedRrSec) <= 0.012,
        `${item.id}: measured R-R ${rrSec.toFixed(3)}s vs expected ${expectedRrSec.toFixed(3)}s`
      );
    }
  }
});

test('Bibliography clinical rules include the countdown HR rule, expanded rules, and valid source/rhythm citations', () => {
  assert.ok(BIBLIOGRAPHY_CLINICAL_RULES.length >= 18, `Expected >= 18 clinical rules, got ${BIBLIOGRAPHY_CLINICAL_RULES.length}`);
  const countdownRule = BIBLIOGRAPHY_CLINICAL_RULES.find((r) => r.id === 'rule_hr_countdown');
  assert.ok(countdownRule, 'Expected rule_hr_countdown in BIBLIOGRAPHY_CLINICAL_RULES');
  assert.ok(countdownRule.table.length >= 6);
  const rightPostRule = BIBLIOGRAPHY_CLINICAL_RULES.find((r) => r.id === 'rule_right_posterior_leads');
  assert.ok(rightPostRule, 'Expected rule_right_posterior_leads in BIBLIOGRAPHY_CLINICAL_RULES');
  const validRhythmIds = new Set(RHYTHM_CATALOG.map((r) => r.id));
  for (const rule of BIBLIOGRAPHY_CLINICAL_RULES) {
    assert.ok(getBibliographySourceById(rule.sourceId), `Invalid sourceId ${rule.sourceId} in ${rule.id}`);
    if (rule.practiceRhythmId) {
      assert.ok(validRhythmIds.has(rule.practiceRhythmId), `Invalid practiceRhythmId ${rule.practiceRhythmId} in ${rule.id}`);
    }
  }
});

test('Smart clinical search resolves natural-language morphology queries accurately', () => {
  const wideIrregular = searchRhythmsSmart('QRS ancho y ritmo irregular', RHYTHM_CATALOG);
  assert.ok(wideIrregular.length > 0, 'Expected matches for "QRS ancho y ritmo irregular"');
  const topIds = wideIrregular.slice(0, 12).map((h) => h.rhythm.id);
  assert.ok(
    topIds.includes('vt_poly') || topIds.includes('torsades') || topIds.includes('pvc') || topIds.includes('wpw_afib'),
    `Expected polymorphic VT, Torsades, WPW AFib, or PVC among top hits, got ${topIds.join(', ')}`
  );

  const wpwHits = searchRhythmsSmart('PR corto onda delta', RHYTHM_CATALOG);
  assert.equal(wpwHits[0]?.rhythm.id, 'wpw');

  const pmHits = searchRhythmsSmart('espículas marcapasos DDD', RHYTHM_CATALOG);
  assert.ok(pmHits.some((h) => h.rhythm.id === 'pacemaker_ddd'));

  const dextroHits = searchRhythmsSmart('dextrocardia', RHYTHM_CATALOG);
  assert.equal(dextroHits[0]?.rhythm.id, 'dextrocardia');

  const sgarbossaHits = searchRhythmsSmart('sgarbossa', RHYTHM_CATALOG);
  assert.equal(sgarbossaHits[0]?.rhythm.id, 'sgarbossa_lbbb');

  const lowVoltHits = searchRhythmsSmart('bajo voltaje', RHYTHM_CATALOG);
  assert.equal(lowVoltHits[0]?.rhythm.id, 'low_voltage_qrs');

  const fusionHits = searchRhythmsSmart('pseudofusion marcapasos', RHYTHM_CATALOG);
  assert.equal(fusionHits[0]?.rhythm.id, 'pacemaker_fusion');

  const stemiSeptalHits = searchRhythmsSmart('anteroseptal', RHYTHM_CATALOG);
  assert.ok(stemiSeptalHits.some((h) => h.rhythm.id === 'stemi_anteroseptal'));

  const lglHits = searchRhythmsSmart('Lown Ganong Levine', RHYTHM_CATALOG);
  assert.equal(lglHits[0]?.rhythm.id, 'lgl_syndrome');

  const bayesHits = searchRhythmsSmart('bloqueo interauricular Bayes', RHYTHM_CATALOG);
  assert.equal(bayesHits[0]?.rhythm.id, 'bayes_syndrome');

  const kounisHits = searchRhythmsSmart('Kounis anafilaxia', RHYTHM_CATALOG);
  assert.equal(kounisHits[0]?.rhythm.id, 'kounis_syndrome');

  const concaveStemiHits = searchRhythmsSmart('SCACEST concavo', RHYTHM_CATALOG);
  assert.ok(concaveStemiHits.some((h) => h.rhythm.id === 'stemi_anterior_concave'));

  const minimalStemiHits = searchRhythmsSmart('elevacion minima ST', RHYTHM_CATALOG);
  assert.ok(minimalStemiHits.some((h) => h.rhythm.id === 'stemi_anterior_minimal'));

  const plateauStemiHits = searchRhythmsSmart('punto J meseta', RHYTHM_CATALOG);
  assert.ok(plateauStemiHits.some((h) => h.rhythm.id === 'stemi_high_j_plateau'));

  const highJConvexHits = searchRhythmsSmart('punto J ascendido convexo', RHYTHM_CATALOG);
  assert.ok(highJConvexHits.some((h) => h.rhythm.id === 'stemi_high_j_convex'));

  const hypoFlatHits = searchRhythmsSmart('hipokalemia linea plana st-t', RHYTHM_CATALOG);
  assert.ok(hypoFlatHits.some((h) => h.rhythm.id === 'hypokalemia_flat_stt'));

  const hypoInvHits = searchRhythmsSmart('hipokalemia onda T invertida onda U', RHYTHM_CATALOG);
  assert.ok(hypoInvHits.some((h) => h.rhythm.id === 'hypokalemia_inverted_t'));

  const hypoNoUHits = searchRhythmsSmart('hipokalemia st plano sin onda u', RHYTHM_CATALOG);
  assert.equal(hypoNoUHits[0]?.rhythm.id, 'hypokalemia_flat_st_no_u');

  const preSineHits = searchRhythmsSmart('hiperkalemia sinusoide agudo qrs ancho onda t', RHYTHM_CATALOG);
  assert.equal(preSineHits[0]?.rhythm.id, 'hyperkalemia_pre_sinusoidal');

  const sinovenHits = searchRhythmsSmart('hiperpotasemia ritmo sinoventricular sin P', RHYTHM_CATALOG);
  assert.ok(sinovenHits.some((h) => h.rhythm.id === 'hyperkalemia_sinoventricular'));

  const malePatternHits = searchRhythmsSmart('patron masculino punto J V2 V3', RHYTHM_CATALOG);
  assert.ok(malePatternHits.some((h) => h.rhythm.id === 'normal_male_pattern'));

  const highV1Hits = searchRhythmsSmart('colocacion alta V1 V2 2. EIC', RHYTHM_CATALOG);
  assert.ok(highV1Hits.some((h) => h.rhythm.id === 'high_v1_v2_misplacement'));

  const atrialBigemHits = searchRhythmsSmart('bigeminismo auricular', RHYTHM_CATALOG);
  assert.equal(atrialBigemHits[0]?.rhythm.id, 'atrial_bigeminy');

  const pacAberrHits = searchRhythmsSmart('extrasistole auricular aberrante', RHYTHM_CATALOG);
  assert.ok(pacAberrHits.some((h) => h.rhythm.id === 'pac_aberrant_rbbb'));

  const nstemiFlatHits = searchRhythmsSmart('scasest aplanado onda t aplanada', RHYTHM_CATALOG);
  assert.ok(nstemiFlatHits.some((h) => h.rhythm.id === 'nstemi_flat_t'));

  const pseudoHits = searchRhythmsSmart('pseudonormalizacion onda t', RHYTHM_CATALOG);
  assert.equal(pseudoHits[0]?.rhythm.id, 'nstemi_t_pseudonormalization');

  const upslopingHits = searchRhythmsSmart('descenso ascendente taquicardia upsloping', RHYTHM_CATALOG);
  assert.equal(upslopingHits[0]?.rhythm.id, 'tachycardia_upsloping_st');

  const blockedBigemHits = searchRhythmsSmart('bigeminismo auricular bloqueado pseudobradicardia', RHYTHM_CATALOG);
  assert.equal(blockedBigemHits[0]?.rhythm.id, 'blocked_atrial_bigeminy');

  const extremeAvb1Hits = searchRhythmsSmart('bav 1 grado extremo pr > 300', RHYTHM_CATALOG);
  assert.equal(extremeAvb1Hits[0]?.rhythm.id, 'avb1_extreme_p_on_t');

  const v2v4SwapHits = searchRhythmsSmart('intercambio precordial V2 V4', RHYTHM_CATALOG);
  assert.equal(v2v4SwapHits[0]?.rhythm.id, 'precordial_v2_v4_swap');

  const speed50Hits = searchRhythmsSmart('velocidad 50 mm/s falsa bradicardia', RHYTHM_CATALOG);
  assert.equal(speed50Hits[0]?.rhythm.id, 'calibration_error_50mms');

  const v1v2SwapHits = searchRhythmsSmart('intercambio V1 V2 R alta V1', RHYTHM_CATALOG);
  assert.equal(v1v2SwapHits[0]?.rhythm.id, 'precordial_v1_v2_swap');

  const lvhVoltageHits = searchRhythmsSmart('hvi voltaje sin strain', RHYTHM_CATALOG);
  assert.equal(lvhVoltageHits[0]?.rhythm.id, 'lvh_voltage_only');

  const s1s2s3Hits = searchRhythmsSmart('S1S2S3 eje indeterminado', RHYTHM_CATALOG);
  assert.equal(s1s2s3Hits[0]?.rhythm.id, 's1s2s3_pattern');

  const parasystoleHits = searchRhythmsSmart('parasistolia acoplamiento variable fusion', RHYTHM_CATALOG);
  assert.equal(parasystoleHits[0]?.rhythm.id, 'ventricular_parasystole');
});

test('Document extractor parses chapters, classifies ECG topics, and returns cited page snippets', () => {
  const sampleText = [
    '# Capítulo 1. Síndromes Coronarios Agudos',
    'El patrón de De Winter muestra depresión ascendente del segmento ST en precordiales con ondas T altas y simétricas.',
    '',
    '# Capítulo 2. Marcapasos y Conducción',
    'En modo DDD se observan dos espículas: una auricular y una ventricular separadas por el intervalo AV.',
  ].join('\n');

  const pages = extractTextPagesFromPlainText(sampleText, 'md');
  assert.equal(pages.length, 2);
  assert.ok(pages[0].chapter.includes('Síndromes Coronarios Agudos'));
  assert.ok(pages[1].chapter.includes('Marcapasos'));

  const topics = classifyEcgTopics(sampleText);
  assert.ok(topics.includes('Síndromes Coronarios e Isquemia'));
  assert.ok(topics.includes('Marcapasos'));

  const doc: UploadedBibliographyDoc = {
    id: 'test_doc_1',
    title: 'Manual de Prueba ECG',
    author: 'Equipo Docente',
    edition: '1.ª Ed.',
    sourceType: 'Manual de Cardiología',
    fileName: 'manual.md',
    fileFormat: 'md',
    uploadedAt: 1700000000000,
    totalPages: pages.length,
    detectedTopics: topics,
    detectedChapters: pages.map((p) => p.chapter),
    pages,
  };

  const hits = searchBibliographyDocuments([doc], 'De Winter');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].pageNumber, 1);
  assert.equal(hits[0].title, 'Manual de Prueba ECG');
  assert.ok(hits[0].snippet.includes('De Winter'));
});

test('Whiteboard classroom randomizer pool contains only valid core basic rhythms and excludes advanced/trap variants', () => {
  const validRhythmIds = new Set(RHYTHM_CATALOG.map((r) => r.id));
  const stripPool = getWhiteboardBasicRhythmIds(false);
  const full12LeadPool = getWhiteboardBasicRhythmIds(true);

  assert.equal(stripPool.length, WHITEBOARD_BASIC_STRIP_RHYTHM_IDS.length);
  assert.ok(stripPool.length >= 15);
  assert.ok(full12LeadPool.length > stripPool.length);

  for (const id of full12LeadPool) {
    assert.ok(validRhythmIds.has(id), `Invalid rhythmId ${id} in whiteboard basic pool`);
  }

  const excludedComplexOrTrapIds = [
    'brugada_type1',
    'wellens_type_a',
    'de_winter',
    'torsades',
    'trifascicular_block',
    'ashman_phenomenon',
    'calibration_error_50mms',
    'lead_reversal_la_ra',
    'hyperkalemia_sine_wave',
    'dual_av_nodal_double_fire',
  ];
  for (const excluded of excludedComplexOrTrapIds) {
    assert.equal(
      full12LeadPool.includes(excluded as never),
      false,
      `Complex/trap rhythm ${excluded} must not appear in whiteboard basic randomizer`
    );
  }
});
