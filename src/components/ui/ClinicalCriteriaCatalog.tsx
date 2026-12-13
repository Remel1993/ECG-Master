import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Compass,
  ListChecks,
  RotateCcw,
  Ruler,
  Search,
  Square,
  X,
} from 'lucide-react';
import { AnnotatedEcgDiagram, CriteriaDiagramId } from './AnnotatedEcgDiagram';
import { EcgWaveMeasurementsCard } from './EcgWaveMeasurementsCard';
import { HexaxialAxisCard } from './HexaxialAxisCard';
import { RhythmReadingCard } from './RhythmReadingCard';

export type CriteriaCategory =
  | 'all'
  | 'bloqueos_av'
  | 'bloqueos_rama'
  | 'hemibloqueos'
  | 'hipertrofias'
  | 'isquemia'
  | 'arritmias'
  | 'electrolitos';

export interface CriteriaCardItem {
  id: string;
  category: Exclude<CriteriaCategory, 'all'>;
  categoryLabel: string;
  title: string;
  subtitle: string;
  keyMetric: string;
  leads: string;
  criteria: string[];
  pearl: string;
  diagram: CriteriaDiagramId;
}

export const CRITERIA_CATEGORY_OPTIONS: Array<{ id: CriteriaCategory; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'bloqueos_av', label: 'Bloqueos AV' },
  { id: 'bloqueos_rama', label: 'Ramas' },
  { id: 'hemibloqueos', label: 'Hemibloqueos' },
  { id: 'hipertrofias', label: 'Crecimientos' },
  { id: 'isquemia', label: 'Isquemia / Pericard.' },
  { id: 'arritmias', label: 'Arritmias / TV / WPW' },
  { id: 'electrolitos', label: 'Electr. / Fárm. / MCP' },
];

