import { ECG_500_CATALOG } from '../data/ecg500';
import { EXAM_QUESTION_BANK } from '../data/evaluations';
import {
  DifficultyLevel,
  Ecg500CategoryId,
  Ecg500Record,
  ExamQuestion,
  LeadName,
  LevelAssessmentRecord,
  LevelQuestionReview,
  LevelTierStats,
  NextLevelTargetInfo,
  RhythmId,
} from '../types/ecg';

export const LEVEL_ASSESSMENT_TOTAL = 30;

export const LEVEL_ASSESSMENT_DISTRIBUTION: Record<DifficultyLevel, number> = {
  'Básico': 8,
  'Intermedio': 8,
  'Avanzado': 8,
  'Experto': 6,
};

export const ORDERED_LEVELS: DifficultyLevel[] = [
  'Básico',
  'Intermedio',
  'Avanzado',
  'Experto',
];

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestionOptions(q: ExamQuestion): ExamQuestion {
  const indexed = q.options.map((opt, idx) => ({
    opt,
    isCorrect: idx === q.correctIndex,
  }));
  const shuffled = shuffleArray(indexed);
  return {
    ...q,
    options: shuffled.map((item) => item.opt),
    correctIndex: shuffled.findIndex((item) => item.isCorrect),
  };
}

function map500CategoryToExamCategory(
  categoryId: Ecg500CategoryId
): ExamQuestion['category'] {
  switch (categoryId) {
    case 'sinusales':
      return 'Sinusales';
    case 'supraventriculares':
      return 'Supraventriculares';
    case 'ventriculares':
      return 'Ventriculares';
    case 'conduccion':
      return 'Bloqueos';
    case 'isquemia':
    case 'sindromes':
      return '12 Derivaciones';
    case 'emergencias':
      return 'Emergencias';
    default:
      return 'Otros';
  }
}

function build500Distractors(target: Ecg500Record): string[] {
  const targetNorm = normalizeText(target.diagnosisName);
  const chosen: string[] = [];
  const seen = new Set<string>([targetNorm]);

  const tryAdd = (label: string) => {
    const norm = normalizeText(label);
    if (!norm || seen.has(norm)) return false;
    seen.add(norm);
    chosen.push(label);
    return true;
  };

  for (const diff of shuffleArray(target.differentialDiagnoses)) {
    if (chosen.length >= 2) break;
    tryAdd(diff);
  }

  const sameCat = shuffleArray(
    ECG_500_CATALOG.filter(
      (r) =>
        r.id !== target.id &&
        r.categoryId === target.categoryId &&
        r.params.rhythmId !== target.params.rhythmId
    )
  );
  for (const cand of sameCat) {
    if (chosen.length >= 3) break;
    tryAdd(cand.diagnosisName);
  }

  const anyFallback = shuffleArray(
    ECG_500_CATALOG.filter((r) => r.id !== target.id)
  );
  for (const cand of anyFallback) {
    if (chosen.length >= 3) break;
    tryAdd(cand.diagnosisName);
  }

  return chosen.slice(0, 3);
}

function convert500RecordToExamQuestion(rec: Ecg500Record, idx: number): ExamQuestion {
  const distractors = build500Distractors(rec);
  const allOptions = shuffleArray([rec.diagnosisName, ...distractors]);
  const correctIndex = allOptions.indexOf(rec.diagnosisName);
  const primaryLead: LeadName = rec.affectedLeads[0] ?? 'II';
  const twelveLead =
    rec.categoryId === 'isquemia' ||
    rec.categoryId === 'conduccion' ||
    rec.categoryId === 'sindromes' ||
    rec.affectedLeads.length >= 3;

  const vignette = rec.clinicalRelevance?.clinicalVignette?.trim();
  const prompt = vignette
    ? `${vignette} Analiza el trazado ECG adjunto y selecciona el diagnóstico más preciso:`
    : `Analiza la morfología, intervalos y derivaciones mostradas (${rec.categoryLabel}). ¿Qué diagnóstico electrocardiográfico corresponde?`;

  const findingsNote =
    rec.characteristicFindings && rec.characteristicFindings.length > 0
      ? ` Claves: ${rec.characteristicFindings.slice(0, 2).join('; ')}.`
      : '';

  return {
    id: `lvl500_${rec.id}_${idx}`,
    modes: ['level_assessment'],
    category: map500CategoryToExamCategory(rec.categoryId),
    difficulty: rec.level,
    prompt,
    ecgParams: rec.params,
    lead: primaryLead,
    twelveLead,
    hideHeartRate: true,
    options: allOptions,
    correctIndex,
    explanation: `${rec.interpretationExplanation}${findingsNote}`,
    studyTopic: rec.diagnosisName,
  };
}

