import {
  DifficultyLevel,
  Ecg500CategoryId,
  Ecg500Record,
  LeadName,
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
import { ECG_500_CATEGORIES, getEcg500CategoryMeta } from './categories';
import { ECG_TEMPORAL_SEQUENCES } from './evolutions';

export { ECG_500_CATEGORIES, getEcg500CategoryMeta, ECG_TEMPORAL_SEQUENCES };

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
];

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
}

export function filterEcg500Catalog(filters: Ecg500FilterParams): Ecg500Record[] {
  const { categoryId = 'todas', level = 'todos', query = '' } = filters;
  const tokens = normalizeText(query)
    .split(/\s+/)
    .filter((t) => t.length > 0);

  return ECG_500_CATALOG.filter((rec) => {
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
  | 'rapido';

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
