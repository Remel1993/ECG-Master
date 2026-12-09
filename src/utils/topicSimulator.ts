import { ECG_500_CATALOG } from '../data/ecg500';
import { EXAM_QUESTION_BANK } from '../data/evaluations';
import { RHYTHM_CATALOG, getRhythmById } from '../data/rhythms';
import { DEFAULT_ECG_PARAMS } from '../engine/ecgMath';
import { EcgParameters, RhythmId } from '../types/ecg';

export interface ResolvedSimulationTarget {
  params: EcgParameters;
  label: string;
  rhythmId: RhythmId;
  ecg500Id?: string;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const KEYWORD_FALLBACKS: Array<{ keywords: string[]; rhythmId: RhythmId }> = [
  { keywords: ['vfib', 'fibrilacion ventricular', 'desfibrilable', 'paro'], rhythmId: 'vfib' },
  { keywords: ['torsades', 'qt largo', 'puntas torcidas'], rhythmId: 'torsades' },
  { keywords: ['taquicardia ventricular', 'monomorfica'], rhythmId: 'vt_mono' },
  { keywords: ['fibrilacion auricular'], rhythmId: 'afib' },
  { keywords: ['flutter', 'fluter', 'aleteo'], rhythmId: 'aflutter' },
  { keywords: ['tsv', 'supraventricular', 'reentrada'], rhythmId: 'avnrt' },
  { keywords: ['wpw', 'preexcitacion', 'delta'], rhythmId: 'wpw' },
  { keywords: ['mobitz i', 'wenckebach'], rhythmId: 'avb_2_mobitz1' },
  { keywords: ['mobitz ii'], rhythmId: 'avb_2_mobitz2' },
  { keywords: ['bloqueo av completo', 'tercer grado', 'disociacion'], rhythmId: 'avb_3' },
  { keywords: ['bloqueos auriculoventriculares', 'bloqueo av'], rhythmId: 'avb_1' },
  { keywords: ['rama', 'brdhh', 'brihh', 'bloqueo de rama'], rhythmId: 'rbbb' },
  { keywords: ['extrasistoles', 'bigeminismo', 'pvc'], rhythmId: 'ventricular_bigeminy' },
  { keywords: ['hipercalemia', 'hiperpotasemia', 'electrolit'], rhythmId: 'hyperkalemia' },
  { keywords: ['lateral alto', 'avl'], rhythmId: 'stemi_high_lateral' },
  { keywords: ['meseta'], rhythmId: 'stemi_high_j_plateau' },
  { keywords: ['ascendido y convexo', 'j alto y convexo'], rhythmId: 'stemi_high_j_convex' },
  { keywords: ['punto j', 'ascendido y recto'], rhythmId: 'stemi_high_j_straight' },
  { keywords: ['ascendido y concavo'], rhythmId: 'stemi_high_j_concave' },
  { keywords: ['elevacion minima', 'sutil'], rhythmId: 'stemi_anterior_minimal' },
  { keywords: ['stemi inferior', 'scacest inferior', 'cara inferior'], rhythmId: 'stemi_inferior' },
  { keywords: ['concavo'], rhythmId: 'stemi_anterior_concave' },
  { keywords: ['recto', 'plano'], rhythmId: 'stemi_anterior_straight' },
  { keywords: ['isquem', 'coronaria', 'segmento st', 'stemi', 'scacest', 'iamcest', 'iam'], rhythmId: 'stemi_anterior' },
  { keywords: ['marcapasos'], rhythmId: 'pacemaker' },
  { keywords: ['bradicardia'], rhythmId: 'sinus_brady' },
  { keywords: ['taquicardia sinusal'], rhythmId: 'sinus_tachy' },
  { keywords: ['arritmia sinusal'], rhythmId: 'sinus_arrhythmia' },
];

export function resolveTopicSimulation(topic: string): ResolvedSimulationTarget {
  const norm = normalizeText(topic);

  // 1. Exact diagnosis match in 500 ECG catalog (used by Ecg500TrainingPane)
  const exact500 = ECG_500_CATALOG.find(
    (rec) =>
      normalizeText(rec.diagnosisName) === norm ||
      normalizeText(rec.primaryDiagnosis) === norm
  );
  if (exact500) {
    return {
      params: exact500.params,
      label: `${exact500.id} · ${exact500.diagnosisName}`,
      rhythmId: exact500.params.rhythmId,
      ecg500Id: exact500.id,
    };
  }

  // 2. Classic exam studyTopic match that includes ECG parameters
  const exactExamQ = EXAM_QUESTION_BANK.find(
    (q) => q.ecgParams && normalizeText(q.studyTopic) === norm
  );
  if (exactExamQ?.ecgParams) {
    const merged = { ...DEFAULT_ECG_PARAMS, ...exactExamQ.ecgParams };
    return {
      params: merged,
      label: exactExamQ.studyTopic,
      rhythmId: merged.rhythmId,
    };
  }

  // 3. Direct or partial match in base rhythm catalog
  const exactRhythm = RHYTHM_CATALOG.find((r) => {
    const rNorm = normalizeText(r.name);
    return rNorm === norm || rNorm.includes(norm) || norm.includes(rNorm);
  });
  if (exactRhythm) {
    return {
      params: exactRhythm.defaultParams,
      label: exactRhythm.name,
      rhythmId: exactRhythm.id,
    };
  }

  // 4. Token overlap match against 500 ECG catalog
  const tokens = norm.split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
  if (tokens.length > 0) {
    let bestRec = null as (typeof ECG_500_CATALOG)[number] | null;
    let bestScore = 0;
    for (const rec of ECG_500_CATALOG) {
      const hay = normalizeText(`${rec.diagnosisName} ${rec.primaryDiagnosis}`);
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestRec = rec;
      }
    }
    if (bestRec && bestScore >= Math.min(2, tokens.length)) {
      return {
        params: bestRec.params,
        label: `${bestRec.id} · ${bestRec.diagnosisName}`,
        rhythmId: bestRec.params.rhythmId,
        ecg500Id: bestRec.id,
      };
    }
  }

  // 5. Clinical keyword fallback
  for (const entry of KEYWORD_FALLBACKS) {
    if (entry.keywords.some((kw) => norm.includes(kw))) {
      const def = getRhythmById(entry.rhythmId);
      return {
        params: def.defaultParams,
        label: topic,
        rhythmId: def.id,
      };
    }
  }

  const nsr = getRhythmById('nsr');
  return {
    params: nsr.defaultParams,
    label: topic,
    rhythmId: nsr.id,
  };
}