/**
 * Generates a stratified 30-question diagnostic exam covering all 4 clinical tiers:
 * 8 Básico + 8 Intermedio + 8 Avanzado + 6 Experto.
 * Mixes curated conceptual/FC/12-lead questions with diverse blind 500-ECG traces.
 */
export function buildLevelAssessmentExam(): ExamQuestion[] {
  const usedTopics = new Set<string>();
  const usedRhythms = new Set<string>();
  const pickedQuestions: ExamQuestion[] = [];

  for (const level of ORDERED_LEVELS) {
    const targetCount = LEVEL_ASSESSMENT_DISTRIBUTION[level];
    const tierPicked: ExamQuestion[] = [];

    const bankPool = shuffleArray(
      EXAM_QUESTION_BANK.filter((q) => q.difficulty === level)
    );

    // For Básico, prioritize at least 2 static grid HR calculation questions
    if (level === 'Básico') {
      const fcQuestions = bankPool.filter((q) => q.modes.includes('calculo_fc'));
      for (const q of fcQuestions.slice(0, 2)) {
        const topicKey = normalizeText(q.studyTopic);
        if (tierPicked.length >= targetCount) break;
        tierPicked.push(shuffleQuestionOptions({ ...q, id: `lvl_${q.id}` }));
        usedTopics.add(topicKey);
      }
    }

    const curatedQuota = Math.ceil(targetCount / 2);
    for (const q of bankPool) {
      if (tierPicked.length >= curatedQuota) break;
      if (tierPicked.some((already) => already.id === `lvl_${q.id}`)) continue;
      const topicKey = normalizeText(q.studyTopic);
      const rhythmKey = q.ecgParams?.rhythmId ? String(q.ecgParams.rhythmId) : '';
      if (usedTopics.has(topicKey)) continue;
      if (rhythmKey && usedRhythms.has(rhythmKey) && !q.modes.includes('calculo_fc')) continue;

      tierPicked.push(shuffleQuestionOptions({ ...q, id: `lvl_${q.id}` }));
      usedTopics.add(topicKey);
      if (rhythmKey && !q.modes.includes('calculo_fc')) {
        usedRhythms.add(rhythmKey);
      }
    }

    const catalogPool = shuffleArray(
      ECG_500_CATALOG.filter((rec) => rec.level === level)
    );

    for (const rec of catalogPool) {
      if (tierPicked.length >= targetCount) break;
      const topicKey = normalizeText(rec.diagnosisName);
      const rhythmKey = String(rec.params.rhythmId);
      if (usedTopics.has(topicKey) || usedRhythms.has(rhythmKey)) continue;

      tierPicked.push(convert500RecordToExamQuestion(rec, tierPicked.length));
      usedTopics.add(topicKey);
      usedRhythms.add(rhythmKey);
    }

    if (tierPicked.length < targetCount) {
      for (const q of bankPool) {
        if (tierPicked.length >= targetCount) break;
        if (tierPicked.some((already) => already.id === `lvl_${q.id}`)) continue;
        tierPicked.push(shuffleQuestionOptions({ ...q, id: `lvl_${q.id}` }));
      }
    }
    if (tierPicked.length < targetCount) {
      for (const rec of catalogPool) {
        if (tierPicked.length >= targetCount) break;
        const idPrefix = `lvl500_${rec.id}_`;
        if (tierPicked.some((already) => already.id.startsWith(idPrefix))) continue;
        tierPicked.push(convert500RecordToExamQuestion(rec, tierPicked.length));
      }
    }

    pickedQuestions.push(...tierPicked.slice(0, targetCount));
  }

  return shuffleArray(pickedQuestions).slice(0, LEVEL_ASSESSMENT_TOTAL);
}

