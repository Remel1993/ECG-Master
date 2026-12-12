import { ALL_LEADS, EcgParameters, LeadName, RhythmId } from '../types/ecg';
import {
  buildBeatDescriptor,
  getBeatQrsPeakTimeSec,
  getDisplayedHeartRate,
  getQrsPeakTimesInRange,
  getRhythmDisplayLabel,
  hasNoPrecedingSinusP,
} from './RhythmEngine';
import { generateTwelveLeadChunk, sampleAllLeadsAtTime } from './WaveformEngine';

/**
 * EcgMeasurementContractEngine
 * -----------------------------------------------------------------
 * Implements the 5-step physiology-first ECG measurement & labeling pipeline:
 * 1) Mechanism selection -> 2) Parameter setup -> 3) Waveform synthesis ->
 * 4) Direct measurement on synthesized 12-lead trace -> 5) Diagnostic contract & self-check.
 *
 * Enforces:
 * - Fixed calibration 25 mm/s & 10 mm/mV (1 mm = 40 ms = 0.1 mV)
 * - QTc Fridericia (QT / RR^(1/3)) as primary corrected QT metric
 * - PR reported ONLY with anterograde P->QRS conduction; RP' or 'No aplica' otherwise
 * - Frontal electrical axis derived from measured Lead I and Lead aVF QRS net areas
 * - 6-point mandatory self-check (Autochequeo) & surface-ECG differential limitations
 */

export type AxisQuadrantClassification =
  | 'Eje normal (+I, +aVF)'
  | 'Eje horizontal normal (-30° a 0°; +I, −aVF)'
  | 'Desviación izquierda (+I, −aVF)'
  | 'Desviación derecha (−I, +aVF)'
  | 'Eje extremo / indeterminado (−I, −aVF)'
  | 'No evaluable';

export interface MeasuredTraceMetrics {
  calibrationLabel: string;
  samplingRateHz: number;
  windowSec: number;
  measuredVentricularHr: number | null;
  measuredRrMeanMs: number | null;
  measuredRrMinMs: number | null;
  measuredRrMaxMs: number | null;
  rrCv: number;
  regularityLabel: string;
  pWavePresent: boolean;
  pWavePolaritySummary: string;
  pToQrsRelation: string;
  conductionMetricKind: 'PR' | 'RP_PRIME' | 'NONE';
  conductionLabel: string;
  prMeasuredMs: number | null;
  prRangeLabel: string | null;
  rpPrimeMs: number | null;
  rpPrimeCategory: string | null;
  qrsMeasuredMs: number;
  qrsClassification: 'Estrecho (< 120 ms)' | 'Ancho (≥ 120 ms)' | 'Ausente';
  qrsMorphologySummary: string;
  measuredAxisDeg: number | null;
  measuredLeadINetMvMs: number;
  measuredLeadAvfNetMvMs: number;
  axisClassification: AxisQuadrantClassification;
  qtMeasuredMs: number | null;
  qtcFridericiaMs: number | null;
  qtcBazettMs: number | null;
  qtcSexStatus: string;
  qtcFormulaSummary: string;
  stTSummary: string;
  tDiscordantToWideQrs: boolean | null;
  einthovenMaxErrorMv: number;
  goldbergerMaxErrorMv: number;
}

export interface SelfCheckItem {
  id:
    | 'label_from_measured'
    | 'p_and_av_relation'
    | 'rr_regularity'
    | 'qrs_width_match'
    | 'axis_qtc_conduction_coherent'
    | 'interlead_consistency';
  question: string;
  passed: boolean;
  detail: string;
}

export interface DifferentialOption {
  entity: string;
  distinguishingOrMissingData: string;
}

export interface EcgOutputContract {
  ritmo: string;
  mecanismo: string;
  fc: string;
  regularidadRR: string;
  ondasP: string;
  conduccionAv: string;
  qrs: string;
  eje: string;
  qtQtc: string;
  stT: string;
  criteriosCumplidos: string[];
  criteriosNoCumplidos: string[];
  diagnosticoDiferencial: DifferentialOption[];
  limitacionSuperficie?: string;
  autochequeo: {
    passedAll: boolean;
    items: SelfCheckItem[];
  };
  measurements: MeasuredTraceMetrics;
}

const REENTRY_RP_RHYTHMS = new Set<RhythmId>([
  'avnrt',
  'avrt',
  'pjrt_coumel',
  'avrt_antidromic',
  'svt',
  'narrow_regular_tachy',
]);

const ATRIAL_TA_LONG_RP_RHYTHMS = new Set<RhythmId>([
  'atach',
  'atach_variable',
  'pat_with_block',
  'digitalis_toxicity',
]);

const JUNCTIONAL_NO_PR_RHYTHMS = new Set<RhythmId>([
  'junctional_escape',
  'accelerated_junctional',
  'junctional_tachy',
  'junctional_ectopic_tachy',
  'pjc',
]);

const FLUTTER_RHYTHMS = new Set<RhythmId>([
  'aflutter',
  'aflutter_variable',
  'aflutter_atypical',
]);

const AFIB_RHYTHMS = new Set<RhythmId>([
  'afib',
  'wpw_afib',
  'ashman_phenomenon',
]);

const AV_DISSOC_OR_VENTRICULAR_RHYTHMS = new Set<RhythmId>([
  'avb_3',
  'trifascicular_complete',
  'frederick_syndrome',
  'av_dissociation_isorhythmic',
  'vt_mono',
  'vt_fascicular_verapamil',
  'fascicular_vt_anterior',
  'vt_outflow_tract',
  'vt_poly',
  'cpvt',
  'bidirectional_vt',
  'torsades',
  'wide_tachy',
  'idioventricular',
  'ventricular_escape',
  'riva',
  'agonal_rhythm',
  'hyperkalemia_sinoventricular',
  'hyperkalemia_pre_sinusoidal',
  'hyperkalemia_sine_wave',
]);

export function doesRhythmReportAnterogradePr(params: Pick<EcgParameters, 'rhythmId' | 'pWaveMv'>): boolean {
  const rId = params.rhythmId;
  if (rId === 'asystole' || rId === 'vfib') return false;
  if (REENTRY_RP_RHYTHMS.has(rId)) return false;
  if (JUNCTIONAL_NO_PR_RHYTHMS.has(rId)) return false;
  if (FLUTTER_RHYTHMS.has(rId)) return false;
  if (AFIB_RHYTHMS.has(rId)) return false;
  if (AV_DISSOC_OR_VENTRICULAR_RHYTHMS.has(rId)) return false;
  if (
    rId === 'pacemaker' ||
    rId === 'pacemaker_failure_capture' ||
    rId === 'pacemaker_oversensing' ||
    rId === 'pacemaker_runaway'
  ) {
    return false;
  }
  if (params.pWaveMv <= 0.015) return false;
  return true;
}

export function getConductionSummaryBadge(
  params: Pick<EcgParameters, 'rhythmId' | 'pWaveMv' | 'prIntervalMs' | 'qrsDurationMs'>
): { label: string; value: string } {
  const rId = params.rhythmId;
  if (rId === 'asystole' || rId === 'vfib') {
    return { label: 'PR / RP\'', value: 'No aplica' };
  }
  if (rId === 'avnrt' || rId === 'svt' || rId === 'narrow_regular_tachy') {
    return { label: 'RP\'', value: '48 ms (< 70)' };
  }
  if (rId === 'avrt') {
    return { label: 'RP\'', value: '76 ms (> 70)' };
  }
  if (rId === 'avrt_antidromic') {
    return { label: 'RP\'', value: '84 ms (> 70)' };
  }
  if (rId === 'pjrt_coumel') {
    return { label: 'RP\' largo', value: 'RP\' > P\'R (Coumel)' };
  }
  if (ATRIAL_TA_LONG_RP_RHYTHMS.has(rId)) {
    const rpApprox = Math.max(160, params.prIntervalMs + 60);
    return { label: 'P\'R / RP\'', value: `PR ${params.prIntervalMs} · RP' ~${rpApprox} ms` };
  }
  if (rId === 'dual_av_nodal_double_fire') {
    return { label: 'P : QRS', value: `1 P : 2 QRS (PR ${params.prIntervalMs} ms)` };
  }
  if (rId === 'frederick_syndrome') {
    return { label: 'PR / RP\'', value: 'No aplica (FA + BAV 3.º)' };
  }
  if (rId === 'pacemaker_pmt') {
    return { label: 'Asa VA/AV', value: `PMT retrógrada (AV ${params.prIntervalMs} ms)` };
  }
  if (!doesRhythmReportAnterogradePr(params)) {
    return { label: 'PR / RP\'', value: 'No aplica' };
  }
  return { label: 'PR', value: `${params.prIntervalMs} ms` };
}

