import { analyzeAndLabelGeneratedEcg } from '../engine/ecgMath';
import {
  buildBeatDescriptor,
  getBeatQrsPeakTimeSec,
  getDisplayedHeartRate,
} from '../engine/RhythmEngine';
import { generateTwelveLeadChunk } from '../engine/WaveformEngine';
import { ALL_LEADS, EcgParameters, LeadName, RhythmId } from '../types/ecg';

export type MachineReportStatus = 'NORMAL' | 'LIMÍTROFE' | 'ANORMAL' | 'CRÍTICO';

export interface MachineEcgReport {
  dateText: string;
  timeText: string;
  acquisitionLine: string;
  status: MachineReportStatus;
  statusBadge: string;
  primaryDiagnosis: string;
  statements: string[];
  validationNotice: string;
  measurements: {
    ventricularHrText: string;
    atrialHrText: string | null;
    rrText: string;
    prText: string;
    qrsText: string;
    qtQtcfText: string;
    qtcbText: string;
    axesText: string;
    stSummaryText: string;
    abnormal: {
      ventricularHr: boolean;
      atrialHr: boolean;
      rr: boolean;
      pr: boolean;
      qrs: boolean;
      qtQtcf: boolean;
      qtcb: boolean;
      axes: boolean;
      stSummary: boolean;
    };
  };
}

interface MachineRhythmTemplate {
  diagnosis: string;
  status: MachineReportStatus;
  repolarizationNote?: string;
  alertFooter?: string;
}