export interface CategoryStatItem {
  category: string;
  correct: number;
  total: number;
  percent: number;
  status: 'dominado' | 'en_desarrollo' | 'prioritario';
}

export function computeCategoryAnalytics(
  categoryBreakdown: Record<string, { correct: number; total: number }>
): CategoryStatItem[] {
  return Object.entries(categoryBreakdown)
    .filter(([, s]) => s.total > 0)
    .map(([category, stats]) => {
      const percent = Math.round((stats.correct / stats.total) * 100);
      const status: CategoryStatItem['status'] =
        percent >= 75 ? 'dominado' : percent >= 50 ? 'en_desarrollo' : 'prioritario';
      return {
        category,
        correct: stats.correct,
        total: stats.total,
        percent,
        status,
      };
    })
    .sort((a, b) => a.percent - b.percent || b.total - a.total);
}

export function computeNextLevelGap(
  assessment: Pick<
    LevelAssessmentRecord,
    'determinedLevel' | 'percentage' | 'levelBreakdown'
  >
): NextLevelTargetInfo | null {
  const b = assessment.levelBreakdown['Básico']?.percent ?? 0;
  const i = assessment.levelBreakdown['Intermedio']?.percent ?? 0;
  const a = assessment.levelBreakdown['Avanzado']?.percent ?? 0;
  const e = assessment.levelBreakdown['Experto']?.percent ?? 0;
  const total = assessment.percentage;

  if (assessment.determinedLevel === 'Básico') {
    return {
      targetLevel: 'Intermedio',
      criteria: [
        {
          label: 'Puntaje global del examen',
          currentText: `${total}%`,
          targetText: '≥ 47% (14/30)',
          met: total >= 47,
        },
        {
          label: 'Bloque Básico sólido',
          currentText: `${b}%`,
          targetText: '≥ 62% (5/8)',
          met: b >= 62,
        },
        {
          label: 'Bloque Intermedio funcional',
          currentText: `${i}%`,
          targetText: '≥ 50% (4/8)',
          met: i >= 50,
        },
      ],
    };
  }

  if (assessment.determinedLevel === 'Intermedio') {
    return {
      targetLevel: 'Avanzado',
      criteria: [
        {
          label: 'Puntaje global del examen',
          currentText: `${total}%`,
          targetText: '≥ 67% (20/30)',
          met: total >= 67,
        },
        {
          label: 'Bloque Básico consolidado',
          currentText: `${b}%`,
          targetText: '≥ 62% (5/8)',
          met: b >= 62,
        },
        {
          label: 'Bloque Intermedio consolidado',
          currentText: `${i}%`,
          targetText: '≥ 62% (5/8)',
          met: i >= 62,
        },
        {
          label: 'Bloque Avanzado solvente',
          currentText: `${a}%`,
          targetText: '≥ 62% (5/8)',
          met: a >= 62,
        },
      ],
    };
  }

  if (assessment.determinedLevel === 'Avanzado') {
    return {
      targetLevel: 'Experto',
      criteria: [
        {
          label: 'Puntaje global del examen',
          currentText: `${total}%`,
          targetText: '≥ 83% (25/30)',
          met: total >= 83,
        },
        {
          label: 'Base (Básico + Intermedio + Avanzado)',
          currentText: `${b}% / ${i}% / ${a}%`,
          targetText: '≥ 75% en los 3 bloques',
          met: b >= 75 && i >= 75 && a >= 75,
        },
        {
          label: 'Bloque Experto',
          currentText: `${e}%`,
          targetText: '≥ 67% (4/6)',
          met: e >= 67,
        },
      ],
    };
  }

  return null;
}

