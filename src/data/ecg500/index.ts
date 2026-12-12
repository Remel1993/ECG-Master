import {
  DifficultyLevel,
  Ecg500CategoryId,
  Ecg500Record,
  LeadName,
  RhythmId,
} from '../../types/ecg';
import { CAT1_SINUS_RECORDS } from './cat1Sinus';
import { CAT2_SUPRAVENTRICULAR_RECORDS } from './cat2Supraventricular';
import { CAT3_VENTRICULAR_RECORDS } from './cat3Ventricular';
import { CAT4_CONDUCTION_RECORDS } from './cat4Conduction';
import { CAT5_ISCHEMIA_RECORDS } from './cat5Ischemia';
import { CAT6_ELECTROLYTES_RECORDS } from './cat6Electrolytes';
import { CAT7_SYNDROMES_RECORDS } from './cat7Syndromes';
import { CAT8_EMERGENCIES_RECORDS } from './cat8Emergencies';
import { CAT_EXPANSION_200_RECORDS } from './catExpansion200';
import { CAT_EXPANSION_300_RECORDS } from './catExpansion300';
import { CAT_EXPANSION_EVERYDAY_RECORDS } from './catExpansionEveryday';
import { ECG_500_CATEGORIES, getEcg500CategoryMeta } from './categories';
import { ECG_TEMPORAL_CATEGORIES, ECG_TEMPORAL_SEQUENCES } from './evolutions';
import { buildEcg500CategoryRecords } from './builder';
import { getRhythmById, RHYTHM_CLINICAL_ORDER_INDEX } from '../rhythms';

export {
  ECG_500_CATEGORIES,
  getEcg500CategoryMeta,
  ECG_TEMPORAL_CATEGORIES,
  ECG_TEMPORAL_SEQUENCES,
};

export const ECG_500_CATALOG: Ecg500Record[] = [
  ...CAT1_SINUS_RECORDS,
  ...CAT2_SUPRAVENTRICULAR_RECORDS,
  ...CAT3_VENTRICULAR_RECORDS,
  ...CAT4_CONDUCTION_RECORDS,
  ...CAT5_ISCHEMIA_RECORDS,
  ...CAT6_ELECTROLYTES_RECORDS,
  ...CAT7_SYNDROMES_RECORDS,
  ...CAT8_EMERGENCIES_RECORDS,
  ...CAT_EXPANSION_200_RECORDS,
  ...CAT_EXPANSION_300_RECORDS,
  ...CAT_EXPANSION_EVERYDAY_RECORDS,
];

const CATEGORY_ORDER_MAP = new Map<Ecg500CategoryId, number>(
  ECG_500_CATEGORIES.map((c) => [c.id, c.code])
);

const LEVEL_ORDER_MAP: Record<DifficultyLevel, number> = {
  Básico: 0,
  Intermedio: 1,
  Avanzado: 2,
  Experto: 3,
};

const URGENCY_ORDER_MAP: Record<Ecg500Record['clinicalRelevance']['urgency'], number> = {
  'Rutina / Benigno': 0,
  'Moderada / Seguimiento': 1,
  'Alta / Urgencia': 2,
  'Crítica / Emergencia Vital': 3,
};

function numericEcgId(id: string): number {
  const parsed = Number.parseInt(id.replace(/\D+/g, ''), 10);
  return Number.isFinite(parsed) ? parsed : 99999;
}

export const ECG_500_CATALOG_ORDERED: Ecg500Record[] = [...ECG_500_CATALOG].sort((a, b) => {
  const catDiff =
    (CATEGORY_ORDER_MAP.get(a.categoryId) ?? 99) -
    (CATEGORY_ORDER_MAP.get(b.categoryId) ?? 99);
  if (catDiff !== 0) return catDiff;

  const rhythmDiff =
    (RHYTHM_CLINICAL_ORDER_INDEX.get(a.params.rhythmId) ?? 9999) -
    (RHYTHM_CLINICAL_ORDER_INDEX.get(b.params.rhythmId) ?? 9999);
  if (rhythmDiff !== 0) return rhythmDiff;

  const lvlDiff = LEVEL_ORDER_MAP[a.level] - LEVEL_ORDER_MAP[b.level];
  if (lvlDiff !== 0) return lvlDiff;

  const urgDiff =
    URGENCY_ORDER_MAP[a.clinicalRelevance.urgency] -
    URGENCY_ORDER_MAP[b.clinicalRelevance.urgency];
  if (urgDiff !== 0) return urgDiff;

  const hrDiff = a.measurements.heartRateBpm - b.measurements.heartRateBpm;
  if (hrDiff !== 0) return hrDiff;

  return numericEcgId(a.id) - numericEcgId(b.id);
});