export const CRITERIA_LIBRARY: CriteriaCardItem[] = [
  // BLOQUEOS AV
  {
    id: 'bav1',
    category: 'bloqueos_av',
    categoryLabel: 'Bloqueos AV',
    title: 'Bloqueo AV de 1.er grado',
    subtitle: 'Retraso de conducción nodal AV',
    keyMetric: 'PR > 200 ms constante',
    leads: 'II · V1',
    diagram: 'bav1',
    criteria: [
      'Intervalo PR > 200 ms (> 5 cuadros pequeños) constante en todos los latidos.',
      'Cada onda P conduce y va seguida de un complejo QRS (relación 1:1).',
      'QRS habitualmente estrecho (< 120 ms) salvo bloqueo de rama asociado.',
    ],
    pearl: 'Si el PR es muy largo (> 300 ms), la onda P puede quedar oculta sobre la onda T previa.',
  },
  {
    id: 'bav2_m1',
    category: 'bloqueos_av',
    categoryLabel: 'Bloqueos AV',
    title: 'Bloqueo AV 2.° grado Mobitz I',
    subtitle: 'Fenómeno de Wenckebach (suprahisiano)',
    keyMetric: 'PR progresivo + pausa',
    leads: 'II · V1',
    diagram: 'bav2_m1',
    criteria: [
      'Alargamiento progresivo del intervalo PR hasta que una onda P no conduce.',
      'El mayor incremento del PR suele ocurrir entre el 1.er y 2.° latido del ciclo.',
      'Acortamiento progresivo de los intervalos R-R antes de la pausa (latidos agrupados).',
      'El intervalo PR tras la pausa es más corto que el PR previo a la P bloqueada.',
      'Pausa menor al doble del intervalo R-R previo.',
    ],
    pearl: 'Usa el compás de marcha sobre las ondas P (P-P constante) para confirmar que la P bloqueada cae a tiempo.',
  },
  {
    id: 'bav2_m2',
    category: 'bloqueos_av',
    categoryLabel: 'Bloqueos AV',
    title: 'Bloqueo AV 2.° grado Mobitz II',
    subtitle: 'Lesión infrahisiana (His-Purkinje)',
    keyMetric: 'PR fijo + P bloqueada súbita',
    leads: 'II · V1',
    diagram: 'bav2_m2',
    criteria: [
      'Intervalos PR constantes en todos los latidos conducidos (normal o prolongado).',
      'Fallo súbito e intermitente de una onda P que no genera QRS.',
      'Intervalos P-P constantes (descartar extrasístole auricular bloqueada).',
      'Frecuentemente asociado a QRS ancho (> 120 ms).',
    ],
    pearl: 'Alto riesgo de progresión a bloqueo AV completo y síncope; suele requerir marcapasos.',
  },
  {
    id: 'bav2_21',
    category: 'bloqueos_av',
    categoryLabel: 'Bloqueos AV',
    title: 'Bloqueo AV 2:1 y Alto Grado',
    subtitle: 'No clasificable solo como Mobitz I o II',
    keyMetric: '≥ 2 ondas P por cada QRS',
    leads: 'II · V1 · Tira larga',
    diagram: 'bav2_21',
    criteria: [
      'Bloqueo 2:1: alterna una onda P conducida y una P bloqueada (PR conducido constante).',
      'Alto grado / avanzado: ≥ 2 ondas P consecutivas bloqueadas (3:1, 4:1) con conducción residual.',
      'QRS estrecho + PR largo sugiere nivel nodal; QRS ancho + PR normal sugiere nivel infrahisiano.',
    ],
    pearl: 'Nunca llames a un 2:1 "Mobitz I o II" sin ver al menos dos latidos conducidos consecutivos.',
  },
  {
    id: 'bav3',
    category: 'bloqueos_av',
    categoryLabel: 'Bloqueos AV',
    title: 'Bloqueo AV de 3.er grado (Completo)',
    subtitle: 'Disociación AV total (P > QRS)',
    keyMetric: 'P-P y R-R independientes',
    leads: 'II · V1',
    diagram: 'bav3',
    criteria: [
      'Ninguna onda P se conduce a los ventrículos: disociación AV completa.',
      'Intervalos P-P regulares e intervalos R-R regulares, pero sin relación (PR variable).',
      'Frecuencia auricular (P) mayor que la frecuencia ventricular (QRS).',
      'Escape nodal: QRS estrecho, 40–60 lpm. Escape ventricular: QRS ancho, 20–40 lpm.',
    ],
    pearl: 'Mide con el compás de marcha en modo P-P (ámbar) para descubrir ondas P escondidas dentro del QRS o la onda T.',
  },

  // BLOQUEOS DE RAMA
  {
    id: 'brdhh',
    category: 'bloqueos_rama',
    categoryLabel: 'Bloqueos de Rama',
    title: 'Bloqueo de Rama Derecha (BRDHH)',
    subtitle: 'Retraso de activación del VD',
    keyMetric: 'QRS ≥ 120 ms · rSR’ en V1',
    leads: 'V1–V2 · I · aVL · V5–V6',
    diagram: 'brdhh',
    criteria: [
      'Completo: QRS ≥ 120 ms (incompleto: 110–119 ms con la misma morfología).',
      'Patrón rSR’, rsR’ o rsr’ ("orejas de conejo") en V1–V2 (R’ suele ser más alta).',
      'Onda S ancha y empastada (> 40 ms o mayor que R) en I y V6.',
      'Tiempo al pico de R > 50 ms en V1 (normal en V5–V6).',
      'Alteración secundaria ST-T: descenso ST y T invertida asimétrica en V1–V3.',
    ],
    pearl: 'En BRDHH el eje frontal suele ser normal; si está desviado (< -30° o > +90°), busca un hemibloqueo asociado.',
  },
  {
    id: 'brihh',
    category: 'bloqueos_rama',
    categoryLabel: 'Bloqueos de Rama',
    title: 'Bloqueo de Rama Izquierda (BRIHH)',
    subtitle: 'Activación septal de derecha a izquierda',
    keyMetric: 'QRS ≥ 120 ms · R ancha I, V6',
    leads: 'I · aVL · V1–V2 · V5–V6',
    diagram: 'brihh',
    criteria: [
      'Completo: QRS ≥ 120 ms (incompleto: 110–119 ms).',
      'Onda R ancha, mellada o empastada (en meseta) en I, aVL, V5 y V6.',
      'Ausencia de ondas Q septales fisiológicas en I, V5 y V6.',
      'Complejo QS o rS profundo y ancho en V1–V2 (pobre progresión de R en V1–V3).',
      'Tiempo al pico de R > 60 ms en V5–V6.',
      'Discordancia apropiada: segmento ST y onda T opuestos a la polaridad terminal del QRS.',
    ],
    pearl: 'Si hay dolor torácico con BRIHH, aplica inmediatamente los criterios de Sgarbossa modificados.',
  },
  {
    id: 'sgarbossa',
    category: 'bloqueos_rama',
    categoryLabel: 'Bloqueos de Rama',
    title: 'Sgarbossa Modificados (Smith) · Cabrera / Chapman',
    subtitle: 'Diagnóstico de IAMCEST e infarto previo en BRIHH / marcapasos',
    keyMetric: 'ST/S ≤ −0.25 o concordancia',
    leads: '12 derivaciones',
    diagram: 'sgarbossa',
    criteria: [
      'Elevación del ST concordante ≥ 1 mm en ≥ 1 derivación con QRS positivo.',
      'Descenso del ST concordante ≥ 1 mm en V1, V2 o V3.',
      'Elevación del ST discordante excesiva: relación ST / S ≤ -0.25 (≥ 25% de la profundidad de la onda S, con ST ≥ 1 mm).',
      'Infarto previo en BRIHH: signo de Cabrera (muesca ≥ 40 ms en rama ascendente de S en V3–V4) o signo de Chapman (muesca ascendente de R en I, aVL, V6).',
    ],
    pearl: 'La regla proporcional ST/S ≥ 25% mejora mucho la sensibilidad frente al umbral clásico fijo de ≥ 5 mm.',
  },

  // HEMIBLOQUEOS (FASCICULARES)
  {
    id: 'hbai',
    category: 'hemibloqueos',
    categoryLabel: 'Hemibloqueos',
    title: 'Hemibloqueo Anterior Izquierdo (HBAI)',
    subtitle: 'Bloqueo del fascículo anterior izquierdo',
    keyMetric: 'Eje -45° a -90° · qR aVL · rS II, III',
    leads: 'I · aVL · II · III · aVF',
    diagram: 'hbai',
    criteria: [
      'Desviación extrema del eje frontal a la izquierda: entre -45° y -90°.',
      'Patrón qR (o R) en derivaciones laterales altas: I y aVL.',
      'Patrón rS en derivaciones inferiores: II, III y aVF (con S III > S II).',
      'Duración del QRS < 120 ms (suele prolongarse solo 10–20 ms si es aislado).',
      'Tiempo al pico de R en aVL ≥ 45 ms.',
      'Descartar otras causas de eje izquierdo (IAM inferior previo, HVI marcada, WPW).',
    ],
    pearl: 'Truco nemotécnico "PeNe / DaD": Positivo en I/aVL, Negativo en II/III/aVF (verifica II predominantemente negativo para superar -30°).',
  },
  {
    id: 'hbpi',
    category: 'hemibloqueos',
    categoryLabel: 'Hemibloqueos',
    title: 'Hemibloqueo Posterior Izquierdo (HBPI)',
    subtitle: 'Bloqueo del fascículo posterior izquierdo',
    keyMetric: 'Eje +90° a +180° · rS I, aVL · qR III',
    leads: 'I · aVL · II · III · aVF',
    diagram: 'hbpi',
    criteria: [
      'Desviación del eje frontal a la derecha: entre +90° y +180° (usualmente ≥ +110°).',
      'Patrón rS en derivaciones I y aVL.',
      'Patrón qR en derivaciones inferiores II, III y aVF.',
      'Duración del QRS < 120 ms (si es aislado).',
      'DIAGNÓSTICO DE EXCLUSIÓN: descartar HVD, cor pulmonale/EPOC, TEP, IAM lateral alto, hábito asténico y electrodos invertidos.',
    ],
    pearl: 'Es mucho más raro que el HBAI porque el fascículo posterior es más grueso y tiene doble irrigación; suele acompañar a BRDHH.',
  },
  {
    id: 'bifascicular',
    category: 'hemibloqueos',
    categoryLabel: 'Hemibloqueos',
    title: 'Bloqueo Bifascicular y Trifascicular',
    subtitle: 'Enfermedad combinada del sistema His-Purkinje',
    keyMetric: 'BRDHH + HBAI / HBPI',
    leads: '12 derivaciones',
    diagram: 'bifascicular',
    criteria: [
      'Bifascicular clásico: BRDHH + HBAI (el más frecuente) o BRDHH + HBPI (mayor riesgo).',
      'Trifascicular incompleto: bloqueo bifascicular + bloqueo AV de 1.er o 2.° grado.',
      'Bloqueo alternante de rama (BRDHH ↔ BRIHH): equivale a enfermedad trifascicular severa.',
    ],
    pearl: 'En pacientes con síncope y bloqueo bifascicular o alternante, evalúa indicación urgente de marcapasos.',
  },

  // CRECIMIENTOS / HIPERTROFIAS
  {
    id: 'hvi',
    category: 'hipertrofias',
    categoryLabel: 'Crecimientos',
    title: 'Hipertrofia Ventricular Izquierda (HVI)',
    subtitle: 'Criterios de voltaje y sobrecarga',
    keyMetric: 'Sokolow ≥ 35 mm · Cornell',
    leads: 'V1–V6 · aVL · I · III',
    diagram: 'hvi',
    criteria: [
      'Sokolow-Lyon: S en V1 + R en V5 o V6 ≥ 35 mm (o R en aVL ≥ 11 mm).',
      'Cornell: R en aVL + S en V3 > 28 mm (hombres) o > 20 mm (mujeres).',
      'Peguero-Lo Presti: S más profunda (cualquier deriv.) + S en V4 ≥ 28 mm (H) / ≥ 23 mm (M).',
      'Sobrecarga sistólica ("strain"): descenso ST y T invertida asimétrica en I, aVL, V5–V6.',
    ],
    pearl: 'La especificidad sube mucho cuando el voltaje se acompaña de patrón de sobrecarga ST-T o crecimiento auricular izquierdo.',
  },
  {
    id: 'hvd',
    category: 'hipertrofias',
    categoryLabel: 'Crecimientos',
    title: 'Hipertrofia Ventricular Derecha (HVD)',
    subtitle: 'Predominio de fuerzas derechas',
    keyMetric: 'Eje > +100° · R/S V1 > 1',
    leads: 'V1 · V5–V6 · I · aVF',
    diagram: 'hvd',
    criteria: [
      'Desviación del eje derecho > +100° (en ausencia de HBPI o IAM lateral).',
      'Onda R dominante en V1: R/S > 1 o R ≥ 7 mm (o patrón qR en V1).',
      'Onda S profunda en V5–V6 (R/S < 1 o S ≥ 7 mm).',
      'Sokolow derecho: R en V1 + S en V5/V6 > 10.5 mm.',
      'Sobrecarga derecha: descenso ST y T invertida en V1–V3.',
    ],
    pearl: 'Diagnóstico diferencial de R alta en V1: BRDHH, IAM posterior, WPW tipo A, miocardiopatía hipertrófica y variante pediátrica.',
  },
  {
    id: 'auriculas',
    category: 'hipertrofias',
    categoryLabel: 'Crecimientos',
    title: 'Crecimiento Auricular (CAI / CAD)',
    subtitle: 'Alteraciones de la onda P',
    keyMetric: 'II (duración/altura) · V1 (fase -)',
    leads: 'II · V1',
    diagram: 'auriculas',
    criteria: [
      'Aurícula izquierda (CAI / P mitrale): P ≥ 120 ms mellada en II (distancia entre picos ≥ 40 ms).',
      'Índice de Morris (CAI): porción negativa terminal de P en V1 ≥ 1 mm de profundidad × ≥ 40 ms de ancho.',
      'Aurícula derecha (CAD / P pulmonale): P picuda ≥ 2.5 mm en II, III o aVF (duración normal < 120 ms).',
      'Porción positiva inicial de P en V1 ≥ 1.5 mm (CAD).',
    ],
    pearl: 'Si hay P ≥ 2.5 mm en II y además fase negativa profunda en V1, piensa en crecimiento biauricular.',
  },

  // ISQUEMIA / IAMCEST / PERICARDITIS
  {
    id: 'st_territories',
    category: 'isquemia',
    categoryLabel: 'Isquemia / ST',
    title: 'Territorios IAMCEST y Umbrales ST',
    subtitle: 'Elevación en ≥ 2 derivaciones contiguas',
    keyMetric: 'Punto J vs segmento PR/TP',
    leads: '12 deriv. + V3R–V4R · V7–V9',
    diagram: 'st_territories',
    criteria: [
      'Umbral general: ≥ 1 mm (0.1 mV) en todas las derivaciones excepto V2–V3.',
      'V2–V3: ≥ 2 mm (hombres ≥ 40 a), ≥ 2.5 mm (hombres < 40 a), ≥ 1.5 mm (mujeres).',
      'Septal: V1–V2 (DA) · Anterior: V3–V4 (DA) · Lateral: I, aVL, V5–V6 (Cx / Diag).',
      'Inferior: II, III, aVF (CD 80% si ST III > II; Cx si ST II ≥ III).',
      'Posterior (V7–V9) y VD (V3R–V4R): umbral ≥ 0.5 mm (≥ 1 mm en H < 30 a).',
    ],
    pearl: 'Ante todo IAM inferior, pide siempre derivaciones derechas (V3R–V4R) antes de dar nitroglicerina.',
  },
  {
    id: 'rv_infarction',
    category: 'isquemia',
    categoryLabel: 'Isquemia / ST',
    title: 'IAM de Ventrículo Derecho (V3R–V6R)',
    subtitle: 'Extensión derecha de IAM inferior por CD proximal',
    keyMetric: '↑ST ≥ 0.5 mm en V4R · ST III > II',
    leads: 'V3R–V6R · II · III · aVF · V1',
    diagram: 'rv_infarction',
    criteria: [
      'Elevación del segmento ST ≥ 0.5 mm (0.05 mV) en V3R–V6R, con sensibilidad máxima en V4R (≥ 1 mm en hombres < 30 años).',
      'Asociado casi siempre a IAMCEST inferior con elevación ST mayor en DIII que en DII (ST III > ST II) y descenso especular en DI y aVL.',
      'Puede cursar con elevación aislada del ST en V1 (con descenso en V2) o bloqueo AV asociado por afectación nodal.',
      'Registrar en las primeras horas: la elevación ST en V4R suele atenuarse en < 10–12 horas.',
    ],
    pearl: 'Contraindicación relativa estricta de nitratos y diuréticos: el VD infartado depende de la precarga y puede hacer shock hipotensivo severo.',
  },
  {
    id: 'posterior_stemi',
    category: 'isquemia',
    categoryLabel: 'Isquemia / ST',
    title: 'IAM Posterior Estricto / Lateral Basal (V7–V9)',
    subtitle: 'Oclusión de arteria Circunfleja o Coronaria Derecha dominante',
    keyMetric: '↑ST ≥ 0.5 mm en V7–V9 · ↓ST V1–V3',
    leads: 'V7–V9 · V1–V3 · II · III · aVF',
    diagram: 'posterior_stemi',
    criteria: [
      'Elevación directa del ST ≥ 0.5 mm (0.05 mV) en al menos dos derivaciones posteriores (V7, V8, V9), a menudo acompañada de onda Q posterior.',
      'Imagen especular en precordiales anteriores (V1–V3): descenso horizontal o plano del ST ≥ 0.5–1 mm.',
      'Desarrollo de onda R alta y ancha (R/S > 1 en V1–V2, equivalente especular de onda Q posterior) y onda T positiva prominente.',
      'Frecuentemente acompaña al IAM inferior o lateral (inferoposterior / posterolateral), pero puede presentarse aislado.',
    ],
    pearl: 'Un descenso aislado del ST en V1–V3 con T positiva no es un "SCASEST": es un equivalente IAMCEST posterior hasta demostrar lo contrario con V7–V9.',
  },
  {
    id: 'omi_equiv',
    category: 'isquemia',
    categoryLabel: 'Isquemia / ST',
    title: 'Equivalentes de IAMCEST (OMI)',
    subtitle: 'Patrones de alto riesgo coronario',
    keyMetric: 'Wellens · de Winter · aVR',
    leads: 'V1–V6 · aVR · V7–V9',
    diagram: 'omi_equiv',
    criteria: [
      'Wellens (DA proximal, paciente sin dolor): Tipo A ondas T bifásicas (+/-) en V2–V3; Tipo B ondas T invertidas profundas y simétricas.',
      'de Winter (oclusión DA proximal): descenso ST ascendente 1–3 mm en punto J + ondas T picudas y simétricas en V1–V6.',
      'Posterior aislado: descenso ST horizontal en V1–V3 + R alta + T positiva (confirmar con ↑ST en V7–V9).',
      'Lesión de tronco / 3 vasos: ↑ST ≥ 1 mm en aVR + descenso ST difuso en ≥ 6–8 derivaciones.',
    ],
    pearl: 'En síndrome de Wellens está contraindicada la prueba de esfuerzo por riesgo de IAM anterior extenso.',
  },
  {
    id: 'aslanger',
    category: 'isquemia',
    categoryLabel: 'Isquemia / ST',
    title: 'Patrón de Aslanger (OMI Inferior Multivaso)',
    subtitle: 'Oclusión inferior oculta en enfermedad coronaria difusa',
    keyMetric: '↑ST solo DIII · ↓ST V4–V6',
    leads: 'DIII · DII · aVF · V1–V2 · V4–V6',
    diagram: 'aslanger',
    criteria: [
      'Elevación aislada del segmento ST en DIII (sin elevación en DII ni en aVF).',
      'Descenso del ST concomitante en V4–V6 con onda T positiva terminal (isquemia subendocárdica).',
      'Elevación del segmento ST en V1 mayor que en V2 (ST V1 > V2).',
    ],
    pearl: 'No cumple la regla clásica de "2 derivaciones contiguas", pero indica oclusión aguda inferior con enfermedad multivaso de alto riesgo.',
  },
  {
    id: 'pericarditis',
    category: 'isquemia',
    categoryLabel: 'Pericarditis / ST',
    title: 'Pericarditis Aguda vs IAMCEST / Repolarización Precoz',
    subtitle: 'Inflamación pericárdica difusa frente a lesión coronaria',
    keyMetric: 'ST cóncavo + ↓PR · Spodick',
    leads: 'I · II · V2–V6 · aVR · V1',
    diagram: 'pericarditis',
    criteria: [
      'Elevación difusa y cóncava del ST ("en silla de montar") en múltiples territorios sin respetar una arteria.',
      'Descenso del segmento PR en derivaciones inferolaterales (con ↑PR recíproco en aVR).',
      'Signo de Spodick: pendiente descendente desde la onda T hasta el siguiente QRS en II y precordiales.',
      'Ausencia de descenso especular (salvo en aVR y V1) y sin aparición de ondas Q patológicas.',
      'Relación ST / amplitud T en V6 > 0.25 favorece pericarditis frente a repolarización precoz benigna (< 0.25).',
    ],
    pearl: 'Si hay elevación del ST en III > II o descenso especular en aVL/inferiores, descarta IAMCEST antes de diagnosticar pericarditis.',
  },

  // ARRITMIAS / PREEXCITACIÓN / TV vs TSV
  {
    id: 'wpw',
    category: 'arritmias',
    categoryLabel: 'Arritmias / WPW',
    title: 'Preexcitación / Wolff-Parkinson-White',
    subtitle: 'Vía accesoria (haz de Kent)',
    keyMetric: 'PR < 120 ms + Onda Delta',
    leads: '12 derivaciones',
    diagram: 'wpw',
    criteria: [
      'Intervalo PR corto (< 120 ms / < 3 cuadros pequeños).',
      'Empastamiento inicial del QRS: onda delta (δ).',
      'QRS ensanchado (≥ 110–120 ms) a expensas de la onda delta.',
      'Alteraciones secundarias de la repolarización (ST-T discordante).',
    ],
    pearl: 'En FA preexcitada (irregular, rápida, QRS ancho variable), NUNCA uses adenosina, verapamilo, diltiazem, digoxina ni betabloqueadores (riesgo de FV).',
  },
  {
    id: 'lgl_syndrome',
    category: 'arritmias',
    categoryLabel: 'Arritmias / WPW',
    title: 'Síndrome de Lown-Ganong-Levine (LGL)',
    subtitle: 'Preexcitación atriohisiana (sin onda Delta)',
    keyMetric: 'PR < 120 ms · QRS estrecho',
    leads: 'II · V1 · V2 · V5',
    diagram: 'lgl_syndrome',
    criteria: [
      'Intervalo PR corto (< 120 ms) con onda P sinusal positiva en I, II y aVF.',
      'Complejo QRS estrecho (< 120 ms) y morfología normal: SIN onda Delta.',
      'Historia de episodios paroxísticos de taquicardia supraventricular (TSV).',
    ],
    pearl: 'Regla rápida: WPW = PR corto + onda Delta + QRS ancho; LGL = PR corto + QRS estrecho SIN onda Delta.',
  },
  {
    id: 'tsv_algoritmo',
    category: 'arritmias',
    categoryLabel: 'Arritmias / TSV',
    title: 'Diferencial de Taquiarritmias Supraventriculares',
    subtitle: 'FA · Flúter Auricular · TAM · TRIN / TRAV',
    keyMetric: 'Ondas f vs F · ≥3 P · RP corto/largo',
    leads: 'II · III · aVF · V1',
    diagram: 'tsv_algoritmo',
    criteria: [
      'Fibrilación Auricular (FA): ausencia de onda P, línea basal con ondas f y R–R irregularmente irregular.',
      'Flúter auricular típico: ondas F en "dientes de sierra" a ~300 lpm (negativas en II, III, aVF; conducción usual 2:1 → FC ~150 lpm).',
      'Taquicardia Auricular Multifocal (TAM): FC > 100 lpm + ≥ 3 morfologías distintas de onda P + intervalos PR y R–R variables.',
      'TRIN típica (RP corto < 70 ms): onda P retrógrada pegada al final del QRS creando pseudo-S en II/III/aVF y pseudo-r’ en V1.',
      'TRAV ortodrómica (RP > 70 ms pero < PR): P retrógrada visible en el segmento ST (suele haber descenso ST difuso).',
    ],
    pearl: 'Toda taquicardia regular de QRS estrecho a ~150 lpm clavados es un flúter auricular 2:1 hasta demostrar lo contrario.',
  },
  {
    id: 'ashman',
    category: 'arritmias',
    categoryLabel: 'Arritmias / Aberrancia',
    title: 'Fenómeno de Ashman (Aberrancia en FA)',
    subtitle: 'Conducción aberrante funcional tras secuencia Largo → Corto',
    keyMetric: 'Ciclo largo → corto + BRDHH',
    leads: 'V1 · Tira de ritmo',
    diagram: 'ashman',
    criteria: [
      'Ocurre clásicamente en Fibrilación Auricular tras un intervalo R–R largo seguido de un R–R muy corto.',
      'El latido precoz encuentra refractaria a la rama derecha (período refractario más largo) y adopta morfología de BRDHH (rSR’ en V1).',
      'Orientan a aberrancia (y NO a extrasístole ventricular): vector inicial idéntico al sinusal y ausencia de pausa compensadora completa.',
    ],
    pearl: 'Pueden verse varios latidos seguidos con morfología BRDHH (aberrancia en cadena) simulando una racha de TV no sostenida.',
  },
  {
    id: 'brugada_pat',
    category: 'arritmias',
    categoryLabel: 'Canalopatías',
    title: 'Patrón de Brugada y QT Largo',
    subtitle: 'Canalopatías de riesgo arrítmico',
    keyMetric: 'V1–V2 "coved" · QTc Bazett',
    leads: 'V1–V2 · II · V5',
    diagram: 'brugada_pat',
    criteria: [
      'Brugada Tipo 1 (diagnóstico): ↑ST ≥ 2 mm en "aleta de tiburón" (convexo/descendente) + T negativa en ≥ 1 derivación (V1–V2 en 2.°, 3.° o 4.° EIC).',
      'Brugada Tipo 2 ("silla de montar"): ↑ST ≥ 2 mm con descenso ≥ 1 mm y T positiva o bifásica.',
      'QTc (Bazett = QT / √RR): prolongado si > 450 ms (hombres) o > 460 ms (mujeres); alto riesgo de Torsades si ≥ 500 ms.',
    ],
    pearl: 'Regla rápida del QT: si el QT supera la mitad del intervalo R-R (a FC normal 60–90 lpm), mídelo formalmente.',
  },
  {
    id: 'davd',
    category: 'arritmias',
    categoryLabel: 'Miocardiopatías',
    title: 'Displasia Arritmogénica del VD (DAVD · Onda Épsilon)',
    subtitle: 'Infiltración fibroadiposa del ventrículo derecho',
    keyMetric: 'Onda Épsilon + T (-) V1–V3',
    leads: 'V1–V3',
    diagram: 'davd',
    criteria: [
      'Onda Épsilon (ε): pequeña muesca reproducible al final del QRS (entre el final de S y el inicio del ST) en V1–V3.',
      'Inversión de ondas T en precordiales derechas (V1–V3 o más allá) en pacientes > 14 años sin BRDHH completo.',
      'Prolongación localizada del QRS (> 110 ms) en V1–V3 y ascenso terminal lento de la onda S (≥ 55 ms).',
      'Taquicardias ventriculares con morfología de BRIHH (origen en ventrículo derecho).',
    ],
    pearl: 'La onda Épsilon es muy específica de DAVD (~30% de casos), pero la inversión de T en V1–V3 es mucho más sensible.',
  },
  {
    id: 'otros_sindromes',
    category: 'arritmias',
    categoryLabel: 'Arritmias / Síndromes',
    title: 'Síndromes Especiales (Bayés · Haïssaguerre · Kounis · LQT7 · HSA)',
    subtitle: 'Marcadores electrocardiográficos avanzados',
    keyMetric: 'P +/- · Onda J · Onda U · T cerebral',
    leads: 'II · III · aVF · V2–V6',
    diagram: 'otros_sindromes',
    criteria: [
      'Bayés (BIA avanzado): P ≥ 120 ms bifásica (+/-) en II, III y aVF → predictor de FA/flúter atípico.',
      'Haïssaguerre (repol. precoz maligna): onda J ≥ 2 mm inferior/lateral + ST horizontal o descendente.',
      'Kounis (SCA alérgico): supradesnivel ST agudo precipitado por anafilaxia/degranulación mastocitaria.',
      'Andersen-Tawil (LQT7): onda U gigante (V2–V4) + QU largo + EV/TV bidireccional + parálisis periódica.',
      'Ondas T cerebrales (HSA): T negativas gigantes y muy anchas + QTc > 520 ms + bradicardia sinusal.',
    ],
    pearl: 'Ante ondas T negativas gigantes con bradicardia y QTc > 520 ms, descarta hemorragia intracraneal antes de anticoagular.',
  },
  {
    id: 'tv_brugada',
    category: 'arritmias',
    categoryLabel: 'TV vs TSV',
    title: 'TV vs TSV con Aberrancia (Brugada)',
    subtitle: 'Taquicardia regular de QRS ancho en 4 pasos',
    keyMetric: '4 pasos secuenciales (V1–V6)',
    leads: 'V1–V6 · aVR · II',
    diagram: 'tv_brugada',
    criteria: [
      'Paso 1: Ausencia de complejo RS en TODAS las precordiales (concordancia positiva o negativa) → TV.',
      'Paso 2: Intervalo R-S > 100 ms (inicio de R a nadir de S) en cualquier precordial → TV.',
      'Paso 3: Disociación AV (latidos de captura o fusión, ondas P marchando) → TV.',
      'Paso 4: Criterios morfológicos en V1–V2 y V6 discordantes con BRDHH/BRIHH típicos → TV.',
    ],
    pearl: 'Si el paciente tiene cardiopatía estructural previa, > 80–90% de las taquicardias de QRS ancho son TV. En duda, trátala como TV.',
  },
  {
    id: 'tv_vereckei',
    category: 'arritmias',
    categoryLabel: 'TV vs TSV',
    title: 'Algoritmo de Vereckei en aVR (TV vs TSV)',
    subtitle: 'Taquicardia regular de QRS ancho evaluada solo en aVR',
    keyMetric: '4 pasos en aVR · Vi/Vt ≤ 1',
    leads: 'aVR',
    diagram: 'tv_vereckei',
    criteria: [
      'Paso 1 · Onda R inicial dominante en aVR (morfología R pura o Rs) → TV.',
      'Paso 2 · Onda r o q inicial con duración > 40 ms en aVR (inicio lento) → TV.',
      'Paso 3 · Muesca o empastamiento en la rama descendente de un QRS predominantemente negativo en aVR → TV.',
      'Paso 4 · Relación ventricular inicial/terminal Vi / Vt ≤ 1 en aVR (excursión de los primeros 40 ms ≤ últimos 40 ms) → TV.',
    ],
    pearl: 'Si cualquiera de los 4 pasos es positivo en aVR, diagnostica TV. Solo si los 4 pasos son negativos (Vi/Vt > 1) orienta a TSV con aberrancia.',
  },
  {
    id: 'tv_pava',
    category: 'arritmias',
    categoryLabel: 'TV vs TSV',
    title: 'Criterio de Pava en DII (RWPT ≥ 50 ms)',
    subtitle: 'Medición rápida en derivación única II para QRS ancho',
    keyMetric: 'Pico R/S en DII ≥ 50 ms → TV',
    leads: 'II',
    diagram: 'tv_pava',
    criteria: [
      'Mide el Tiempo al Pico de la Onda R (RWPT) en derivación II desde el inicio del QRS hasta el primer cambio de polaridad (pico de R o nadir de S).',
      'Si el tiempo desde el inicio del QRS al primer pico/nadir es ≥ 50 ms (> 1.25 cuadros pequeños) → Taquicardia Ventricular (TV).',
      'Si es < 50 ms (activación inicial rápida por sistema His–Purkinje) → sugiere TSV con aberrancia.',
    ],
    pearl: 'Es el criterio más rápido en urgencias porque solo exige medir una distancia horizontal en derivación II.',
  },

  // ELECTROLITOS / FÁRMACOS / MARCAPASOS / SISTÉMICOS
  {
    id: 'potasio',
    category: 'electrolitos',
    categoryLabel: 'Electrolitos',
    title: 'Hiperkalemia e Hipokalemia',
    subtitle: 'Cambios electrocardiográficos secuenciales',
    keyMetric: 'K+ > 5.5 vs < 3.5 mEq/L',
    leads: 'V2–V4 · II',
    diagram: 'potasio',
    criteria: [
      'Hiperkalemia leve (5.5–6.5): ondas T picudas, estrechas y simétricas ("en tienda de campaña").',
      'Moderada (6.5–7.5): aplanamiento/pérdida de P, PR prolongado, ensanchamiento del QRS.',
      'Severa (> 7.5–8.0): patrón sinusoidal → FV / asistolia (gluconato de calcio inmediato).',
      'Hipokalemia (< 3.5): aplanamiento/inversión de T, descenso ST, onda U prominente (> 1 mm o > T), QU largo.',
    ],
    pearl: 'La ausencia de cambios en el ECG NO descarta hiperkalemia grave; pero su presencia exige cardioprotección inmediata.',
  },
  {
    id: 'calcio_hipotermia',
    category: 'electrolitos',
    categoryLabel: 'Electrolitos / Sistém.',
    title: 'Calcio (Hipo/Hiper) e Hipotermia (Onda J de Osborn)',
    subtitle: 'Alteraciones del segmento ST isoeléctrico y punto J',
    keyMetric: 'ST largo vs QT corto · Onda J',
    leads: 'II · V2–V6',
    diagram: 'calcio_hipotermia',
    criteria: [
      'Hipocalcemia: prolonga el segmento ST como una línea plana larga manteniendo onda T casi normal (QTc largo).',
      'Hipercalcemia: acorta o borra por completo el segmento ST (la onda T nace pegada al QRS → QT corto).',
      'Hipotermia (< 32 °C): bradicardia sinusal + prolongación de intervalos + onda J de Osborn (joroba positiva en el punto J proporcional al frío) + artefacto de temblor.',
    ],
    pearl: 'A diferencia del potasio o fármacos, la hipocalcemia casi nunca ensancha la onda T: solo estira el tramo plano del segmento ST.',
  },
  {
    id: 'intoxicaciones',
    category: 'electrolitos',
    categoryLabel: 'Fármacos / Toxicología',
    title: 'Toxicidad por Tricíclicos (ATC) y Digoxina',
    subtitle: 'Bloqueo de canales rápidos de Na+ y efecto digitálico',
    keyMetric: 'QRS >100 · R’ aVR >3mm · Cubeta',
    leads: 'aVR · V4–V6 · II',
    diagram: 'intoxicaciones',
    criteria: [
      'Antidepresivos Tricíclicos (ATC): taquicardia sinusal + QRS > 100 ms (alto riesgo convulsiones) o > 160 ms (arritmias ventriculares).',
      'Criterio específico en aVR (ATC): onda R terminal > 3 mm o relación R/S > 0.7 en aVR → bicarbonato sódico IV urgente.',
      'Efecto digitálico (terapéutico): "cubeta digitálica" (descenso cóncavo del ST "en bigote de Dalí") + acortamiento del QT.',
      'Toxicidad digitálica: extrasístoles ventriculares frecuentes/bigeminismo, TV bidireccional o BAV con ritmo nodal acelerado.',
    ],
    pearl: 'En intoxicación por ATC, estrechar el QRS con bicarbonato sódico IV es la medida salvadora más urgente.',
  },
  {
    id: 'tep',
    category: 'electrolitos',
    categoryLabel: 'Sistémicos / TEP',
    title: 'Tromboembolismo Pulmonar (TEP)',
    subtitle: 'Sobrecarga aguda de cavidades derechas',
    keyMetric: 'Taquicardia sinusal · S1Q3T3',
    leads: 'I · III · V1–V4',
    diagram: 'tep',
    criteria: [
      'Hallazgo más frecuente: taquicardia sinusal (> 100 lpm).',
      'Inversión de ondas T en precordiales derechas (V1–V4) y derivación III (signo más específico de sobrecarga).',
      'Patrón de McGinn-White (S1Q3T3): S profunda en I, Q patológica en III, T invertida en III.',
      'BRDHH nuevo (completo o incompleto) y desviación del eje a la derecha.',
    ],
    pearl: 'La inversión simultánea de la onda T en V1–V3 y en III/aVF sugiere fuertemente TEP frente a SCA aislado.',
  },
  {
    id: 'bajo_voltaje_taponamiento',
    category: 'electrolitos',
    categoryLabel: 'Derrame / Voltaje',
    title: 'Bajo Voltaje y Taponamiento Cardíaco',
    subtitle: 'Amortiguamiento de amplitud y alternancia eléctrica',
    keyMetric: '< 5 mm / < 10 mm · Alternancia',
    leads: '12 derivaciones',
    diagram: 'bajo_voltaje_taponamiento',
    criteria: [
      'Bajo voltaje en miembros: amplitud total del QRS (R + S) < 5 mm en TODAS las derivaciones de las extremidades (I, II, III, aVR, aVL, aVF).',
      'Bajo voltaje en precordiales: amplitud total del QRS < 10 mm en TODAS las derivaciones V1–V6.',
      'Alternancia eléctrica: variación latido a latido en la altura/eje del QRS por balanceo del corazón en un derrame masivo.',
      'Tríada eléctrica de taponamiento: taquicardia sinusal + bajo voltaje difuso + alternancia eléctrica.',
    ],
    pearl: 'Otras causas de bajo voltaje sin taponamiento: EPOC/enfisema, obesidad marcada, mixedema (hipotiroidismo) y amiloidosis cardíaca.',
  },
  {
    id: 'marcapasos_fallos',
    category: 'electrolitos',
    categoryLabel: 'Marcapasos',
    title: 'Fallos de Marcapasos (Captura y Sensado)',
    subtitle: 'Evaluación urgente de espigas artificiales',
    keyMetric: 'Espiga sin QRS · Espiga sobre T',
    leads: 'II · V1 · Tira larga',
    diagram: 'marcapasos_fallos',
    criteria: [
      'Captura normal: cada espiga ventricular genera inmediatamente un complejo QRS ancho (usualmente morfología tipo BRIHH si está en ápex de VD).',
      'Fallo de captura: aparece la espiga eléctrica en el trazo, pero NO va seguida de despolarización (ni onda P ni QRS) tras ella.',
      'Fallo de infrasensado: el marcapasos no detecta los latidos propios del paciente y dispara espigas encima del QRS o de la onda T (riesgo R sobre T / FV).',
      'Sobresensado: el dispositivo confunde miopotenciales, ondas T altas o interferencias con latidos propios e inhibe la estimulación provocando pausas.',
    ],
    pearl: 'Ante fallo de captura con bradicardia sintomática, sube la salida (mA) si es transcutáneo o prepara estimulación de respaldo de inmediato.',
  },
];