export interface StudyActionItem {
  title: string;
  subtitle: string;
  lessonId?: string;
  lessonLevel?: 1 | 2 | 3 | 4 | 5;
  rhythmId?: RhythmId;
  badge: string;
}

const CATEGORY_TO_REMEDIATION: Record<string, StudyActionItem> = {
  Interpretación: {
    title: 'Frecuencia Cardíaca, Regularidad e Intervalos',
    subtitle: 'Domina regla de los 300/1500, regla de 6 segundos y medición PR/QRS/QTc.',
    lessonId: 'n2_fc_regularidad',
    lessonLevel: 2,
    rhythmId: 'nsr',
    badge: 'Academia Nivel 2',
  },
  Sinusales: {
    title: 'Ritmo Sinusal Normal y Variantes',
    subtitle: 'Criterios de onda P sinusal, bradicardia, taquicardia y arritmia sinusal.',
    lessonId: 'n1_ritmo_sinusal_variantes',
    lessonLevel: 1,
    rhythmId: 'sinus_brady',
    badge: 'Academia Nivel 1',
  },
  Auriculares: {
    title: 'Arritmias Auriculares y Flutter / FA',
    subtitle: 'Distingue ondas f caóticas vs ondas F en diente de sierra y foco auricular.',
    lessonId: 'n3_auriculares_tsv',
    lessonLevel: 3,
    rhythmId: 'aflutter',
    badge: 'Academia Nivel 3',
  },
  Supraventriculares: {
    title: 'TSV, Reentrada Nodal y Preexcitación (WPW)',
    subtitle: 'Diferencia AVNRT, AVRT, conducción aberrante (Ashman) y vía accesoria.',
    lessonId: 'n3_preexcitacion_wpw',
    lessonLevel: 3,
    rhythmId: 'avnrt',
    badge: 'Academia Nivel 3',
  },
  Ventriculares: {
    title: 'Taquicardias de QRS Ancho y Ectopias Ventriculares',
    subtitle: 'Criterios de Brugada, disociación AV, TV monomórfica y Torsades de Pointes.',
    lessonId: 'n4_ventriculares_bloqueos',
    lessonLevel: 4,
    rhythmId: 'vt_mono',
    badge: 'Academia Nivel 4',
  },
  Bloqueos: {
    title: 'Bloqueos AV (1.º, 2.º y 3.º Grado) y Ramas',
    subtitle: 'Mobitz I vs Mobitz II vs 2:1, bloqueo AV completo y BRD/BRI/hemibloqueos.',
    lessonId: 'n2_bloqueos_av_primer_segundo',
    lessonLevel: 2,
    rhythmId: 'avb_2_mobitz1',
    badge: 'Academia Nivel 2',
  },
  '12 Derivaciones': {
    title: 'Isquemia, Territorios Coronarios y Patrones ST',
    subtitle: 'Localización IAMCEST, Wellens A/B, De Winter, Sgarbossa y Brugada.',
    lessonId: 'n3_isquemia_sca',
    lessonLevel: 3,
    rhythmId: 'wellens_type_a',
    badge: 'Academia Nivel 3',
  },
  Emergencias: {
    title: 'Ritmos de Paro, Torsades y Reanimación ACLS',
    subtitle: 'Manejo inmediato de FV, TV sin pulso, AESP y taquiarritmias inestables.',
    lessonId: 'n4_torsades_tv_polimorfica',
    lessonLevel: 4,
    rhythmId: 'torsades',
    badge: 'Academia Nivel 4',
  },
  Otros: {
    title: 'Electrolitos, Marcapasos y Toxicología',
    subtitle: 'Hiperpotasemia, hipopotasemia, toxicidad por ATC/digoxina y disfunciones de marcapasos.',
    lessonId: 'n5_electrolitos_toxicologia',
    lessonLevel: 5,
    rhythmId: 'hyperkalemia_sine_wave',
    badge: 'Academia Nivel 5',
  },
};