const ECG_500_BY_ID = new Map<string, Ecg500Record>(
  ECG_500_CATALOG.map((rec) => [rec.id, rec])
);

export function getEcg500ById(id: string): Ecg500Record | undefined {
  return ECG_500_BY_ID.get(id);
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export interface Ecg500FilterParams {
  categoryId?: Ecg500CategoryId | 'todas';
  level?: DifficultyLevel | 'todos';
  query?: string;
  sortBy?: 'clinical' | 'id';
}

export function filterEcg500Catalog(filters: Ecg500FilterParams): Ecg500Record[] {
  const { categoryId = 'todas', level = 'todos', query = '', sortBy = 'clinical' } = filters;
  const tokens = normalizeText(query)
    .split(/\s+/)
    .filter((t) => t.length > 0);
  const source = sortBy === 'id' ? ECG_500_CATALOG : ECG_500_CATALOG_ORDERED;

  return source.filter((rec) => {
    if (categoryId !== 'todas' && rec.categoryId !== categoryId) return false;
    if (level !== 'todos' && rec.level !== level) return false;
    if (tokens.length === 0) return true;

    const haystack = normalizeText(
      [
        rec.id,
        rec.diagnosisName,
        rec.subcategory,
        rec.categoryLabel,
        rec.primaryDiagnosis,
        rec.affectedLeads.join(' '),
        rec.characteristicFindings.join(' '),
        rec.differentialDiagnoses.join(' '),
        rec.clinicalRelevance.clinicalSummary,
        rec.clinicalRelevance.clinicalVignette,
        rec.stSegment,
      ].join(' ')
    );

    return tokens.every((tok) => haystack.includes(tok));
  });
}

export type Ecg500TrainingMode =
  | 'examen'
  | 'aleatorio'
  | 'casos'
  | 'emergencias'
  | 'experto'
  | 'rapido'
  | 'refuerzo';

export interface Ecg500QuizQuestion {
  id: string;
  record: Ecg500Record;
  mode: Ecg500TrainingMode;
  prompt: string;
  isShockableQuestion: boolean;
  options: string[];
  correctIndex: number;
  lead: LeadName;
  twelveLead: boolean;
  hideHeartRate: boolean;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickDistractors(target: Ecg500Record, pool: Ecg500Record[]): string[] {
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

  // 1. Prioritize differential diagnoses directly relevant to the clinical trace
  for (const diff of shuffleArray(target.differentialDiagnoses)) {
    if (chosen.length >= 2) break;
    tryAdd(diff);
  }

  // 2. Pull genuine diagnoses from the same category (different base rhythm/subcategory where possible)
  const sameCategory = shuffleArray(
    pool.filter(
      (r) =>
        r.id !== target.id &&
        r.categoryId === target.categoryId &&
        r.params.rhythmId !== target.params.rhythmId
    )
  );
  for (const cand of sameCategory) {
    if (chosen.length >= 3) break;
    tryAdd(cand.diagnosisName);
  }

  // 3. Fallback across the full ECG catalog
  const fallbackPool = shuffleArray(ECG_500_CATALOG.filter((r) => r.id !== target.id));
  for (const cand of fallbackPool) {
    if (chosen.length >= 3) break;
    tryAdd(cand.diagnosisName);
  }

  return chosen.slice(0, 3);
}

export function buildEcg500ExamQuestions(
  mode: Ecg500TrainingMode,
  count: number,
  categoryFilter: Ecg500CategoryId | 'todas' = 'todas',
  levelFilter: DifficultyLevel | 'todos' = 'todos'
): Ecg500QuizQuestion[] {
  let pool = ECG_500_CATALOG.filter((rec) => {
    if (categoryFilter !== 'todas' && rec.categoryId !== categoryFilter) return false;
    if (levelFilter !== 'todos' && rec.level !== levelFilter) return false;
    return true;
  });

  if (mode === 'emergencias') {
    const emergencyPool = pool.filter(
      (r) => r.categoryId === 'emergencias' || typeof r.shockable === 'boolean'
    );
    if (emergencyPool.length > 0) pool = emergencyPool;
  } else if (mode === 'experto') {
    const expertPool = pool.filter(
      (r) => r.level === 'Experto' || r.level === 'Avanzado'
    );
    if (expertPool.length > 0) pool = expertPool;
  }

  if (pool.length === 0) {
    pool = ECG_500_CATALOG;
  }

  const selected = shuffleArray(pool).slice(0, Math.max(1, Math.min(count, pool.length)));

  return selected.map((rec, idx) => {
    const primaryLead: LeadName = rec.affectedLeads[0] ?? 'II';
    const isTwelveLead =
      rec.categoryId === 'isquemia' ||
      rec.categoryId === 'conduccion' ||
      rec.categoryId === 'sindromes' ||
      mode === 'experto';

    const askShockable =
      mode === 'emergencias' &&
      typeof rec.shockable === 'boolean' &&
      idx % 2 === 1;

    if (askShockable) {
      const shockableOptions = [
        'Ritmo Desfibrilable (FV / TV sin pulso — RCP + descarga inmediata)',
        'Ritmo No Desfibrilable (Asistolia / AESP — RCP + adrenalina, no descargar)',
        'Bradiarritmia Inestable con Pulso (Atropina / marcapasos transcutáneo, no desfibrilar)',
        'Taquiarritmia Inestable con Pulso (Cardioversión eléctrica sincronizada)',
      ];

      let correctIdx = 1;
      if (rec.shockable === true) {
        correctIdx = 0;
      } else if (
        rec.params.rhythmId === 'sinus_brady' ||
        rec.params.rhythmId === 'avb_3' ||
        rec.params.rhythmId === 'avb_2_advanced' ||
        rec.params.rhythmId === 'junctional_escape' ||
        rec.params.rhythmId === 'pacemaker_failure_sense'
      ) {
        correctIdx = 2;
      } else if (
        rec.params.heartRate >= 150 &&
        rec.params.rhythmId !== 'vfib' &&
        rec.params.rhythmId !== 'vt_mono' &&
        rec.params.rhythmId !== 'vt_poly' &&
        rec.params.rhythmId !== 'torsades'
      ) {
        correctIdx = 3;
      }

      return {
        id: `q500_${mode}_${rec.id}_${idx}`,
        record: rec,
        mode,
        prompt: `Escenario de Reanimación / Urgencias (${rec.id}): ${rec.clinicalRelevance.clinicalVignette} Según el trazado mostrado, ¿cuál es la clasificación y conducta eléctrica prioritaria?`,
        isShockableQuestion: true,
        options: shockableOptions,
        correctIndex: correctIdx,
        lead: primaryLead,
        twelveLead: false,
        hideHeartRate: true,
      };
    }

    const distractors = pickDistractors(rec, pool);
    const allOptions = shuffleArray([rec.diagnosisName, ...distractors]);
    const correctIndex = allOptions.indexOf(rec.diagnosisName);

    let prompt = '';
    if (mode === 'casos') {
      prompt = `Caso clínico (${rec.id}): ${rec.clinicalRelevance.clinicalVignette} ¿Qué diagnóstico electrocardiográfico explica mejor este trazado?`;
    } else if (mode === 'rapido') {
      prompt = `Reconocimiento rápido (${rec.id}): Identifica el patrón principal en las derivaciones mostradas.`;
    } else if (mode === 'emergencias') {
      prompt = `Emergencia crítica (${rec.id}): ${rec.clinicalRelevance.clinicalVignette} ¿Cuál es el diagnóstico exacto del ritmo observado?`;
    } else if (mode === 'experto') {
      prompt = `Desafío experto (${rec.id} · ${rec.subcategory}): Analiza morfología, eje, intervalos y criterios diferenciales. ¿Cuál es el diagnóstico preciso?`;
    } else {
      prompt = `Interpretación sistemática (${rec.id}): ${rec.clinicalRelevance.clinicalVignette} Selecciona el diagnóstico electrocardiográfico correcto.`;
    }

    return {
      id: `q500_${mode}_${rec.id}_${idx}`,
      record: rec,
      mode,
      prompt,
      isShockableQuestion: false,
      options: allOptions,
      correctIndex,
      lead: primaryLead,
      twelveLead: isTwelveLead,
      hideHeartRate: true,
    };
  });
}

export function buildFocusedEcg500PracticeQuestions(
  rhythmIds: RhythmId[],
  ecg500Ids: string[] = [],
  limit = 6
): Ecg500QuizQuestion[] {
  const seenRecordIds = new Set<string>();
  const prioritized: Ecg500Record[] = [];

  for (const id of ecg500Ids) {
    const rec = getEcg500ById(id);
    if (rec && !seenRecordIds.has(rec.id)) {
      seenRecordIds.add(rec.id);
      prioritized.push(rec);
    }
  }

  const targetRhythmSet = new Set<RhythmId>(rhythmIds);
  const matchingCatalog = shuffleArray(
    ECG_500_CATALOG.filter((rec) => targetRhythmSet.has(rec.params.rhythmId))
  );
  for (const rec of matchingCatalog) {
    if (!seenRecordIds.has(rec.id)) {
      seenRecordIds.add(rec.id);
      prioritized.push(rec);
    }
  }

  // Fallback synthesize from base RHYTHM_CATALOG if any rhythmId has zero archive entries
  for (const rId of rhythmIds) {
    const hasMatch = prioritized.some((r) => r.params.rhythmId === rId);
    if (!hasMatch) {
      const def = getRhythmById(rId);
      const fallbackCat: Ecg500CategoryId =
        def.category === 'Sinusales'
          ? 'sinusales'
          : def.category === 'Auriculares' || def.category === 'Supraventriculares'
          ? 'supraventriculares'
          : def.category === 'Ventriculares'
          ? 'ventriculares'
          : def.category === 'Bloqueos'
          ? 'conduccion'
          : rId.includes('stemi') || rId.includes('ischemia') || rId === 'de_winter' || rId.includes('wellens')
          ? 'isquemia'
          : 'sindromes';
      const [synthesized] = buildEcg500CategoryRecords(fallbackCat, 9001 + prioritized.length, [
        {
          diagnosisName: def.name,
          baseRhythmId: def.id,
          subcategory: def.subcategory ?? def.category,
          level: def.level,
          paramOverrides: {},
          vignette: def.clinicalRelevance,
        },
      ]);
      if (synthesized) {
        prioritized.push(synthesized);
      }
    }
  }

  if (prioritized.length === 0) {
    return buildEcg500ExamQuestions('aleatorio', limit);
  }

  const desiredCount = Math.max(1, limit);
  const selected: Ecg500Record[] = [];
  for (let i = 0; i < desiredCount; i++) {
    selected.push(prioritized[i % prioritized.length]);
  }

  return selected.map((rec, idx) => {
    const leadCycle: LeadName[] =
      rec.affectedLeads.length > 0 ? rec.affectedLeads : ['II', 'V2', 'V5'];
    const lead: LeadName = leadCycle[idx % leadCycle.length] ?? 'II';
    const isTwelveLead =
      rec.categoryId === 'isquemia' ||
      rec.categoryId === 'conduccion' ||
      rec.categoryId === 'sindromes';

    const distractors = pickDistractors(rec, ECG_500_CATALOG);
    const allOptions = shuffleArray([rec.diagnosisName, ...distractors]);
    const correctIndex = allOptions.indexOf(rec.diagnosisName);

    return {
      id: `q500_refuerzo_${rec.id}_${idx}_${Math.floor(Math.random() * 10000)}`,
      record: rec,
      mode: 'refuerzo',
      prompt: `Refuerzo dirigido (${rec.id}): ${rec.clinicalRelevance.clinicalVignette} Analiza el trazado ciego y confirma el diagnóstico exacto.`,
      isShockableQuestion: false,
      options: allOptions,
      correctIndex,
      lead,
      twelveLead: isTwelveLead,
      hideHeartRate: true,
    };
  });
}