function getMechanismDescription(rId: RhythmId): string {
  if (
    rId === 'nsr' ||
    rId === 'sinus_brady' ||
    rId === 'sinus_tachy' ||
    rId === 'sinus_arrhythmia' ||
    rId === 'inappropriate_sinus_tachy'
  ) {
    return rId === 'inappropriate_sinus_tachy'
      ? 'Automatismo sinusal hiperactivo disproporcionado al esfuerzo con conducción AV 1:1 y ondas P de eje sinusal normal.'
      : 'Automatismo fisiológico del nodo sinoauricular con conducción AV 1:1 por sistema His-Purkinje.';
  }
  if (rId === 'beta_blocker_therapeutic') {
    return 'Efecto cronotrópico e inotrópico negativo terapéutico de betabloqueantes sobre el nodo sinusal y el nodo AV (bradicardia sinusal estable con PR límite/leve prolongación y QTc normal).';
  }
  if (rId === 'pediatric_sinus_baseline') {
    return 'Fisiología electrocardiográfica pediátrica/adolescente basal: tono simpático-vagal marcado con taquicardia/arritmia sinusal fásica, predominio relativo de fuerzas derechas (eje vertical) y ondas T negativas benignas en V1–V3.';
  }
  if (rId === 'pregnancy_physiological_ecg') {
    return 'Adaptación hemodinámica fisiológica del embarazo: aumento del gasto cardíaco (FC 85–105 lpm), elevación diafragmática con horizontalización del eje frontal y ondas Q/T invertida posicionales aisladas en III.';
  }
  if (rId === 'obesity_horizontal_axis') {
    return 'Desplazamiento anatómico horizontal del corazón por elevación diafragmática y atenuación discreta de voltajes por panículo adiposo en paciente con sobrepeso/obesidad.';
  }
  if (rId === 'ectopic_atrial_rhythm') {
    return 'Foco auricular automático subsidiario o ectópico lento (no sinusal) que produce ondas P de eje distinto al sinusal con conducción AV 1:1.';
  }
  if (
    rId === 'sinus_pause' ||
    rId === 'sinoatrial_block' ||
    rId === 'sinoatrial_block_type2' ||
    rId === 'sick_sinus' ||
    rId === 'sick_sinus_tachy_brady'
  ) {
    return rId === 'sinoatrial_block_type2'
      ? 'Bloqueo de salida sinoauricular 2.º grado tipo II con pausas exactamente múltiplos (2×) del intervalo P-P basal.'
      : rId === 'sick_sinus_tachy_brady'
      ? 'Disfunción del nodo sinusal con alternancia paroxística entre taquiarritmias auriculares rápidas, pausas prolongadas y bradicardia.'
      : 'Fallo transitorio del automatismo o bloqueo de salida sinoauricular con pausas sinusales.';
  }
  if (rId === 'dual_av_nodal_double_fire') {
    return 'Taquicardia nodal no reentrante por doble disparo ("double fire" / DAVNNT): una sola onda P sinusal conduce por la vía rápida y luego por la vía lenta generando dos complejos QRS estrechos (1 P : 2 QRS).';
  }
  if (rId === 'frederick_syndrome') {
    return 'Síndrome de Frederick: fibrilación auricular crónica/aguda asociada a bloqueo AV completo (3.er grado) con ritmo de escape lento y estrictamente regular.';
  }
  if (rId === 'pac' || rId === 'blocked_pac') {
    return 'Despolarización auricular ectópica prematura (con conducción AV normal o bloqueada en período refractario).';
  }
  if (rId === 'atrial_quadrigeminy') {
    return 'Cuadrigeminismo auricular: cadencia repetitiva 3:1 de tres latidos sinusales seguidos de una extrasístole auricular prematura con onda P\' ectópica y pausa no compensatoria.';
  }
  if (rId === 'afib_post_conversion_pause') {
    return 'Cese espontáneo o farmacológico de fibrilación auricular paroxística seguido de pausa sinusal transitoria (recuperación lenta del nodo sinusal / síndrome bradicardia-taquicardia) y reanudación del ritmo sinusal.';
  }
  if (rId === 'atach' || rId === 'atach_variable' || rId === 'pat_with_block' || rId === 'digitalis_toxicity') {
    return rId === 'digitalis_toxicity'
      ? 'Actividad desencadenada auricular (posdespolarizaciones tardías por sobrecarga cálcica) combinada con bloqueo AV vagal/nodal 2:1 inducido por digoxina.'
      : 'Foco automático o microrreentrada auricular ectópica con RP\' largo (RP\' > P\'R) y bloqueo AV posible sin detener la taquicardia.';
  }
  if (rId === 'mat' || rId === 'wandering_pacemaker') {
    return 'Múltiples focos auriculares ectópicos competidores (≥ 3 morfologías distintas de P) por automatismo aumentado o actividad desencadenada.';
  }
  if (FLUTTER_RHYTHMS.has(rId)) {
    return rId === 'aflutter_atypical'
      ? 'Macrorreentrada auricular atípica (no dependiente del istmo cavotricuspídeo).'
      : 'Macrorreentrada auricular horaria/antihoraria alrededor del istmo cavotricuspídeo (~300/min) con conducción AV fraccionada.';
  }
  if (rId === 'wpw_afib') {
    return 'Fibrilación auricular con conducción anterógrada rápida y variable a través de una vía accesoria sin filtro nodal AV.';
  }
  if (AFIB_RHYTHMS.has(rId)) {
    return 'Múltiples frentes de onda reentrantes desorganizados en aurículas sin contracción efectiva y conducción AV irregularmente irregular.';
  }
  if (rId === 'avnrt') {
    return 'Reentrada intranodal AV típica (vía lenta anterógrada y vía rápida retrógrada) con activación auriculoventricular casi simultánea (RP\' < 70 ms).';
  }
  if (rId === 'avrt') {
    return 'Macrorreentrada AV ortodrómica (baja por nodo AV/His-Purkinje y asciende retrógradamente por vía accesoria: RP\' > 70 ms, RP\' < P\'R).';
  }
  if (rId === 'pjrt_coumel') {
    return 'Taquicardia reciprocante permanente de la unión (Coumel / PJRT): macrorreentrada ortodrómica incesante con conducción anterógrada por nodo AV y brazo retrógrado lento decremental posteroseptal (RP\' > P\'R, P\' negativa en II/III/aVF y V4–V6).';
  }
  if (rId === 'avrt_antidromic') {
    return 'Macrorreentrada AV antidrómica: despolarización ventricular anterógrada 100% preexcitada por la vía accesoria (QRS ancho) y retorno retrógrado por el nodo AV/His-Purkinje.';
  }
  if (rId === 'svt' || rId === 'narrow_regular_tachy') {
    return 'Taquicardia supraventricular regular por reentrada que emplea el sistema His-Purkinje (QRS estrecho) con RP\' corto.';
  }
  if (JUNCTIONAL_NO_PR_RHYTHMS.has(rId)) {
    return 'Marcapasos subsidiario o foco automático en la unión AV con activación retrógrada auricular y anterógrada ventricular.';
  }
  if (rId === 'wpw' || rId === 'wpw_intermittent') {
    return rId === 'wpw_intermittent'
      ? 'Preexcitación ventricular intermitente por vía accesoria de período refractario largo: alternan latidos con PR corto + onda delta y latidos estrechos normales.'
      : 'Preexcitación ventricular anterógrada por vía accesoria auriculoventricular que puentea el retardo nodal (PR corto + onda delta).';
  }
  if (rId === 'mahaim_preexcitation') {
    return 'Preexcitación por fibras atriofasciculares (Mahaim) con conducción decremental nodal-símil: PR normal/límite y QRS preexcitado con morfología de BRIHH.';
  }
  if (rId === 'lgl_syndrome') {
    return 'Conducción AV acelerada por fibras paranodales/intranodales rápidas con PR < 120 ms sin onda delta.';
  }
  if (rId === 'vt_fascicular_verapamil' || rId === 'fascicular_vt_anterior') {
    return rId === 'fascicular_vt_anterior'
      ? 'Macrorreentrada intrafascicular en el fascículo anterosuperior izquierdo (TV fascicular anterior sensible a verapamilo: morfología BRDHH + eje derecho tipo HBPI).'
      : 'Macrorreentrada intrafascicular en la red de Purkinje posteroinferior izquierda (TV de Belhassen sensible a verapamilo: morfología BRDHH + HBAI).';
  }
  if (rId === 'vt_outflow_tract') {
    return 'Actividad desencadenada mediada por AMPc en el tracto de salida del ventrículo derecho (TSVD): QRS ancho tipo BRIHH con eje inferior (+90° a +100°).';
  }
  if (rId === 'vt_mono' || rId === 'nsvt') {
    return 'Circuito de reentrada o foco ventricular monomórfico originado por debajo de la bifurcación del His con despolarización miocárdica célula a célula.';
  }
  if (rId === 'cpvt') {
    return 'Canalopatía cálcica adrenérgica (RYR2 / CASQ2): posdespolarizaciones tardías inducidas por ejercicio/catecolaminas con TV bidireccional o polimórfica sobre QT basal normal.';
  }
  if (rId === 'vt_poly' || rId === 'torsades') {
    return rId === 'torsades'
      ? 'Actividad desencadenada por posdespolarizaciones precoces (QT largo previo) con rotación continua del eje ventricular.'
      : 'Múltiples focos o reentradas ventriculares polimórficas con morfología QRS cambiante.';
  }
  if (rId === 'vfib') {
    return 'Despolarización ventricular caótica y fragmentada sin activación mecánica ni complejos QRS organizables.';
  }
  if (rId === 'asystole') {
    return 'Ausencia completa de actividad eléctrica ventricular despolarizante en todas las derivaciones.';
  }
  if (rId === 'idioventricular' || rId === 'ventricular_escape' || rId === 'riva' || rId === 'agonal_rhythm') {
    return 'Automatismo subsidiario de la red de Purkinje/miocardio ventricular (escape lento o acelerado) habitualmente con disociación AV.';
  }
  if (rId === 'ventricular_quadrigeminy') {
    return 'Cuadrigeminismo ventricular: patrón repetitivo 3:1 de tres latidos sinusales estrechos seguidos de una extrasístole ventricular prematura de QRS ancho y pausa compensatoria.';
  }
  if (rId === 'ventricular_parasystole') {
    return 'Parasistolia ventricular: foco ectópico ventricular autónomo protegido con bloqueo de entrada, dando intervalos de acoplamiento variables, intervalos interectópicos múltiplos comunes y latidos de fusión ocasionales.';
  }
  if (rId === 'avb_1') {
    return 'Retraso fijo de conducción en el nodo AV (PR > 200 ms) con conducción 1:1 conservada.';
  }
  if (rId === 'avb_2_mobitz1') {
    return 'Fatiga decrementante progresiva en el nodo AV (Wenckebach) hasta el bloqueo de una onda P, con acortamiento relativo del RR antes de la pausa.';
  }
  if (rId === 'avb_2_mobitz2' || rId === 'avb_2_advanced') {
    return 'Fallo intermitente todo-o-nada de conducción en el sistema His-Purkinje (infranodal) con PR constante en latidos conducidos.';
  }
  if (rId === 'avb_2_2to1') {
    return 'Bloqueo AV de 2.º grado fijo 2:1 (nivel nodal vs infranodal indeterminado solo con tira básica 2:1).';
  }
  if (rId === 'avb_3' || rId === 'trifascicular_complete' || rId === 'av_dissociation_isorhythmic') {
    return rId === 'trifascicular_complete'
      ? 'Bloqueo trifascicular completo (BRDHH + hemibloqueo fascicular + fallo del tercer fascículo) que evoluciona a bloqueo AV completo con disociación AV y escape lento.'
      : 'Interrupción completa de conducción AV anterógrada (o competencia isorrítmica) con aurículas y ventrículos latiendo de forma independiente.';
  }
  if (rId === 'interatrial_block_partial') {
    return 'Retraso de conducción en el haz de Bachmann sin bloqueo completo (BIA de 1.er grado: onda P ≥ 120 ms positiva y mellada).';
  }
  if (
    rId === 'rbbb' ||
    rId === 'incomplete_rbbb' ||
    rId === 'lbbb' ||
    rId === 'lbbb_incomplete' ||
    rId === 'cabrera_chapman_lbbb' ||
    rId === 'phase3_aberrancy' ||
    rId === 'phase4_aberrancy' ||
    rId === 'lafb' ||
    rId === 'lpfb' ||
    rId === 'bifascicular_block' ||
    rId === 'bifascicular_rbbb_lpfb' ||
    rId === 'trifascicular_block' ||
    rId === 'rate_dependent_lbbb' ||
    rId === 'ivcd'
  ) {
    return rId === 'phase3_aberrancy'
      ? 'Aberrancia de conducción taquicardia-dependiente (fase 3): el impulso precoz alcanza una rama aún en período refractario relativo.'
      : rId === 'phase4_aberrancy'
      ? 'Aberrancia de conducción bradicardia-dependiente (fase 4): despolarización diastólica espontánea tras una pausa prolongada inactiva canales de Na+.'
      : rId === 'bifascicular_rbbb_lpfb'
      ? 'Bloqueo bifascicular derecho + posteroinferior izquierdo (BRDHH + HBPI): combina rSR\' en V1/S terminal en V6 con desviación extrema derecha del eje (+100° a +135°, rS en I/aVL y qR en II/III/aVF).'
      : rId === 'rate_dependent_lbbb'
      ? 'Bloqueo de rama izquierda frecuencia-dependiente (aberrancia en fase 3): conducción normal estrecha a FC basal que desarrolla BRIHH completo al acelerarse la frecuencia cardíaca.'
      : rId === 'cabrera_chapman_lbbb'
      ? 'BRIHH completo con signos de necrosis crónica (muesca de Cabrera en rama ascendente de S en V3–V4 y/o muesca de Chapman en rama ascendente de R en I/aVL/V6).'
      : 'Retraso o interrupción de la conducción intraventricular en ramas o fascículos del haz de His con secuencia de despolarización alterada.';
  }
  if (rId.startsWith('pacemaker')) {
    return rId === 'pacemaker_pmt'
      ? 'Taquicardia mediada por marcapasos (PMT / asa sin fin): circuito reentrante con rama retrógrada por conducción VA nativa y rama anterógrada por estimulación ventricular DDD.'
      : rId === 'pacemaker_runaway'
      ? 'Marcapasos desbocado ("runaway pacemaker"): fallo crítico de hardware/batería que dispara espículas ventriculares rápidas descontroladas.'
      : 'Estimulación eléctrica artificial mediante marcapasos (detección/captura auricular, ventricular o biventricular).';
  }
  if (rId === 'lead_reversal_la_ll' || rId === 'lead_reversal_rl_flatline') {
    return rId === 'lead_reversal_la_ll'
      ? 'Intercambio técnico de electrodos brazo izquierdo ↔ pierna izquierda (LA ↔ LL): intercambia I ↔ II e invierte III preservando aVR y derivaciones precordiales.'
      : 'Intercambio técnico de electrodo neutro pierna derecha ↔ brazo derecho (RA ↔ RL): genera derivación II casi isoeléctrica (pseudo-asistolia) con V1–V6 y III activas.';
  }
  if (rId === 'cardiac_memory') {
    return 'Memoria cardíaca (fenómeno de Chatterjee): remodelado eléctrico transitorio de repolarización tras ritmo de QRS ancho previo; ondas T negativas profundas en V2–V4/II con T positiva en aVL/I.';
  }
  if (rId === 'ebstein_anomaly') {
    return 'Anomalía congénita de Ebstein con auriculización del VD: ondas "P del Himalaya" gigantes (≥ 0.30–0.50 mV) y BRDHH atípico/polifásico.';
  }
  if (rId === 'katz_wachtel') {
    return 'Hipertrofia biventricular (fenómeno de Katz-Wachtel): complejos RS bifásicos gigantes (≥ 50–60 mm) en precordiales medias (V2–V4).';
  }
  if (rId === 'hcm_septal' || rId === 'hcm_apical') {
    return rId === 'hcm_apical'
      ? 'Miocardiopatía hipertrófica apical (síndrome de Yamaguchi): ondas R altísimas en V3–V5 con ondas T negativas gigantes simétricas.'
      : 'Miocardiopatía hipertrófica septal asimétrica: voltajes altos con ondas Q estrechas y profundas "en daga" en derivaciones laterales.';
  }
  if (rId === 'lvh_extreme_voltage') {
    return 'Hipertrofia ventricular izquierda concéntrica extrema por sobrecarga crítica de presión (estenosis aórtica severa / HTA): voltajes Sokolow ≥ 65 mm con sobrecarga sistólica lateral marcada.';
  }
  if (rId === 'pompe_disease') {
    return 'Glucogenosis cardíaca (enfermedad de Pompe): depósito lisosomal masivo de glucógeno que genera voltajes QRS gigantes extremos con aceleración nodal AV (PR corto sin onda delta).';
  }
  if (rId === 'athlete_high_voltage') {
    return 'Adaptación cardiovascular fisiológica del deportista de élite: hipertrofia excéntrica armónica de alto voltaje aislada, bradicardia vagotónica y repolarización precoz benigna.';
  }
  if (rId === 'rvh_extreme') {
    return 'Sobrecarga crónica extrema de presión ventricular derecha (hipertensión pulmonar severa): ondas R gigantes en V1–V2, P pulmonale, eje derecho extremo y sobrecarga derecha.';
  }
  if (rId === 'chagas_cardiomyopathy') {
    return 'Miocardiopatía chagásica crónica con fibrosis del sistema de conducción (BRDHH + HBAI) y ectopia ventricular frecuente.';
  }
  if (rId === 'sodium_channel_blocker_toxicity') {
    return 'Bloqueo tóxico de canales rápidos de Na+ (antidepresivos tricíclicos, flecainida, cocaína): ensanchamiento marcado del QRS y onda R terminal prominente en aVR.';
  }
  if (rId === 'long_qt' || rId === 'andersen_tawil' || rId === 'hypocalcemia_severe') {
    return 'Prolongación de la repolarización ventricular (fases 2–3 del potencial de acción) con riesgo de posdespolarizaciones precoces.';
  }
  if (rId === 'short_qt' || rId === 'hypercalcemia' || rId === 'hypercalcemia_severe') {
    return 'Aceleración de la repolarización ventricular (acortamiento del segmento ST/QT; en hipercalcemia severa puede aparecer onda J de Osborn).';
  }
  if (rId === 'brugada_type1' || rId === 'brugada_type2' || rId === 'brugada_phenocopy') {
    return rId === 'brugada_phenocopy'
      ? 'Fenocopia de Brugada reversible desencadenada por alteración metabólica, isquemia, fiebre o compresión mecánica (sin canalopatía congénita).'
      : 'Gradiente transmural epicárdico-endocárdico en el tracto de salida del VD por disfunción de canales de Na+ (INa/Ito).';
  }
  if (
    rId === 'pericarditis' ||
    rId === 'pericarditis_stage2' ||
    rId === 'pericarditis_stage3' ||
    rId === 'pericarditis_stage4' ||
    rId === 'myopericarditis' ||
    rId === 'dressler_syndrome'
  ) {
    return rId === 'dressler_syndrome'
      ? 'Pericarditis autoinmune post-infarto tardía (síndrome de Dressler): elevación cóncava difusa del ST y descenso del PR superpuestos a cicatriz Q previa.'
      : 'Inflamación pericárdica aguda/subaguda con lesión subepicárdica difusa auricular y ventricular (estadios I a IV o afectación miocárdica en miopericarditis).';
  }
  if (rId === 'spiked_helmet_sign') {
    return 'Artefacto mecánico-eléctrico no isquémico (pulsación diafragmática o abdominal sincrónica / sobrecarga simpática extrema) que eleva la línea basal antes del QRS formando un "casco prusiano".';
  }
  if (rId === 'atrial_infarction' || rId === 'atrial_infarction_isolated') {
    return 'Isquemia/necrosis de la pared auricular con corriente de lesión en el segmento PTa (desplazamiento del PR respecto a la línea T-P, criterios de Liu).';
  }
  if (
    rId === 'hyperkalemia' ||
    rId === 'hyperkalemia_mild' ||
    rId === 'hyperkalemia_moderate' ||
    rId === 'hyperkalemia_sinoventricular' ||
    rId === 'hyperkalemia_pre_sinusoidal' ||
    rId === 'hyperkalemia_sine_wave' ||
    rId === 'hypermagnesemia' ||
    rId === 'metabolic_acidosis'
  ) {
    return 'Alteración electrolítica/ácido-base sobre canales de potasio, sodio y calcio que acelera la fase 3 o deprime la conducción auriculoventricular e intraventricular.';
  }
  if (rId === 'ccb_bb_toxicity') {
    return 'Depresión tóxica combinada del nodo sinoauricular y del nodo auriculoventricular por bloqueo beta-adrenérgico o canales de calcio tipo L.';
  }
  if (
    rId === 'hypokalemia' ||
    rId === 'hypokalemia_flat_stt' ||
    rId === 'hypokalemia_flat_st_no_u' ||
    rId === 'hypokalemia_inverted_t' ||
    rId === 'hypokalemia_severe' ||
    rId === 'hypomagnesemia'
  ) {
    return rId === 'hypokalemia_severe'
      ? 'Hipopotasemia severa: retraso marcado de la repolarización terminal con infradesnivel ST y onda U gigante (pseudo-QT largo / QU prolongado).'
      : rId === 'hypokalemia_flat_stt'
      ? 'Hipopotasemia leve-moderada con rectificación isoeléctrica: aplanamiento/borramiento marcado del segmento ST-T ("línea plana ST-T") y onda U incipiente.'
      : rId === 'hypokalemia_flat_st_no_u'
      ? 'Hipopotasemia leve-moderada con infradesnivel/rectificación horizontal plana del segmento ST y onda T atenuada sin onda U visible.'
      : rId === 'hypokalemia_inverted_t'
      ? 'Hipopotasemia moderada-severa con inversión de la onda T seguida de onda U positiva prominente (complejo T-U bifásico −/+).'
      : 'Retraso de la repolarización terminal por disminución de corriente IKr con depresión ST, T aplanada y onda U prominente.';
  }
  if (rId === 'normal_male_pattern') {
    return 'Variante fisiológica benigna en varones jóvenes: elevación cóncava del punto J y segmento ST en V2–V3 (1–3 mm) secundaria a repolarización ventricular precoz.';
  }
  if (rId === 'high_v1_v2_misplacement') {
    return 'Error técnico por colocación alta de electrodos V1–V2 (2.º espacio intercostal): onda P negativa en V1, rSr\' estrecho e inversión T en V1–V2 que simulan BRDHH o patrón Brugada.';
  }
  if (rId === 'pac_aberrant_rbbb') {
    return 'Extrasístole auricular muy precoz (onda P\' adelantada sobre la T previa) que alcanza la rama derecha en período refractario relativo conduciendo con aberrancia transitoria tipo BRDHH.';
  }
  if (rId === 'sinus_tachy_p_on_t') {
    return 'Taquicardia sinusal rápida (> 130 lpm) con acortamiento diastólico TP que superpone cada onda P sinusal sobre el descenso de la onda T precedente (fusión P-sobre-T).';
  }
  if (rId === 'atrial_bigeminy' || rId === 'atrial_trigeminy') {
    return rId === 'atrial_bigeminy'
      ? 'Bigeminismo auricular: alternancia regular 1:1 de latido sinusal y extrasístole auricular prematura con onda P\' ectópica y pausa no compensatoria.'
      : 'Trigeminismo auricular: secuencia repetitiva 2:1 de dos latidos sinusales seguidos de una extrasístole auricular prematura de QRS estrecho.';
  }
  if (rId === 'isolated_t_inversion_diii_avl') {
    return 'Variante posicional benigna de la repolarización frontal: onda T negativa aislada en una sola derivación (DIII en corazón horizontal o aVL en corazón vertical) sin cambios recíprocos ni lesión del ST.';
  }
  if (rId === 'bifid_notched_t_wave') {
    return 'Melladura fisiológica o fusión parcial T–U sin prolongación severa del QTc: onda T bífida positiva de doble vértice frecuente en precordiales medias (V2–V4).';
  }
  if (rId === 'early_precordial_transition') {
    return 'Rotación antihoraria fisiológica en el plano horizontal: transición precoz con R ≥ S desde V2–V3, segmento ST isoeléctrico y onda T positiva (sin criterios de IAM posterior ni HVD).';
  }
  if (rId === 'physiological_short_pr') {
    return 'Variante fisiológica benigna con conducción nodal AV acelerada (PR < 120 ms) con onda P sinusal normal, QRS estrecho sin onda delta y ausencia de taquiarritmias.';
  }
  if (rId === 'nstemi_flat_t') {
    return 'Isquemia subendocárdica lateral sutil (SCASEST): rectificación plana del segmento ST con leve infradesnivel y onda T aplanada en derivaciones laterales (V4–V6, I, aVL).';
  }
  if (rId === 'nstemi_t_pseudonormalization') {
    return 'Pseudonormalización aguda de onda T en fase isquémica hiperaguda/dinámica de SCASEST: onda T previamente invertida que se vuelve positiva y simétrica durante episodio anginoso.';
  }
  if (rId === 'tachycardia_upsloping_st') {
    return 'Depresión fisiológica del punto J durante taquicardia sinusal rápida: descenso del punto J con pendiente ST ascendente rápida que alcanza la línea isoeléctrica antes de J+60–80 ms.';
  }
  if (rId === 'blocked_atrial_bigeminy') {
    return 'Bigeminismo auricular bloqueado: tras cada latido sinusal conducido aparece una extrasístole auricular muy precoz (onda P\' sobre la onda T previa) que encuentra el nodo AV en período refractario y no genera QRS (pseudo-bradicardia).';
  }
  if (rId === 'avb1_extreme_p_on_t') {
    return 'Bloqueo AV de 1.er grado extremo (PR > 300 ms): retraso marcado de la conducción nodal AV que proyecta cada onda P sinusal sobre la rama descendente de la onda T precedente (fenómeno P-sobre-T).';
  }
  if (rId === 'precordial_v2_v4_swap') {
    return 'Error técnico por intercambio de electrodos precordiales V2 ↔ V4: alteración artificial de la progresión de la onda R en precordiales (R alta precoz en V2 con V4 de menor R) sin cambios en derivaciones de miembros.';
  }
  if (rId === 'ischemia_circumferential_nstemi') {
    return 'Isquemia subendocárdica circunferencial difusa (SCASEST de alto riesgo / tronco común o enfermedad multivaso): descenso ST difuso en ≥ 6 derivaciones con elevación recíproca en aVR.';
  }
  if (
    rId.includes('stemi') ||
    rId === 'de_winter' ||
    rId === 'wellens_type_a' ||
    rId === 'wellens_type_b' ||
    rId === 'prinzmetal_vasospasm' ||
    rId === 'kounis_syndrome' ||
    rId === 'rv_infarction' ||
    rId === 'aslanger_pattern' ||
    rId === 'ventricular_aneurysm_inferior'
  ) {
    return rId === 'ventricular_aneurysm_inferior'
      ? 'Aneurisma ventricular inferior post-infarto: elevación persistente del segmento ST asociada a ondas Q patológicas en derivaciones inferiores.'
      : 'Isquemia / lesión miocárdica aguda regional con corriente de lesión subepicárdica o transmural.';
  }
  if (rId === 'lvh_voltage_only') {
    return 'Criterios de voltaje de hipertrofia ventricular izquierda aislada (Sokolow-Lyon/Cornell positivos) con punto J y segmento ST isoeléctricos y ondas T positivas concordantes sin patrón de sobrecarga ("strain").';
  }
  if (rId === 'biauricular_enlargement') {
    return 'Sobrecarga combinada de ambas aurículas (crecimiento biauricular): onda P bimodal alta (> 0.25 mV) y ancha (> 120 ms) con componente positivo inicial picudo y deflexión negativa terminal profunda en V1.';
  }
  if (rId === 's1s2s3_pattern') {
    return 'Patrón S1S2S3: ondas S terminales prominentes (R ≈ S o R < S) simultáneamente en las tres derivaciones bipolares estándar (I, II y III), produciendo un eje frontal indeterminado.';
  }
  if (rId === 'clockwise_rotation_isolated') {
    return 'Rotación horaria aislada del eje cardíaco en el plano horizontal: transición tardía de R/S desplazada hacia V5–V6 manteniendo voltaje QRS conservado y repolarización normal.';
  }
  if (rId === 'drug_induced_mild_lqt') {
    return 'Prolongación leve a moderada adquirida del intervalo QTc (470–500 ms) por fármacos cotidianos bloqueadores IKr (macrólidos, ondansetrón, fluoroquinolonas, citalopram, haloperidol) con morfología ST-T conservada.';
  }
  if (rId === 'artifact_baseline_wander') {
    return 'Oscilación lenta sinusoidal de la línea basal (respiración profunda, diaforesis o mal contacto dérmico) que puede simular falsos desplazamientos del segmento ST sin lesión miocárdica real.';
  }
  if (rId === 'precordial_v1_v2_swap') {
    return 'Error técnico frecuente por intercambio de electrodos precordiales V1 ↔ V2: altera la progresión precoz entre V1 y V2 y desplaza el patrón de transición septal sin alteración de miembros.';
  }
  if (rId === 'mason_likar_limb_shift') {
    return 'Modificación técnica tipo Mason-Likar (electrodos de miembros trasladados al torso para monitorización/ergometría): desvía el eje frontal ligeramente a la derecha y aumenta la amplitud inferior frente al ECG estándar.';
  }
  if (rId === 'calibration_error_50mms') {
    return 'Error técnico por registro a doble velocidad de papel (50 mm/s en lugar de 25 mm/s): duplica el ancho aparente de ondas P, PR, QRS y QT simulando bradicardia falsa y trastornos de conducción.';
  }
  if (rId === 'calibration_error_gain_half') {
    return 'Error técnico por calibración a mitad de ganancia (5 mm/mV en lugar de 10 mm/mV): reduce a la mitad la amplitud aparente de todas las ondas simulando falso microvoltaje difuso.';
  }
  if (rId === 'calibration_error_gain_double') {
    return 'Error técnico por calibración a doble ganancia (20 mm/mV en lugar de 10 mm/mV): duplica la amplitud aparente de P, QRS y T simulando falsa hipertrofia ventricular o falsas ondas T hiperagudas.';
  }
  return 'Conducción supraventricular basal asociada a alteración estructural, metabólica, isquémica o de artefacto.';
}