export function buildClinicalStudyActions(
  assessment: LevelAssessmentRecord
): StudyActionItem[] {
  const categories = computeCategoryAnalytics(assessment.categoryBreakdown);
  const weakCategories = categories.filter((c) => c.percent < 75);
  const actions: StudyActionItem[] = [];
  const seenLessons = new Set<string>();

  for (const cat of weakCategories) {
    const mapped = CATEGORY_TO_REMEDIATION[cat.category];
    if (!mapped) continue;
    if (mapped.lessonId && seenLessons.has(mapped.lessonId)) continue;
    if (mapped.lessonId) seenLessons.add(mapped.lessonId);
    actions.push({
      ...mapped,
      badge: `${cat.category}: ${cat.correct}/${cat.total} (${cat.percent}%)`,
    });
    if (actions.length >= 4) break;
  }

  if (actions.length === 0) {
    actions.push({
      title: 'Integración Electrofisiológica de Alta Complejidad',
      subtitle: 'Consolida trazados raros y combinaciones de alto riesgo clínico.',
      lessonId: 'n5_casos_integrados_electrofisiologia',
      lessonLevel: 5,
      rhythmId: 'wpw_afib',
      badge: 'Perfeccionamiento',
    });
  }

  return actions;
}

export function buildDerivedClinicalInsights(
  assessment: LevelAssessmentRecord
): string[] {
  if (assessment.clinicalInsights && assessment.clinicalInsights.length > 0) {
    return assessment.clinicalInsights;
  }

  const insights: string[] = [];
  const b = assessment.levelBreakdown['Básico']?.percent ?? 0;
  const i = assessment.levelBreakdown['Intermedio']?.percent ?? 0;
  const a = assessment.levelBreakdown['Avanzado']?.percent ?? 0;
  const e = assessment.levelBreakdown['Experto']?.percent ?? 0;

  if (b < 63) {
    insights.push(
      `Brecha de base detectada: el bloque Básico quedó en ${b}%. Consolidar medición de FC, intervalos y ondas P-QRS-T elevará todos tus bloques superiores.`
    );
  } else if (b >= 85) {
    insights.push(
      `Base muy sólida (${b}% en Básico): interpretas con seguridad ritmo sinusal, frecuencia cardíaca e intervalos normales.`
    );
  }

  if (i >= 75 && a < 60) {
    insights.push(
      `Tu techo actual está entre Intermedio (${i}%) y Avanzado (${a}%): dominas arritmias frecuentes, pero necesitas reforzar 12 derivaciones, bloqueos avanzados y taquicardias de QRS ancho.`
    );
  } else if (a >= 70 && e < 60) {
    insights.push(
      `Buen desempeño clínico hasta Avanzado (${a}%), con salto pendiente en patrones Experto (${e}%: síndromes ocultos, toxicidades y fallos de marcapasos).`
    );
  }

  const categories = computeCategoryAnalytics(assessment.categoryBreakdown);
  const weakest = categories[0];
  const strongest = categories[categories.length - 1];
  if (weakest && strongest && weakest.category !== strongest.category) {
    if (strongest.percent >= 75) {
      insights.push(
        `Tu área más fuerte fue ${strongest.category} (${strongest.percent}%), mientras que ${weakest.category} (${weakest.percent}%) concentra el mayor margen de mejora.`
      );
    } else {
      insights.push(
        `Tu prioridad inmediata es ${weakest.category} (${weakest.correct}/${weakest.total} · ${weakest.percent}%).`
      );
    }
  }

  const avgSec =
    assessment.avgTimePerQuestionSec ??
    Math.round(assessment.elapsedSec / Math.max(1, assessment.totalQuestions));
  if (avgSec <= 12 && assessment.percentage < 70) {
    insights.push(
      `Ritmo de respuesta muy rápido (~${avgSec} s/pregunta). Tomarte unos segundos extra para medir PR, QRS y ST evitará caer en trazados trampa.`
    );
  } else if (avgSec >= 45) {
    insights.push(
      `Lectura analítica detenida (~${avgSec} s/pregunta). Conforme automatices los criterios básicos ganarás velocidad manteniendo la precisión.`
    );
  } else {
    insights.push(
      `Ritmo de lectura equilibrado (~${avgSec} s por pregunta en promedio).`
    );
  }

  return insights;
}

