import {
  DifficultyLevel,
  Ecg500CategoryId,
  Ecg500Record,
  EcgParameters,
  LeadName,
  RhythmId,
} from '../../types/ecg';
import { buildEcg500CategoryRecords, Ecg500VariantSpec } from './builder';

interface ExpansionEntry {
  categoryId: Ecg500CategoryId;
  spec: Ecg500VariantSpec;
}

function item(
  categoryId: Ecg500CategoryId,
  diagnosisName: string,
  baseRhythmId: RhythmId,
  subcategory: string,
  level: DifficultyLevel,
  paramOverrides: Partial<EcgParameters>,
  vignette: string,
  affectedLeads?: LeadName[],
  extra?: Partial<
    Omit<
      Ecg500VariantSpec,
      'diagnosisName' | 'baseRhythmId' | 'subcategory' | 'level' | 'paramOverrides' | 'vignette' | 'affectedLeads'
    >
  >
): ExpansionEntry {
  return {
    categoryId,
    spec: {
      diagnosisName,
      baseRhythmId,
      subcategory,
      level,
      paramOverrides,
      vignette,
      affectedLeads,
      ...extra,
    },
  };
}

const EXPANSION_EVERYDAY_ITEMS: ExpansionEntry[] = [
  // ============================================================================
  // 1. SINUSALES (+8 -> 101 totales: ECG-1057 .. ECG-1064)
  // ============================================================================
  item(
    'sinusales',
    'Efecto Terapéutico de Betabloqueador Estable (Bisoprolol · 52 lpm · PR 196 ms)',
    'beta_blocker_therapeutic',
    'Modulación Autonómica y Fármacos Cotidianos',
    'Básico',
    { heartRate: 52, pWaveMv: 0.12, prIntervalMs: 196, qrsDurationMs: 88, qtIntervalMs: 416, axisDegrees: 48, variability: 0.03 },
    'Varón de 63 años asintomático con cardiopatía isquémica crónica bajo bisoprolol 5 mg/día: bradicardia armónica controlada y PR limítrofe.',
    ['II', 'V1', 'V5']
  ),
  item(
    'sinusales',
    'Bradicardia Sinusal Terapéutica por Metoprolol en HTA (49 lpm · PR 202 ms)',
    'beta_blocker_therapeutic',
    'Modulación Autonómica y Fármacos Cotidianos',
    'Básico',
    { heartRate: 49, pWaveMv: 0.12, prIntervalMs: 202, qrsDurationMs: 90, qtIntervalMs: 426, axisDegrees: 36, variability: 0.03 },
    'Mujer de 58 años sin mareos ni síncopes tratada con metoprolol succinato: ritmo sinusal lento 1:1 con tolerancia clínica perfecta.',
    ['II', 'V1', 'V5']
  ),
  item(
    'sinusales',
    'ECG Pediátrico Fisiológico en Escolar de 7 Años (FC 112 lpm + T Juvenil V1–V3)',
    'pediatric_sinus_baseline',
    'Variantes Fisiológicas por Edad y Hábito',
    'Intermedio',
    { heartRate: 112, rrRegularity: 0.08, pWaveMv: 0.14, prIntervalMs: 132, qrsDurationMs: 74, qtIntervalMs: 320, axisDegrees: 92, variability: 0.14 },
    'Niño sano de 7 años en revisión deportiva escolar: arritmia sinusal respiratoria marcada, QRS estrecho, eje en +92° y T invertida juvenil V1–V3.',
    ['V1', 'V2', 'V3', 'II']
  ),
  item(
    'sinusales',
    'ECG Pediátrico Normal en Preescolar de 4 Años (FC 122 lpm · QRS 70 ms)',
    'pediatric_sinus_baseline',
    'Variantes Fisiológicas por Edad y Hábito',
    'Intermedio',
    { heartRate: 122, rrRegularity: 0.09, pWaveMv: 0.15, prIntervalMs: 126, qrsDurationMs: 70, qtIntervalMs: 306, axisDegrees: 98, variability: 0.15 },
    'Niña de 4 años asintomática en control pediátrico rutinario: frecuencia rápida fisiológica para la edad e inversión T derecha benigna.',
    ['V1', 'V2', 'V3', 'II']
  ),
  item(
    'sinusales',
    'ECG Fisiológico en Embarazo Tercer Trimestre (FC 94 lpm + Eje +6° + qIII)',
    'pregnancy_physiological_ecg',
    'Variantes Fisiológicas por Edad y Hábito',
    'Intermedio',
    { heartRate: 94, pWaveMv: 0.13, prIntervalMs: 148, qrsDurationMs: 84, tWaveMv: 0.24, qtIntervalMs: 356, axisDegrees: 6, variability: 0.04 },
    'Gestante de 34 semanas asintomática en estudio preanestésico: elevación diafragmática horizontalizando el eje y pequeña q aislada en DIII.',
    ['III', 'aVF', 'I', 'V5']
  ),
  item(
    'sinusales',
    'Adaptación Gestacional a Término con Taquicardia Sinusal Leve (98 lpm · Eje +2°)',
    'pregnancy_physiological_ecg',
    'Variantes Fisiológicas por Edad y Hábito',
    'Intermedio',
    { heartRate: 98, pWaveMv: 0.13, prIntervalMs: 142, qrsDurationMs: 82, tWaveMv: 0.22, qtIntervalMs: 348, axisDegrees: 2, variability: 0.04 },
    'Gestante de 38 semanas con edema maleolar leve y saturación del 99 %: frecuencia sinusal fisiológica gestacional sin signos de TEP.',
    ['III', 'I', 'aVL', 'V5']
  ),
  item(
    'sinusales',
    'ECG Constitucional en Obesidad (Atenuación Voltaje 0.72× + Eje Horizontal −22°)',
    'obesity_horizontal_axis',
    'Variantes Fisiológicas por Edad y Hábito',
    'Básico',
    { heartRate: 76, amplitudeMv: 0.72, pWaveMv: 0.11, prIntervalMs: 168, qrsDurationMs: 88, tWaveMv: 0.24, qtIntervalMs: 380, axisDegrees: -22, variability: 0.03 },
    'Varón de 48 años con IMC de 39 kg/m² en preoperatorio: eje horizontal por elevación diafragmática y atenuación moderada de amplitud QRS.',
    ['I', 'II', 'aVL', 'III', 'V5']
  ),
  item(
    'sinusales',
    'Variante Constitucional por Obesidad Mórbida (Voltaje 0.64× + Eje −26° · 82 lpm)',
    'obesity_horizontal_axis',
    'Variantes Fisiológicas por Edad y Hábito',
    'Básico',
    { heartRate: 82, amplitudeMv: 0.64, pWaveMv: 0.10, prIntervalMs: 172, qrsDurationMs: 90, tWaveMv: 0.21, qtIntervalMs: 372, axisDegrees: -26, variability: 0.03 },
    'Mujer de 51 años con IMC de 43 kg/m² asintomática: voltaje discretamente atenuado sin cumplir microvoltaje severo ni hemibloqueo anterior.',
    ['I', 'aVL', 'III', 'V5']
  ),

  // ============================================================================
  // 2. SUPRAVENTRICULARES (+5 -> 163 totales: ECG-1065 .. ECG-1069)
  // ============================================================================
  item(
    'supraventriculares',
    'Cuadrigeminismo Auricular Regular (3 Sinusales + 1 EA · 72 lpm)',
    'atrial_quadrigeminy',
    'Extrasistolia Supraventricular',
    'Básico',
    { heartRate: 72, rrRegularity: 0.03, pWaveMv: 0.13, prIntervalMs: 158, qrsDurationMs: 86, tWaveMv: 0.28, qtIntervalMs: 382, ectopicType: 'pac', ectopicRate: 0.25, axisDegrees: 54, variability: 0.03 },
    'Mujer de 42 años con palpitaciones leves tras exceso de café: cada cuarto latido es una extrasístole auricular estrecha con P\' ectópica.',
    ['II', 'V1', 'V5']
  ),
  item(
    'supraventriculares',
    'Cuadrigeminismo Auricular Ambulatorio en Ansiedad (84 lpm · EA 3:1)',
    'atrial_quadrigeminy',
    'Extrasistolia Supraventricular',
    'Básico',
    { heartRate: 84, rrRegularity: 0.03, pWaveMv: 0.13, prIntervalMs: 166, qrsDurationMs: 88, tWaveMv: 0.27, qtIntervalMs: 366, ectopicType: 'pac', ectopicRate: 0.25, axisDegrees: 38, variability: 0.03 },
    'Varón de 37 años en evaluación por estrés laboral: agrupación constante en cuartetos supraventriculares sin cardiopatía estructural.',
    ['II', 'V1', 'I']
  ),
  item(
    'supraventriculares',
    'Fibrilación Auricular Paroxística con Pausa Post-Conversión a Sinusal (2.1 s)',
    'afib_post_conversion_pause',
    'Fibrilación Auricular y Transiciones de Ritmo',
    'Intermedio',
    { heartRate: 74, rrRegularity: 0.28, pWaveMv: 0.12, prIntervalMs: 160, qrsDurationMs: 86, tWaveMv: 0.26, qtIntervalMs: 382, axisDegrees: 48, variability: 0.04 },
    'Mujer de 68 años monitorizada en urgencias por FA paroxística: al cesar las ondas f aparece pausa de recuperación sinusal de 2.1 s seguida de P-QRS normales.',
    ['II', 'V1', 'V5']
  ),
  item(
    'supraventriculares',
    'Reversión Farmacológica de FA con Pausa Sinusal de Recuperación (Amiodarona · 68 lpm)',
    'afib_post_conversion_pause',
    'Fibrilación Auricular y Transiciones de Ritmo',
    'Intermedio',
    { heartRate: 68, rrRegularity: 0.30, pWaveMv: 0.11, prIntervalMs: 176, qrsDurationMs: 88, tWaveMv: 0.25, qtIntervalMs: 398, axisDegrees: 40, variability: 0.04 },
    'Varón de 72 años tras perfusión de amiodarona: termina la arritmia irregular, surge pausa de supresión por sobreestimulación y recupera ritmo sinusal.',
    ['II', 'V1', 'V5']
  ),
  item(
    'supraventriculares',
    'Conversión de FA tras Flecainida con Pausa Transitoria Post-Cardioversión (80 lpm)',
    'afib_post_conversion_pause',
    'Fibrilación Auricular y Transiciones de Ritmo',
    'Avanzado',
    { heartRate: 80, rrRegularity: 0.26, pWaveMv: 0.12, prIntervalMs: 164, qrsDurationMs: 90, tWaveMv: 0.27, qtIntervalMs: 372, axisDegrees: 56, variability: 0.04 },
    'Paciente sin cardiopatía estructural tras cardioversión con flecainida oral ("pill-in-the-pocket"): breve pausa sinusal antes de estabilizarse el ritmo sinusal.',
    ['II', 'V1', 'I']
  ),

  // ============================================================================
  // 3. VENTRICULARES (+5 -> 145 totales: ECG-1070 .. ECG-1074)
  // ============================================================================
  item(
    'ventriculares',
    'Cuadrigeminismo Ventricular Monomórfico Estable (3 Sinusales + 1 EV · 74 lpm)',
    'ventricular_quadrigeminy',
    'Extrasistolia Ventricular Ordenada',
    'Básico',
    { heartRate: 74, rrRegularity: 0.03, pWaveMv: 0.13, prIntervalMs: 156, qrsDurationMs: 90, tWaveMv: 0.28, qtIntervalMs: 382, ectopicType: 'pvc', ectopicRate: 0.25, axisDegrees: 48, variability: 0.03 },
    'Varón de 56 años en revisión ambulatoria: tres complejos sinusales estrechos seguidos cíclicamente de una extrasístole ventricular con pausa compensadora.',
    ['II', 'V1', 'V4', 'V5']
  ),
  item(
    'ventriculares',
    'Cuadrigeminismo Ventricular en Cardiopatía Hipertensiva Leve (68 lpm · EV 3:1)',
    'ventricular_quadrigeminy',
    'Extrasistolia Ventricular Ordenada',
    'Básico',
    { heartRate: 68, rrRegularity: 0.03, pWaveMv: 0.13, prIntervalMs: 164, qrsDurationMs: 92, tWaveMv: 0.26, qtIntervalMs: 394, ectopicType: 'pvc', ectopicRate: 0.25, axisDegrees: 34, variability: 0.03 },
    'Mujer de 62 años hipertensa bien controlada: cadencia repetitiva de tres sinusales y una EV monomórfica sin parejas ni rachas.',
    ['II', 'V1', 'V5']
  ),
  item(
    'ventriculares',
    'Parasistolia Ventricular Clásica (Acoplamiento Variable + Latidos de Fusión · 72 lpm)',
    'ventricular_parasystole',
    'Focos Ventriculares Protegidos y Fusión',
    'Avanzado',
    { heartRate: 72, rrRegularity: 0.04, pWaveMv: 0.13, prIntervalMs: 158, qrsDurationMs: 90, tWaveMv: 0.28, qtIntervalMs: 388, ectopicType: 'pvc', ectopicRate: 0.30, axisDegrees: 46, variability: 0.03 },
    'Tira continua de planta cardiológica: EV de idéntica morfología con acoplamiento variable, intervalos interectópicos con divisor común y complejos híbridos de fusión.',
    ['II', 'V1', 'V5', 'V4']
  ),
  item(
    'ventriculares',
    'Parasistolia Ventricular en Cardiopatía Isquémica Crónica Estable (78 lpm)',
    'ventricular_parasystole',
    'Focos Ventriculares Protegidos y Fusión',
    'Avanzado',
    { heartRate: 78, rrRegularity: 0.04, pWaveMv: 0.12, prIntervalMs: 166, qrsDurationMs: 92, tWaveMv: 0.26, qtIntervalMs: 380, ectopicType: 'pvc', ectopicRate: 0.32, axisDegrees: 28, variability: 0.04 },
    'Varón de 70 años con cicatriz coronaria estable: foco ventricular protegido con cadencia independiente y latidos de fusión ocasionales precedidos de P.',
    ['II', 'V1', 'V4']
  ),
  item(
    'ventriculares',
    'Parasistolia Ventricular Lenta con Frecuentes Latidos de Fusión (64 lpm)',
    'ventricular_parasystole',
    'Focos Ventriculares Protegidos y Fusión',
    'Experto',
    { heartRate: 64, rrRegularity: 0.04, pWaveMv: 0.13, prIntervalMs: 162, qrsDurationMs: 88, tWaveMv: 0.29, qtIntervalMs: 402, ectopicType: 'pvc', ectopicRate: 0.28, axisDegrees: 58, variability: 0.03 },
    'Registro Holter diurno mostrando coexistencia pacífica del nodo SA y marcapasos parasistólico ventricular protegido por bloqueo de entrada.',
    ['II', 'V1', 'V5']
  ),

  // ============================================================================
  // 4. BLOQUEOS Y CONDUCCIÓN (+5 -> 117 totales: ECG-1075 .. ECG-1079)
  // ============================================================================
  item(
    'conduccion',
    'Bloqueo Bifascicular de Alto Riesgo: BRDHH + Hemibloqueo Posterior Izquierdo (72 lpm)',
    'bifascicular_rbbb_lpfb',
    'Bloqueos Bifasciculares y Trifasciculares',
    'Avanzado',
    { heartRate: 72, pWaveMv: 0.13, prIntervalMs: 174, qrsDurationMs: 142, tWaveMv: 0.24, qtIntervalMs: 412, axisDegrees: 114, variability: 0.03 },
    'Varón de 74 años con síncope aislado: rsR\' en V1, S ancha en I/V6 y eje derecho extremo (+114°) con rS en I/aVL y qR inferior (sin HVD).',
    ['V1', 'I', 'aVL', 'II', 'III', 'aVF', 'V6']
  ),
  item(
    'conduccion',
    'Bloqueo Bifascicular BRDHH + HPI con PR Limítrofe (PR 194 ms · 64 lpm)',
    'bifascicular_rbbb_lpfb',
    'Bloqueos Bifasciculares y Trifasciculares',
    'Experto',
    { heartRate: 64, pWaveMv: 0.12, prIntervalMs: 194, qrsDurationMs: 146, tWaveMv: 0.22, qtIntervalMs: 424, axisDegrees: 118, variability: 0.03 },
    'Paciente de 79 años con mareos ortostáticos: conducción dependiente exclusivamente del fascículo anterosuperior izquierdo y alto riesgo de BAV.',
    ['V1', 'I', 'aVL', 'III', 'aVF']
  ),
  item(
    'conduccion',
    'Bloqueo Bifascicular BRDHH + HPI en Cardiopatía Isquémica Multivaso (78 lpm)',
    'bifascicular_rbbb_lpfb',
    'Bloqueos Bifasciculares y Trifasciculares',
    'Avanzado',
    { heartRate: 78, pWaveMv: 0.13, prIntervalMs: 182, qrsDurationMs: 138, tWaveMv: 0.25, qtIntervalMs: 404, axisDegrees: 110, variability: 0.03 },
    'Varón de 68 años revascularizado con disfunción residual: QRS de 138 ms tipo BRDHH combinado con desviación axial derecha +110° por HPI.',
    ['V1', 'I', 'aVF', 'V6']
  ),
  item(
    'conduccion',
    'Bloqueo de Rama Izquierda Frecuencia-Dependiente / Fase 3 (Transición 88 lpm)',
    'rate_dependent_lbbb',
    'Aberrancias y Bloqueos Intermitentes',
    'Avanzado',
    { heartRate: 88, rrRegularity: 0.03, pWaveMv: 0.13, prIntervalMs: 162, qrsDurationMs: 96, tWaveMv: 0.26, qtIntervalMs: 392, axisDegrees: 18, variability: 0.03 },
    'Mujer de 66 años con ansiedad en urgencias: latidos lentos estrechos alternando con racha de BRIHH al acortarse el R-R por encima de su frecuencia crítica.',
    ['V1', 'V5', 'V6', 'I', 'II']
  ),
  item(
    'conduccion',
    'BRIHH Taquicardia-Dependiente Desencadenado por Fiebre (98 lpm · PR 154 ms)',
    'rate_dependent_lbbb',
    'Aberrancias y Bloqueos Intermitentes',
    'Avanzado',
    { heartRate: 98, rrRegularity: 0.03, pWaveMv: 0.14, prIntervalMs: 154, qrsDurationMs: 94, tWaveMv: 0.25, qtIntervalMs: 372, axisDegrees: 12, variability: 0.03 },
    'Varón de 71 años con infección respiratoria febril: aparece patrón de BRIHH con PR sinusal intacto al superar 95 lpm que desaparece al bajar la fiebre.',
    ['V1', 'V5', 'V6', 'II']
  ),

  // ============================================================================
  // 5. ISQUEMIA E INFARTO (+3 -> 213 totales: ECG-1080 .. ECG-1082)
  // ============================================================================
  item(
    'isquemia',
    'IAM Inferior con Extensión a Ventrículo Derecho (Indicación V3R–V4R · 57 lpm)',
    'rv_infarction',
    'Infarto Ventricular Derecho y Derivaciones Especiales',
    'Avanzado',
    { heartRate: 57, pWaveMv: 0.12, prIntervalMs: 186, qrsDurationMs: 91, stDeviationMv: 0.25, tWaveMv: 0.34, qtIntervalMs: 422, axisDegrees: 64, variability: 0.04 },
    'Varón de 64 años con dolor torácico, hipotensión e ingurgitación yugular: IAMCEST inferior con ↑ST en V1 (> V2) que obliga a realizar derivaciones derechas V3R–V4R.',
    ['II', 'III', 'aVF', 'V1'],
    {
      extraFindings: ['Supradesnivel ST en II, III y aVF (III > II) asociado a ↑ST en V1.', 'Criterio obligatorio para registrar V3R–V4R antes de administrar nitratos.'],
    }
  ),
  item(
    'isquemia',
    'IAM Posterior Aislado en Cara Septal Anterior (Indicación V7–V9 · 87 lpm)',
    'stemi_posterior',
    'Infarto Posterior y Derivaciones Especiales',
    'Avanzado',
    { heartRate: 87, pWaveMv: 0.13, prIntervalMs: 159, qrsDurationMs: 89, stDeviationMv: -0.23, tWaveMv: 0.35, qtIntervalMs: 369, axisDegrees: 36, variability: 0.04 },
    'Mujer de 61 años con angina opresiva: depresión horizontal ST en V1–V3 con R alta y T positiva terminal ("espejo posterior"); confirmar ↑ST ≥ 0.5 mm en V7–V9.',
    ['V1', 'V2', 'V3', 'V6'],
    {
      extraFindings: ['Infradesnivel ST horizontal en V1–V3 con R prominente (> 40 ms) y T positiva vertical.', 'Requiere derivaciones posteriores V7–V9 para activar angioplastia primaria.'],
    }
  ),
  item(
    'isquemia',
    'SCASEST Post-Evento Estable Pre-Alta con Cambios Residuales ST-T (67 lpm)',
    'nonspecific_st_t',
    'Seguimiento Post-Síndrome Coronario',
    'Intermedio',
    { heartRate: 67, pWaveMv: 0.13, prIntervalMs: 172, qrsDurationMs: 89, stDeviationMv: -0.04, tWaveMv: 0.08, qtIntervalMs: 403, axisDegrees: 28, variability: 0.04 },
    'Varón de 65 años al día 4 post-SCASEST revascularizado de circunfleja, asintomático al alta: aplanamiento residual leve de T lateral sin progresión aguda.',
    ['V4', 'V5', 'V6', 'I', 'aVL'],
    {
      extraFindings: ['Rectificación discreta ST y T baja estable respecto al trazado previo tras revascularización.', 'Sirve de ECG basal de referencia para comparaciones futuras en consultas.'],
    }
  ),

  // ============================================================================
  // 6. ELECTROLITOS Y FÁRMACOS (+4 -> 112 totales: ECG-1083 .. ECG-1086)
  // ============================================================================
  item(
    'electrolitos',
    'Prolongación Moderada de QTc por Macrólidos (Azitromicina · QTc ~496 ms)',
    'drug_induced_mild_lqt',
    'Efectos Farmacológicos y Canalopatías Adquiridas',
    'Básico',
    { heartRate: 64, pWaveMv: 0.13, prIntervalMs: 164, qrsDurationMs: 88, stDeviationMv: 0.0, tWaveMv: 0.26, qtIntervalMs: 480, axisDegrees: 50, variability: 0.03 },
    'Mujer de 59 años ingresada por neumonía en tratamiento con azitromicina IV: QTc alargado moderadamente en zona de alerta sin arritmias.',
    ['II', 'V5', 'V2', 'V3']
  ),
  item(
    'electrolitos',
    'QTc Limítrofe Alto por Ondansetrón Post-Quirúrgico (74 lpm · QT 462 ms)',
    'drug_induced_mild_lqt',
    'Efectos Farmacológicos y Canalopatías Adquiridas',
    'Básico',
    { heartRate: 74, pWaveMv: 0.13, prIntervalMs: 156, qrsDurationMs: 86, stDeviationMv: 0.0, tWaveMv: 0.25, qtIntervalMs: 462, axisDegrees: 44, variability: 0.03 },
    'Paciente en sala de recuperación tras recibir dosis repetidas de ondansetrón IV: QTc en torno a 510 ms Bazett (~486 ms Fridericia), requiere vigilar K+/Mg2+.',
    ['II', 'V5', 'V3']
  ),
  item(
    'electrolitos',
    'Prolongación Moderada de QTc por Antipsicóticos e ISRS (Haloperidol + Citalopram · 58 lpm)',
    'drug_induced_mild_lqt',
    'Efectos Farmacológicos y Canalopatías Adquiridas',
    'Intermedio',
    { heartRate: 58, pWaveMv: 0.12, prIntervalMs: 172, qrsDurationMs: 88, stDeviationMv: 0.0, tWaveMv: 0.24, qtIntervalMs: 492, axisDegrees: 38, variability: 0.03 },
    'Varón de 67 años con delirium agitado tratado con haloperidol sobre pauta basal de citalopram: QTc prolongado (~484 ms); sustituir neuroléptico antes de alcanzar TdP.',
    ['II', 'V2', 'V5']
  ),
  item(
    'electrolitos',
    'Efecto Farmacológico Estable de Amiodarona (Bradicardia 54 lpm + QTc ~473 ms)',
    'drug_induced_mild_lqt',
    'Efectos Farmacológicos y Canalopatías Adquiridas',
    'Intermedio',
    { heartRate: 54, pWaveMv: 0.12, prIntervalMs: 186, qrsDurationMs: 92, stDeviationMv: 0.0, tWaveMv: 0.24, qtIntervalMs: 498, axisDegrees: 32, variability: 0.03 },
    'Paciente ambulatorio en dosis de mantenimiento de amiodarona 200 mg/día: bradicardia sinusal leve, PR alto y QTc moderadamente prolongado esperado (bajo riesgo TdP aislado).',
    ['II', 'V5', 'V4']
  ),

  // ============================================================================
  // 7. SÍNDROMES Y ARTEFACTOS/CALIBRACIÓN COTIDIANOS (+14 -> 149 totales: ECG-1087 .. ECG-1100)
  // ============================================================================
  item(
    'sindromes',
    'HVI por Criterios de Voltaje Sin Sobrecarga Sistólica (Sokolow 40 mm · Sin Strain · 70 lpm)',
    'lvh_voltage_only',
    'Crecimientos e Hipertrofias',
    'Básico',
    { heartRate: 70, amplitudeMv: 1.15, pWaveMv: 0.13, prIntervalMs: 164, qrsDurationMs: 94, stDeviationMv: 0.0, tWaveMv: 0.30, qtIntervalMs: 392, axisDegrees: 20, variability: 0.03 },
    'Mujer de 54 años con HTA esencial controlada: alto voltaje izquierdo en V1 y V5–V6 manteniendo ST isoeléctrico y ondas T positivas limpias.',
    ['V1', 'V2', 'V5', 'V6', 'aVL']
  ),
  item(
    'sindromes',
    'Hipertrofia VI por Criterio de Cornell Aislado Sin Cambios ST-T (78 lpm)',
    'lvh_voltage_only',
    'Crecimientos e Hipertrofias',
    'Básico',
    { heartRate: 78, amplitudeMv: 1.24, pWaveMv: 0.13, prIntervalMs: 170, qrsDurationMs: 96, stDeviationMv: 0.0, tWaveMv: 0.28, qtIntervalMs: 384, axisDegrees: -12, variability: 0.03 },
    'Varón de 57 años hipertenso sin daño orgánico avanzado: R alta en aVL + S profunda en V3 (Cornell positivo) con repolarización lateral normal.',
    ['aVL', 'V3', 'V5', 'V6']
  ),
  item(
    'sindromes',
    'Crecimiento Biauricular Combinado (P Alta + Ancha en II + Morris en V1 · 84 lpm)',
    'biauricular_enlargement',
    'Crecimientos e Hipertrofias',
    'Intermedio',
    { heartRate: 84, pWaveMv: 0.28, prIntervalMs: 184, qrsDurationMs: 90, stDeviationMv: 0.0, tWaveMv: 0.26, qtIntervalMs: 368, axisDegrees: 65, variability: 0.03 },
    'Mujer de 60 años con enfermedad mitral reumática e hipertensión pulmonar: onda P simultáneamente picuda y ancha en II con V1 marcadamente bifásica (+/-).',
    ['II', 'V1', 'III', 'aVF']
  ),
  item(
    'sindromes',
    'Sobrecarga Biauricular Severa en Estenosis Mitral + Cor Pulmonale (92 lpm)',
    'biauricular_enlargement',
    'Crecimientos e Hipertrofias',
    'Intermedio',
    { heartRate: 92, pWaveMv: 0.31, prIntervalMs: 190, qrsDurationMs: 92, stDeviationMv: 0.0, tWaveMv: 0.24, qtIntervalMs: 358, axisDegrees: 74, variability: 0.03 },
    'Paciente con disnea clase III y doble lesión mitral: criterios simultáneos de dilatación auricular derecha e izquierda antes de caer en FA.',
    ['II', 'V1', 'aVF']
  ),
  item(
    'sindromes',
    'Patrón S1S2S3 en Adulto Joven Sano (Eje Frontal Indeterminado · 78 lpm)',
    's1s2s3_pattern',
    'Variantes de Eje, Transición y Rotación',
    'Intermedio',
    { heartRate: 78, pWaveMv: 0.13, prIntervalMs: 162, qrsDurationMs: 92, stDeviationMv: 0.0, tWaveMv: 0.26, qtIntervalMs: 380, axisDegrees: 45, variability: 0.03 },
    'Varón de 24 años sano asintomático con tórax longilíneo: ondas S evidentes simultáneamente en I, II y III por orientación posterior del ápex ventricular.',
    ['I', 'II', 'III', 'aVF', 'V1']
  ),
  item(
    'sindromes',
    'Patrón S1S2S3 Secundario a Sobrecarga Pulmonar Crónica en EPOC (88 lpm)',
    's1s2s3_pattern',
    'Variantes de Eje, Transición y Rotación',
    'Intermedio',
    { heartRate: 88, pWaveMv: 0.19, prIntervalMs: 158, qrsDurationMs: 94, stDeviationMv: 0.0, tWaveMv: 0.24, qtIntervalMs: 364, axisDegrees: 56, variability: 0.03 },
    'Fumador de 65 años con bronquitis crónica: S profundas en I, II y III acompañadas de ondas P prominentes inferiores y transición tardía.',
    ['I', 'II', 'III', 'V1']
  ),
  item(
    'sindromes',
    'Rotación Horaria Aislada en Precordiales (Transición Tardía V5–V6 · 76 lpm)',
    'clockwise_rotation_isolated',
    'Variantes de Eje, Transición y Rotación',
    'Básico',
    { heartRate: 76, pWaveMv: 0.13, prIntervalMs: 162, qrsDurationMs: 88, stDeviationMv: 0.0, tWaveMv: 0.28, qtIntervalMs: 380, axisDegrees: 72, variability: 0.03 },
    'Mujer de 36 años en estudio preoperatorio: complejos rS hasta V4 con transición R=S armónica desplazada a V5–V6, sin ondas QS ni isquemia.',
    ['V3', 'V4', 'V5', 'V6']
  ),
  item(
    'sindromes',
    'Transición Precordial Tardía en Tórax Longilíneo Sin Necrosis (68 lpm)',
    'clockwise_rotation_isolated',
    'Variantes de Eje, Transición y Rotación',
    'Básico',
    { heartRate: 68, pWaveMv: 0.12, prIntervalMs: 168, qrsDurationMs: 86, stDeviationMv: 0.0, tWaveMv: 0.30, qtIntervalMs: 392, axisDegrees: 78, variability: 0.03 },
    'Varón joven asténico asintomático: crecimiento conservado de pequeña onda r en V1–V4 desplazando la equipotencialidad hacia V5–V6.',
    ['V3', 'V4', 'V5', 'V6']
  ),
  item(
    'sindromes',
    'Artefacto por Oscilación Lenta de Línea Base ("Baseline Wander" · Respiración · 76 lpm)',
    'artifact_baseline_wander',
    'Errores Técnicos y Pseudo-Patrones',
    'Básico',
    { heartRate: 76, baselineWander: 0.38, noiseLevel: 0.06, pWaveMv: 0.13, prIntervalMs: 162, qrsDurationMs: 86, stDeviationMv: 0.0, tWaveMv: 0.28, qtIntervalMs: 380, axisDegrees: 50, variability: 0.03 },
    'Paciente con disnea respiratoria: onda sinusoidal lenta de baja frecuencia que eleva y desciende ciclos completos P-QRS-T simulando falsa lesión ST.',
    ['II', 'V2', 'V5', 'I']
  ),
  item(
    'sindromes',
    'Intercambio Técnico de Electrodos Precordiales V1 ↔ V2 (R V1 > R V2 · 72 lpm)',
    'precordial_v1_v2_swap',
    'Errores Técnicos y Pseudo-Patrones',
    'Intermedio',
    { heartRate: 72, pWaveMv: 0.13, prIntervalMs: 160, qrsDurationMs: 86, stDeviationMv: 0.0, tWaveMv: 0.28, qtIntervalMs: 380, axisDegrees: 52, variability: 0.03 },
    'Cruce accidental de peras torácicas V1 y V2 a ambos lados del esternón: onda R mayor en V1 que en V2 con progresión normal posterior V3–V6.',
    ['V1', 'V2', 'V3']
  ),
  item(
    'sindromes',
    'Colocación Torácica de Electrodos de Miembros Tipo Mason-Likar (Eje +78° · 78 lpm)',
    'mason_likar_limb_shift',
    'Errores Técnicos y Pseudo-Patrones',
    'Avanzado',
    { heartRate: 78, pWaveMv: 0.12, prIntervalMs: 160, qrsDurationMs: 86, stDeviationMv: 0.0, tWaveMv: 0.28, qtIntervalMs: 376, axisDegrees: 78, variability: 0.03 },
    'Trazado de ambulancia con electrodos en hombros y crestas ilíacas: verticalización del eje eléctrico (~+30° hacia la derecha) y atenuación de I/aVL.',
    ['I', 'aVL', 'II', 'III', 'aVF']
  ),
  item(
    'sindromes',
    'Error de Calibración a Velocidad 50 mm/s (Falsa Bradicardia 38 lpm + Intervalos 2×)',
    'calibration_error_50mms',
    'Errores Técnicos y Pseudo-Patrones',
    'Básico',
    { heartRate: 38, pWaveMv: 0.13, prIntervalMs: 310, qrsDurationMs: 176, stDeviationMv: 0.0, tWaveMv: 0.28, qtIntervalMs: 620, axisDegrees: 50, variability: 0.03 },
    'Ritmo sinusal normal de 76 lpm impreso por error al doble de velocidad (50 mm/s): todas las ondas e intervalos aparecen horizontalmente estirados al 200 %.',
    ['II', 'V2', 'V5', 'I']
  ),
  item(
    'sindromes',
    'Error de Ganancia a Mitad de Voltaje 5 mm/mV (Falso Microvoltaje Generalizado · 72 lpm)',
    'calibration_error_gain_half',
    'Errores Técnicos y Pseudo-Patrones',
    'Básico',
    { heartRate: 72, amplitudeMv: 0.50, pWaveMv: 0.07, prIntervalMs: 160, qrsDurationMs: 86, stDeviationMv: 0.0, tWaveMv: 0.14, qtIntervalMs: 380, axisDegrees: 50, variability: 0.03 },
    'Adulto sano registrado con sensibilidad de 5 mm/mV: reducción uniforme al 50 % de P, QRS y T imitando derrame pericárdico o amiloidosis.',
    ['I', 'II', 'V2', 'V5']
  ),
  item(
    'sindromes',
    'Error de Ganancia a Doble Voltaje 20 mm/mV (Falsa HVI + Falsas P/T Altas · 72 lpm)',
    'calibration_error_gain_double',
    'Errores Técnicos y Pseudo-Patrones',
    'Básico',
    { heartRate: 72, amplitudeMv: 2.0, pWaveMv: 0.26, prIntervalMs: 160, qrsDurationMs: 88, stDeviationMv: 0.0, tWaveMv: 0.56, qtIntervalMs: 380, axisDegrees: 50, variability: 0.03 },
    'Registro configurado por error a 20 mm/mV: P, QRS y T se duplican al 200 % simulando hipertrofia ventricular, P pulmonale y T picudas simultáneas.',
    ['II', 'V1', 'V3', 'V5']
  ),
];

export const CAT_EXPANSION_EVERYDAY_RECORDS: Ecg500Record[] =
  EXPANSION_EVERYDAY_ITEMS.map(
    (entry, idx) =>
      buildEcg500CategoryRecords(entry.categoryId, 1057 + idx, [entry.spec])[0]
  );