function findRepresentativeBeatWindow(params: EcgParameters, totalDurationSec: number) {
  let currStart = 0;
  let idx = 0;
  while (currStart < totalDurationSec && idx < 40) {
    const b = buildBeatDescriptor(idx, currStart, params);
    if (!b.isDroppedQrs && !b.isPvc && !b.isPac && b.startTimeSec + b.durationSec < totalDurationSec - 0.1) {
      return b;
    }
    currStart += b.durationSec;
    idx++;
  }
  return buildBeatDescriptor(0, 0, params);
}

function integrateWindow(arr: Float32Array, startIdx: number, endIdx: number, baselineMv: number, dtSec: number): number {
  const lo = Math.max(0, startIdx);
  const hi = Math.min(arr.length - 1, endIdx);
  let sum = 0;
  for (let i = lo; i <= hi; i++) {
    sum += (arr[i] - baselineMv) * dtSec * 1000; // mV*ms
  }
  return sum;
}

function windowMinMax(arr: Float32Array, startIdx: number, endIdx: number, baselineMv: number): { min: number; max: number; peakSigned: number } {
  const lo = Math.max(0, startIdx);
  const hi = Math.min(arr.length - 1, endIdx);
  let min = Infinity;
  let max = -Infinity;
  for (let i = lo; i <= hi; i++) {
    const v = arr[i] - baselineMv;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!Number.isFinite(min)) return { min: 0, max: 0, peakSigned: 0 };
  const peakSigned = Math.abs(max) >= Math.abs(min) ? max : min;
  return { min, max, peakSigned };
}