export function evaluateEcgLevelDiagnostic(
  questions: ExamQuestion[],
  answers: Record<string, number>,
  elapsedSec: number,
  isPartial = false,
  questionTimesSec: Record<string, number> = {}
): LevelAssessmentRecord {
  const rawLevelCounts: Record<DifficultyLevel, { correct: number; total: number }> = {
    'Básico': { correct: 0, total: 0 },
    'Intermedio': { correct: 0, total: 0 },
    'Avanzado': { correct: 0, total: 0 },
    'Experto': { correct: 0, total: 0 },
  };

  const categoryBreakdown: Record<string, { correct: number; total: number }> = {};
  const missedByTier: Record<DifficultyLevel, string[]> = {
    'Básico': [],
    'Intermedio': [],
    'Avanzado': [],
    'Experto': [],
  };

  const questionReviews: LevelQuestionReview[] = [];
  let correctCount = 0;
  let answeredCount = 0;
  let correctTimeSum = 0;
  let correctTimeCount = 0;
  let incorrectTimeSum = 0;
  let incorrectTimeCount = 0;

  questions.forEach((q, index) => {
    const chosen = answers[q.id];
    if (chosen !== undefined) answeredCount += 1;

    const ok = chosen === q.correctIndex;
    const spent = questionTimesSec[q.id];

    rawLevelCounts[q.difficulty].total += 1;
    if (!categoryBreakdown[q.category]) {
      categoryBreakdown[q.category] = { correct: 0, total: 0 };
    }
    categoryBreakdown[q.category].total += 1;

    if (ok) {
      correctCount += 1;
      rawLevelCounts[q.difficulty].correct += 1;
      categoryBreakdown[q.category].correct += 1;
      if (typeof spent === 'number' && spent > 0) {
        correctTimeSum += spent;
        correctTimeCount += 1;
      }
    } else {
      missedByTier[q.difficulty].push(q.studyTopic);
      if (typeof spent === 'number' && spent > 0) {
        incorrectTimeSum += spent;
        incorrectTimeCount += 1;
      }
    }

    questionReviews.push({
      questionId: q.id,
      index: index + 1,
      category: q.category,
      difficulty: q.difficulty,
      prompt: q.prompt,
      chosenIndex: chosen,
      chosenOption: chosen !== undefined ? q.options[chosen] : undefined,
      correctOption: q.options[q.correctIndex],
      isCorrect: ok,
      explanation: q.explanation,
      studyTopic: q.studyTopic,
      timeSpentSec: typeof spent === 'number' ? spent : undefined,
      ecgParams: q.ecgParams,
      lead: q.lead,
      twelveLead: q.twelveLead,
    });
  });

  const totalQuestions = questions.length;
  const percentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const toStats = (c: { correct: number; total: number }): LevelTierStats => ({
    correct: c.correct,
    total: c.total,
    percent: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0,
  });

  const levelBreakdown: Record<DifficultyLevel, LevelTierStats> = {
    'Básico': toStats(rawLevelCounts['Básico']),
    'Intermedio': toStats(rawLevelCounts['Intermedio']),
    'Avanzado': toStats(rawLevelCounts['Avanzado']),
    'Experto': toStats(rawLevelCounts['Experto']),
  };

  const b = levelBreakdown['Básico'].percent;
  const i = levelBreakdown['Intermedio'].percent;
  const a = levelBreakdown['Avanzado'].percent;
  const e = levelBreakdown['Experto'].percent;

  let determinedLevel: DifficultyLevel = 'Básico';
  let subBadge = 'Base en Construcción';
  let headline = 'Nivel Real Actual: Básico';
  let clinicalSummary = '';

  if (percentage >= 83 && b >= 75 && i >= 75 && a >= 75 && e >= 67) {
    determinedLevel = 'Experto';
    subBadge = percentage >= 93 ? 'Maestría Clínica ECG' : 'Dominio Experto Consolidado';
    headline = 'Nivel Real Actual: Experto';
    clinicalSummary = `Obtuviste ${correctCount}/${totalQuestions} (${percentage}%), sosteniendo ≥ 75% en los niveles Básico, Intermedio y Avanzado y ${e}% en patrones de alta complejidad (Experto). Reconoces con solvencia equivalentes isquémicos, bloqueos complejos, canalopatías y trazados trampa.`;
  } else if (percentage >= 67 && b >= 62 && i >= 62 && a >= 62) {
    determinedLevel = 'Avanzado';
    subBadge = percentage >= 77 ? 'Avanzado Camino a Experto' : 'Nivel Avanzado Sólido';
    headline = 'Nivel Real Actual: Avanzado';
    clinicalSummary = `Tu desempeño global fue ${correctCount}/${totalQuestions} (${percentage}%), con dominio firme en trazados básicos (${b}%), intermedios (${i}%) y avanzados (${a}%). El salto al nivel Experto (${e}% actual) requiere afinar signos sutiles como Wellens, De Winter, Sgarbossa y disfunciones complejas de marcapasos.`;
  } else if (percentage >= 47 && b >= 62 && i >= 50) {
    determinedLevel = 'Intermedio';
    subBadge = percentage >= 60 ? 'Intermedio Consolidado' : 'Intermedio en Progreso';
    headline = 'Nivel Real Actual: Intermedio';
    clinicalSummary = `Lograste ${correctCount}/${totalQuestions} (${percentage}%), demostrando base funcional en lectura elemental (${b}%) y arritmias frecuentes (${i}%). Tus mayores oportunidades de mejora están en el nivel Avanzado (${a}%) y Experto (${e}%): bloqueos complejos, 12 derivaciones e isquemia aguda.`;
  } else {
    determinedLevel = 'Básico';
    if (percentage >= 50 && b < 62) {
      subBadge = 'Fundamentos por Reforzar';
      clinicalSummary = `Alcanzaste ${correctCount}/${totalQuestions} (${percentage}%), pero tu precisión en el bloque Básico (${b}%) quedó por debajo del umbral necesario. Antes de avanzar a diagnósticos complejos conviene asegurar cálculo de frecuencia cardíaca, ritmo sinusal e intervalos PR/QRS/QT.`;
    } else if (percentage >= 35) {
      subBadge = 'Básico Avanzando a Intermedio';
      clinicalSummary = `Tu puntaje actual es ${correctCount}/${totalQuestions} (${percentage}%). Identificas patrones elementales (${b}% en Básico), pero aún requieres consolidar arritmias supraventriculares, extrasístoles y bloqueos para pasar con seguridad al nivel Intermedio.`;
    } else {
      subBadge = 'Etapa Inicial de Lectura ECG';
      clinicalSummary = `Con ${correctCount}/${totalQuestions} (${percentage}%), te encuentras en etapa inicial de interpretación electrocardiográfica. Enfócate paso a paso en papel milimetrado, cálculo de FC, ondas P y ritmo sinusal normal.`;
    }
    headline = 'Nivel Real Actual: Básico';
  }

  if (isPartial) {
    clinicalSummary += ` (Evaluación calculada de forma parcial con ${answeredCount} de ${totalQuestions} preguntas respondidas.)`;
  }

  const strengths: string[] = [];
  for (const lvl of ORDERED_LEVELS) {
    if (levelBreakdown[lvl].total > 0 && levelBreakdown[lvl].percent >= 75) {
      strengths.push(`Bloque ${lvl} (${levelBreakdown[lvl].percent}%)`);
    }
  }
  for (const [cat, stats] of Object.entries(categoryBreakdown)) {
    if (stats.total >= 2 && Math.round((stats.correct / stats.total) * 100) >= 75) {
      strengths.push(`${cat} (${stats.correct}/${stats.total})`);
    }
  }

  const weakestTopics = Array.from(
    new Set([
      ...missedByTier['Básico'],
      ...missedByTier['Intermedio'],
      ...missedByTier['Avanzado'],
      ...missedByTier['Experto'],
    ])
  ).slice(0, 6);

  const recommendations: string[] = [];
  if (b < 75) {
    recommendations.push(
      'Prioridad 1 (Academia Nivel 1–2): repasa papel milimetrado, regla de los 300/1500, ondas P-QRS-T e intervalos normales.'
    );
  }
  if (i < 70) {
    recommendations.push(
      'Prioridad 2 (Ritmos frecuentes): practica diferenciación entre fibrilación auricular, flutter auricular, TSV y bloqueo AV 1.º grado en el Simulador.'
    );
  }
  if (a < 70) {
    recommendations.push(
      'Prioridad 3 (12 derivaciones e isquemia): entrena localización de IAMCEST, bloqueos de rama (BRD/BRI) y taquicardias de QRS ancho.'
    );
  }
  if (e < 70 && determinedLevel !== 'Básico') {
    recommendations.push(
      'Perfeccionamiento Experto: revisa Wellens A/B, De Winter, Brugada 1 vs 2, Sgarbossa en BRI y fallos de marcapasos en Biblioteca.'
    );
  }
  if (weakestTopics.length > 0) {
    recommendations.push(`Temas específicos a reforzar: ${weakestTopics.join(' · ')}.`);
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Desempeño sobresaliente en todos los bloques. Mantén tu agudeza clínica en Emergencias ACLS y casos contrarreloj.'
    );
  }

  const safeElapsed = Math.max(1, elapsedSec);
  const avgTimePerQuestionSec = Math.round(safeElapsed / Math.max(1, answeredCount || totalQuestions));
  const avgTimeCorrectSec =
    correctTimeCount > 0 ? Math.round(correctTimeSum / correctTimeCount) : null;
  const avgTimeIncorrectSec =
    incorrectTimeCount > 0 ? Math.round(incorrectTimeSum / incorrectTimeCount) : null;

  const baseRecord: LevelAssessmentRecord = {
    id: `lvl_assess_${Date.now()}`,
    timestamp: Date.now(),
    determinedLevel,
    subBadge,
    totalQuestions,
    answeredCount,
    correctCount,
    incorrectCount: totalQuestions - correctCount,
    percentage,
    elapsedSec: safeElapsed,
    isPartial,
    levelBreakdown,
    categoryBreakdown,
    strengths: strengths.slice(0, 5),
    weakestTopics,
    headline,
    clinicalSummary,
    recommendations,
    avgTimePerQuestionSec,
    avgTimeCorrectSec,
    avgTimeIncorrectSec,
    questionReviews,
  };

  baseRecord.nextLevelTarget = computeNextLevelGap(baseRecord);

  const insights = buildDerivedClinicalInsights(baseRecord);
  if (
    avgTimeCorrectSec !== null &&
    avgTimeIncorrectSec !== null &&
    Math.abs(avgTimeCorrectSec - avgTimeIncorrectSec) >= 5
  ) {
    if (avgTimeIncorrectSec < avgTimeCorrectSec) {
      insights.push(
        `Patrón de velocidad: en tus errores tardaste menos (${avgTimeIncorrectSec} s) que en tus aciertos (${avgTimeCorrectSec} s). Dedicar unos segundos extra ante duda diagnóstica reducirá errores evitables.`
      );
    } else {
      insights.push(
        `Patrón de duda clínica: en las preguntas falladas invertiste más tiempo (${avgTimeIncorrectSec} s vs ${avgTimeCorrectSec} s en aciertos), señal de que identificaste la complejidad pero dudaste entre dos diagnósticos diferenciales.`
      );
    }
  }
  baseRecord.clinicalInsights = insights;

  return baseRecord;
}