export const MiniWaveformDiagram: React.FC<{ kind: CriteriaDiagramId }> = ({ kind }) => {
  return <AnnotatedEcgDiagram kind={kind} compact />;
};

/** Standalone interactive criteria card rendered when pinned directly on the whiteboard canvas */
export const PinnedCriteriaWidget: React.FC<{
  criteriaId: string;
  checkedMap?: Record<number, boolean>;
  onToggleCheck?: (idx: number) => void;
}> = ({ criteriaId, checkedMap, onToggleCheck }) => {
  const card = useMemo(
    () => CRITERIA_LIBRARY.find((c) => c.id === criteriaId),
    [criteriaId]
  );
  const [localChecked, setLocalChecked] = useState<Record<number, boolean>>({});
  const activeChecked = checkedMap ?? localChecked;

  if (!card) return null;

  return (
    <div className="bg-[#0F172A] p-3 space-y-2 text-left">
      <div>
        <div className="text-[10px] font-mono-tabular text-[#889DBB]">
          {card.categoryLabel} · {card.leads}
        </div>
        <div className="text-sm font-semibold text-[#EDF4FC] leading-snug">{card.title}</div>
        <div className="text-[11px] font-mono-tabular text-[#38BDF8]">{card.keyMetric}</div>
      </div>

      <AnnotatedEcgDiagram kind={card.diagram} compact />

      <ul className="space-y-1.5">
        {card.criteria.map((line, idx) => {
          const isChecked = !!activeChecked[idx];
          return (
            <li key={idx}>
              <button
                type="button"
                data-criteria-check="true"
                aria-pressed={isChecked}
                onClick={() => {
                  if (onToggleCheck) {
                    onToggleCheck(idx);
                  } else {
                    setLocalChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
                  }
                }}
                className="pointer-events-auto cursor-pointer w-full text-left flex items-start gap-2 text-[11px] leading-snug py-0.5 rounded-sm hover:bg-[#131E33]/70 transition-colors"
              >
                {isChecked ? (
                  <CheckSquare
                    className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="w-3.5 h-3.5 text-[#647A99] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <span className={isChecked ? 'text-[#BAE6FD] font-medium' : 'text-[#CBD9EC]'}>
                  {line}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="rounded-md border border-[#E5B85C]/30 bg-[#E5B85C]/10 px-2.5 py-1.5 text-[11px] text-[#CBD9EC]">
        <span className="text-[#E5B85C] font-semibold">Perla: </span>
        {card.pearl}
      </div>
    </div>
  );
};

export const ClinicalCriteriaLibraryView: React.FC = () => {
  const [subTool, setSubTool] = useState<'criteria' | 'reading' | 'hexaxial' | 'measures'>('criteria');
  const [category, setCategory] = useState<CriteriaCategory>('all');
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const c of CRITERIA_LIBRARY) {
      initial[c.id] = true;
    }
    return initial;
  });
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CRITERIA_LIBRARY.filter((card) => {
      if (category !== 'all' && card.category !== category) return false;
      if (!q) return true;
      return (
        card.title.toLowerCase().includes(q) ||
        card.subtitle.toLowerCase().includes(q) ||
        card.categoryLabel.toLowerCase().includes(q) ||
        card.keyMetric.toLowerCase().includes(q) ||
        card.leads.toLowerCase().includes(q) ||
        card.criteria.some((c) => c.toLowerCase().includes(q)) ||
        card.pearl.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const checkedCount = useMemo(
    () => Object.values(checkedItems).filter(Boolean).length,
    [checkedItems]
  );

  const allVisibleExpanded =
    filteredCards.length > 0 && filteredCards.every((c) => !!expandedIds[c.id]);

  const toggleAllVisible = () => {
    const nextState = !allVisibleExpanded;
    setExpandedIds((prev) => {
      const next = { ...prev };
      for (const c of filteredCards) {
        next[c.id] = nextState;
      }
      return next;
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Header & Tool Switcher */}
      <section className="rounded-xl clinical-card border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D] overflow-hidden">
        <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#0F172A]/60">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#E5B85C]/15 border border-[#E5B85C]/35 flex items-center justify-center shrink-0 mt-0.5">
              <ListChecks className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-[#EDF4FC]">
                Criterios Clínicos Importantes en ECG ({CRITERIA_LIBRARY.length})
              </h2>
              <p className="text-xs text-[#889DBB]">
                Trazados ECG calibrados con zonas (▮), puntos clave (●) y hallazgos ausentes o bloqueados (✕) señalados directamente sobre el electro.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {(
              [
                { id: 'criteria', label: `Criterios (${CRITERIA_LIBRARY.length})`, icon: BookOpen },
                { id: 'reading', label: 'Lectura 7 pasos', icon: ListChecks },
                { id: 'hexaxial', label: 'Hexaxial', icon: Compass },
                { id: 'measures', label: 'Medidas P–QRS–T', icon: Ruler },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = subTool === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubTool(tab.id)}
                  aria-pressed={active}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-[#E5B85C]/15 border-[#E5B85C]/60 text-[#E5B85C]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {subTool === 'criteria' && (
          <div className="p-3.5 sm:p-4 space-y-3 bg-[#0F172A]/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#889DBB] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Buscar criterios clínicos importantes"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar criterio: Vereckei, Pava, Pericarditis, Aslanger, Osborn, ATC, Ashman, DAVD..."
                  className="w-full min-h-[38px] pl-9 pr-8 py-1.5 bg-[#0B1220] border border-[#24344D] rounded-lg text-xs text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpiar búsqueda de criterios"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#889DBB] hover:text-[#EDF4FC]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleAllVisible}
                  className="min-h-[38px] px-3 py-1.5 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] rounded-lg text-xs font-medium text-[#CBD9EC] hover:text-[#EDF4FC] transition-colors"
                >
                  {allVisibleExpanded ? 'Contraer todos' : 'Expandir todos'}
                </button>
                {checkedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedItems({})}
                    className="min-h-[38px] px-3 py-1.5 border border-[#E5B85C]/50 bg-[#E5B85C]/10 hover:bg-[#E5B85C]/20 rounded-lg text-xs font-medium text-[#E5B85C] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reiniciar ({checkedCount})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Category filter strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              {CRITERIA_CATEGORY_OPTIONS.map((opt) => {
                const active = category === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategory(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[30px] px-2.5 py-1 border rounded-md text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#E5B85C]/15 border-[#E5B85C]/60 text-[#E5B85C]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
              <span className="ml-auto text-[11px] font-mono-tabular text-[#889DBB]">
                {filteredCards.length} {filteredCards.length === 1 ? 'cuadro clínico' : 'cuadros clínicos'}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Active Sub-Tool Content */}
      {subTool === 'criteria' && (
        <>
          {filteredCards.length === 0 ? (
            <div className="rounded-xl clinical-card border border-[#24344D] bg-[#131E33] p-8 text-center text-xs text-[#889DBB]">
              No se encontraron criterios clínicos para &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
              {filteredCards.map((card) => {
                const isOpen = !!expandedIds[card.id] || query.trim().length > 0;
                const cardChecked = card.criteria.reduce(
                  (acc, _, idx) => acc + (checkedItems[`${card.id}_${idx}`] ? 1 : 0),
                  0
                );
                return (
                  <article
                    key={card.id}
                    className="rounded-xl clinical-card border border-[#24344D] bg-[#131E33] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleExpand(card.id)}
                      aria-expanded={isOpen}
                      className="w-full px-4 py-3 text-left flex items-start justify-between gap-3 hover:bg-[#1B2942] transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                          {card.categoryLabel} · {card.leads}
                          {cardChecked > 0 ? ` · ${cardChecked}/${card.criteria.length}` : ''}
                        </div>
                        <h3 className="text-sm font-semibold text-[#EDF4FC] leading-snug">
                          {card.title}
                        </h3>
                        <div className="text-xs font-mono-tabular text-[#38BDF8]">
                          {card.keyMetric}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#889DBB] shrink-0 mt-1" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#889DBB] shrink-0 mt-1" aria-hidden="true" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-2.5 border-t border-[#24344D] space-y-3 bg-[#0F172A]">
                        <div className="text-xs text-[#889DBB]">{card.subtitle}</div>
                        <AnnotatedEcgDiagram kind={card.diagram} />

                        <ul className="space-y-2">
                          {card.criteria.map((line, idx) => {
                            const key = `${card.id}_${idx}`;
                            const checked = !!checkedItems[key];
                            return (
                              <li key={key}>
                                <button
                                  type="button"
                                  onClick={() => toggleCheck(key)}
                                  className="w-full text-left flex items-start gap-2.5 text-xs leading-relaxed group"
                                >
                                  {checked ? (
                                    <CheckSquare
                                      className="w-4 h-4 text-[#20D69A] shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Square
                                      className="w-4 h-4 text-[#647A99] group-hover:text-[#CBD9EC] shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span
                                    className={
                                      checked
                                        ? 'text-[#EDF4FC] font-medium'
                                        : 'text-[#CBD9EC]'
                                    }
                                  >
                                    {line}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>

                        <div className="rounded-lg border border-[#E5B85C]/30 bg-[#E5B85C]/10 px-3 py-2 text-xs text-[#CBD9EC] leading-relaxed">
                          <span className="text-[#E5B85C] font-semibold">Perla clínica: </span>
                          {card.pearl}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {subTool === 'reading' && (
        <div className="rounded-xl clinical-card border border-[#24344D] bg-[#131E33] p-3 sm:p-4">
          <RhythmReadingCard />
        </div>
      )}

      {subTool === 'hexaxial' && (
        <div className="rounded-xl clinical-card border border-[#24344D] bg-[#131E33] p-3 sm:p-4">
          <HexaxialAxisCard />
        </div>
      )}

      {subTool === 'measures' && (
        <div className="rounded-xl clinical-card border border-[#24344D] bg-[#131E33] p-3 sm:p-4">
          <EcgWaveMeasurementsCard />
        </div>
      )}
    </div>
  );
};