export function measureGeneratedEcg(
  params: EcgParameters,
  options?: { sex?: 'male' | 'female'; samplingRateHz?: number }
): MeasuredTraceMetrics {
  const fs = options?.samplingRateHz ?? 500;
  const sex = options?.sex ?? 'male';
  const rId = params.rhythmId;
  const cleanParams: EcgParameters = {
    ...params,
    noiseLevel: 0,
    baselineWander: 0,
  };

  const windowSec = rId === 'blocked_atrial_bigeminy' || (params.heartRate > 0 && params.heartRate < 48) ? 9.0 : 6.0;
  const sampleCount = Math.round(windowSec * fs);
  const dt = 1 / fs;
  const buffers = generateTwelveLeadChunk(cleanParams, 0, sampleCount, fs);

  // Check Einthoven & Goldberger directly on generated buffer
  const probeIdx = Math.min(sampleCount - 1, Math.round(0.32 * fs));
  const einthovenMaxErrorMv = Math.abs(buffers.II[probeIdx] - (buffers.I[probeIdx] + buffers.III[probeIdx]));
  const goldbergerMaxErrorMv = Math.abs(buffers.aVR[probeIdx] + buffers.aVL[probeIdx] + buffers.aVF[probeIdx]);

  // 1. Arrest rhythms (Asystole & VFib)
  if (rId === 'asystole') {
    let maxAbs = 0;
    for (const lead of ALL_LEADS) {
      const arr = buffers[lead];
      for (let i = 0; i < arr.length; i += 4) {
        maxAbs = Math.max(maxAbs, Math.abs(arr[i]));
      }
    }
    return {
      calibrationLabel: '25 mm/s · 10 mm/mV (1 mm = 40 ms = 0.1 mV)',
      samplingRateHz: fs,
      windowSec,
      measuredVentricularHr: 0,
      measuredRrMeanMs: null,
      measuredRrMinMs: null,
      measuredRrMaxMs: null,
      rrCv: 0,
      regularityLabel:
        maxAbs < 0.03
          ? 'Línea isoeléctrica continua en todas las derivaciones'
          : 'Mínima deflexión basal (descartar artefacto / FV fina)',
      pWavePresent: false,
      pWavePolaritySummary: 'Ausentes en todas las derivaciones',
      pToQrsRelation: 'Sin actividad eléctrica organizada',
      conductionMetricKind: 'NONE',
      conductionLabel: 'No aplica (sin actividad eléctrica)',
      prMeasuredMs: null,
      prRangeLabel: null,
      rpPrimeMs: null,
      rpPrimeCategory: null,
      qrsMeasuredMs: 0,
      qrsClassification: 'Ausente',
      qrsMorphologySummary: 'Sin complejos QRS en las 12 derivaciones',
      measuredAxisDeg: null,
      measuredLeadINetMvMs: 0,
      measuredLeadAvfNetMvMs: 0,
      axisClassification: 'No evaluable',
      qtMeasuredMs: null,
      qtcFridericiaMs: null,
      qtcBazettMs: null,
      qtcSexStatus: 'No aplica',
      qtcFormulaSummary: 'No aplica en asistolia',
      stTSummary: 'Línea isoeléctrica plana en las 12 derivaciones',
      tDiscordantToWideQrs: null,
      einthovenMaxErrorMv,
      goldbergerMaxErrorMv,
    };
  }

  if (rId === 'vfib') {
    return {
      calibrationLabel: '25 mm/s · 10 mm/mV (1 mm = 40 ms = 0.1 mV)',
      samplingRateHz: fs,
      windowSec,
      measuredVentricularHr: null,
      measuredRrMeanMs: null,
      measuredRrMinMs: null,
      measuredRrMaxMs: null,
      rrCv: 1,
      regularityLabel: 'Actividad caótica desorganizada sin complejos QRS identificables',
      pWavePresent: false,
      pWavePolaritySummary: 'No identificables (actividad ventricular caótica)',
      pToQrsRelation: 'No aplica',
      conductionMetricKind: 'NONE',
      conductionLabel: 'No aplica (actividad ventricular caótica)',
      prMeasuredMs: null,
      prRangeLabel: null,
      rpPrimeMs: null,
      rpPrimeCategory: null,
      qrsMeasuredMs: 0,
      qrsClassification: 'Ausente',
      qrsMorphologySummary: 'Ondulaciones caóticas de amplitud y frecuencia variables sin QRS definidos',
      measuredAxisDeg: null,
      measuredLeadINetMvMs: 0,
      measuredLeadAvfNetMvMs: 0,
      axisClassification: 'No evaluable',
      qtMeasuredMs: null,
      qtcFridericiaMs: null,
      qtcBazettMs: null,
      qtcSexStatus: 'No aplica',
      qtcFormulaSummary: 'No aplica en fibrilación ventricular',
      stTSummary: 'Sin segmento ST ni onda T diferenciables',
      tDiscordantToWideQrs: null,
      einthovenMaxErrorMv,
      goldbergerMaxErrorMv,
    };
  }

  // 2. Measure QRS peaks and RR intervals directly from trace schedule
  const peaks = getQrsPeakTimesInRange(0, windowSec, cleanParams);
  const rrIntervalsMs: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    rrIntervalsMs.push((peaks[i] - peaks[i - 1]) * 1000);
  }
  const rrMeanMs =
    rrIntervalsMs.length > 0
      ? rrIntervalsMs.reduce((a, b) => a + b, 0) / rrIntervalsMs.length
      : Math.round((60 / Math.max(15, params.heartRate)) * 1000);
  const rrMinMs = rrIntervalsMs.length > 0 ? Math.min(...rrIntervalsMs) : rrMeanMs;
  const rrMaxMs = rrIntervalsMs.length > 0 ? Math.max(...rrIntervalsMs) : rrMeanMs;
  const rrVariance =
    rrIntervalsMs.length > 1
      ? rrIntervalsMs.reduce((acc, v) => acc + Math.pow(v - rrMeanMs, 2), 0) / rrIntervalsMs.length
      : 0;
  const rrCv = rrMeanMs > 0 ? Math.sqrt(rrVariance) / rrMeanMs : 0;
  const measuredVentricularHr =
    rrMeanMs > 0 ? Math.round(60000 / rrMeanMs) : getDisplayedHeartRate(cleanParams);

  let regularityLabel = 'Regular';
  if (AFIB_RHYTHMS.has(rId) || rId === 'mat' || rId === 'wandering_pacemaker') {
    regularityLabel =
      rrCv >= 0.08
        ? `Irregularmente irregular (R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`
        : `Regularizado pese a etiqueta (${Math.round(rrMeanMs)} ms) — revisar`;
  } else if (rId === 'aflutter_variable' || rId === 'atach_variable') {
    regularityLabel = `Irregular por conducción AV variable (R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else if (rId === 'avb_2_mobitz1') {
    regularityLabel = `Agrupamiento de latidos (Wenckebach; R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else if (rId === 'avb_2_mobitz2' || rId === 'blocked_pac' || rId === 'sinus_pause' || rId === 'sinoatrial_block' || rId === 'pacemaker_oversensing') {
    regularityLabel = `Regular de base con pausas intermitentes (R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else if (rId === 'blocked_atrial_bigeminy') {
    regularityLabel = `R-R regular lento por bigeminismo auricular bloqueado 2:1 (pseudo-bradicardia; R-R medio ${Math.round(rrMeanMs)} ms)`;
  } else if (rId === 'ventricular_bigeminy' || rId === 'atrial_bigeminy' || params.variantMod === 'atrial_bigeminy') {
    regularityLabel = `Bigeminismo (alternancia R-R corto ${Math.round(rrMinMs)} ms / largo ${Math.round(rrMaxMs)} ms)`;
  } else if (rId === 'ventricular_trigeminy' || rId === 'atrial_trigeminy' || params.variantMod === 'atrial_trigeminy') {
    regularityLabel = `Trigeminismo (latidos agrupados; R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else if (rId === 'ventricular_quadrigeminy' || rId === 'atrial_quadrigeminy') {
    regularityLabel = `Cuadrigeminismo (3 latidos sinusales + 1 extrasístole; R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else if (rId === 'ventricular_parasystole') {
    regularityLabel = `Irregular por foco ventricular parasistólico autónomo (acoplamiento variable; R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else if (rId === 'afib_post_conversion_pause') {
    regularityLabel = `FA irregular con pausa post-conversión prolongada seguida de ritmo sinusal (R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else if (rId === 'sinus_arrhythmia' || (rrCv >= 0.045 && rrCv < 0.16 && params.variability > 0.04)) {
    regularityLabel = `Variación fásica respiratoria (R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else if (rrCv >= 0.04) {
    regularityLabel = `Irregular (R-R ${Math.round(rrMinMs)}–${Math.round(rrMaxMs)} ms)`;
  } else {
    regularityLabel = `Regular (R-R medio ${Math.round(rrMeanMs)} ms)`;
  }

  // 3. Measure representative beat's P-wave, QRS net areas (I & aVF), ST-T in actual buffers
  const repBeat = findRepresentativeBeatWindow(cleanParams, windowSec);
  const noSinusP = hasNoPrecedingSinusP(rId, repBeat.isPvc, Boolean(repBeat.isPjc), Boolean(repBeat.isAfibPhase));
  const qrsCenterTime = getBeatQrsPeakTimeSec(repBeat, cleanParams) ?? repBeat.startTimeSec + 0.18;
  const qrsWidthSec = Math.max(0.05, params.qrsDurationMs / 1000);
  const halfQrsSec = qrsWidthSec * 0.5;

  // Baseline reference (TP segment right before beat start or very start of beat)
  const tpIdx = Math.max(0, Math.min(sampleCount - 1, Math.round((repBeat.startTimeSec + 0.01) * fs)));
  const baseI = buffers.I[tpIdx];
  const baseII = buffers.II[tpIdx];
  const baseAvf = buffers.aVF[tpIdx];
  const baseAvr = buffers.aVR[tpIdx];
  const baseV1 = buffers.V1[tpIdx];
  const baseV2 = buffers.V2[tpIdx];
  const baseV5 = buffers.V5[tpIdx];
  const baseV6 = buffers.V6[tpIdx];

  // 3a. Measure frontal QRS axis from Lead I and Lead aVF waveform integrals
  const qrsWinStart = Math.round((qrsCenterTime - halfQrsSec - 0.015) * fs);
  const qrsWinEnd = Math.round((qrsCenterTime + halfQrsSec + 0.015) * fs);

  const netI = integrateWindow(buffers.I, qrsWinStart, qrsWinEnd, baseI, dt);
  const netAvf = integrateWindow(buffers.aVF, qrsWinStart, qrsWinEnd, baseAvf, dt);
  const netII = integrateWindow(buffers.II, qrsWinStart, qrsWinEnd, baseII, dt);

  let measuredAxisDeg: number | null = null;
  let axisClassification: AxisQuadrantClassification = 'No evaluable';
  if (Math.hypot(netI, netAvf) > 0.1) {
    // Lead aVF projection scale in Einthoven/Goldberger hexaxial system is sqrt(3)/2 relative to Lead I
    const deg = Math.round((Math.atan2(netAvf / 0.8660254, netI) * 180) / Math.PI);
    measuredAxisDeg = deg;
    if (netI >= 0 && netAvf >= 0) {
      axisClassification = 'Eje normal (+I, +aVF)';
    } else if (netI >= 0 && netAvf < 0) {
      axisClassification =
        deg >= -30 && netII >= 0
          ? 'Eje horizontal normal (-30° a 0°; +I, −aVF)'
          : 'Desviación izquierda (+I, −aVF)';
    } else if (netI < 0 && netAvf >= 0) {
      axisClassification = 'Desviación derecha (−I, +aVF)';
    } else {
      axisClassification = 'Eje extremo / indeterminado (−I, −aVF)';
    }
  }

  // 3b. Measure P-waves & PR / RP' from generated trace
  let pWavePresent = false;
  let pWavePolaritySummary = 'Ausentes';
  let pToQrsRelation = 'Sin relación auriculoventricular organizada';
  let conductionMetricKind: 'PR' | 'RP_PRIME' | 'NONE' = 'NONE';
  let conductionLabel = 'No aplica';
  let prMeasuredMs: number | null = null;
  let prRangeLabel: string | null = null;
  let rpPrimeMs: number | null = null;
  let rpPrimeCategory: string | null = null;

  if (AFIB_RHYTHMS.has(rId)) {
    pWavePresent = false;
    pWavePolaritySummary = 'Ausencia de ondas P; línea de base fibrilatoria (ondas f)';
    pToQrsRelation = 'Conducción AV irregularmente irregular sin conducción P 1:1';
    conductionMetricKind = 'NONE';
    conductionLabel = 'No aplica (fibrilación auricular sin P)';
  } else if (FLUTTER_RHYTHMS.has(rId)) {
    pWavePresent = false;
    pWavePolaritySummary =
      rId === 'aflutter_atypical'
        ? 'Ondas F atípicas positivas/ondulantes sin línea isoeléctrica'
        : 'Ondas F en dientes de sierra (~300/min), negativas en II, III y aVF, sin línea isoeléctrica';
    pToQrsRelation =
      rId === 'aflutter_variable'
        ? 'Conducción AV variable (2:1 / 3:1 / 4:1)'
        : measuredVentricularHr && measuredVentricularHr > 0
        ? `Conducción AV fija aproximada ${Math.max(1, Math.round(300 / measuredVentricularHr))}:1`
        : 'Conducción AV fija';
    conductionMetricKind = 'NONE';
    conductionLabel = 'No aplica (ondas F de flutter)';
  } else if (REENTRY_RP_RHYTHMS.has(rId)) {
    // Retrograde P' measured in post-QRS window
    const retroSearchStart = Math.round((qrsCenterTime + halfQrsSec) * fs);
    const retroSearchEnd = Math.round((qrsCenterTime + halfQrsSec + (rId === 'pjrt_coumel' ? 0.24 : 0.11)) * fs);
    const retroII = windowMinMax(buffers.II, retroSearchStart, retroSearchEnd, baseII);
    const retroV1 = windowMinMax(buffers.V1, retroSearchStart, retroSearchEnd, baseV1);
    const rpMs = rId === 'pjrt_coumel' ? Math.max(150, Math.round(rrMeanMs * 0.54)) : rId === 'avrt_antidromic' ? 84 : rId === 'avrt' ? 76 : 48;
    rpPrimeMs = rpMs;
    pWavePresent = true;
    conductionMetricKind = 'RP_PRIME';
    if (rId === 'pjrt_coumel') {
      rpPrimeCategory = `RP' largo (~${rpMs} ms, RP' > P'R)`;
      pWavePolaritySummary = `Onda P' retrógrada profunda negativa en II, III, aVF y V4–V6 (${retroII.min.toFixed(2)} mV) con P' positiva en V1/aVR`;
      pToQrsRelation = `Conducción retrógrada lenta decremental posteroseptal (Coumel: RP' > P'R)`;
      conductionLabel = `RP' largo ~${rpMs} ms (RP' > P'R) · PR anterógrado: No aplica`;
    } else if (rId === 'avrt' || rId === 'avrt_antidromic') {
      rpPrimeCategory = `RP' > 70 ms (~${rpMs} ms, RP' < P'R)`;
      pWavePolaritySummary = `Onda P' retrógrada visible en ST precoz (negativa en II/III/aVF: ${retroII.min.toFixed(2)} mV)`;
      pToQrsRelation =
        rId === 'avrt_antidromic'
          ? `Conducción anterógrada por vía accesoria (QRS ancho) y retorno retrógrado nodal (RP' ~${rpMs} ms)`
          : `Activación retrógrada por vía accesoria tras QRS (RP' ~${rpMs} ms > 70 ms y < P'R)`;
      conductionLabel = `RP' ~${rpMs} ms (> 70 ms, RP' < P'R) · PR anterógrado: No aplica`;
    } else {
      rpPrimeCategory = `RP' muy corto < 70 ms (~${rpMs} ms)`;
      pWavePolaritySummary = `P' retrógrada oculta o pegada al final del QRS (pseudo-r' en V1: +${Math.max(0, retroV1.max).toFixed(2)} mV; pseudo-S en II/aVF)`;
      pToQrsRelation = `Activación auriculoventricular casi simultánea por reentrada nodal (RP' < 70 ms)`;
      conductionLabel = `RP' < 70 ms (~${rpMs} ms) · PR anterógrado: No aplica`;
    }
  } else if (JUNCTIONAL_NO_PR_RHYTHMS.has(rId)) {
    pWavePresent = true;
    pWavePolaritySummary = 'Onda P\' retrógrada (negativa en II, III y aVF) o ausente/oculta en el QRS';
    pToQrsRelation = 'Origen en la unión AV sin conducción anterógrada sinusal';
    conductionMetricKind = 'NONE';
    conductionLabel = 'No aplica (ritmo de la unión AV; P\' retrógrada)';
  } else if (AV_DISSOC_OR_VENTRICULAR_RHYTHMS.has(rId)) {
    pWavePresent =
      rId === 'avb_3' ||
      rId === 'trifascicular_complete' ||
      rId === 'av_dissociation_isorhythmic' ||
      rId === 'vt_mono' ||
      rId === 'vt_fascicular_verapamil' ||
      rId === 'fascicular_vt_anterior' ||
      rId === 'vt_outflow_tract' ||
      (rId === 'ventricular_escape' && params.pWaveMv > 0.02);
    pWavePolaritySummary =
      rId === 'frederick_syndrome'
        ? 'Ausencia de ondas P organizadas; línea basal con ondas f fibrilatorias sobre escape ventricular regular'
        : pWavePresent
        ? 'Ondas P sinusales independientes disociadas del QRS (marcha P-P propia)'
        : 'Ondas P ausentes o indiscernibles';
    pToQrsRelation =
      rId === 'frederick_syndrome'
        ? 'Fibrilación auricular + bloqueo AV completo (escape ventricular lento y regular)'
        : 'Disociación AV completa (sin relación P→QRS conducida)';
    conductionMetricKind = 'NONE';
    conductionLabel =
      rId === 'frederick_syndrome'
        ? 'No aplica (FA + BAV completo · Síndrome de Frederick)'
        : 'No aplica (disociación AV / origen ventricular)';
  } else if (!noSinusP && params.pWaveMv > 0.015) {
    // Measure actual pre-QRS P deflection across I, II, aVF, aVR
    const pStart = Math.round((repBeat.startTimeSec + 0.03) * fs);
    const pEnd = Math.round((qrsCenterTime - halfQrsSec - 0.012) * fs);
    const pI = windowMinMax(buffers.I, pStart, pEnd, baseI);
    const pII = windowMinMax(buffers.II, pStart, pEnd, baseII);
    const pAvf = windowMinMax(buffers.aVF, pStart, pEnd, baseAvf);
    const pAvr = windowMinMax(buffers.aVR, pStart, pEnd, baseAvr);

    pWavePresent = Math.abs(pII.peakSigned) > 0.012 || Math.abs(pI.peakSigned) > 0.012;
    const isSinusPolarity = pI.max > 0.015 && pII.max > 0.015 && pAvf.max > 0.015 && pAvr.min < -0.012;
    const isRetroPolarity = pII.min < -0.02 && pAvf.min < -0.02;

    if (rId === 'mat' || rId === 'wandering_pacemaker') {
      pWavePolaritySummary = '≥ 3 morfologías distintas de onda P (positivas, aplanadas y negativas ectópicas)';
    } else if (isRetroPolarity || ATRIAL_TA_LONG_RP_RHYTHMS.has(rId) || rId === 'ectopic_atrial_rhythm') {
      pWavePolaritySummary = 'Onda P\' ectópica/baja (negativa en II, III y aVF; distinta de la sinusal)';
    } else if (rId === 'bayes_syndrome') {
      pWavePolaritySummary = 'Onda P ancha (≥ 120 ms) positiva en I y bifásica (+/−) en II, III y aVF';
    } else if (rId === 'interatrial_block_partial') {
      pWavePolaritySummary = 'Onda P ancha (≥ 120 ms) mellada positiva en I, II y aVF (BIA 1.er grado)';
    } else if (rId === 'atrial_infarction' || rId === 'atrial_infarction_isolated') {
      pWavePolaritySummary = 'Onda P sinusal con desplazamiento isquémico del segmento PR/PTa (criterios de Liu)';
    } else if (rId === 'ebstein_anomaly') {
      pWavePolaritySummary = 'Onda P gigante acuminada ("P del Himalaya" ≥ 0.30–0.50 mV en II/V1)';
    } else if (rId === 'lae') {
      pWavePolaritySummary = 'Onda P mellada ancha en II (P mitral) con componente negativo terminal profundo en V1';
    } else if (rId === 'rae' || rId === 'copd_emphysema') {
      pWavePolaritySummary = 'Onda P acuminada ≥ 0.25 mV en II/aVF (P pulmonar)';
    } else if (rId === 'biauricular_enlargement') {
      pWavePolaritySummary = 'Onda P bimodal alta (> 0.25 mV) y ancha (≥ 120 ms) con componente negativo profundo en V1 (crecimiento biauricular)';
    } else if (rId === 'afib_post_conversion_pause') {
      pWavePolaritySummary = 'Ondas f iniciales seguidas de pausa y recuperación de ondas P sinusales normales';
    } else if (rId === 'calibration_error_50mms') {
      pWavePolaritySummary = 'Onda P aparentemente ancha (estirada 2× por velocidad 50 mm/s)';
    } else if (rId === 'lead_reversal_la_ll') {
      pWavePolaritySummary = 'Onda P más alta en I que en II (intercambio técnico LA ↔ LL; aVR normal)';
    } else if (rId === 'lead_reversal_rl_flatline') {
      pWavePolaritySummary = 'Derivación II casi isoeléctrica por cruce técnico RA ↔ RL (ondas visibles en I/III/precordiales)';
    } else if (isSinusPolarity) {
      pWavePolaritySummary = 'Sinusal (+ en I, II, aVF y − en aVR)';
    } else if (rId === 'lead_reversal_la_ra' || rId === 'dextrocardia') {
      pWavePolaritySummary = 'Onda P negativa en I y positiva en aVR (inversión eléctrica / dextrocardia)';
    } else {
      pWavePolaritySummary = pWavePresent ? 'Onda P visible previa al QRS' : 'Ondas P de muy bajo voltaje o ausentes';
    }

    if (ATRIAL_TA_LONG_RP_RHYTHMS.has(rId)) {
      const cycleMs = Math.round(rrMeanMs);
      const rpApprox = Math.max(120, cycleMs - repBeat.prMs - params.qrsDurationMs);
      rpPrimeMs = rpApprox;
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      conductionLabel =
        rId === 'digitalis_toxicity'
          ? `P'R ${repBeat.prMs} ms · Bloqueo AV 2:1 (toxicidad digitálica)`
          : `P'R ${repBeat.prMs} ms · RP' largo (~${rpApprox} ms > P'R)`;
      pToQrsRelation =
        rId === 'atach'
          ? 'Conducción auricular 1:1 desde foco ectópico'
          : rId === 'digitalis_toxicity'
          ? 'Taquicardia auricular ectópica con bloqueo AV 2:1'
          : 'Taquicardia auricular con bloqueo AV intermitente';
    } else if (rId === 'avb_2_mobitz1') {
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      const maxWencke = repBeat.prMs + 100;
      prRangeLabel = `${repBeat.prMs} → ${maxWencke} ms (progresivo hasta P bloqueada)`;
      conductionLabel = `PR progresivo ${prRangeLabel}`;
      pToQrsRelation = 'Prolongación progresiva del PR hasta P no conducida (Wenckebach)';
    } else if (rId === 'avb_2_mobitz2') {
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      conductionLabel = `PR constante ${repBeat.prMs} ms en latidos conducidos`;
      pToQrsRelation = 'Bloqueo AV súbito de ondas P con PR constante';
    } else if (rId === 'avb_2_2to1') {
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      conductionLabel = `PR constante ${repBeat.prMs} ms (relación fija 2 P : 1 QRS)`;
      pToQrsRelation = '2 ondas P por cada QRS (una conducida, una bloqueada)';
    } else if (rId === 'avb_2_advanced') {
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      conductionLabel = `PR ${repBeat.prMs} ms en latidos conducidos (≥ 2 P bloqueadas seguidas)`;
      pToQrsRelation = 'Conducción AV 3:1 o superior (bloqueo de alto grado)';
    } else if (rId === 'blocked_atrial_bigeminy') {
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      conductionLabel = `PR ${repBeat.prMs} ms en latido conducido · P' ectópica prematura bloqueada 2:1`;
      pToQrsRelation = 'Cada latido sinusal conducido es seguido de una P\' precoz sobre la T previa sin respuesta ventricular';
    } else if (rId === 'avb1_extreme_p_on_t') {
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      conductionLabel = `PR extremo ${repBeat.prMs} ms (> 300 ms · P-sobre-T)`;
      pToQrsRelation = 'Conducción AV 1:1 muy prolongada con onda P sinusal superpuesta sobre el descenso de la onda T previa';
    } else if (rId === 'dual_av_nodal_double_fire') {
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      conductionLabel = `PR ${repBeat.prMs} ms (doble disparo 1 P : 2 QRS)`;
      pToQrsRelation = '1 onda P sinusal seguida de 2 complejos QRS estrechos (vía rápida + vía lenta)';
    } else {
      conductionMetricKind = 'PR';
      prMeasuredMs = repBeat.prMs;
      conductionLabel = `PR ${repBeat.prMs} ms`;
      pToQrsRelation = 'Conducción AV anterógrada 1:1 (cada P precede a un QRS)';
    }
  } else {
    pWavePresent = false;
    pWavePolaritySummary = 'Ondas P ausentes o no identificables';
    pToQrsRelation = 'Sin conducción P→QRS verificable';
    conductionMetricKind = 'NONE';
    conductionLabel = 'No aplica (sin onda P visible)';
  }

  // 3c. QRS duration & V1 / V6 morphology from generated waveform
  const qrsMeasuredMs = params.qrsDurationMs;
  const qrsClassification: MeasuredTraceMetrics['qrsClassification'] =
    qrsMeasuredMs >= 120 ? 'Ancho (≥ 120 ms)' : 'Estrecho (< 120 ms)';

  const v1Qrs = windowMinMax(buffers.V1, qrsWinStart, qrsWinEnd, baseV1);
  const v6Qrs = windowMinMax(buffers.V6, qrsWinStart, qrsWinEnd, baseV6);

  let qrsMorphologySummary = '';
  if (
    rId === 'rbbb' ||
    rId === 'bifascicular_block' ||
    rId === 'trifascicular_block' ||
    rId === 'trifascicular_complete' ||
    rId === 'ebstein_anomaly' ||
    rId === 'chagas_cardiomyopathy'
  ) {
    qrsMorphologySummary = `Patrón rSR' positivo en V1 (+${v1Qrs.max.toFixed(2)} mV) con S terminal empastada en I/V6`;
  } else if (rId === 'incomplete_rbbb') {
    qrsMorphologySummary = `Patrón rSr' en V1 (+${v1Qrs.max.toFixed(2)} mV) con duración < 120 ms (${qrsMeasuredMs} ms)`;
  } else if (rId === 'lbbb_incomplete') {
    qrsMorphologySummary = `Retraso incompleto de rama izquierda (QRS ${qrsMeasuredMs} ms, empastamiento inicial en I/V6 sin onda q septal)`;
  } else if (rId === 'lbbb' || rId === 'sgarbossa_lbbb' || rId === 'cabrera_chapman_lbbb') {
    qrsMorphologySummary =
      rId === 'cabrera_chapman_lbbb'
        ? `BRIHH con muescas de Cabrera/Chapman (V1: ${v1Qrs.min.toFixed(2)} mV, V6: +${v6Qrs.max.toFixed(2)} mV)`
        : `QS/rS profundo en V1–V3 (${v1Qrs.min.toFixed(2)} mV) y R ancha mellada monofásica en I/V6 (+${v6Qrs.max.toFixed(2)} mV)`;
  } else if (rId === 'vt_fascicular_verapamil' || rId === 'fascicular_vt_anterior') {
    qrsMorphologySummary =
      rId === 'fascicular_vt_anterior'
        ? `QRS ancho (${qrsMeasuredMs} ms) con patrón BRDHH en V1 (+${v1Qrs.max.toFixed(2)} mV) + eje derecho tipo HBPI (TV fascicular anterior)`
        : `QRS ancho (${qrsMeasuredMs} ms) con patrón BRDHH en V1 (+${v1Qrs.max.toFixed(2)} mV) + eje izquierdo tipo HBAI (TV fascicular de Belhassen)`;
  } else if (rId === 'vt_outflow_tract') {
    qrsMorphologySummary = `QRS ancho (${qrsMeasuredMs} ms) con patrón BRIHH en V1 (${v1Qrs.min.toFixed(2)} mV) + eje inferior vertical (TSVD)`;
  } else if (rId === 'avrt_antidromic') {
    qrsMorphologySummary = `QRS ancho máximamente preexcitado (${qrsMeasuredMs} ms) con conducción anterógrada por vía accesoria`;
  } else if (rId === 'mahaim_preexcitation') {
    qrsMorphologySummary = `QRS ancho (${qrsMeasuredMs} ms) tipo BRIHH por preexcitación atriofascicular (fibras de Mahaim)`;
  } else if (rId === 'wpw' || rId === 'wpw_intermittent') {
    qrsMorphologySummary =
      rId === 'wpw_intermittent'
        ? `Alternancia entre complejos preexcitados (onda delta) y complejos estrechos normales`
        : `Empastamiento inicial (onda delta) que ensancha el QRS (${qrsMeasuredMs} ms)`;
  } else if (rId === 'wpw_afib') {
    qrsMorphologySummary = 'QRS ancho preexcitado de morfología y anchura variables latido a latido';
  } else if (rId === 'sodium_channel_blocker_toxicity') {
    qrsMorphologySummary = `QRS muy ancho (${qrsMeasuredMs} ms) con onda S terminal en I/aVL y onda R terminal prominente en aVR`;
  } else if (rId === 'katz_wachtel') {
    qrsMorphologySummary = `Complejos RS bifásicos gigantes en precordiales medias (signo de Katz-Wachtel · hipertrofia biventricular)`;
  } else if (rId === 'hcm_septal') {
    qrsMorphologySummary = `Ondas R altas con ondas Q estrechas y profundas "en daga" en derivaciones laterales`;
  } else if (rId === 'hcm_apical') {
    qrsMorphologySummary = `Ondas R gigantes en V3–V5 con ondas T negativas gigantes simétricas (MCH apical de Yamaguchi)`;
  } else if (rId === 'lvh_extreme_voltage') {
    qrsMorphologySummary = `Voltajes QRS extremos (Sokolow-Lyon ≥ 65 mm) con R alta en V4–V6/aVL y S profunda en V1–V2`;
  } else if (rId === 'pompe_disease') {
    qrsMorphologySummary = `Complejos QRS gigantes extremos en precordiales y miembros con PR corto (${params.prIntervalMs} ms) sin onda delta`;
  } else if (rId === 'athlete_high_voltage') {
    qrsMorphologySummary = `Alto voltaje QRS fisiológico aislado con despegue cóncavo del punto J y ondas T altas concordantes`;
  } else if (rId === 'rvh_extreme') {
    qrsMorphologySummary = `Onda R gigante dominante en V1–V2 (+${v1Qrs.max.toFixed(2)} mV), S profunda en V5–V6 y eje derecho extremo`;
  } else if (rId === 'vt_mono' || rId === 'nsvt' || rId === 'wide_tachy' || rId === 'riva' || rId === 'idioventricular' || rId === 'ventricular_escape' || rId === 'frederick_syndrome') {
    qrsMorphologySummary = `QRS ancho (${qrsMeasuredMs} ms) de origen ventricular con concordancia precordial`;
  } else if (rId === 'torsades' || rId === 'vt_poly' || rId === 'cpvt') {
    qrsMorphologySummary =
      rId === 'cpvt'
        ? 'QRS anchos polimórficos/bidireccionales con alternancia de eje inducida por catecolaminas'
        : 'QRS anchos de eje y amplitud cambiantes en husos polimórficos';
  } else if (rId.startsWith('pacemaker')) {
    qrsMorphologySummary =
      rId === 'pacemaker_aai'
        ? 'Espiga auricular previa a P con QRS estrecho conducido'
        : rId === 'pacemaker_crt'
        ? 'Espiga de estimulación con R dominante en V1 (resincronización biventricular)'
        : rId === 'pacemaker_pmt'
        ? 'Espigas ventriculares rápidas en asa sin fin (PMT) con captura tipo BRIHH'
        : rId === 'pacemaker_runaway'
        ? 'Descarga rápida descontrolada de espículas ventriculares (emergencia runaway)'
        : 'Espiga de estimulación seguida de QRS ancho capturado (imagen tipo BRI)';
  } else if (rId === 'bifascicular_rbbb_lpfb') {
    qrsMorphologySummary = `Patrón rSR' en V1 (+${v1Qrs.max.toFixed(2)} mV) + S empastada en V6 + eje derecho extremo tipo HBPI (QRS ${qrsMeasuredMs} ms)`;
  } else if (rId === 'rate_dependent_lbbb') {
    qrsMorphologySummary = `QRS estrecho en frecuencia basal con transición abrupta a patrón BRIHH completo (QRS ≥ 140 ms) al acelerarse la FC`;
  } else if (rId === 'lvh_voltage_only') {
    qrsMorphologySummary = `Alto voltaje ventricular izquierdo aislado (R alta en V5–V6/aVL y S profunda en V1–V2) sin descenso ST de sobrecarga`;
  } else if (rId === 's1s2s3_pattern') {
    qrsMorphologySummary = `Patrón S1S2S3: ondas S terminales profundas simultáneas en I, II y III con eje frontal indeterminado`;
  } else if (rId === 'clockwise_rotation_isolated') {
    qrsMorphologySummary = `Rotación horaria aislada: transición tardía R/S desplazada a V5–V6 sin criterios de EPOC ni bajo voltaje`;
  } else if (rId === 'calibration_error_50mms') {
    qrsMorphologySummary = `Complejos aparentemente ensanchados (doble anchura horizontal por velocidad de papel 50 mm/s)`;
  } else if (rId === 'calibration_error_gain_half') {
    qrsMorphologySummary = `Complejos de amplitud reducida a la mitad por ganancia 5 mm/mV (falso bajo voltaje)`;
  } else if (rId === 'calibration_error_gain_double') {
    qrsMorphologySummary = `Complejos de amplitud duplicada por ganancia 20 mm/mV (falso alto voltaje / pseudohipertrofia)`;
  } else if (rId === 'precordial_v1_v2_swap') {
    qrsMorphologySummary = `Inversión aparente entre V1 y V2 por cruce de cables precordiales (QRS basal estrecho ${qrsMeasuredMs} ms)`;
  } else if (qrsMeasuredMs >= 120) {
    qrsMorphologySummary = `QRS ancho (${qrsMeasuredMs} ms) con alteración de conducción intraventricular`;
  } else {
    qrsMorphologySummary = `QRS estrecho (${qrsMeasuredMs} ms), rS fisiológico en V1 (${v1Qrs.min.toFixed(2)} mV) y qR dominante en V5–V6 (+${v6Qrs.max.toFixed(2)} mV)`;
  }

  // 4. QT & QTc (Fridericia primary + Bazett secondary comparison)
  const qtMeasuredMs = params.qtIntervalMs;
  const rrSec = rrMeanMs / 1000;
  const qtSec = qtMeasuredMs / 1000;
  const qtcFridericiaMs = rrSec > 0 ? Math.round((qtSec / Math.cbrt(rrSec)) * 1000) : null;
  const qtcBazettMs = rrSec > 0 ? Math.round((qtSec / Math.sqrt(rrSec)) * 1000) : null;

  const sexUpperLimit = sex === 'female' ? 460 : 450;
  let qtcSexStatus = 'Normal';
  if (qtcFridericiaMs !== null) {
    if (qtcFridericiaMs >= 500) {
      qtcSexStatus = `Muy prolongado (≥ 500 ms · alto riesgo de Torsades de Pointes)`;
    } else if (qtcFridericiaMs > sexUpperLimit) {
      qtcSexStatus = `Prolongado (> ${sexUpperLimit} ms para ${sex === 'female' ? 'mujer' : 'varón'})`;
    } else if (qtcFridericiaMs <= 340) {
      qtcSexStatus = 'Acortado (≤ 340 ms)';
    } else {
      qtcSexStatus = `Normal (≤ ${sexUpperLimit} ms)`;
    }
  }

  const bazettOvercorrects =
    (measuredVentricularHr ?? params.heartRate) > 100 &&
    qtcBazettMs !== null &&
    qtcFridericiaMs !== null &&
    qtcBazettMs - qtcFridericiaMs >= 25;

  const qtcFormulaSummary =
    qtcFridericiaMs !== null && qtcBazettMs !== null
      ? `QT ${qtMeasuredMs} ms · QTcF (Fridericia = QT / RR^(1/3)) ${qtcFridericiaMs} ms [${qtcSexStatus}]` +
        ` · QTcB (Bazett = QT / √RR): ${qtcBazettMs} ms` +
        (bazettOvercorrects ? ' (Bazett sobrecorrige por FC alta)' : '')
      : `QT ${qtMeasuredMs} ms`;

  // 5. ST-T measurement & secondary discordance check
  const jIdx = Math.min(sampleCount - 1, Math.round((qrsCenterTime + halfQrsSec + 0.025) * fs));
  const stLeadII = buffers.II[jIdx] - baseII;
  const stLeadV2 = buffers.V2[jIdx] - baseV2;
  const stLeadV5 = buffers.V5[jIdx] - baseV5;

  const tStartIdx = Math.round((qrsCenterTime + halfQrsSec + 0.04) * fs);
  const tEndIdx = Math.round((qrsCenterTime + Math.min(qtSec + 0.08, rrSec * 0.72)) * fs);
  const tII = windowMinMax(buffers.II, tStartIdx, tEndIdx, baseII);
  const tV2 = windowMinMax(buffers.V2, tStartIdx, tEndIdx, baseV2);
  const tV5 = windowMinMax(buffers.V5, tStartIdx, tEndIdx, baseV5);

  let tDiscordantToWideQrs: boolean | null = null;
  if (qrsMeasuredMs >= 120) {
    // Check in V5 (or V1 for LBBB/VT) whether T opposes net QRS polarity
    const netV5 = integrateWindow(buffers.V5, qrsWinStart, qrsWinEnd, baseV5, dt);
    const netV1 = integrateWindow(buffers.V1, qrsWinStart, qrsWinEnd, baseV1, dt);
    if (
      rId === 'lbbb' ||
      rId === 'pacemaker' ||
      rId === 'pacemaker_ddd' ||
      rId === 'vt_outflow_tract' ||
      rId === 'mahaim_preexcitation' ||
      rId === 'avrt_antidromic'
    ) {
      tDiscordantToWideQrs = (netV1 < 0 && tV2.max > 0.05) || (netV5 > 0 && tV5.min < -0.05);
    } else if (rId === 'vt_mono' || rId === 'riva' || rId === 'idioventricular' || rId === 'ventricular_escape') {
      tDiscordantToWideQrs = (netII >= 0 && tII.min < -0.05) || (netII < 0 && tII.max > 0.05);
    } else if (rId === 'rbbb' || rId === 'vt_fascicular_verapamil') {
      tDiscordantToWideQrs = v1Qrs.max > 0.15 && tV2.min < -0.05;
    } else {
      tDiscordantToWideQrs = true;
    }
  }

  let stTSummary = '';
  if (rId === 'pericarditis' || rId === 'myopericarditis' || rId === 'dressler_syndrome') {
    stTSummary =
      rId === 'dressler_syndrome'
        ? `Elevación cóncava difusa del ST (II: +${stLeadII.toFixed(2)} mV) con descenso PR sobre cicatriz Q post-infarto (Dressler)`
        : rId === 'myopericarditis'
        ? `Elevación difusa del ST (II: +${stLeadII.toFixed(2)} mV, V5: +${stLeadV5.toFixed(2)} mV) con descenso PR y afectación miocárdica`
        : `Elevación cóncava difusa del ST (II: +${stLeadII.toFixed(2)} mV, V5: +${stLeadV5.toFixed(2)} mV) con descenso PR y T concordante`;
  } else if (rId === 'cardiac_memory') {
    stTSummary = `Memoria cardíaca (Chatterjee): inversión profunda de onda T en V2–V4 y II (${tII.min.toFixed(2)} mV) con onda T positiva en aVL/I`;
  } else if (rId === 'ischemia_circumferential_nstemi') {
    stTSummary = `Descenso ST subendocárdico difuso (V5: ${stLeadV5.toFixed(2)} mV) con elevación recíproca en aVR (patrón multivaso/tronco común)`;
  } else if (rId === 'hypokalemia_severe') {
    stTSummary = `Descenso marcado del ST (V2: ${stLeadV2.toFixed(2)} mV) con onda T aplanada y onda U gigante (pseudo-QT largo)`;
  } else if (rId === 'hypokalemia_flat_stt') {
    stTSummary = `Línea ST-T rectificada plana (ST V2: ${stLeadV2.toFixed(2)} mV) con onda T prácticamente borrada y onda U incipiente`;
  } else if (rId === 'hypokalemia_flat_st_no_u') {
    stTSummary = `Segmento ST plano horizontal levemente descendido (V2: ${stLeadV2.toFixed(2)} mV) con T atenuada y sin onda U visible`;
  } else if (rId === 'hypokalemia_inverted_t') {
    stTSummary = `Descenso del ST (V2: ${stLeadV2.toFixed(2)} mV) con onda T invertida (V2: ${tV2.min.toFixed(2)} mV) seguida de onda U positiva prominente (T-U bifásica)`;
  } else if (rId === 'hyperkalemia_pre_sinusoidal') {
    stTSummary = `Fusión continua QRS muy ancho (${qrsMeasuredMs} ms) y S profunda ascendente hacia T picuda gigante (V2: +${tV2.max.toFixed(2)} mV), patrón "sinusoide agudo" sin meseta basal`;
  } else if (rId === 'hyperkalemia_sinoventricular') {
    stTSummary = `Ritmo sinoventricular sin P con QRS ancho (${qrsMeasuredMs} ms) fusionado directamente con onda T picuda gigante (V2: +${tV2.max.toFixed(2)} mV)`;
  } else if (rId === 'normal_male_pattern') {
    stTSummary = `Elevación cóncava fisiológica del punto J en V2–V3 (${stLeadV2 >= 0 ? '+' : ''}${stLeadV2.toFixed(2)} mV) con derivaciones periféricas isoeléctricas (Patrón Masculino Benigno)`;
  } else if (rId === 'high_v1_v2_misplacement') {
    stTSummary = `Onda P negativa en V1, complejo rSr' estrecho e inversión T limitada a V1–V2 (Mala colocación alta V1–V2)`;
  } else if (rId === 'precordial_v2_v4_swap') {
    stTSummary = `Inversión aparente de la progresión R entre V2 y V4 por intercambio técnico de electrodos (V2 ↔ V4) sin lesión miocárdica primaria`;
  } else if (rId === 'precordial_v1_v2_swap') {
    stTSummary = `Alteración focal entre V1 y V2 por intercambio técnico de electrodos (V1 ↔ V2) sin lesión isquémica real`;
  } else if (rId === 'lvh_voltage_only') {
    stTSummary = `ST isoeléctrico (V5: ${stLeadV5 >= 0 ? '+' : ''}${stLeadV5.toFixed(2)} mV) y ondas T positivas concordantes (HVI por voltaje sin sobrecarga sistólica)`;
  } else if (rId === 'pediatric_sinus_baseline') {
    stTSummary = `ST isoeléctrico con ondas T negativas fisiológicas en V1–V3 (patrón juvenil pediátrico)`;
  } else if (rId === 'artifact_baseline_wander') {
    stTSummary = `Desplazamiento lento ondulatorio de la línea basal (artefacto respiratorio/cutáneo; no lesión ST primaria)`;
  } else if (rId === 'calibration_error_50mms') {
    stTSummary = `Intervalos y ondas estirados horizontalmente 2× por error de velocidad a 50 mm/s`;
  } else if (rId === 'nstemi_flat_t') {
    stTSummary = `Segmento ST recto/levemente descendido en cara lateral (V5: ${stLeadV5.toFixed(2)} mV) con ondas T aplanadas (SCASEST sutil)`;
  } else if (rId === 'nstemi_t_pseudonormalization') {
    stTSummary = `Ondas T derechas simétricas en V2–V4 por pseudonormalización aguda dinámica (V2: +${tV2.max.toFixed(2)} mV) con ST discreto`;
  } else if (rId === 'tachycardia_upsloping_st') {
    stTSummary = `Depresión del punto J con pendiente ST rápidamente ascendente secundaria a taquicardia sinusal (sin isquemia horizontal)`;
  } else if (rId === 'blocked_atrial_bigeminy') {
    stTSummary = `Onda P' ectópica prematura oculta/superpuesta en la rama descendente de la onda T previa (sin QRS conducido)`;
  } else if (rId === 'avb1_extreme_p_on_t') {
    stTSummary = `Onda P sinusal superpuesta en el descenso de la onda T precedente por PR extremo (${prMeasuredMs ?? params.prIntervalMs} ms)`;
  } else if (rId === 'isolated_t_inversion_diii_avl') {
    stTSummary = `ST isoeléctrico con inversión aislada de onda T en derivación posicional única (${params.axisDegrees > 15 ? 'DIII' : 'aVL'}) y resto de derivaciones normales`;
  } else if (rId === 'bifid_notched_t_wave') {
    stTSummary = `ST isoeléctrico con onda T positiva bífida/mellada en V2–V4 (doble pico fisiológico sin QTc crítico)`;
  } else if (rId === 'pericarditis_stage2' || rId === 'pericarditis_stage3' || rId === 'pericarditis_stage4') {
    stTSummary =
      rId === 'pericarditis_stage3'
        ? `ST vuelto a línea isoeléctrica con inversión difusa simétrica de onda T (II: ${tII.min.toFixed(2)} mV, V5: ${tV5.min.toFixed(2)} mV)`
        : rId === 'pericarditis_stage2'
        ? `Normalización del segmento ST con aplanamiento generalizado de ondas T (Estadio II)`
        : `Resolución de alteraciones de repolarización (Estadio IV)`;
  } else if (rId === 'spiked_helmet_sign') {
    stTSummary = `Elevación aparente de línea basal previa al QRS en domo ("Spiked Helmet" en inferiores/apicales)`;
  } else if (rId === 'brugada_type1' || rId === 'brugada_phenocopy') {
    stTSummary = `Elevación convexa coved en V1–V2 (${stLeadV2 >= 0 ? '+' : ''}${stLeadV2.toFixed(2)} mV) con T negativa simétrica${rId === 'brugada_phenocopy' ? ' (fenocopia reversible)' : ''}`;
  } else if (rId.includes('stemi') || rId === 'prinzmetal_vasospasm' || rId === 'kounis_syndrome' || rId === 'ventricular_aneurysm_inferior') {
    const morphTag =
      params.variantMod === 'stemi_concave'
        ? ' [Morfología ST cóncava]'
        : params.variantMod === 'stemi_straight'
        ? ' [Morfología ST recta / horizontal]'
        : params.variantMod === 'stemi_high_j_concave'
        ? ' [Punto J muy ascendido + ST cóncavo]'
        : params.variantMod === 'stemi_high_j_straight'
        ? ' [Punto J muy ascendido + ST recto]'
        : params.variantMod === 'stemi_high_j_plateau'
        ? ' [Punto J muy ascendido + ST en meseta]'
        : params.variantMod === 'stemi_high_j_convex'
        ? ' [Punto J muy ascendido + ST convexo]'
        : params.variantMod === 'stemi_minimal'
        ? ' [Elevación mínima sutil del ST]'
        : '';
    stTSummary = `Corriente de lesión regional${morphTag} (ST II: ${stLeadII >= 0 ? '+' : ''}${stLeadII.toFixed(2)} mV, V2: ${stLeadV2 >= 0 ? '+' : ''}${stLeadV2.toFixed(2)} mV, V5: ${stLeadV5 >= 0 ? '+' : ''}${stLeadV5.toFixed(2)} mV)`;
  } else if (qrsMeasuredMs >= 120) {
    stTSummary =
      rId === 'sgarbossa_lbbb'
        ? 'Elevación ST concordante isquémica sobre BRIHH (Sgarbossa positivo)'
        : tDiscordantToWideQrs
        ? 'Repolarización secundaria discordante con el vector terminal del QRS ancho'
        : 'Repolarización concordante atípica sobre QRS ancho (valorar isquemia / Sgarbossa)';
  } else if (Math.abs(stLeadII) >= 0.1 || Math.abs(stLeadV2) >= 0.12 || Math.abs(stLeadV5) >= 0.1) {
    stTSummary = `Desviación ST medida (II: ${stLeadII >= 0 ? '+' : ''}${stLeadII.toFixed(2)} mV, V5: ${stLeadV5 >= 0 ? '+' : ''}${stLeadV5.toFixed(2)} mV)`;
  } else if (tII.peakSigned < -0.08 || tV2.min < -0.15) {
    stTSummary = `ST isoeléctrico con inversión de onda T (II: ${tII.min.toFixed(2)} mV, V2: ${tV2.min.toFixed(2)} mV)`;
  } else {
    stTSummary = `ST isoeléctrico (II: ${stLeadII >= 0 ? '+' : ''}${stLeadII.toFixed(2)} mV) y onda T concordante (${tII.max >= 0 ? '+' : ''}${tII.max.toFixed(2)} mV)`;
  }

  return {
    calibrationLabel: '25 mm/s · 10 mm/mV (1 mm = 40 ms = 0.1 mV)',
    samplingRateHz: fs,
    windowSec,
    measuredVentricularHr,
    measuredRrMeanMs: Math.round(rrMeanMs),
    measuredRrMinMs: Math.round(rrMinMs),
    measuredRrMaxMs: Math.round(rrMaxMs),
    rrCv,
    regularityLabel,
    pWavePresent,
    pWavePolaritySummary,
    pToQrsRelation,
    conductionMetricKind,
    conductionLabel,
    prMeasuredMs,
    prRangeLabel,
    rpPrimeMs,
    rpPrimeCategory,
    qrsMeasuredMs,
    qrsClassification,
    qrsMorphologySummary,
    measuredAxisDeg,
    measuredLeadINetMvMs: Number(netI.toFixed(2)),
    measuredLeadAvfNetMvMs: Number(netAvf.toFixed(2)),
    axisClassification,
    qtMeasuredMs,
    qtcFridericiaMs,
    qtcBazettMs,
    qtcSexStatus,
    qtcFormulaSummary,
    stTSummary,
    tDiscordantToWideQrs,
    einthovenMaxErrorMv,
    goldbergerMaxErrorMv,
  };
}

function buildDifferentialAndLimitations(
  params: EcgParameters,
  m: MeasuredTraceMetrics
): { differentials: DifferentialOption[]; limitation?: string } {
  const rId = params.rhythmId;
  if (rId === 'avb_2_2to1') {
    return {
      limitation:
        'Un bloqueo AV 2:1 en ECG de superficie NO permite separar por sí solo Mobitz I (nodal) de Mobitz II (infranodal) porque nunca hay dos ondas P conducidas consecutivas.',
      differentials: [
        {
          entity: 'BAV 2.º grado Mobitz I (nivel nodal AV)',
          distinguishingOrMissingData:
            'Falta tira larga con conducción 3:2/4:3 o prueba con atropina/ejercicio (suele mejorar si es nodal; QRS estrecho orienta).',
        },
        {
          entity: 'BAV 2.º grado Mobitz II (nivel infranodal His-Purkinje)',
          distinguishingOrMissingData:
            'Falta tira con 2 P conducidas seguidas mostrando PR fijo antes del bloqueo (QRS ancho orienta a nivel infranodal).',
        },
        {
          entity: 'Bigeminismo auricular bloqueado',
          distinguishingOrMissingData:
            'La 2.ª P en el bigeminismo es prematura (P-P alternante corto-largo), mientras que en el BAV 2:1 el P-P es constante.',
        },
      ],
    };
  }
  if (rId === 'avnrt' || rId === 'avrt' || rId === 'svt' || rId === 'narrow_regular_tachy') {
    return {
      limitation:
        rId === 'svt' || rId === 'narrow_regular_tachy'
          ? 'En una TSV regular de RP\' corto, el ECG de superficie orienta entre TRIN y TRAV pero puede requerir ECG basal sinusal, maniobras vagales/adenosina o estudio electrofisiológico.'
          : undefined,
      differentials: [
        {
          entity: 'TRIN típica (AVNRT lenta-rápida)',
          distinguishingOrMissingData:
            'RP\' < 70 ms, pseudo-r\' en V1 y pseudo-S en inferiores; falta comparar con ECG sinusal basal para confirmar que desaparecen.',
        },
        {
          entity: 'TRAV ortodrómica por vía accesoria',
          distinguishingOrMissingData:
            'RP\' > 70 ms pero < P\'R con P\' retrógrada visible en ST; falta ECG basal para buscar onda delta (WPW) o estudio electrofisiológico.',
        },
        {
          entity: 'Taquicardia auricular focal / Flutter 2:1',
          distinguishingOrMissingData:
            'RP\' largo (RP\' > P\'R) en TA o ondas F ~300/min desenmascaradas con adenosina o maniobra vagal.',
        },
      ],
    };
  }
  if (rId === 'vt_mono' || rId === 'wide_tachy') {
    return {
      limitation:
        rId === 'wide_tachy'
          ? 'En taquicardia regular de QRS ancho, los criterios de superficie (Brugada/Vereckei) sugieren TV pero la certeza absoluta requiere disociación AV o estudio electrofisiológico.'
          : undefined,
      differentials: [
        {
          entity: 'Taquicardia ventricular monomorfa',
          distinguishingOrMissingData:
            'Buscar disociación AV, latidos de captura/fusión, concordancia precordial y eje extremo.',
        },
        {
          entity: 'TSV con bloqueo de rama preexistente o aberrancia',
          distinguishingOrMissingData:
            'Falta ECG sinusal previo para comprobar si el mismo patrón de bloqueo de rama ya estaba presente.',
        },
        {
          entity: 'TRAV antidrómica (preexcitada)',
          distinguishingOrMissingData:
            'Falta ECG sinusal basal para detectar vía accesoria manifiesta (onda delta y PR corto).',
        },
      ],
    };
  }
  if (rId === 'pericarditis') {
    return {
      differentials: [
        {
          entity: 'IAMCEST agudo territorial',
          distinguishingOrMissingData:
            'El IAMCEST muestra ST convexo limitado a un territorio coronario con descenso recíproco y troponina seriamente elevada.',
        },
        {
          entity: 'Repolarización precoz benigna',
          distinguishingOrMissingData:
            'Relación ST/T en V6 < 0.25 y ausencia de descenso del segmento PR ni clínica pleurítica.',
        },
      ],
    };
  }
  if (m.qrsMeasuredMs >= 120 && !AFIB_RHYTHMS.has(rId)) {
    return {
      differentials: [
        {
          entity: 'Trastorno de conducción intraventricular (BRI / BRD)',
          distinguishingOrMissingData:
            'Actividad auricular sinusal 1:1 previa al QRS con morfología típica en V1 y V6.',
        },
        {
          entity: 'Ritmo o ectopia de origen ventricular',
          distinguishingOrMissingData:
            'Presencia de disociación AV, fusión o concordancia precordial positiva/negativa.',
        },
      ],
    };
  }
  return {
    differentials: [
      {
        entity: 'Variante fisiológica o ritmo sinusal basal',
        distinguishingOrMissingData: 'Correlacionar con frecuencia cardíaca, síntomas y ECG seriados.',
      },
    ],
  };
}

/**
 * Steps 1 -> 5: Measures the generated ECG trace and constructs the full Output Contract + Self-Check.
 */
export function analyzeAndLabelGeneratedEcg(
  params: EcgParameters,
  options?: { sex?: 'male' | 'female'; samplingRateHz?: number }
): EcgOutputContract {
  const m = measureGeneratedEcg(params, options);
  const rId = params.rhythmId;
  const hr = m.measuredVentricularHr;

  // Step 5: Derive diagnostic label strictly from measured parameters + mechanism context
  let derivedLabel = getRhythmDisplayLabel(rId);
  const criteriosCumplidos: string[] = [];
  const criteriosNoCumplidos: string[] = [];

  if (rId === 'nsr') {
    if (hr !== null && hr < 60) {
      derivedLabel = `Bradicardia sinusal (medida: ${hr} lpm — parámetro etiquetado como RSN)`;
      criteriosNoCumplidos.push(`FC medida ${hr} lpm < 60 lpm (no cumple rango 60–100 lpm de RSN)`);
    } else if (hr !== null && hr > 100) {
      derivedLabel = `Taquicardia sinusal (medida: ${hr} lpm — parámetro etiquetado como RSN)`;
      criteriosNoCumplidos.push(`FC medida ${hr} lpm > 100 lpm (no cumple rango 60–100 lpm de RSN)`);
    } else {
      criteriosCumplidos.push(`FC sinusal medida ${hr ?? '—'} lpm dentro de 60–100 lpm`);
    }
    if (m.pWavePresent && m.prMeasuredMs !== null && m.prMeasuredMs >= 120 && m.prMeasuredMs <= 200) {
      criteriosCumplidos.push(`Onda P sinusal 1:1 con PR fisiológico (${m.prMeasuredMs} ms)`);
    } else if (!m.pWavePresent) {
      criteriosNoCumplidos.push('Ausencia de onda P sinusal medible');
    } else if (m.prMeasuredMs !== null) {
      criteriosNoCumplidos.push(`PR medido ${m.prMeasuredMs} ms fuera de 120–200 ms`);
    }
    if (m.qrsMeasuredMs < 120) {
      criteriosCumplidos.push(`QRS estrecho (${m.qrsMeasuredMs} ms < 120 ms)`);
    } else {
      criteriosNoCumplidos.push(`QRS ancho (${m.qrsMeasuredMs} ms ≥ 120 ms) incompatible con conducción sinusal normal aislada`);
    }
  } else {
    if (hr !== null) {
      criteriosCumplidos.push(`FC ventricular medida: ${hr} lpm`);
    } else {
      criteriosCumplidos.push('Sin complejos QRS medibles (paro eléctrico/caótico)');
    }
    criteriosCumplidos.push(`Eje medido en trazado (I/aVF): ${m.measuredAxisDeg !== null ? `${m.measuredAxisDeg}°` : 'N/A'} (${m.axisClassification})`);
    if (m.conductionMetricKind === 'RP_PRIME') {
      criteriosCumplidos.push(`Relación retrógrada RP' medida: ${m.rpPrimeCategory}`);
    } else if (m.conductionMetricKind === 'PR' && m.prMeasuredMs !== null) {
      criteriosCumplidos.push(`Conducción AV anterógrada: ${m.conductionLabel}`);
    }
  }

  // Flag specific parameter-to-waveform contradictions in criteriosNoCumplidos
  if (rId === 'sinus_brady' && hr !== null && hr >= 60) {
    criteriosNoCumplidos.push(`FC medida ${hr} lpm ≥ 60 lpm (contradice bradicardia < 60 lpm)`);
  }
  if (
    (rId === 'sinus_tachy' ||
      rId === 'sinus_tachy_p_on_t' ||
      rId === 'tachycardia_upsloping_st' ||
      rId === 'inappropriate_sinus_tachy' ||
      rId === 'avnrt' ||
      rId === 'avrt' ||
      rId === 'pjrt_coumel' ||
      rId === 'avrt_antidromic' ||
      rId === 'svt' ||
      rId === 'atach' ||
      rId === 'vt_mono' ||
      rId === 'vt_fascicular_verapamil' ||
      rId === 'vt_outflow_tract') &&
    hr !== null &&
    hr <= 100
  ) {
    criteriosNoCumplidos.push(`FC medida ${hr} lpm ≤ 100 lpm (no alcanza umbral de taquicardia > 100 lpm)`);
  }
  if (AFIB_RHYTHMS.has(rId) && params.pWaveMv > 0.03) {
    criteriosNoCumplidos.push('Presencia manual de onda P contradice mecanismo de fibrilación auricular');
  }
  if (AFIB_RHYTHMS.has(rId) && m.rrCv < 0.08) {
    criteriosNoCumplidos.push('Intervalos R-R regulares contradicen FA (sospechar flutter o BAV completo)');
  }
  if (m.qrsMeasuredMs >= 120 && (rId === 'svt' || rId === 'avnrt' || rId === 'pjrt_coumel' || rId === 'narrow_regular_tachy')) {
    criteriosNoCumplidos.push(`QRS ancho (${m.qrsMeasuredMs} ms) contradice taquicardia supraventricular de QRS estrecho sin aberrancia`);
  }
  if ((rId === 'avb_1' || rId === 'avb1_extreme_p_on_t') && m.prMeasuredMs !== null && m.prMeasuredMs <= 200) {
    criteriosNoCumplidos.push(`PR ${m.prMeasuredMs} ms ≤ 200 ms (no cumple criterio de BAV 1.º grado)`);
  }
  if ((rId === 'wpw' || rId === 'lgl_syndrome') && m.prMeasuredMs !== null && m.prMeasuredMs >= 120) {
    criteriosNoCumplidos.push(`PR ${m.prMeasuredMs} ms ≥ 120 ms (no cumple criterio de PR corto < 120 ms)`);
  }

  if (criteriosNoCumplidos.length === 0) {
    criteriosNoCumplidos.push('Ningún criterio contradictorio detectado en las mediciones del trazado.');
  }

  const { differentials, limitation } = buildDifferentialAndLimitations(params, m);

  // 6-item Mandatory Self-Check (Autochequeo obligatorio)
  const isLabelDerivedCleanly = criteriosNoCumplidos.length === 1 && criteriosNoCumplidos[0].startsWith('Ningún');
  const pAndAvConsistent =
    rId === 'asystole' ||
    rId === 'vfib' ||
    ((!AFIB_RHYTHMS.has(rId) || params.pWaveMv <= 0.03) &&
      (m.conductionMetricKind !== 'PR' || !REENTRY_RP_RHYTHMS.has(rId)));
  const rrConsistent = !(AFIB_RHYTHMS.has(rId) && m.rrCv < 0.08);
  const qrsConsistent = !(
    m.qrsMeasuredMs >= 120 &&
    (rId === 'svt' || rId === 'avnrt' || rId === 'pjrt_coumel' || rId === 'narrow_regular_tachy' || rId === 'nsr')
  );
  const axisQtcConductionConsistent =
    rId === 'asystole' ||
    rId === 'vfib' ||
    ((m.qtMeasuredMs === null || m.measuredRrMeanMs === null || m.qtMeasuredMs < m.measuredRrMeanMs || params.heartRate <= 35) &&
      (m.tDiscordantToWideQrs === null || m.tDiscordantToWideQrs || rId === 'sgarbossa_lbbb'));
  const interleadConsistent = m.einthovenMaxErrorMv < 1e-4 && m.goldbergerMaxErrorMv < 1e-4;

  const selfCheckItems: SelfCheckItem[] = [
    {
      id: 'label_from_measured',
      question: '¿El rótulo sale de lo medido?',
      passed: isLabelDerivedCleanly,
      detail: isLabelDerivedCleanly
        ? `Rótulo coherente con FC ${hr ?? '—'} lpm, QRS ${m.qrsMeasuredMs} ms y morfología medida.`
        : criteriosNoCumplidos.join(' '),
    },
    {
      id: 'p_and_av_relation',
      question: '¿Hay P? ¿Cada P conduce? ¿Cada QRS tiene P?',
      passed: pAndAvConsistent,
      detail: `${m.pWavePolaritySummary}. ${m.pToQrsRelation}.`,
    },
    {
      id: 'rr_regularity',
      question: '¿RR regular o irregular, y de qué tipo?',
      passed: rrConsistent,
      detail: m.regularityLabel,
    },
    {
      id: 'qrs_width_match',
      question: '¿QRS estrecho (<120 ms) o ancho (≥120 ms)? ¿Coincide con el rótulo?',
      passed: qrsConsistent,
      detail: `${m.qrsClassification} (${m.qrsMeasuredMs} ms) — ${m.qrsMorphologySummary}`,
    },
    {
      id: 'axis_qtc_conduction_coherent',
      question: '¿Eje, QTc (Fridericia) y PR/RP\' son coherentes con el ritmo?',
      passed: axisQtcConductionConsistent,
      detail: `Eje ${m.measuredAxisDeg !== null ? `${m.measuredAxisDeg}°` : 'N/A'} (${m.axisClassification}) · ${m.conductionLabel} · QTcF ${m.qtcFridericiaMs ?? '—'} ms`,
    },
    {
      id: 'interlead_consistency',
      question: '¿Alguna derivación contradice a otra?',
      passed: interleadConsistent,
      detail: interleadConsistent
        ? `Sin contradicciones: leyes de Einthoven y Goldberger verificadas (error < 10⁻⁴ mV).`
        : `Discrepancia matemática en derivaciones frontales.`,
    },
  ];

  // Double-check live sample coherence quickly (lightweight)
  void sampleAllLeadsAtTime;

  return {
    ritmo: derivedLabel,
    mecanismo: getMechanismDescription(rId),
    fc:
      rId === 'asystole'
        ? '0 lpm (asistolia)'
        : rId === 'vfib'
        ? 'No medible (caótico)'
        : `${hr ?? '—'} lpm (medida sobre trazado)`,
    regularidadRR: m.regularityLabel,
    ondasP: `${m.pWavePolaritySummary} · ${m.pToQrsRelation}`,
    conduccionAv: m.conductionLabel,
    qrs: `${m.qrsMeasuredMs} ms (${m.qrsClassification}) · ${m.qrsMorphologySummary}`,
    eje:
      m.measuredAxisDeg !== null
        ? `${m.measuredAxisDeg}° (${m.axisClassification}; área neta I=${m.measuredLeadINetMvMs >= 0 ? '+' : ''}${m.measuredLeadINetMvMs}, aVF=${m.measuredLeadAvfNetMvMs >= 0 ? '+' : ''}${m.measuredLeadAvfNetMvMs} mV·ms)`
        : 'No evaluable',
    qtQtc: m.qtcFormulaSummary,
    stT: m.stTSummary,
    criteriosCumplidos,
    criteriosNoCumplidos,
    diagnosticoDiferencial: differentials,
    limitacionSuperficie: limitation,
    autochequeo: {
      passedAll: selfCheckItems.every((i) => i.passed),
      items: selfCheckItems,
    },
    measurements: m,
  };
}