const MACHINE_RHYTHM_TEMPLATES: Record<RhythmId, MachineRhythmTemplate> = {
  // A. Sinusales
  nsr: { diagnosis: 'RITMO SINUSAL NORMAL', status: 'NORMAL' },
  sinus_brady: { diagnosis: 'BRADICARDIA SINUSAL', status: 'LIMÍTROFE' },
  sinus_tachy: { diagnosis: 'TAQUICARDIA SINUSAL', status: 'LIMÍTROFE' },
  sinus_arrhythmia: { diagnosis: 'ARRITMIA SINUSAL RESPIRATORIA', status: 'NORMAL' },
  sinus_pause: {
    diagnosis: 'RITMO SINUSAL CON PAUSA SINUSAL',
    status: 'ANORMAL',
    alertFooter: '*** PAUSA SINUSAL DETECTADA — CORRELACIONAR CON SÍNTOMAS ***',
  },
  sinoatrial_block: {
    diagnosis: 'BLOQUEO SINOAURICULAR DE SALIDA',
    status: 'ANORMAL',
  },
  sinoatrial_block_type2: {
    diagnosis: 'BLOQUEO SINOAURICULAR DE 2.º GRADO TIPO II',
    status: 'ANORMAL',
  },
  sick_sinus: {
    diagnosis: 'DISFUNCIÓN DEL NODO SINUSAL (SÍNDROME DEL SENO ENFERMO)',
    status: 'ANORMAL',
  },
  sick_sinus_tachy_brady: {
    diagnosis: 'SÍNDROME TAQUICARDIA-BRADICARDIA (DISFUNCIÓN SINUSAL)',
    status: 'ANORMAL',
  },
  wandering_pacemaker: {
    diagnosis: 'MARCAPASOS AURICULAR MIGRATORIO',
    status: 'LIMÍTROFE',
  },
  inappropriate_sinus_tachy: {
    diagnosis: 'TAQUICARDIA SINUSAL PERSISTENTE',
    status: 'LIMÍTROFE',
  },
  ectopic_atrial_rhythm: {
    diagnosis: 'RITMO AURICULAR ECTÓPICO',
    status: 'LIMÍTROFE',
  },
  normal_male_pattern: {
    diagnosis: 'RITMO SINUSAL · ELEVACIÓN FISIOLÓGICA DEL PUNTO J EN V2–V3 (PATRÓN MASCULINO)',
    status: 'NORMAL',
    repolarizationNote: 'Elevación cóncava benigna del punto J en V2–V3 sin cambios recíprocos',
  },
  sinus_tachy_p_on_t: {
    diagnosis: 'TAQUICARDIA SINUSAL CON FUSIÓN P-SOBRE-T',
    status: 'LIMÍTROFE',
    repolarizationNote: 'Ondas P sinusales superpuestas en el descenso de la onda T precedente por frecuencia rápida',
  },
  physiological_short_pr: {
    diagnosis: 'RITMO SINUSAL CON INTERVALO PR CORTO AISLADO (SIN ONDA DELTA)',
    status: 'NORMAL',
  },
  tachycardia_upsloping_st: {
    diagnosis: 'TAQUICARDIA SINUSAL · DEPRESIÓN ASCENDENTE RÁPIDA DEL PUNTO J (FISIOLÓGICA)',
    status: 'LIMÍTROFE',
    repolarizationNote: 'Descenso del punto J con segmento ST rápidamente ascendente (no isquémico) secundario a taquicardia',
  },
  beta_blocker_therapeutic: {
    diagnosis: 'BRADICARDIA SINUSAL ESTABLE (EFECTO BETABLOQUEANTE TERAPÉUTICO)',
    status: 'LIMÍTROFE',
  },
  pediatric_sinus_baseline: {
    diagnosis: 'RITMO SINUSAL PEDIÁTRICO · ARRITMIA SINUSAL Y ONDAS T JUVENILES V1–V3',
    status: 'NORMAL',
  },
  pregnancy_physiological_ecg: {
    diagnosis: 'TAQUICARDIA SINUSAL LEVE · CAMBIOS FISIOLÓGICOS DEL EMBARAZO (EJE HORIZONTAL)',
    status: 'NORMAL',
  },
  obesity_horizontal_axis: {
    diagnosis: 'RITMO SINUSAL · EJE HORIZONTAL POR ELEVACIÓN DIAFRAGMÁTICA',
    status: 'NORMAL',
  },

  // B. Auriculares y Supraventriculares
  pac: { diagnosis: 'RITMO SINUSAL CON EXTRASÍSTOLES AURICULARES', status: 'LIMÍTROFE' },
  blocked_pac: {
    diagnosis: 'RITMO SINUSAL CON EXTRASÍSTOLES AURICULARES BLOQUEADAS',
    status: 'ANORMAL',
  },
  pac_aberrant_rbbb: {
    diagnosis: 'RITMO SINUSAL CON EXTRASÍSTOLE AURICULAR CONDUCCIÓN ABERRANTE (TIPO BRDHH)',
    status: 'LIMÍTROFE',
    repolarizationNote: 'Latido prematuro precedido de P\' ectópica con bloqueo transitorio de rama derecha (Ashman / aberrancia)',
  },
  atrial_bigeminy: {
    diagnosis: 'BIGEMINISMO AURICULAR (RITMO SINUSAL Y EXTRASÍSTOLE AURICULAR 1:1)',
    status: 'LIMÍTROFE',
  },
  atrial_trigeminy: {
    diagnosis: 'TRIGEMINISMO AURICULAR (EXTRASÍSTOLE AURICULAR CADA 3.ER LATIDO)',
    status: 'LIMÍTROFE',
  },
  atrial_quadrigeminy: {
    diagnosis: 'CUADRIGEMINISMO AURICULAR (EXTRASÍSTOLE AURICULAR CADA 4.º LATIDO)',
    status: 'LIMÍTROFE',
  },
  blocked_atrial_bigeminy: {
    diagnosis: 'BIGEMINISMO AURICULAR BLOQUEADO (PSEUDO-BRADICARDIA VENTRICULAR)',
    status: 'ANORMAL',
    repolarizationNote: 'Ondas P\' prematuras acopladas sobre la onda T previa sin respuesta ventricular (conducción 2:1)',
  },
  atach: { diagnosis: 'TAQUICARDIA AURICULAR FOCAL', status: 'ANORMAL' },
  atach_variable: {
    diagnosis: 'TAQUICARDIA AURICULAR CON CONDUCCIÓN AV VARIABLE',
    status: 'ANORMAL',
  },
  pat_with_block: {
    diagnosis: 'TAQUICARDIA AURICULAR CON BLOQUEO AV 2:1',
    status: 'ANORMAL',
  },
  mat: { diagnosis: 'TAQUICARDIA AURICULAR MULTIFOCAL', status: 'ANORMAL' },
  aflutter: {
    diagnosis: 'FLUTTER AURICULAR TÍPICO',
    status: 'ANORMAL',
    repolarizationNote: 'Ondas F auriculares regulares (~300/min) en derivaciones inferiores',
  },
  aflutter_variable: {
    diagnosis: 'FLUTTER AURICULAR CON CONDUCCIÓN AV VARIABLE',
    status: 'ANORMAL',
    repolarizationNote: 'Ondas F auriculares (~300/min) con respuesta ventricular variable',
  },
  aflutter_atypical: {
    diagnosis: 'FLUTTER AURICULAR ATÍPICO',
    status: 'ANORMAL',
  },
  afib: {
    diagnosis: 'FIBRILACIÓN AURICULAR',
    status: 'ANORMAL',
    repolarizationNote: 'Ausencia de ondas P con línea basal fibrilatoria e intervalos R-R irregulares',
  },
  afib_post_conversion_pause: {
    diagnosis: 'FIBRILACIÓN AURICULAR CON PAUSA POST-CONVERSIÓN A RITMO SINUSAL',
    status: 'ANORMAL',
    alertFooter: '*** PAUSA POST-CONVERSIÓN DETECTADA — EVALUAR SÍNDROME DEL SENO ENFERMO ***',
  },
  ashman_phenomenon: {
    diagnosis: 'FIBRILACIÓN AURICULAR CON CONDUCCIÓN ABERRANTE (ASHMAN)',
    status: 'ANORMAL',
  },
  wpw_afib: {
    diagnosis: 'FIBRILACIÓN AURICULAR PREEXCITADA (VÍA ACCESORIA)',
    status: 'CRÍTICO',
    alertFooter: '*** FIBRILACIÓN AURICULAR PREEXCITADA — RIESGO DE FV — EVITAR FRENADORES DEL NODO AV ***',
  },
  avnrt: {
    diagnosis: 'TAQUICARDIA SUPRAVENTRICULAR (REENTRADA INTRANODAL)',
    status: 'ANORMAL',
  },
  avrt: {
    diagnosis: 'TAQUICARDIA SUPRAVENTRICULAR (REENTRADA AV ORTODRÓMICA)',
    status: 'ANORMAL',
  },
  pjrt_coumel: {
    diagnosis: 'TAQUICARDIA RECIPROCANTE PERMANENTE DE LA UNIÓN (RP\' LARGO)',
    status: 'ANORMAL',
  },
  avrt_antidromic: {
    diagnosis: 'TAQUICARDIA DE QRS ANCHO PREEXCITADA (TRAV ANTIDRÓMICA)',
    status: 'CRÍTICO',
  },
  svt: {
    diagnosis: 'TAQUICARDIA SUPRAVENTRICULAR PAROXÍSTICA',
    status: 'ANORMAL',
  },
  narrow_regular_tachy: {
    diagnosis: 'TAQUICARDIA REGULAR DE QRS ESTRECHO',
    status: 'ANORMAL',
  },
  junctional_escape: {
    diagnosis: 'RITMO DE ESCAPE DE LA UNIÓN AV',
    status: 'ANORMAL',
  },
  accelerated_junctional: {
    diagnosis: 'RITMO ACELERADO DE LA UNIÓN AV',
    status: 'ANORMAL',
  },
  junctional_tachy: {
    diagnosis: 'TAQUICARDIA DE LA UNIÓN AV',
    status: 'ANORMAL',
  },
  junctional_ectopic_tachy: {
    diagnosis: 'TAQUICARDIA ECTÓPICA DE LA UNIÓN AV',
    status: 'ANORMAL',
  },
  pjc: {
    diagnosis: 'RITMO SINUSAL CON EXTRASÍSTOLES DE LA UNIÓN AV',
    status: 'LIMÍTROFE',
  },
  dual_av_nodal_double_fire: {
    diagnosis: 'DOBLE RESPUESTA VENTRICULAR NODAL AV (1 P : 2 QRS)',
    status: 'ANORMAL',
  },

  // C. Ventriculares
  pvc: {
    diagnosis: 'RITMO SINUSAL CON EXTRASÍSTOLES VENTRICULARES',
    status: 'ANORMAL',
  },
  pvc_polymorphic: {
    diagnosis: 'RITMO SINUSAL CON EXTRASÍSTOLES VENTRICULARES POLIMÓRFICAS',
    status: 'ANORMAL',
  },
  pvc_r_on_t: {
    diagnosis: 'EXTRASÍSTOLE VENTRICULAR PRECOZ (FENÓMENO R-SOBRE-T)',
    status: 'CRÍTICO',
    alertFooter: '*** FENÓMENO R-SOBRE-T — ALTO RIESGO DE TAQUICARDIA / FIBRILACIÓN VENTRICULAR ***',
  },
  interpolated_pvc: {
    diagnosis: 'RITMO SINUSAL CON EXTRASÍSTOLE VENTRICULAR INTERPOLADA',
    status: 'ANORMAL',
  },
  ventricular_bigeminy: {
    diagnosis: 'BIGEMINISMO VENTRICULAR',
    status: 'ANORMAL',
  },
  ventricular_trigeminy: {
    diagnosis: 'TRIGEMINISMO VENTRICULAR',
    status: 'ANORMAL',
  },
  ventricular_quadrigeminy: {
    diagnosis: 'CUADRIGEMINISMO VENTRICULAR',
    status: 'ANORMAL',
  },
  ventricular_parasystole: {
    diagnosis: 'PARASISTOLIA VENTRICULAR (ACOPLAMIENTO VARIABLE Y LATIDOS DE FUSIÓN)',
    status: 'ANORMAL',
  },
  ventricular_couplet: {
    diagnosis: 'RITMO SINUSAL CON PAREJAS VENTRICULARES',
    status: 'ANORMAL',
  },
  vt_mono: {
    diagnosis: 'TAQUICARDIA VENTRICULAR MONOMÓRFICA',
    status: 'CRÍTICO',
    alertFooter: '*** TAQUICARDIA VENTRICULAR — EVALUACIÓN CLÍNICA INMEDIATA ***',
  },
  vt_fascicular_verapamil: {
    diagnosis: 'TAQUICARDIA VENTRICULAR FASCICULAR POSTERIOR IZQUIERDA',
    status: 'CRÍTICO',
  },
  fascicular_vt_anterior: {
    diagnosis: 'TAQUICARDIA VENTRICULAR FASCICULAR ANTERIOR IZQUIERDA',
    status: 'CRÍTICO',
  },
  vt_outflow_tract: {
    diagnosis: 'TAQUICARDIA VENTRICULAR DEL TRACTO DE SALIDA DEL VD',
    status: 'CRÍTICO',
  },
  nsvt: {
    diagnosis: 'TAQUICARDIA VENTRICULAR NO SOSTENIDA',
    status: 'CRÍTICO',
  },
  vt_poly: {
    diagnosis: 'TAQUICARDIA VENTRICULAR POLIMÓRFICA',
    status: 'CRÍTICO',
    alertFooter: '*** TAQUICARDIA VENTRICULAR POLIMÓRFICA — EMERGENCIA ARRÍTMICA ***',
  },
  cpvt: {
    diagnosis: 'TAQUICARDIA VENTRICULAR POLIMÓRFICA CATECOLAMINÉRGICA',
    status: 'CRÍTICO',
  },
  bidirectional_vt: {
    diagnosis: 'TAQUICARDIA VENTRICULAR BIDIRECCIONAL',
    status: 'CRÍTICO',
  },
  torsades: {
    diagnosis: 'TAQUICARDIA VENTRICULAR POLIMÓRFICA (TORSADES DE POINTES)',
    status: 'CRÍTICO',
    alertFooter: '*** TORSADES DE POINTES SOBRE QT PROLONGADO — EMERGENCIA VITAL ***',
  },
  vfib: {
    diagnosis: 'FIBRILACIÓN VENTRICULAR',
    status: 'CRÍTICO',
    alertFooter: '*** FIBRILACIÓN VENTRICULAR — DESFIBRILACIÓN INMEDIATA ***',
  },
  idioventricular: {
    diagnosis: 'RITMO IDIOVENTRICULAR',
    status: 'ANORMAL',
  },
  ventricular_escape: {
    diagnosis: 'RITMO DE ESCAPE VENTRICULAR',
    status: 'CRÍTICO',
  },
  riva: {
    diagnosis: 'RITMO IDIOVENTRICULAR ACELERADO (RIVA)',
    status: 'ANORMAL',
  },
  wide_tachy: {
    diagnosis: 'TAQUICARDIA DE COMPLEJO QRS ANCHO',
    status: 'CRÍTICO',
  },

  // D. Bloqueos AV
  avb_1: {
    diagnosis: 'RITMO SINUSAL CON BLOQUEO AV DE 1.ER GRADO',
    status: 'LIMÍTROFE',
  },
  avb1_extreme_p_on_t: {
    diagnosis: 'BLOQUEO AV DE 1.ER GRADO EXTREMO (PR > 300 ms · ONDA P SOBRE T)',
    status: 'ANORMAL',
    repolarizationNote: 'Intervalo PR muy prolongado que superpone la onda P sinusal sobre la onda T precedente',
  },
  avb_2_mobitz1: {
    diagnosis: 'BLOQUEO AV DE 2.º GRADO MOBITZ I (WENCKEBACH)',
    status: 'ANORMAL',
  },
  avb_2_mobitz2: {
    diagnosis: 'BLOQUEO AV DE 2.º GRADO MOBITZ II',
    status: 'CRÍTICO',
    alertFooter: '*** BLOQUEO AV INFRANODAL MOBITZ II — RIESGO DE PROGRESIÓN A BAV COMPLETO ***',
  },
  avb_2_2to1: {
    diagnosis: 'BLOQUEO AV DE 2.º GRADO CON CONDUCCIÓN 2:1',
    status: 'ANORMAL',
  },
  avb_2_advanced: {
    diagnosis: 'BLOQUEO AV DE 2.º GRADO AVANZADO',
    status: 'CRÍTICO',
  },
  avb_3: {
    diagnosis: 'BLOQUEO AV COMPLETO (3.ER GRADO) CON DISOCIACIÓN AV',
    status: 'CRÍTICO',
    alertFooter: '*** BLOQUEO AV DE 3.ER GRADO — VALORAR MARCAPASOS ***',
  },
  av_dissociation_isorhythmic: {
    diagnosis: 'DISOCIACIÓN AURICULOVENTRICULAR ISORRÍTMICA',
    status: 'ANORMAL',
  },
  frederick_syndrome: {
    diagnosis: 'FIBRILACIÓN AURICULAR + BLOQUEO AV COMPLETO (S. DE FREDERICK)',
    status: 'CRÍTICO',
  },

  // E. Bloqueos de Rama y Conducción
  rbbb: {
    diagnosis: 'BLOQUEO COMPLETO DE RAMA DERECHA (BRDHH)',
    status: 'ANORMAL',
  },
  incomplete_rbbb: {
    diagnosis: 'BLOQUEO INCOMPLETO DE RAMA DERECHA',
    status: 'LIMÍTROFE',
  },
  lbbb: {
    diagnosis: 'BLOQUEO COMPLETO DE RAMA IZQUIERDA (BRIHH)',
    status: 'ANORMAL',
  },
  lbbb_incomplete: {
    diagnosis: 'RETRASO / BLOQUEO INCOMPLETO DE RAMA IZQUIERDA',
    status: 'ANORMAL',
  },
  cabrera_chapman_lbbb: {
    diagnosis: 'BLOQUEO COMPLETO DE RAMA IZQUIERDA (SIGNOS DE NECROSIS PREVIA)',
    status: 'ANORMAL',
  },
  lafb: {
    diagnosis: 'HEMIBLOQUEO ANTERIOR IZQUIERDO (HBAI)',
    status: 'ANORMAL',
  },
  lpfb: {
    diagnosis: 'HEMIBLOQUEO POSTERIOR IZQUIERDO (HBPI)',
    status: 'ANORMAL',
  },
  bifascicular_block: {
    diagnosis: 'BLOQUEO BIFASCICULAR (BRDHH + HBAI)',
    status: 'ANORMAL',
  },
  bifascicular_rbbb_lpfb: {
    diagnosis: 'BLOQUEO BIFASCICULAR (BRDHH + HBPI)',
    status: 'ANORMAL',
  },
  trifascicular_block: {
    diagnosis: 'BLOQUEO TRIFASCICULAR (BRDHH + HBAI + BAV 1.ER GRADO)',
    status: 'ANORMAL',
  },
  trifascicular_complete: {
    diagnosis: 'BLOQUEO TRIFASCICULAR AVANZADO / BLOQUEO AV COMPLETO',
    status: 'CRÍTICO',
  },
  rate_dependent_lbbb: {
    diagnosis: 'BLOQUEO DE RAMA IZQUIERDA FRECUENCIA-DEPENDIENTE (FASE 3)',
    status: 'ANORMAL',
  },
  ivcd: {
    diagnosis: 'TRASTORNO INESPECÍFICO DE LA CONDUCCIÓN INTRAVENTRICULAR',
    status: 'ANORMAL',
  },
  wpw: {
    diagnosis: 'PREEXCITACIÓN VENTRICULAR (PATRÓN WOLFF-PARKINSON-WHITE)',
    status: 'ANORMAL',
  },
  wpw_intermittent: {
    diagnosis: 'PREEXCITACIÓN VENTRICULAR INTERMITENTE (PATRÓN WPW)',
    status: 'ANORMAL',
  },
  mahaim_preexcitation: {
    diagnosis: 'PREEXCITACIÓN VENTRICULAR POR VÍA ATRIOFASCICULAR (MAHAIM)',
    status: 'ANORMAL',
  },
  interatrial_block_partial: {
    diagnosis: 'BLOQUEO INTERAURICULAR PARCIAL (ONDA P ≥ 120 ms)',
    status: 'LIMÍTROFE',
  },
  phase3_aberrancy: {
    diagnosis: 'CONDUCCIÓN INTRAVENTRICULAR ABERRANTE (FASE 3)',
    status: 'ANORMAL',
  },
  phase4_aberrancy: {
    diagnosis: 'CONDUCCIÓN INTRAVENTRICULAR ABERRANTE (FASE 4)',
    status: 'ANORMAL',
  },

  // F. Síndromes Coronarios e Isquemia (sin términos artificiales de concavidad/convexidad)
  subendocardial_ischemia: {
    diagnosis: 'ISQUEMIA SUBENDOCÁRDICA DIFUSA (INFRADESNIVEL DEL ST)',
    status: 'CRÍTICO',
    repolarizationNote: 'Descenso del segmento ST e inversión de onda T en derivaciones precordiales y laterales',
    alertFooter: '*** ISQUEMIA MIOCÁRDICA AGUDA — CORRELACIONAR CON CLÍNICA Y BIOMARCADORES ***',
  },
  ischemia_circumferential_nstemi: {
    diagnosis: 'ISQUEMIA SUBENDOCÁRDICA DIFUSA + ELEVACIÓN ST EN aVR (SCASEST ALTO RIESGO)',
    status: 'CRÍTICO',
    repolarizationNote: 'Infradesnivel ST difuso (≥ 6 derivaciones) con supradesnivel recíproco en aVR',
    alertFooter: '*** SOSPECHA DE ENFERMEDAD DE TRONCO COMÚN / MULTIVASO ***',
  },
  lmca_avr_pattern: {
    diagnosis: 'SUPRADESNIVEL ST EN aVR + DESCENSO ST DIFUSO (PATRÓN TRONCO COMÚN)',
    status: 'CRÍTICO',
    alertFooter: '*** SOSPECHA DE LESIÓN DE TRONCO CORONARIO IZQUIERDO / MULTIVASO ***',
  },
  stemi_anteroseptal: {
    diagnosis: 'IAMCEST ANTEROSEPTAL (SUPRADESNIVEL DEL ST V1–V3)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación aguda del segmento ST en V1–V3',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_septal: {
    diagnosis: 'IAMCEST SEPTAL (SUPRADESNIVEL DEL ST V1–V2)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación aguda del segmento ST en V1–V2',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_anterior: {
    diagnosis: 'IAMCEST ANTERIOR (SUPRADESNIVEL DEL ST V1–V4)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación aguda del segmento ST en V1–V4 con descenso recíproco inferior',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_anterior_concave: {
    diagnosis: 'IAMCEST ANTERIOR (SUPRADESNIVEL DEL ST V2–V4)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación aguda del segmento ST en V2–V4 con descenso recíproco en cara inferior',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_anterior_straight: {
    diagnosis: 'IAMCEST ANTERIOR (SUPRADESNIVEL DEL ST V2–V4)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación aguda del segmento ST en V2–V4 con descenso recíproco inferior',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_high_j_straight: {
    diagnosis: 'IAMCEST ANTERIOR (SUPRADESNIVEL DEL ST V1–V4)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación marcada del punto J y segmento ST en V1–V4 con cambios recíprocos inferiores',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_high_j_plateau: {
    diagnosis: 'IAMCEST ANTERIOR (SUPRADESNIVEL DEL ST V1–V4)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación marcada del segmento ST en V1–V4 con depresión recíproca inferior',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_high_j_concave: {
    diagnosis: 'IAMCEST ANTEROSEPTAL (SUPRADESNIVEL DEL ST V1–V3)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación del punto J y segmento ST en V1–V3 con ondas T prominentes',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_high_j_convex: {
    diagnosis: 'IAMCEST ANTERIOR (SUPRADESNIVEL DEL ST V1–V4)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación marcada del segmento ST en V1–V4 con descenso recíproco inferior',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_anterior_minimal: {
    diagnosis: 'LESIÓN SUBEPICÁRDICA ANTERIOR (ELEVACIÓN LEVE DEL ST V2–V4)',
    status: 'CRÍTICO',
    repolarizationNote: 'Supradesnivel leve del segmento ST en V2–V4 (~1 mm); valorar ECG seriados',
    alertFooter: '*** SOSPECHA DE SCACEST ANTERIOR TEMPRANO — REPETIR ECG SERIADOS ***',
  },
  stemi_extensive_anterior: {
    diagnosis: 'IAMCEST ANTERIOR EXTENSO (V1–V6, I, aVL)',
    status: 'CRÍTICO',
    repolarizationNote: 'Supradesnivel del ST en V1–V6, I y aVL con depresión recíproca en II, III y aVF',
    alertFooter: '*** INFARTO AGUDO ANTERIOR EXTENSO — REPERFUSIÓN URGENTE ***',
  },
  stemi_tombstone: {
    diagnosis: 'IAMCEST ANTERIOR EXTENSO (SUPRADESNIVEL ST SEVERO V1–V4)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación marcada del segmento ST en V1–V4 con descenso recíproco inferior',
    alertFooter: '*** INFARTO AGUDO DE ALTO RIESGO — REPERFUSIÓN INMEDIATA ***',
  },
  stemi_anterolateral: {
    diagnosis: 'IAMCEST ANTEROLATERAL (V1–V6, I, aVL)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación aguda del segmento ST en V1–V6, I y aVL con espejo en cara inferior',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO CON ELEVACIÓN DEL ST ***',
  },
  stemi_high_lateral: {
    diagnosis: 'IAMCEST LATERAL ALTO (SUPRADESNIVEL ST I, aVL)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación del segmento ST en I y aVL con depresión recíproca en III y aVF',
    alertFooter: '*** INFARTO AGUDO LATERAL ALTO ***',
  },
  stemi_inferior: {
    diagnosis: 'IAMCEST INFERIOR (SUPRADESNIVEL DEL ST II, III, aVF)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación aguda del segmento ST en II, III y aVF con descenso recíproco en I y aVL',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO INFERIOR ***',
  },
  stemi_inferior_concave: {
    diagnosis: 'IAMCEST INFERIOR (SUPRADESNIVEL DEL ST II, III, aVF)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación aguda del segmento ST en II, III y aVF con descenso recíproco en I y aVL',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO INFERIOR ***',
  },
  stemi_inferior_straight: {
    diagnosis: 'IAMCEST INFERIOR (SUPRADESNIVEL DEL ST II, III, aVF)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación del segmento ST en II, III y aVF con descenso recíproco en aVL',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO INFERIOR ***',
  },
  stemi_inferior_high_j_plateau: {
    diagnosis: 'IAMCEST INFERIOR (SUPRADESNIVEL DEL ST II, III, aVF)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación marcada del segmento ST en II, III y aVF con descenso recíproco en I y aVL',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO INFERIOR ***',
  },
  stemi_inferior_high_j_convex: {
    diagnosis: 'IAMCEST INFERIOR (SUPRADESNIVEL DEL ST II, III, aVF)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación marcada del segmento ST en II, III y aVF con descenso recíproco en I y aVL',
    alertFooter: '*** INFARTO AGUDO DE MIOCARDIO INFERIOR ***',
  },
  stemi_inferior_minimal: {
    diagnosis: 'LESIÓN SUBEPICÁRDICA INFERIOR (ELEVACIÓN LEVE DEL ST II, III, aVF)',
    status: 'CRÍTICO',
    repolarizationNote: 'Supradesnivel leve del ST en cara inferior con depresión recíproca incipiente en aVL',
    alertFooter: '*** SOSPECHA DE SCACEST INFERIOR TEMPRANO — REPETIR ECG SERIADOS ***',
  },
  stemi_inferolateral: {
    diagnosis: 'IAMCEST INFEROLATERAL (II, III, aVF, V5–V6)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación del segmento ST en derivaciones inferiores y laterales bajas (V5–V6)',
    alertFooter: '*** INFARTO AGUDO INFEROLATERAL ***',
  },
  stemi_lateral: {
    diagnosis: 'IAMCEST LATERAL (SUPRADESNIVEL ST I, aVL, V5–V6)',
    status: 'CRÍTICO',
    repolarizationNote: 'Elevación del segmento ST en I, aVL, V5 y V6',
    alertFooter: '*** INFARTO AGUDO DE CARA LATERAL ***',
  },
  stemi_circumflex_lateral: {
    diagnosis: 'IAMCEST LATERAL (OCLUSIÓN DE ARTERIA CIRCUNFLEJA)',
    status: 'CRÍTICO',
  },
  stemi_low_lateral: {
    diagnosis: 'IAMCEST LATERAL BAJO (SUPRADESNIVEL ST V5–V6)',
    status: 'CRÍTICO',
  },
  stemi_apical: {
    diagnosis: 'IAMCEST APICAL / ANTERIOR DISTAL (V3–V6)',
    status: 'CRÍTICO',
  },
  stemi_posterior: {
    diagnosis: 'IAMCEST POSTERIOR (DEPRESIÓN ST V1–V3 · ONDA R ALTA)',
    status: 'CRÍTICO',
    repolarizationNote: 'Descenso del ST e incremento de onda R en V1–V3; registrar V7–V9',
    alertFooter: '*** SOSPECHA DE INFARTO POSTERIOR AGUDO — REALIZAR DERIVACIONES V7–V9 ***',
  },
  stemi_inferoposterior: {
    diagnosis: 'IAMCEST INFEROPOSTERIOR (II, III, aVF + ESPEJO V1–V3)',
    status: 'CRÍTICO',
  },
  stemi_posterolateral: {
    diagnosis: 'IAMCEST POSTEROLATERAL (I, aVL, V5–V6 + ESPEJO V1–V3)',
    status: 'CRÍTICO',
  },
  stemi_biventricular: {
    diagnosis: 'IAMCEST INFERIOR CON EXTENSIÓN AL VENTRÍCULO DERECHO',
    status: 'CRÍTICO',
    alertFooter: '*** INFARTO INFERIOR + VENTRÍCULO DERECHO — REALIZAR V3R/V4R ***',
  },
  atrial_infarction: {
    diagnosis: 'INFARTO AURICULAR AGUDO (DESPLAZAMIENTO DEL SEGMENTO PR)',
    status: 'CRÍTICO',
  },
  atrial_infarction_isolated: {
    diagnosis: 'LESIÓN AURICULAR AGUDA (ALTERACIÓN DEL SEGMENTO PTa)',
    status: 'CRÍTICO',
  },
  aslanger_pattern: {
    diagnosis: 'PATRÓN DE ASLANGER (IAM INFERIOR + ENFERMEDAD MULTIVASO)',
    status: 'CRÍTICO',
  },
  rv_infarction: {
    diagnosis: 'IAMCEST INFERIOR CON COMPROMISO DE VENTRÍCULO DERECHO',
    status: 'CRÍTICO',
    alertFooter: '*** SOLICITAR DERIVACIONES DERECHAS (V3R–V4R) ***',
  },
  sgarbossa_lbbb: {
    diagnosis: 'BLOQUEO DE RAMA IZQUIERDA CON ELEVACIÓN ST CONCORDANTE (SGARBOSSA +)',
    status: 'CRÍTICO',
    alertFooter: '*** CRITERIOS DE SGARBOSSA POSITIVOS — EQUIVALENTE DE IAMCEST ***',
  },
  nstemi: {
    diagnosis: 'ISQUEMIA / LESIÓN SUBENDOCÁRDICA (SCASEST)',
    status: 'CRÍTICO',
  },
  nstemi_flat_t: {
    diagnosis: 'SCASEST SUTIL · RECTIFICACIÓN PLANA DEL ST Y ONDA T APLANADA LATERAL',
    status: 'CRÍTICO',
    repolarizationNote: 'Segmento ST recto con leve infradesnivel y onda T aplanada en derivaciones laterales (V4–V6, I, aVL)',
    alertFooter: '*** SOSPECHA DE SCASEST SUTIL — CORRELACIONAR CON CLÍNICA Y TROPONINA SERIADA ***',
  },
  nstemi_t_pseudonormalization: {
    diagnosis: 'SCASEST DINÁMICO · PSEUDONORMALIZACIÓN AGUDA DE ONDA T ANTERIOR',
    status: 'CRÍTICO',
    repolarizationNote: 'Ondas T derechas simétricas en V2–V4 por pseudonormalización aguda en paciente con isquemia dinámica',
    alertFooter: '*** PSEUDONORMALIZACIÓN DE ONDA T — COMPARAR CON ECG BASAL Y TROPONINA URGENTE ***',
  },
  nonspecific_st_t: {
    diagnosis: 'ALTERACIONES INESPECÍFICAS DEL SEGMENTO ST Y ONDA T',
    status: 'LIMÍTROFE',
  },
  subacute_stemi_qs: {
    diagnosis: 'INFARTO DE MIOCARDIO EN FASE SUBAGUDA (ONDAS Q + INVERSIÓN T)',
    status: 'ANORMAL',
  },
  old_q_infarct: {
    diagnosis: 'INFARTO ANTIGUO DE CARA ANTERIOR (ONDAS QS V1–V4)',
    status: 'ANORMAL',
  },
  old_q_inferior: {
    diagnosis: 'INFARTO ANTIGUO DE CARA INFERIOR (ONDAS Q II, III, aVF)',
    status: 'ANORMAL',
  },
  old_q_lateral: {
    diagnosis: 'INFARTO ANTIGUO DE CARA LATERAL (ONDAS Q I, aVL, V5–V6)',
    status: 'ANORMAL',
  },
  ventricular_aneurysm: {
    diagnosis: 'INFARTO ANTERIOR PREVIO CON ELEVACIÓN ST PERSISTENTE (ANEURISMA VI)',
    status: 'ANORMAL',
  },
  ventricular_aneurysm_inferior: {
    diagnosis: 'INFARTO INFERIOR PREVIO CON ELEVACIÓN ST PERSISTENTE',
    status: 'ANORMAL',
  },
  wellens_type_a: {
    diagnosis: 'PATRÓN DE WELLENS TIPO A (ONDAS T BIFÁSICAS V2–V3)',
    status: 'CRÍTICO',
    alertFooter: '*** SOSPECHA DE ESTENOSIS CRÍTICA DE DESCENDENTE ANTERIOR PROXIMAL ***',
  },
  wellens_type_b: {
    diagnosis: 'PATRÓN DE WELLENS TIPO B (INVERSIÓN PROFUNDA SIMÉTRICA T V2–V4)',
    status: 'CRÍTICO',
    alertFooter: '*** SOSPECHA DE ESTENOSIS CRÍTICA DE DESCENDENTE ANTERIOR PROXIMAL ***',
  },
  de_winter: {
    diagnosis: 'PATRÓN DE DE WINTER (OCLUSIÓN AGUDA DE DA PROXIMAL)',
    status: 'CRÍTICO',
    alertFooter: '*** EQUIVALENTE DE IAMCEST ANTERIOR — REPERFUSIÓN URGENTE ***',
  },
  hyperacute_t: {
    diagnosis: 'ONDAS T HIPERAGUDAS ANTERIORES (FASE HIPERAGUDA DE ISQUEMIA)',
    status: 'CRÍTICO',
  },
  prinzmetal_vasospasm: {
    diagnosis: 'ELEVACIÓN TRANSITORIA DEL SEGMENTO ST (VASOESPASMO CORONARIO)',
    status: 'CRÍTICO',
  },
  reperfusion_t_inversion: {
    diagnosis: 'ISQUEMIA SUBEPICÁRDICA / INVERSIÓN SIMÉTRICA DE ONDA T',
    status: 'ANORMAL',
  },

  // G. Síndromes y Patrones Especiales
  pericarditis: {
    diagnosis: 'PERICARDITIS AGUDA (ELEVACIÓN DIFUSA DEL ST Y DESCENSO DEL PR)',
    status: 'ANORMAL',
    repolarizationNote: 'Supradesnivel difuso del ST sin cambios recíprocos regionales y depresión del PR',
  },
  pericarditis_stage2: {
    diagnosis: 'PERICARDITIS AGUDA EN EVOLUCIÓN (APLANAMIENTO DIFUSO DE ONDA T)',
    status: 'ANORMAL',
  },
  pericarditis_stage3: {
    diagnosis: 'PERICARDITIS SUBAGUDA (INVERSIÓN DIFUSA DE ONDA T)',
    status: 'ANORMAL',
  },
  pericarditis_stage4: {
    diagnosis: 'TRAZADO NORMALIZADO (RESOLUCIÓN DE PERICARDITIS)',
    status: 'NORMAL',
  },
  myopericarditis: {
    diagnosis: 'MIOPERICARDITIS AGUDA (ELEVACIÓN DIFUSA DEL ST)',
    status: 'ANORMAL',
  },
  dressler_syndrome: {
    diagnosis: 'PERICARDITIS POSTINFARTO (SÍNDROME DE DRESSLER)',
    status: 'ANORMAL',
    repolarizationNote: 'Elevación difusa del segmento ST sin cambios recíprocos regionales',
  },
  spiked_helmet_sign: {
    diagnosis: 'ELEVACIÓN BASAL PRE-QRS NO ISQUÉMICAS (SIGNO DEL CASCO PRUSIANO)',
    status: 'ANORMAL',
  },
  brugada_type1: {
    diagnosis: 'PATRÓN ELECTROGRÁFICO DE BRUGADA TIPO 1 (V1–V2)',
    status: 'CRÍTICO',
    alertFooter: '*** PATRÓN DE BRUGADA TIPO 1 — RIESGO ARRÍTMICO — VALORAR CARDIOLOGÍA ***',
  },
  brugada_type2: {
    diagnosis: 'PATRÓN DE BRUGADA TIPO 2 (ELEVACIÓN DEL ST EN V1–V2)',
    status: 'ANORMAL',
  },
  brugada_phenocopy: {
    diagnosis: 'PATRÓN TIPO BRUGADA V1–V2 (FENOCOPIA REVERSIBLE)',
    status: 'ANORMAL',
  },
  long_qt: {
    diagnosis: 'SÍNDROME DE INTERVALO QT PROLONGADO',
    status: 'ANORMAL',
    alertFooter: '*** QTc PROLONGADO — RIESGO DE TORSADES DE POINTES ***',
  },
  short_qt: {
    diagnosis: 'SÍNDROME DE INTERVALO QT CORTO',
    status: 'ANORMAL',
  },
  early_repolarization: {
    diagnosis: 'PATRÓN DE REPOLARIZACIÓN PRECOZ',
    status: 'LIMÍTROFE',
  },
  haissaguerre_syndrome: {
    diagnosis: 'REPOLARIZACIÓN PRECOZ INFEROLATERAL CON MUESCA J PROMINENTE',
    status: 'ANORMAL',
  },
  takotsubo: {
    diagnosis: 'INVERSIÓN DIFUSA PROFUNDA DE ONDA T Y QTc LARGO (PATRÓN TAKOTSUBO)',
    status: 'CRÍTICO',
  },
  s1q3t3: {
    diagnosis: 'SOBRECARGA AGUDA DE VENTRÍCULO DERECHO (PATRÓN S1Q3T3)',
    status: 'ANORMAL',
  },
  isolated_q3: {
    diagnosis: 'ONDA Q AISLADA EN DERIVACIÓN III (VARIANTE POSICIONAL)',
    status: 'NORMAL',
  },
  poor_r_progression: {
    diagnosis: 'POBRE PROGRESIÓN DE ONDA R EN PRECORDIALES (V1–V4)',
    status: 'LIMÍTROFE',
  },
  isolated_t_inversion_diii_avl: {
    diagnosis: 'INVERSIÓN AISLADA DE ONDA T EN DERIVACIÓN ÚNICA (III / aVL)',
    status: 'NORMAL',
  },
  bifid_notched_t_wave: {
    diagnosis: 'ONDA T BÍFIDA / MELLADA EN PRECORDIALES (FUSIÓN PARCIAL T–U)',
    status: 'LIMÍTROFE',
  },
  early_precordial_transition: {
    diagnosis: 'TRANSICIÓN PRECORDIAL PRECOZ (ROTACIÓN ANTIHORARIA FISIOLÓGICA)',
    status: 'NORMAL',
  },
  electrical_alternans: {
    diagnosis: 'ALTERNANCIA ELÉCTRICA DEL QRS (SOSPECHA DE DERRAME PERICÁRDICO)',
    status: 'CRÍTICO',
  },
  low_voltage_qrs: {
    diagnosis: 'BAJO VOLTAJE GENERALIZADO DEL COMPLEJO QRS',
    status: 'ANORMAL',
  },
  low_voltage_limb: {
    diagnosis: 'BAJO VOLTAJE DEL QRS EN DERIVACIONES DE MIEMBROS',
    status: 'ANORMAL',
  },
  amyloidosis_low_voltage: {
    diagnosis: 'BAJO VOLTAJE DIFUSO CON PATRÓN DE PSEUDOINFARTO ANTERIOR',
    status: 'ANORMAL',
  },
  copd_emphysema: {
    diagnosis: 'PATRÓN DE EPOC (P PULMONAR, EJE VERTICAL Y BAJO VOLTAJE)',
    status: 'ANORMAL',
  },
  juvenile_t_wave: {
    diagnosis: 'INVERSIÓN PERSISTENTE DE ONDA T EN V1–V3 (PATRÓN JUVENIL)',
    status: 'LIMÍTROFE',
  },
  epsilon_waves: {
    diagnosis: 'ONDAS ÉPSILON E INVERSIÓN T V1–V3 (SOSPECHA DE DAVD)',
    status: 'ANORMAL',
  },
  dextrocardia: {
    diagnosis: 'DEXTROCARDIA (INVERSIÓN P/QRS EN I Y PROGRESIÓN R REVERSA)',
    status: 'ANORMAL',
  },
  lvh_strain: {
    diagnosis: 'HIPERTROFIA VENTRICULAR IZQUIERDA CON SOBRECARGA SISTÓLICA',
    status: 'ANORMAL',
  },
  lvh_voltage_only: {
    diagnosis: 'CRITERIOS DE VOLTAJE DE HIPERTROFIA VENTRICULAR IZQUIERDA (SIN SOBRECARGA)',
    status: 'LIMÍTROFE',
    repolarizationNote: 'Criterios de voltaje Sokolow/Cornell positivos con segmento ST isoeléctrico y ondas T positivas',
  },
  hcm_septal: {
    diagnosis: 'HIPERTROFIA VENTRICULAR IZQUIERDA CON ONDAS Q SEPTALES PROFUNDAS',
    status: 'ANORMAL',
  },
  hcm_apical: {
    diagnosis: 'VOLTAJE QRS MUY ELEVADO EN V3–V5 E INVERSIÓN GIGANTE DE ONDA T (MCH APICAL)',
    status: 'ANORMAL',
  },
  lvh_extreme_voltage: {
    diagnosis: 'HIPERTROFIA VENTRICULAR IZQUIERDA DE VOLTAJE EXTREMO CON SOBRECARGA SEVERA',
    status: 'ANORMAL',
  },
  pompe_disease: {
    diagnosis: 'VOLTAJES QRS GIGANTES GENERALIZADOS + INTERVALO PR CORTO (SOSPECHA DE POMPE)',
    status: 'ANORMAL',
  },
  athlete_high_voltage: {
    diagnosis: 'BRADICARDIA SINUSAL · CRITERIOS AISLADOS DE ALTO VOLTAJE Y REPOLARIZACIÓN PRECOZ',
    status: 'LIMÍTROFE',
  },
  rvh: {
    diagnosis: 'HIPERTROFIA VENTRICULAR DERECHA CON DESVIACIÓN DEL EJE A LA DERECHA',
    status: 'ANORMAL',
  },
  rvh_extreme: {
    diagnosis: 'HIPERTROFIA VENTRICULAR DERECHA SEVERA + CRECIMIENTO AURICULAR DERECHO',
    status: 'CRÍTICO',
  },
  lae: {
    diagnosis: 'CRECIMIENTO AURICULAR IZQUIERDO',
    status: 'LIMÍTROFE',
  },
  rae: {
    diagnosis: 'CRECIMIENTO AURICULAR DERECHO',
    status: 'LIMÍTROFE',
  },
  biauricular_enlargement: {
    diagnosis: 'CRECIMIENTO BIAURICULAR (SOBRECARGA AURICULAR COMBINADA)',
    status: 'ANORMAL',
  },
  s1s2s3_pattern: {
    diagnosis: 'PATRÓN S1S2S3 (EJE ELÉCTRICO INDETERMINADO)',
    status: 'LIMÍTROFE',
  },
  clockwise_rotation_isolated: {
    diagnosis: 'ROTACIÓN HORARIA PRECORDIAL AISLADA (TRANSICIÓN TARDÍA EN V5–V6)',
    status: 'NORMAL',
  },
  lgl_syndrome: {
    diagnosis: 'INTERVALO PR CORTO SIN ONDA DELTA (PATRÓN LOWN-GANONG-LEVINE)',
    status: 'LIMÍTROFE',
  },
  bayes_syndrome: {
    diagnosis: 'BLOQUEO INTERAURICULAR AVANZADO (SÍNDROME DE BAYÉS)',
    status: 'ANORMAL',
  },
  kounis_syndrome: {
    diagnosis: 'ELEVACIÓN AGUDA DEL ST (SÍNDROME CORONARIO AGUDO / KOUNIS)',
    status: 'CRÍTICO',
  },
  andersen_tawil: {
    diagnosis: 'PROLONGACIÓN DEL QT / ONDA U PROMINENTE + ECTOPIA VENTRICULAR',
    status: 'ANORMAL',
  },
  cerebral_t_waves: {
    diagnosis: 'ONDAS T NEGATIVAS GIGANTES Y QTc PROLONGADO (PATRÓN NEUROCARDÍACO)',
    status: 'CRÍTICO',
  },
  cardiac_memory: {
    diagnosis: 'INVERSIÓN PROFUNDA DE ONDAS T (MEMORIA CARDÍACA)',
    status: 'ANORMAL',
  },
  chagas_cardiomyopathy: {
    diagnosis: 'BLOQUEO BIFASCICULAR (BRDHH + HBAI) CON ECTOPIA VENTRICULAR',
    status: 'ANORMAL',
  },
  ebstein_anomaly: {
    diagnosis: 'CRECIMIENTO AURICULAR DERECHO SEVERO + BRDHH ATÍPICO (EBSTEIN)',
    status: 'ANORMAL',
  },
  katz_wachtel: {
    diagnosis: 'HIPERTROFIA BIVENTRICULAR (COMPLEJOS RS GIGANTES EN V2–V4)',
    status: 'ANORMAL',
  },

  // H. Electrolitos, Metabólicas y Fármacos
  hyperkalemia_mild: {
    diagnosis: 'ONDAS T PICUDAS SIMÉTRICAS (HIPERPOTASEMIA LEVE)',
    status: 'ANORMAL',
  },
  hyperkalemia_moderate: {
    diagnosis: 'HIPERPOTASEMIA MODERADA (ONDA P APLANADA · PR LARGO · T PICUDA)',
    status: 'CRÍTICO',
  },
  hyperkalemia: {
    diagnosis: 'HIPERPOTASEMIA SEVERA (QRS ANCHO · T PICUDA · AUSENCIA DE P)',
    status: 'CRÍTICO',
    alertFooter: '*** HIPERPOTASEMIA SEVERA — RIESGO INMINENTE DE ASISTOLIA / FV ***',
  },
  hyperkalemia_sinoventricular: {
    diagnosis: 'RITMO SINOVENTRICULAR POR HIPERPOTASEMIA GRAVE (SIN P · QRS > 160 ms · T GIGANTE)',
    status: 'CRÍTICO',
    alertFooter: '*** PARÁLISIS AURICULAR SINOVENTRICULAR — GLUCONATO CÁLCICO IV INMEDIATO ***',
  },
  hyperkalemia_pre_sinusoidal: {
    diagnosis: 'HIPERPOTASEMIA PRE-SINUSOIDAL / PATRÓN SINUSOIDE AGUDO (QRS MUY ANCHO + T GIGANTE)',
    status: 'CRÍTICO',
    alertFooter: '*** TRANSICIÓN PRE-SINUSOIDAL CRÍTICA — CALCIO IV URGENTE ***',
  },
  hyperkalemia_sine_wave: {
    diagnosis: 'PATRÓN SINUSOIDAL VENTRICULAR (HIPERPOTASEMIA EXTREMA)',
    status: 'CRÍTICO',
    alertFooter: '*** EMERGENCIA VITAL — CALCIO IV INMEDIATO ***',
  },
  hypokalemia: {
    diagnosis: 'DESCENSO DEL ST, T APLANADA Y ONDA U PROMINENTE (HIPOPOTASEMIA)',
    status: 'ANORMAL',
  },
  hypokalemia_flat_stt: {
    diagnosis: 'LÍNEA PLANA ST-T / APLANAMIENTO DIFUSO DE ONDA T (HIPOPOTASEMIA)',
    status: 'ANORMAL',
    repolarizationNote: 'Segmento ST rectificado y onda T prácticamente plana/borrada con onda U incipiente',
  },
  hypokalemia_flat_st_no_u: {
    diagnosis: 'SEGMENTO ST PLANO HORIZONTAL Y T ATENUADA SIN ONDA U (HIPOPOTASEMIA)',
    status: 'ANORMAL',
    repolarizationNote: 'Rectificación horizontal / leve depresión plana del segmento ST con T atenuada y sin onda U visible',
  },
  hypokalemia_inverted_t: {
    diagnosis: 'INVERSIÓN DE ONDA T + ONDA U PROMINENTE (HIPOPOTASEMIA)',
    status: 'ANORMAL',
    repolarizationNote: 'Depresión del ST, onda T negativa y onda U positiva prominente en precordiales',
  },
  hypokalemia_severe: {
    diagnosis: 'HIPOPOTASEMIA SEVERA (INFRADESNIVEL ST + ONDA U GIGANTE)',
    status: 'CRÍTICO',
  },
  hypercalcemia: {
    diagnosis: 'INTERVALO QT CORTO (HIPERCALCEMIA)',
    status: 'ANORMAL',
  },
  hypercalcemia_severe: {
    diagnosis: 'INTERVALO QT MUY CORTO Y ONDA J (HIPERCALCEMIA SEVERA)',
    status: 'CRÍTICO',
  },
  hypocalcemia: {
    diagnosis: 'PROLONGACIÓN DEL SEGMENTO ST E INTERVALO QTc (HIPOCALCEMIA)',
    status: 'ANORMAL',
  },
  hypocalcemia_severe: {
    diagnosis: 'PROLONGACIÓN SEVERA DEL SEGMENTO ST Y QTc (HIPOCALCEMIA GRAVE)',
    status: 'CRÍTICO',
  },
  hypomagnesemia: {
    diagnosis: 'PROLONGACIÓN DEL QTc Y ONDA U PROMINENTE (HIPOMAGNESEMIA)',
    status: 'ANORMAL',
  },
  hypermagnesemia: {
    diagnosis: 'BRADICARDIA, PR PROLONGADO Y QRS ENSANCHADO (HIPERMAGNESEMIA)',
    status: 'ANORMAL',
  },
  hypothermia: {
    diagnosis: 'BRADICARDIA SINUSAL CON ONDA J DE OSBORN (HIPOTERMIA)',
    status: 'CRÍTICO',
  },
  hypothyroidism: {
    diagnosis: 'BRADICARDIA SINUSAL, BAJO VOLTAJE Y ONDAS T APLANADAS',
    status: 'ANORMAL',
  },
  digitalis_effect: {
    diagnosis: 'DESCENSO EN CUBETA DEL SEGMENTO ST (EFECTO DIGITÁLICO)',
    status: 'LIMÍTROFE',
  },
  digitalis_toxicity: {
    diagnosis: 'TAQUICARDIA AURICULAR CON BLOQUEO AV 2:1 (TOXICIDAD DIGITÁLICA)',
    status: 'CRÍTICO',
  },
  tca_toxicity: {
    diagnosis: 'QRS ANCHO Y ONDA R TERMINAL EN aVR (TOXICIDAD POR ANTIDEPRESIVOS TRICÍCLICOS)',
    status: 'CRÍTICO',
    alertFooter: '*** BLOQUEO DE CANALES DE SODIO — VALORAR BICARBONATO SÓDICO ***',
  },
  sodium_channel_blocker_toxicity: {
    diagnosis: 'BLOQUEO DE CANALES DE SODIO (QRS ANCHO + R TERMINAL EN aVR)',
    status: 'CRÍTICO',
  },
  ccb_bb_toxicity: {
    diagnosis: 'BRADICARDIA SEVERA / BLOQUEO AV (INTOXICACIÓN FARMACOLÓGICA)',
    status: 'CRÍTICO',
  },
  drug_induced_mild_lqt: {
    diagnosis: 'INTERVALO QTc MODERADAMENTE PROLONGADO INDUCIDO POR FÁRMACOS',
    status: 'ANORMAL',
    repolarizationNote: 'Prolongación adquirida del intervalo QTc (470–500 ms) · vigilar riesgo arrítmico',
  },
  metabolic_acidosis: {
    diagnosis: 'TAQUICARDIA SINUSAL CON ONDAS T PICUDAS',
    status: 'ANORMAL',
  },

  // I. Paro y Marcapasos
  pacemaker: {
    diagnosis: 'RITMO DE MARCAPASOS VENTRICULAR (MODO VVI)',
    status: 'ANORMAL',
  },
  pacemaker_aai: {
    diagnosis: 'RITMO DE MARCAPASOS AURICULAR (MODO AAI)',
    status: 'ANORMAL',
  },
  pacemaker_ddd: {
    diagnosis: 'RITMO DE MARCAPASOS BICAMERAL SECUENCIAL (MODO DDD)',
    status: 'ANORMAL',
  },
  pacemaker_crt: {
    diagnosis: 'RITMO DE MARCAPASOS BIVENTRICULAR / RESINCRONIZACIÓN (TRC)',
    status: 'ANORMAL',
  },
  pacemaker_fusion: {
    diagnosis: 'RITMO DE MARCAPASOS CON LATIDOS DE FUSIÓN Y PSEUDOFUSIÓN',
    status: 'ANORMAL',
  },
  pacemaker_failure_capture: {
    diagnosis: 'DISFUNCIÓN DE MARCAPASOS: FALLO DE CAPTURA VENTRICULAR',
    status: 'CRÍTICO',
    alertFooter: '*** FALLO DE CAPTURA DE MARCAPASOS — EVALUACIÓN URGENTE ***',
  },
  pacemaker_failure_sense: {
    diagnosis: 'DISFUNCIÓN DE MARCAPASOS: FALLO DE SENSADO (INFRASENSADO)',
    status: 'CRÍTICO',
  },
  pacemaker_oversensing: {
    diagnosis: 'DISFUNCIÓN DE MARCAPASOS: SOBRESENSADO CON PAUSAS',
    status: 'CRÍTICO',
  },
  pacemaker_pmt: {
    diagnosis: 'TAQUICARDIA MEDIADA POR MARCAPASOS (ASA SIN FIN)',
    status: 'CRÍTICO',
  },
  pacemaker_runaway: {
    diagnosis: 'DISFUNCIÓN CRÍTICA DE MARCAPASOS (DESBOCADO / RUNAWAY)',
    status: 'CRÍTICO',
  },
  asystole: {
    diagnosis: 'ASISTOLIA (AUSENCIA DE ACTIVIDAD ELÉCTRICA VENTRICULAR)',
    status: 'CRÍTICO',
    alertFooter: '*** PARO CARDIORRESPIRATORIO — INICIAR RCP INMEDIATA ***',
  },
  pea: {
    diagnosis: 'ACTIVIDAD ELÉCTRICA SIN PULSO (DISOCIACIÓN ELECTROMECÁNICA)',
    status: 'CRÍTICO',
    alertFooter: '*** CONFIRMAR PULSO — PROTOCOLO DE RCP ***',
  },
  agonal_rhythm: {
    diagnosis: 'RITMO AGÓNICO DE ESCAPE TERMINAL',
    status: 'CRÍTICO',
  },

  // J. Artefactos y Simulaciones Técnicas
  artifact_motion: {
    diagnosis: 'INTERFERENCIA POR TEMBLOR MUSCULAR / ARTEFACTO DE MOVIMIENTO',
    status: 'LIMÍTROFE',
  },
  artifact_ac_60hz: {
    diagnosis: 'INTERFERENCIA ELÉCTRICA DE RED (60 Hz)',
    status: 'LIMÍTROFE',
  },
  artifact_baseline_wander: {
    diagnosis: 'OSCILACIÓN DE LÍNEA BASAL (ARTEFACTO RESPIRATORIO / ELECTRODO)',
    status: 'LIMÍTROFE',
  },
  lead_reversal_la_ra: {
    diagnosis: 'POSIBLE INVERSIÓN DE ELECTRODOS DE MIEMBROS (BRAZO IZQ. ↔ BRAZO DER.)',
    status: 'LIMÍTROFE',
    alertFooter: '*** VERIFICAR COLOCACIÓN DE ELECTRODOS EN MIEMBROS SUPERIORES ***',
  },
  lead_reversal_la_ll: {
    diagnosis: 'POSIBLE INVERSIÓN DE ELECTRODOS (BRAZO IZQ. ↔ PIERNA IZQ.)',
    status: 'LIMÍTROFE',
    alertFooter: '*** VERIFICAR COLOCACIÓN DE ELECTRODOS LA / LL ***',
  },
  lead_reversal_rl_flatline: {
    diagnosis: 'INTERCAMBIO DE ELECTRODO NEUTRO (RA ↔ RL · DERIVACIÓN II ISOELÉCTRICA)',
    status: 'LIMÍTROFE',
    alertFooter: '*** VERIFICAR ELECTRODO DE REFERENCIA EN PIERNA DERECHA ***',
  },
  artifact_loose_lead: {
    diagnosis: 'ARTEFACTO POR MAL CONTACTO DE ELECTRODO',
    status: 'LIMÍTROFE',
  },
  high_v1_v2_misplacement: {
    diagnosis: 'SOSPECHA DE COLOCACIÓN ALTA DE V1–V2 (P NEGATIVA EN V1 · rSr\' · T INVERTIDA V1–V2)',
    status: 'LIMÍTROFE',
    alertFooter: '*** VERIFICAR COLOCACIÓN DE V1–V2 EN 4.º ESPACIO INTERCOSTAL ***',
  },
  precordial_v2_v4_swap: {
    diagnosis: 'POSIBLE INTERCAMBIO DE ELECTRODOS PRECORDIALES (V2 ↔ V4)',
    status: 'LIMÍTROFE',
    repolarizationNote: 'Progresión anómala R(V2) > R(V4) por intercambio técnico de cables precordiales sin alteración frontal',
    alertFooter: '*** VERIFICAR COLOCACIÓN DE ELECTRODOS PRECORDIALES V2 Y V4 ***',
  },
  precordial_v1_v2_swap: {
    diagnosis: 'POSIBLE INTERCAMBIO DE ELECTRODOS PRECORDIALES (V1 ↔ V2)',
    status: 'LIMÍTROFE',
    alertFooter: '*** VERIFICAR COLOCACIÓN DE ELECTRODOS PRECORDIALES V1 Y V2 ***',
  },
  mason_likar_limb_shift: {
    diagnosis: 'TRAZADO CON DERIVACIONES TORÁCICAS TIPO MASON-LIKAR (DESVIACIÓN DERECHA LEVE)',
    status: 'LIMÍTROFE',
  },
  calibration_error_50mms: {
    diagnosis: 'ERROR DE VELOCIDAD DE REGISTRO (50 mm/s · FALSA BRADICARDIA Y QRS ANCHO)',
    status: 'LIMÍTROFE',
    alertFooter: '*** VERIFICAR VELOCIDAD DEL PAPEL (ESTÁNDAR 25 mm/s) ***',
  },
  calibration_error_gain_half: {
    diagnosis: 'ERROR DE CALIBRACIÓN A MITAD DE GANANCIA (5 mm/mV · FALSO BAJO VOLTAJE)',
    status: 'LIMÍTROFE',
    alertFooter: '*** VERIFICAR RECTÁNGULO DE CALIBRACIÓN (ESTÁNDAR 10 mm/mV) ***',
  },
  calibration_error_gain_double: {
    diagnosis: 'ERROR DE CALIBRACIÓN A DOBLE GANANCIA (20 mm/mV · FALSO ALTO VOLTAJE)',
    status: 'LIMÍTROFE',
    alertFooter: '*** VERIFICAR RECTÁNGULO DE CALIBRACIÓN (ESTÁNDAR 10 mm/mV) ***',
  },
};

function formatSignedDeg(deg: number | null): string {
  if (deg === null || !Number.isFinite(deg)) return '---';
  if (deg > 0) return `+${Math.round(deg)}°`;
  return `${Math.round(deg)}°`;
}

function measureStObjectiveSummary(
  params: EcgParameters,
  qrsMeasuredMs: number
): {
  stText: string;
  isPrimaryStAbnormal: boolean;
  maxElevLead: LeadName | null;
  maxElevMv: number;
  maxDepLead: LeadName | null;
  maxDepMv: number;
} {
  const rId = params.rhythmId;
  if (rId === 'asystole' || rId === 'vfib') {
    return {
      stText: 'No evaluable',
      isPrimaryStAbnormal: true,
      maxElevLead: null,
      maxElevMv: 0,
      maxDepLead: null,
      maxDepMv: 0,
    };
  }
  if (rId === 'artifact_motion' || rId === 'artifact_ac_60hz' || rId === 'artifact_loose_lead') {
    return {
      stText: 'No evaluable (artefacto)',
      isPrimaryStAbnormal: false,
      maxElevLead: null,
      maxElevMv: 0,
      maxDepLead: null,
      maxDepMv: 0,
    };
  }
  if (rId === 'aflutter' || rId === 'aflutter_variable' || rId === 'aflutter_atypical') {
    return {
      stText: 'No evaluable (ondas F)',
      isPrimaryStAbnormal: false,
      maxElevLead: null,
      maxElevMv: 0,
      maxDepLead: null,
      maxDepMv: 0,
    };
  }

  const isSecondaryWideOrDissoc =
    rId.startsWith('pacemaker') ||
    rId === 'vt_mono' ||
    rId === 'vt_poly' ||
    rId === 'vt_outflow_tract' ||
    rId === 'vt_fascicular_verapamil' ||
    rId === 'fascicular_vt_anterior' ||
    rId === 'wide_tachy' ||
    rId === 'bidirectional_vt' ||
    rId === 'torsades' ||
    rId === 'idioventricular' ||
    rId === 'ventricular_escape' ||
    rId === 'riva' ||
    rId === 'agonal_rhythm' ||
    rId === 'avrt_antidromic' ||
    rId === 'avb_3' ||
    rId === 'trifascicular_complete' ||
    rId === 'frederick_syndrome' ||
    rId === 'hyperkalemia_sine_wave';

  if (isSecondaryWideOrDissoc && Math.abs(params.stDeviationMv) < 0.15) {
    return {
      stText:
        rId.startsWith('pacemaker') || qrsMeasuredMs >= 120
          ? 'Secundario a QRS ancho'
          : 'No evaluable (disoc. AV)',
      isPrimaryStAbnormal: false,
      maxElevLead: null,
      maxElevMv: 0,
      maxDepLead: null,
      maxDepMv: 0,
    };
  }

  if (
    params.qtIntervalMs <= 325 &&
    !rId.startsWith('stemi_') &&
    params.stDeviationMv < 0.08 &&
    rId !== 'prinzmetal_vasospasm' &&
    rId !== 'kounis_syndrome' &&
    rId !== 'pericarditis'
  ) {
    return {
      stText: 'Isoeléctrico',
      isPrimaryStAbnormal: false,
      maxElevLead: null,
      maxElevMv: 0,
      maxDepLead: null,
      maxDepMv: 0,
    };
  }

  const cleanParams: EcgParameters = {
    ...params,
    noiseLevel: 0,
    baselineWander: 0,
  };
  const fs = 500;
  const windowSec = 4.0;
  const sampleCount = Math.round(windowSec * fs);
  const buffers = generateTwelveLeadChunk(cleanParams, 0, sampleCount, fs);

  let repBeat = buildBeatDescriptor(0, 0, cleanParams);
  let currStart = 0;
  for (let i = 0; i < 12 && currStart < windowSec; i++) {
    const b = buildBeatDescriptor(i, currStart, cleanParams);
    if (!b.isDroppedQrs && !b.isPvc && !b.isPac && b.startTimeSec + b.durationSec < windowSec - 0.1) {
      repBeat = b;
      break;
    }
    currStart += b.durationSec;
  }

  const qrsCenter = getBeatQrsPeakTimeSec(repBeat, cleanParams) ?? repBeat.startTimeSec + 0.18;
  const halfQrs = Math.max(0.025, (params.qrsDurationMs / 1000) * 0.5);
  const tpIdx = Math.max(0, Math.min(sampleCount - 1, Math.round((repBeat.startTimeSec + 0.01) * fs)));
  const jPlus60Idx = Math.max(
    0,
    Math.min(sampleCount - 1, Math.round((qrsCenter + halfQrs + 0.025) * fs))
  );

  let maxElevLead: LeadName | null = null;
  let maxElevMv = -Infinity;
  let maxDepLead: LeadName | null = null;
  let maxDepMv = Infinity;

  for (const lead of ALL_LEADS) {
    if (lead === 'aVR') continue;
    const diff = buffers[lead][jPlus60Idx] - buffers[lead][tpIdx];
    if (diff > maxElevMv) {
      maxElevMv = diff;
      maxElevLead = lead;
    }
    if (diff < maxDepMv) {
      maxDepMv = diff;
      maxDepLead = lead;
    }
  }

  const isPhysiologicalV23 =
    (maxElevLead === 'V2' || maxElevLead === 'V3') &&
    !rId.startsWith('stemi_') &&
    params.stDeviationMv < 0.08;
  const elevCutoff = isPhysiologicalV23 ? 0.15 : rId.startsWith('stemi_') ? 0.10 : 0.115;
  const hasElev = maxElevLead !== null && maxElevMv >= elevCutoff;
  const hasDep = maxDepLead !== null && maxDepMv <= -0.08;

  let stText = 'Isoeléctrico';
  if (hasElev && hasDep) {
    stText = `${maxElevLead} +${maxElevMv.toFixed(2)} / ${maxDepLead} ${maxDepMv.toFixed(2)} mV`;
  } else if (hasElev) {
    stText = `↑ ${maxElevLead} +${maxElevMv.toFixed(2)} mV`;
  } else if (hasDep) {
    stText = `↓ ${maxDepLead} ${maxDepMv.toFixed(2)} mV`;
  }

  return {
    stText,
    isPrimaryStAbnormal: hasElev || hasDep || Math.abs(params.stDeviationMv) >= 0.1,
    maxElevLead,
    maxElevMv: Number.isFinite(maxElevMv) ? maxElevMv : 0,
    maxDepLead,
    maxDepMv: Number.isFinite(maxDepMv) ? maxDepMv : 0,
  };
}

export function sanitizeMachineText(raw: string): string {
  return raw
    .replace(/\s*\([^)]*(?:cóncav|convex|recto|plano|meseta|lomo|silla de montar|estadio\s*i+)[^)]*\)/gi, '')
    .replace(/\b(?:cóncav[oa]|convex[oa]|en meseta|en silla de montar|lomo de delfín)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function getMachineDiagnosisTitle(
  params: EcgParameters,
  sex: 'male' | 'female' = 'male'
): string {
  return buildMachineEcgReport(params, { sex }).primaryDiagnosis;
}

export function buildMachineEcgReport(
  params: EcgParameters,
  options?: {
    sex?: 'male' | 'female';
    speedMmPerSec?: 25 | 50;
    gainMmPerMv?: 5 | 10 | 20;
    viewMode?: 'single' | 'six' | 'twelve' | 'extended';
    activeLead?: LeadName;
    timestamp?: Date;
  }
): MachineEcgReport {
  const sex = options?.sex ?? 'male';
  const speed = options?.speedMmPerSec ?? 25;
  const gain = options?.gainMmPerMv ?? 10;
  const now = options?.timestamp ?? new Date();
  const pad2 = (n: number) => String(n).padStart(2, '0');

  const dateText = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}`;
  const timeText = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

  const contract = analyzeAndLabelGeneratedEcg(params, { sex });
  const m = contract.measurements;
  const rId = params.rhythmId;
  const hr = m.measuredVentricularHr ?? getDisplayedHeartRate(params);
  const stObjective = measureStObjectiveSummary(params, m.qrsMeasuredMs);

  const baseTemplate = MACHINE_RHYTHM_TEMPLATES[rId] ?? {
    diagnosis: sanitizeMachineText(contract.ritmo).toUpperCase(),
    status: 'ANORMAL' as MachineReportStatus,
  };

  let primaryDiagnosis = baseTemplate.diagnosis;
  let status: MachineReportStatus = baseTemplate.status;
  let alertFooter = baseTemplate.alertFooter;
  const statements: string[] = [];

  // Dynamic parameter adjustments (reflect real-time slider edits on the paper printout)
  const extraDiagnoses: string[] = [];
  const sexUpperLimit = sex === 'female' ? 460 : 450;

  if (rId === 'nsr') {
    if (hr !== null && hr > 100) {
      primaryDiagnosis = 'TAQUICARDIA SINUSAL';
      status = 'LIMÍTROFE';
    } else if (hr !== null && hr < 60) {
      primaryDiagnosis = 'BRADICARDIA SINUSAL';
      status = hr < 45 ? 'ANORMAL' : 'LIMÍTROFE';
    }
    if (m.prMeasuredMs !== null && m.prMeasuredMs > 200) {
      extraDiagnoses.push('BLOQUEO AV DE 1.ER GRADO');
      status = status === 'NORMAL' ? 'LIMÍTROFE' : status;
    } else if (m.prMeasuredMs !== null && m.prMeasuredMs < 120) {
      extraDiagnoses.push('INTERVALO PR CORTO');
      status = status === 'NORMAL' ? 'LIMÍTROFE' : status;
    }
    if (m.qrsMeasuredMs >= 120) {
      extraDiagnoses.push('TRASTORNO DE CONDUCCIÓN INTRAVENTRICULAR');
      status = 'ANORMAL';
    }
    if (params.stDeviationMv >= 0.15) {
      extraDiagnoses.push('SUPRADESNIVEL DEL SEGMENTO ST');
      status = 'CRÍTICO';
    } else if (params.stDeviationMv <= -0.1) {
      extraDiagnoses.push('INFRADESNIVEL DEL SEGMENTO ST');
      status = 'ANORMAL';
    }
    if (m.qtcFridericiaMs !== null && m.qtcFridericiaMs > sexUpperLimit) {
      extraDiagnoses.push('INTERVALO QTc PROLONGADO');
      status = status === 'NORMAL' ? 'ANORMAL' : status;
    }
  }

  if (params.ectopicType === 'pvc' && params.ectopicRate > 0) {
    extraDiagnoses.push('EXTRASÍSTOLES VENTRICULARES');
    if (status === 'NORMAL') status = 'ANORMAL';
  } else if (params.ectopicType === 'pac' && params.ectopicRate > 0) {
    extraDiagnoses.push('EXTRASÍSTOLES AURICULARES');
    if (status === 'NORMAL') status = 'LIMÍTROFE';
  }

  if (extraDiagnoses.length > 0) {
    primaryDiagnosis = `${primaryDiagnosis} + ${extraDiagnoses.join(' + ')}`;
  }

  // Build concise, real-ECG-machine style diagnostic statements
  if (rId === 'asystole') {
    statements.push('Ausencia completa de complejos QRS y actividad eléctrica ventricular en todas las derivaciones.');
    statements.push('Sin ondas P ni deflexiones ventriculares medibles.');
  } else if (rId === 'vfib') {
    statements.push('Ondulaciones ventriculares caóticas de amplitud y frecuencia variables.');
    statements.push('Sin ondas P, complejos QRS ni intervalos medibles.');
  } else {
    // 1. Rhythm & Rate line
    const hrDisplay = hr !== null ? `${hr} lpm` : 'no medible';
    const rrSummary =
      rId === 'afib' || rId === 'wpw_afib' || rId === 'ashman_phenomenon'
        ? 'R-R irregularmente irregular'
        : m.rrCv >= 0.05
        ? 'R-R irregular'
        : 'R-R regular';
    if (m.pWavePresent) {
      const pDesc = m.pWavePolaritySummary.includes('Sinusal')
        ? 'Ondas P sinusales'
        : m.pWavePolaritySummary.includes('retrógrada')
        ? 'Ondas P\' retrógradas'
        : m.pWavePolaritySummary.includes('disociadas')
        ? 'Ondas P sinusales disociadas'
        : 'Ondas P presentes';
      statements.push(`${pDesc} · ${rrSummary} · FC ventricular ${hrDisplay}.`);
    } else {
      statements.push(`Sin ondas P sinusales conducidas · ${rrSummary} · FC ventricular ${hrDisplay}.`);
    }

    // 2. Conduction, QRS & Axis line
    const condChunk =
      m.conductionMetricKind === 'PR' && m.prMeasuredMs !== null
        ? rId === 'mat' || rId === 'wandering_pacemaker'
          ? `PR variable (~${m.prMeasuredMs} ms)`
          : `PR ${m.prRangeLabel ? m.prRangeLabel.split(' ')[0] + ' ms (progresivo)' : `${m.prMeasuredMs} ms`}`
        : m.conductionMetricKind === 'RP_PRIME' && m.rpPrimeMs !== null
        ? `RP' ~${m.rpPrimeMs} ms`
        : 'Sin PR anterógrado';
    const axisChunk =
      m.measuredAxisDeg !== null
        ? `Eje QRS ${formatSignedDeg(m.measuredAxisDeg)}`
        : 'Eje QRS no evaluable';
    statements.push(
      `${condChunk} · QRS ${m.qrsMeasuredMs} ms (${m.qrsMeasuredMs >= 120 ? 'ancho' : 'estrecho'}) · ${axisChunk}.`
    );

    // 3. Repolarization / ST-T / QTc line (factual, zero concave/convex labels)
    if (baseTemplate.repolarizationNote) {
      statements.push(
        `${baseTemplate.repolarizationNote}${m.qtcFridericiaMs ? ` · QTcF ${m.qtcFridericiaMs} ms.` : '.'}`
      );
    } else if (stObjective.isPrimaryStAbnormal) {
      statements.push(
        `Desviación ST medida (${stObjective.stText}) · QTcF ${m.qtcFridericiaMs ?? '—'} ms (${m.qtcSexStatus.split(' ')[0]}).`
      );
    } else {
      statements.push(
        `Repolarización sin desviación ST primaria · QT/QTcF ${m.qtMeasuredMs ?? '—'}/${m.qtcFridericiaMs ?? '—'} ms (${m.qtcSexStatus}).`
      );
    }
  }

  // Axis deviation note if applicable & not already obvious (AHA cutoff: < -30° or > +100°)
  if (
    m.measuredAxisDeg !== null &&
    m.measuredAxisDeg < -30 &&
    !primaryDiagnosis.includes('HBAI') &&
    !primaryDiagnosis.includes('BIFASCICULAR') &&
    !primaryDiagnosis.includes('TRIFASCICULAR')
  ) {
    statements.push(`Desviación del eje eléctrico a la izquierda (${formatSignedDeg(m.measuredAxisDeg)}).`);
  } else if (
    m.measuredAxisDeg !== null &&
    m.measuredAxisDeg > 100 &&
    !primaryDiagnosis.includes('DERECHA') &&
    !primaryDiagnosis.includes('HBPI') &&
    !primaryDiagnosis.includes('DEXTROCARDIA')
  ) {
    statements.push(`Desviación del eje eléctrico a la derecha (${formatSignedDeg(m.measuredAxisDeg)}).`);
  }

  if (params.noiseLevel >= 0.08 || params.baselineWander >= 0.1) {
    statements.push('Nota técnica: artefacto basal / interferencia presente en el trazado.');
  }

  const statusBadge =
    status === 'NORMAL'
      ? 'ECG NORMAL'
      : status === 'LIMÍTROFE'
      ? 'ECG LIMÍTROFE'
      : status === 'CRÍTICO'
      ? 'ECG ANORMAL · URGENTE'
      : 'ECG ANORMAL';

  const validationNotice =
    alertFooter ??
    (status === 'NORMAL'
      ? 'Trazado dentro de límites fisiológicos'
      : 'Interpretación electrocardiográfica automática');

  // Automated measurement block strings
  const ventricularHrText =
    rId === 'asystole' ? '0 lpm' : hr !== null ? `${hr} lpm` : '--- lpm';

  const atrialHrText =
    rId === 'avb_2_2to1' || rId === 'pat_with_block' || rId === 'digitalis_toxicity' || rId === 'blocked_atrial_bigeminy'
      ? `${Math.round(params.heartRate)} lpm`
      : rId === 'avb_3' || rId === 'trifascicular_complete'
      ? '75 lpm (disoc.)'
      : null;

  const isRrRangeShown =
    m.measuredRrMinMs !== null &&
    m.measuredRrMaxMs !== null &&
    m.measuredRrMaxMs - m.measuredRrMinMs >= 25 &&
    (m.rrCv >= 0.045 ||
      rId === 'mat' ||
      rId === 'wandering_pacemaker' ||
      rId === 'afib' ||
      rId === 'afib_post_conversion_pause' ||
      rId === 'wpw_afib' ||
      rId === 'ashman_phenomenon');

  const rrText =
    rId === 'asystole' || rId === 'vfib'
      ? '--- ms'
      : isRrRangeShown
      ? `${m.measuredRrMinMs}–${m.measuredRrMaxMs} ms`
      : m.measuredRrMeanMs !== null
      ? `${m.measuredRrMeanMs} ms`
      : '--- ms';

  const prText =
    m.conductionMetricKind === 'PR' && m.prMeasuredMs !== null
      ? rId === 'avb_2_mobitz1'
        ? `${m.prMeasuredMs}→${m.prMeasuredMs + 100} ms`
        : rId === 'mat' || rId === 'wandering_pacemaker'
        ? `${Math.max(105, m.prMeasuredMs - 25)}–${Math.min(215, m.prMeasuredMs + 25)} ms (var.)`
        : `${m.prMeasuredMs} ms`
      : m.conductionMetricKind === 'RP_PRIME' && m.rpPrimeMs !== null
      ? `--- (RP' ${m.rpPrimeMs} ms)`
      : '--- ms';

  const qrsText = m.qrsMeasuredMs > 0 ? `${m.qrsMeasuredMs} ms` : '--- ms';
  const qtQtcfText =
    m.qtMeasuredMs !== null && m.qtcFridericiaMs !== null
      ? `${m.qtMeasuredMs} / ${m.qtcFridericiaMs} ms`
      : '--- / --- ms';
  const qtcbText = m.qtcBazettMs !== null ? `${m.qtcBazettMs} ms` : '--- ms';

  const isRetrogradeAtrial =
    m.conductionMetricKind === 'RP_PRIME' ||
    rId === 'junctional_escape' ||
    rId === 'accelerated_junctional' ||
    rId === 'junctional_tachy' ||
    rId === 'junctional_ectopic_tachy' ||
    rId === 'pjc' ||
    rId === 'pacemaker_pmt';

  const pAxis =
    !m.pWavePresent
      ? '---'
      : rId === 'mat' || rId === 'wandering_pacemaker'
      ? 'Var.'
      : isRetrogradeAtrial
      ? '-90°'
      : rId === 'lead_reversal_la_ra' || rId === 'dextrocardia'
      ? '+120°'
      : rId === 'atach' || rId === 'atach_variable' || rId === 'ectopic_atrial_rhythm'
      ? '-45°'
      : '+55°';
  const qrsAxisStr = formatSignedDeg(m.measuredAxisDeg);
  const tAxisDeg =
    m.measuredAxisDeg === null
      ? null
      : m.tDiscordantToWideQrs
      ? ((m.measuredAxisDeg + 180 + 540) % 360) - 180
      : Math.round(m.measuredAxisDeg * 0.85);
  const axesText = `${pAxis} / ${qrsAxisStr} / ${formatSignedDeg(tAxisDeg)}`;

  const viewSummary =
    options?.viewMode === 'twelve'
      ? '12 Derivaciones (3×4 + II)'
      : options?.viewMode === 'extended'
      ? 'Derechas V3R–V6R + Post. V7–V9 + II'
      : options?.viewMode === 'six'
      ? '6 Frontales + Tira II'
      : `Derivación ${options?.activeLead ?? 'II'}`;

  const isIrregularRhythm =
    rId === 'asystole' ||
    rId === 'vfib' ||
    m.measuredRrMeanMs === null ||
    (m.rrCv >= 0.08 && rId !== 'sinus_arrhythmia') ||
    rId === 'afib' ||
    rId === 'afib_post_conversion_pause' ||
    rId === 'wpw_afib' ||
    rId === 'ashman_phenomenon' ||
    rId === 'mat' ||
    rId === 'aflutter_variable' ||
    rId === 'atach_variable' ||
    rId === 'avb_2_mobitz1' ||
    rId === 'avb_2_mobitz2' ||
    rId === 'sinus_pause' ||
    rId === 'sinoatrial_block' ||
    rId === 'sinoatrial_block_type2' ||
    rId === 'sick_sinus' ||
    rId === 'sick_sinus_tachy_brady' ||
    rId === 'blocked_pac' ||
    rId === 'pac' ||
    rId === 'atrial_quadrigeminy' ||
    rId === 'pjc' ||
    rId === 'pvc' ||
    rId === 'pvc_polymorphic' ||
    rId === 'pvc_r_on_t' ||
    rId === 'interpolated_pvc' ||
    rId === 'ventricular_bigeminy' ||
    rId === 'ventricular_trigeminy' ||
    rId === 'ventricular_quadrigeminy' ||
    rId === 'ventricular_parasystole' ||
    rId === 'ventricular_couplet' ||
    rId === 'nsvt' ||
    rId === 'pacemaker_failure_capture' ||
    rId === 'pacemaker_failure_sense' ||
    rId === 'pacemaker_oversensing';

  const qtQtcfAbnormal =
    rId === 'asystole' ||
    rId === 'vfib' ||
    m.qtMeasuredMs === null ||
    m.qtcFridericiaMs === null ||
    m.qtcFridericiaMs > 460 ||
    (m.qtcFridericiaMs <= 340 && hr !== null && hr >= 50);

  const abnormal = {
    ventricularHr: rId === 'asystole' || rId === 'vfib' || hr === null || hr < 60 || hr > 100,
    atrialHr: atrialHrText !== null,
    rr: isIrregularRhythm,
    pr:
      m.conductionMetricKind !== 'PR' ||
      m.prMeasuredMs === null ||
      m.prMeasuredMs < 120 ||
      m.prMeasuredMs > 200 ||
      rId === 'avb_2_mobitz1' ||
      rId === 'avb_2_mobitz2' ||
      rId === 'avb_2_2to1' ||
      rId === 'avb_2_advanced' ||
      rId === 'blocked_atrial_bigeminy' ||
      rId === 'atach_variable' ||
      rId === 'pat_with_block' ||
      rId === 'digitalis_toxicity',
    qrs: m.qrsMeasuredMs <= 0 || m.qrsMeasuredMs >= 120,
    qtQtcf: qtQtcfAbnormal,
    qtcb:
      rId === 'asystole' ||
      rId === 'vfib' ||
      m.qtcBazettMs === null ||
      (qtQtcfAbnormal && (m.qtcBazettMs > 460 || m.qtcBazettMs <= 340)),
    axes:
      m.measuredAxisDeg === null ||
      m.measuredAxisDeg < -30 ||
      m.measuredAxisDeg > 100 ||
      pAxis === '+120°' ||
      pAxis === '-45°',
    stSummary: stObjective.isPrimaryStAbnormal,
  };

  return {
    dateText,
    timeText,
    acquisitionLine: `${viewSummary} · ${speed} mm/s · ${gain} mm/mV · 0.05–150 Hz · 1000 Hz`,
    status,
    statusBadge,
    primaryDiagnosis,
    statements: statements.slice(0, 4),
    validationNotice,
    measurements: {
      ventricularHrText,
      atrialHrText,
      rrText,
      prText,
      qrsText,
      qtQtcfText,
      qtcbText,
      axesText,
      stSummaryText: stObjective.stText,
      abnormal,
    },
  };
}
