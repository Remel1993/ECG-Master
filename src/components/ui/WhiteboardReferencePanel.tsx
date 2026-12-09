import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Compass,
  HeartPulse,
  Images,
  Layers,
  ListChecks,
  Maximize2,
  Minimize2,
  Pin,
  RotateCcw,
  Ruler,
  Search,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { ClinicalAnatomyAtlas } from './ClinicalAnatomyAtlas';
import { EcgWaveMeasurementsCard } from './EcgWaveMeasurementsCard';
import { HexaxialAxisCard } from './HexaxialAxisCard';
import { MedicalPlateVisual } from './MedicalPlateVisual';
import { BIBLIOGRAPHY_ATLAS_PLATES } from '../../data/bibliography';
import {
  ATLAS_SECTIONS,
  AtlasSectionId,
  VISUAL_ATLAS_CATALOG,
} from '../../data/visualAtlases';

export type ReferencePanelTab = 'criteria' | 'hexaxial' | 'atlas' | 'measures';

export type BoardWidgetKind =
  | 'hexaxial'
  | 'electrodes'
  | 'conduction'
  | 'measures'
  | 'criteria_card'
  | 'fundamental_atlas'
  | 'rhythm_guide'
  | 'hd_plate';

export interface BoardWidgetRequest {
  kind: BoardWidgetKind;
  title: string;
  criteriaId?: string;
  atlasId?: string;
  plateKey?: string;
}

export type CriteriaCategory =
  | 'all'
  | 'bloqueos_av'
  | 'bloqueos_rama'
  | 'hemibloqueos'
  | 'hipertrofias'
  | 'isquemia'
  | 'arritmias'
  | 'electrolitos';

interface CriteriaCardItem {
  id: string;
  category: Exclude<CriteriaCategory, 'all'>;
  categoryLabel: string;
  title: string;
  subtitle: string;
  keyMetric: string;
  leads: string;
  criteria: string[];
  pearl: string;
  diagram?: 'brdhh' | 'brihh' | 'hbai' | 'hbpi' | 'mobitz1' | 'mobitz2' | 'bav3' | 'wpw';
}

const CATEGORY_OPTIONS: Array<{ id: CriteriaCategory; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'bloqueos_av', label: 'Bloqueos AV' },
  { id: 'bloqueos_rama', label: 'Ramas' },
  { id: 'hemibloqueos', label: 'Hemibloqueos' },
  { id: 'hipertrofias', label: 'Crecimientos' },
  { id: 'isquemia', label: 'Isquemia / ST' },
  { id: 'arritmias', label: 'Arritmias / WPW' },
  { id: 'electrolitos', label: 'Electrolitos / TEP' },
];

const CRITERIA_LIBRARY: CriteriaCardItem[] = [
  // BLOQUEOS AV
  {
    id: 'bav1',
    category: 'bloqueos_av',
    categoryLabel: 'Bloqueos AV',
    title: 'Bloqueo AV de 1.er grado',
    subtitle: 'Retraso de conducción nodal AV',
    keyMetric: 'PR > 200 ms constante',
    leads: 'II · V1',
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
    diagram: 'mobitz1',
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
    diagram: 'mobitz2',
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
    title: 'Sgarbossa Modificados (Smith)',
    subtitle: 'Diagnóstico de IAMCEST en BRIHH / marcapasos',
    keyMetric: 'Cualquiera positivo = OMI',
    leads: '12 derivaciones',
    criteria: [
      'Elevación del ST concordante ≥ 1 mm en ≥ 1 derivación con QRS positivo.',
      'Descenso del ST concordante ≥ 1 mm en V1, V2 o V3.',
      'Elevación del ST discordante excesiva: relación ST / S ≤ -0.25 (≥ 25% de la profundidad de la onda S, con ST ≥ 1 mm).',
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
    pearl: 'Truco nemotécnico "PeNe / DaD": Positivo en I/aVL, Negativo en II/III/aVF (recuerda verificar II predominantemente negativo para superar -30°).',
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
    criteria: [
      'Aurícula izquierda (CAI / P mitrale): P ≥ 120 ms mellada en II (distancia entre picos ≥ 40 ms).',
      'Índice de Morris (CAI): porción negativa terminal de P en V1 ≥ 1 mm de profundidad × ≥ 40 ms de ancho.',
      'Aurícula derecha (CAD / P pulmonale): P picuda ≥ 2.5 mm en II, III o aVF (duración normal < 120 ms).',
      'Porción positiva inicial de P en V1 ≥ 1.5 mm (CAD).',
    ],
    pearl: 'Si hay P ≥ 2.5 mm en II y además fase negativa profunda en V1, piensa en crecimiento biauricular.',
  },

  // ISQUEMIA / IAMCEST
  {
    id: 'st_territories',
    category: 'isquemia',
    categoryLabel: 'Isquemia / ST',
    title: 'Territorios IAMCEST y Umbrales ST',
    subtitle: 'Elevación en ≥ 2 derivaciones contiguas',
    keyMetric: 'Punto J vs segmento PR/TP',
    leads: '12 deriv. + V3R–V4R · V7–V9',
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
    id: 'omi_equiv',
    category: 'isquemia',
    categoryLabel: 'Isquemia / ST',
    title: 'Equivalentes de IAMCEST (OMI)',
    subtitle: 'Patrones de alto riesgo coronario',
    keyMetric: 'Wellens · de Winter · aVR',
    leads: 'V1–V6 · aVR · V7–V9',
    criteria: [
      'Wellens (DA proximal, paciente sin dolor): Tipo A ondas T bifásicas (+/-) en V2–V3; Tipo B ondas T invertidas profundas y simétricas.',
      'de Winter (oclusión DA proximal): descenso ST ascendente 1–3 mm en punto J + ondas T picudas y simétricas en V1–V6.',
      'Posterior aislado: descenso ST horizontal en V1–V3 + R alta + T positiva (confirmar con ↑ST en V7–V9).',
      'Lesión de tronco / 3 vasos: ↑ST ≥ 1 mm en aVR + descenso ST difuso en ≥ 6–8 derivaciones.',
    ],
    pearl: 'En síndrome de Wellens está contraindicada la prueba de esfuerzo por riesgo de IAM anterior extenso.',
  },

  // ARRITMIAS / PREEXCITACIÓN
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
    criteria: [
      'Intervalo PR corto (< 120 ms) con onda P sinusal positiva en I, II y aVF.',
      'Complejo QRS estrecho (< 120 ms) y morfología normal: SIN onda Delta.',
      'Historia de episodios paroxísticos de taquicardia supraventricular (TSV).',
    ],
    pearl: 'Regla rápida: WPW = PR corto + onda Delta + QRS ancho; LGL = PR corto + QRS estrecho SIN onda Delta.',
  },
  {
    id: 'otros_sindromes',
    category: 'arritmias',
    categoryLabel: 'Arritmias / WPW',
    title: 'Síndromes Especiales (Bayés · Haïssaguerre · Kounis · LQT7 · HSA)',
    subtitle: 'Marcadores electrocardiográficos avanzados',
    keyMetric: 'P +/- · Onda J · Onda U · T cerebral',
    leads: 'II · III · aVF · V2–V6',
    criteria: [
      'Bayés (BIA avanzado): P ≥ 120 ms bifásica (+/-) en II, III y aVF → predictor de FA/flutter atípico.',
      'Haïssaguerre (repol. precoz maligna): onda J ≥ 2 mm inferior/lateral + ST horizontal o descendente.',
      'Kounis (SCA alérgico): supradesnivel ST agudo precipitado por anafilaxia/degranulación mastocitaria.',
      'Andersen-Tawil (LQT7): onda U gigante (V2–V4) + QU largo + EV/TV bidireccional + parálisis periódica.',
      'Ondas T cerebrales (HSA): T negativas gigantes y muy anchas + QTc > 520 ms + bradicardia sinusal.',
    ],
    pearl: 'Ante ondas T negativas gigantes con bradicardia y QTc > 520 ms, descarta hemorragia intracraneal antes de anticoagular.',
  },
  {
    id: 'brugada_pat',
    category: 'arritmias',
    categoryLabel: 'Arritmias / WPW',
    title: 'Patrón de Brugada y QT Largo',
    subtitle: 'Canalopatías de riesgo arrítmico',
    keyMetric: 'V1–V2 "coved" · QTc Bazett',
    leads: 'V1–V2 · II · V5',
    criteria: [
      'Brugada Tipo 1 (diagnóstico): ↑ST ≥ 2 mm en "aleta de tiburón" (convexo/descendente) + T negativa en ≥ 1 derivación (V1–V2 en 2.°, 3.° o 4.° EIC).',
      'Brugada Tipo 2 ("silla de montar"): ↑ST ≥ 2 mm con descenso ≥ 1 mm y T positiva o bifásica.',
      'QTc (Bazett = QT / √RR): prolongado si > 450 ms (hombres) o > 460 ms (mujeres); alto riesgo de Torsades si ≥ 500 ms.',
    ],
    pearl: 'Regla rápida del QT: si el QT supera la mitad del intervalo R-R (a FC normal 60–90 lpm), mídelo formalmente.',
  },
  {
    id: 'tv_brugada',
    category: 'arritmias',
    categoryLabel: 'Arritmias / WPW',
    title: 'TV vs TSV con Aberrancia (Brugada)',
    subtitle: 'Taquicardia regular de QRS ancho',
    keyMetric: '4 pasos secuenciales',
    leads: 'V1–V6 · aVR · II',
    criteria: [
      'Paso 1: Ausencia de complejo RS en TODAS las precordiales (concordancia positiva o negativa) → TV.',
      'Paso 2: Intervalo R-S > 100 ms (inicio de R a nadir de S) en cualquier precordial → TV.',
      'Paso 3: Disociación AV (latidos de captura o fusión, ondas P marchando) → TV.',
      'Paso 4: Criterios morfológicos en V1–V2 y V6 discordantes con BRDHH/BRIHH típicos → TV.',
    ],
    pearl: 'Si el paciente tiene cardiopatía estructural previa, > 80–90% de las taquicardias de QRS ancho son TV. En duda, trátala como TV.',
  },

  // ELECTROLITOS / TEP
  {
    id: 'potasio',
    category: 'electrolitos',
    categoryLabel: 'Electrolitos / TEP',
    title: 'Hiperkalemia e Hipokalemia',
    subtitle: 'Cambios electrocardiográficos secuenciales',
    keyMetric: 'K+ > 5.5 vs < 3.5 mEq/L',
    leads: 'V2–V4 · II',
    criteria: [
      'Hiperkalemia leve (5.5–6.5): ondas T picudas, estrechas y simétricas ("en tienda de campaña").',
      'Moderada (6.5–7.5): aplanamiento/pérdida de P, PR prolongado, ensanchamiento del QRS.',
      'Severa (> 7.5–8.0): patrón sinusoidal → FV / asistolia (gluconato de calcio inmediato).',
      'Hipokalemia (< 3.5): aplanamiento/inversión de T, descenso ST, onda U prominente (> 1 mm o > T), QU largo.',
    ],
    pearl: 'La ausencia de cambios en el ECG NO descarta hiperkalemia grave; pero su presencia exige cardioprotección inmediata.',
  },
  {
    id: 'tep',
    category: 'electrolitos',
    categoryLabel: 'Electrolitos / TEP',
    title: 'Tromboembolismo Pulmonar (TEP)',
    subtitle: 'Sobrecarga aguda de cavidades derechas',
    keyMetric: 'Taquicardia sinusal · S1Q3T3',
    leads: 'I · III · V1–V4',
    criteria: [
      'Hallazgo más frecuente: taquicardia sinusal (> 100 lpm).',
      'Inversión de ondas T en precordiales derechas (V1–V4) y derivación III (signo más específico de sobrecarga).',
      'Patrón de McGinn-White (S1Q3T3): S profunda en I, Q patológica en III, T invertida en III.',
      'BRDHH nuevo (completo o incompleto) y desviación del eje a la derecha.',
    ],
    pearl: 'La inversión simultánea de la onda T en V1–V3 y en III/aVF sugiere fuertemente TEP frente a SCA aislado.',
  },
];

const MiniWaveformDiagram: React.FC<{ kind: NonNullable<CriteriaCardItem['diagram']> }> = ({
  kind,
}) => {
  return (
    <div className="bg-[#0B1220] border border-[#24344D] p-2">
      <svg
        viewBox="0 0 260 54"
        className="w-full h-11 overflow-visible"
        role="img"
        aria-label={`Esquema de ${kind}`}
      >
        {/* Subtle horizontal baseline */}
        <line x1="0" y1="34" x2="260" y2="34" stroke="#24344D" strokeWidth="1" strokeDasharray="3 3" />

        {kind === 'brdhh' && (
          <>
            <text x="6" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">V1 (rSR’)</text>
            <path
              d="M12 34 L28 34 L34 22 L40 42 L48 10 L57 38 Q68 46 80 34 L108 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x="136" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">I / V6 (S ancha)</text>
            <path
              d="M140 34 L158 34 L164 12 L171 44 L190 44 L196 34 Q210 24 224 34 L248 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {kind === 'brihh' && (
          <>
            <text x="6" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">V1 (rS / QS)</text>
            <path
              d="M12 34 L28 34 L32 30 L39 50 L54 48 L60 28 Q74 18 88 34 L112 34"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x="136" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">I / V6 (R mellada)</text>
            <path
              d="M140 34 L156 34 L164 12 L173 17 L182 11 L192 38 Q206 49 220 34 L248 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {kind === 'hbai' && (
          <>
            <text x="6" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">I / aVL (qR)</text>
            <path
              d="M14 34 L34 34 L38 39 L45 11 L52 34 Q66 26 78 34 L106 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x="136" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">II, III, aVF (rS)</text>
            <path
              d="M142 34 L162 34 L166 25 L173 50 L182 34 Q196 26 210 34 L246 34"
              fill="none"
              stroke="#E34F55"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {kind === 'hbpi' && (
          <>
            <text x="6" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">I / aVL (rS)</text>
            <path
              d="M14 34 L34 34 L38 25 L45 50 L54 34 Q68 26 80 34 L106 34"
              fill="none"
              stroke="#E34F55"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x="136" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">II, III, aVF (qR)</text>
            <path
              d="M142 34 L162 34 L166 39 L173 11 L180 34 Q194 26 208 34 L246 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {kind === 'mobitz1' && (
          <>
            <path
              d="M6 34 Q12 26 18 34 L24 34 L28 12 L33 40 L37 34 Q46 27 54 34 L66 34 Q72 26 78 34 L94 34 L98 12 L103 40 L107 34 Q116 27 124 34 L132 34 Q138 26 144 34 L168 34 L172 12 L177 40 L181 34 Q190 27 198 34 L204 34 Q210 26 216 34 L254 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x="14" y="11" fill="#F59E0B" fontSize="7.5" fontFamily="monospace">PR1</text>
            <text x="76" y="11" fill="#F59E0B" fontSize="7.5" fontFamily="monospace">PR2↑</text>
            <text x="144" y="11" fill="#F59E0B" fontSize="7.5" fontFamily="monospace">PR3↑↑</text>
            <text x="206" y="20" fill="#E34F55" fontSize="8" fontFamily="monospace">P✕</text>
          </>
        )}

        {kind === 'mobitz2' && (
          <>
            <path
              d="M8 34 Q14 26 20 34 L29 34 L33 12 L38 40 L42 34 Q52 27 60 34 L78 34 Q84 26 90 34 L99 34 L103 12 L108 40 L112 34 Q122 27 130 34 L148 34 Q154 26 160 34 L214 34 Q220 26 226 34 L235 34 L239 12 L244 40 L248 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <text x="14" y="11" fill="#38BDF8" fontSize="7.5" fontFamily="monospace">PR fijo</text>
            <text x="84" y="11" fill="#38BDF8" fontSize="7.5" fontFamily="monospace">PR fijo</text>
            <text x="150" y="20" fill="#E34F55" fontSize="8" fontFamily="monospace">P✕</text>
          </>
        )}

        {kind === 'bav3' && (
          <>
            <path
              d="M4 34 Q10 26 16 34 L36 34 L42 10 L49 44 L55 34 Q63 26 69 34 L108 34 Q114 26 120 34 L146 34 L152 10 L159 44 L165 34 Q173 26 179 34 L212 34 Q218 26 224 34 L256 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {[10, 62, 114, 166, 218].map((px) => (
              <g key={px}>
                <line x1={px} y1="14" x2={px} y2="23" stroke="#F59E0B" strokeWidth="1.4" />
                <text x={px - 3} y="11" fill="#F59E0B" fontSize="7" fontFamily="monospace">P</text>
              </g>
            ))}
          </>
        )}

        {kind === 'wpw' && (
          <>
            <text x="8" y="11" fill="#889DBB" fontSize="8" fontFamily="monospace">PR &lt; 120 ms · Onda δ</text>
            <path
              d="M28 34 L56 34 Q65 24 74 34 L88 22 L95 9 L103 40 L110 34 Q126 44 142 34 L232 34"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="74" y1="34" x2="88" y2="22" stroke="#E34F55" strokeWidth="3.2" strokeLinecap="round" />
            <text x="72" y="48" fill="#E34F55" fontSize="8" fontFamily="monospace">δ (delta)</text>
          </>
        )}
      </svg>
    </div>
  );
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

      {card.diagram && <MiniWaveformDiagram kind={card.diagram} />}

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

      <div className="border-l-2 border-[#F59E0B] pl-2.5 py-1 text-[11px] text-[#CBD9EC] bg-[#0B1220]/60">
        <span className="text-[#F59E0B] font-semibold">Perla: </span>
        {card.pearl}
      </div>
    </div>
  );
};

interface WhiteboardReferencePanelProps {
  activeTab: ReferencePanelTab;
  onChangeTab: (tab: ReferencePanelTab) => void;
  initialCategory?: CriteriaCategory;
  splitPercent: number;
  onSetSplitPercent: (pct: number) => void;
  onPinToBoard?: (req: BoardWidgetRequest) => void;
  onSelectBoardBg?: (kind: 'atlas_electrodes' | 'atlas_conduction' | 'atlas_hexaxial' | 'upload') => void;
  onSelectPlateBg?: (plateKey: string) => void;
  onClose: () => void;
  fullscreen?: boolean;
}

export const WhiteboardReferencePanel: React.FC<WhiteboardReferencePanelProps> = ({
  activeTab,
  onChangeTab,
  initialCategory,
  splitPercent,
  onSetSplitPercent,
  onPinToBoard,
  onSelectBoardBg,
  onSelectPlateBg,
  onClose,
}) => {
  const [category, setCategory] = useState<CriteriaCategory>(initialCategory ?? 'all');
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    bav2_m1: true,
    brdhh: true,
    hbai: true,
  });
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [atlasQuery, setAtlasQuery] = useState('');
  const [atlasSection, setAtlasSection] = useState<'all' | AtlasSectionId>('all');
  const [plateQuery, setPlateQuery] = useState('');
  const [plateFilter, setPlateFilter] = useState<'all' | 'pathology'>('all');

  React.useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  const filteredPlates = useMemo(() => {
    const q = plateQuery.trim().toLowerCase();
    return BIBLIOGRAPHY_ATLAS_PLATES.filter((plate) => {
      if (plateFilter === 'pathology' && !plate.isPathology) return false;
      if (!q) return true;
      return (
        plate.title.toLowerCase().includes(q) ||
        plate.subtitle.toLowerCase().includes(q) ||
        plate.category.toLowerCase().includes(q) ||
        plate.caption.toLowerCase().includes(q) ||
        (plate.ecgHallmarks?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [plateFilter, plateQuery]);

  const filteredAtlases = useMemo(() => {
    const q = atlasQuery.trim().toLowerCase();
    return VISUAL_ATLAS_CATALOG.filter((atlas) => {
      if (atlasSection !== 'all' && atlas.sectionId !== atlasSection) return false;
      if (!q) return true;
      return (
        atlas.title.toLowerCase().includes(q) ||
        atlas.subtitle.toLowerCase().includes(q) ||
        atlas.summary.toLowerCase().includes(q) ||
        atlas.sectionTitle.toLowerCase().includes(q) ||
        atlas.difficulty.toLowerCase().includes(q) ||
        atlas.hotspots.some((h) => h.label.toLowerCase().includes(q)) ||
        String(atlas.number) === q
      );
    });
  }, [atlasSection, atlasQuery]);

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

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <aside
      aria-label="Panel de referencia clínica interactivo"
      className="bg-[#0F172A] flex flex-col overflow-hidden h-full w-full min-w-0"
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 bg-[#131E33] border-b border-[#24344D] flex items-center justify-between gap-1.5 shrink-0">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#EDF4FC] leading-snug">
            Panel interactivo
          </div>
          <div className="text-[10px] text-[#889DBB] leading-snug hidden sm:block">
            Arrastra el divisor para deslizar
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {[35, 50, 70].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => onSetSplitPercent(pct)}
              title={`Ajustar panel al ${pct}%`}
              className={`hidden sm:inline-flex min-h-[26px] px-1.5 border text-[10px] font-mono-tabular items-center transition-colors ${
                Math.abs(splitPercent - pct) <= 4
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
              }`}
            >
              {pct}%
            </button>
          ))}
          <button
            type="button"
            onClick={() => onSetSplitPercent(splitPercent >= 62 ? 42 : 76)}
            aria-label={splitPercent >= 62 ? 'Reducir panel' : 'Ampliar panel'}
            title={splitPercent >= 62 ? 'Reducir panel' : 'Ampliar panel'}
            className="sm:hidden min-h-[28px] px-1.5 border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC] inline-flex items-center"
          >
            {splitPercent >= 62 ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de referencia"
            className="min-h-[28px] px-1.5 border border-[#24344D] bg-[#0B1220] hover:border-[#E34F55] text-[#889DBB] hover:text-[#E34F55] inline-flex items-center"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mode tabs (compact icon-above-label on narrow widths so text never clips!) */}
      <div className="grid grid-cols-4 border-b border-[#24344D] bg-[#0B1220] shrink-0">
        {(
          [
            { id: 'criteria', label: 'Criterios', icon: BookOpen },
            { id: 'hexaxial', label: 'Hexaxial', icon: Compass },
            { id: 'atlas', label: 'Atlas', icon: HeartPulse },
            { id: 'measures', label: 'Medidas', icon: Ruler },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              aria-pressed={active}
              title={t.label}
              className={`min-h-[40px] px-0.5 py-1 text-[9px] sm:text-[10px] font-medium flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 border-b-2 transition-colors min-w-0 ${
                active
                  ? 'border-[#38BDF8] bg-[#131E33] text-[#38BDF8]'
                  : 'border-transparent text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#0F172A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-full leading-tight text-center">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {activeTab === 'criteria' && (
          <>
            {onPinToBoard && (
              <button
                type="button"
                onClick={() =>
                  onPinToBoard({
                    kind: 'rhythm_guide',
                    title: 'Laminilla · Lectura del Ritmo',
                  })
                }
                className="w-full min-h-[34px] px-2.5 py-1 border border-[#38BDF8]/70 bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center justify-between gap-2 transition-colors text-left"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <ListChecks className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                  <span className="leading-snug">Laminilla · Lectura del Ritmo (7 pasos)</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-[#38BDF8] shrink-0">
                  <Pin className="w-3 h-3" aria-hidden="true" />
                  Sacar
                </span>
              </button>
            )}

            {/* Search input */}
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#889DBB] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar: HBAI, BRDHH, Mobitz, Sgarbossa, WPW..."
                className="w-full min-h-[34px] pl-8 pr-8 bg-[#0B1220] border border-[#24344D] text-xs text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#889DBB] hover:text-[#EDF4FC]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Category filter strip */}
            <div className="flex flex-wrap gap-1">
              {CATEGORY_OPTIONS.map((opt) => {
                const active = category === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategory(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[28px] px-2 py-0.5 border text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Result count & checklist reset */}
            <div className="flex items-center justify-between text-[10px] text-[#889DBB] px-0.5">
              <span>
                {filteredCards.length}{' '}
                {filteredCards.length === 1 ? 'cuadro clínico' : 'cuadros clínicos'}
                {checkedCount > 0 ? ` · ${checkedCount} marcados` : ''}
              </span>
              {checkedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setCheckedItems({})}
                  className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reiniciar check
                </button>
              )}
            </div>

            {/* Criteria Cards */}
            <div className="space-y-2">
              {filteredCards.map((card) => {
                const isOpen = !!expandedIds[card.id] || query.trim().length > 0;
                const cardChecked = card.criteria.reduce(
                  (acc, _, idx) => acc + (checkedItems[`${card.id}_${idx}`] ? 1 : 0),
                  0
                );
                return (
                  <div
                    key={card.id}
                    className="border border-[#24344D] bg-[#131E33] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleExpand(card.id)}
                      aria-expanded={isOpen}
                      className="w-full px-3 py-2 text-left flex items-start justify-between gap-2 hover:bg-[#1B2942] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] text-[#889DBB] font-mono-tabular leading-snug">
                          {card.categoryLabel} · {card.leads}
                          {cardChecked > 0 ? ` · ${cardChecked}/${card.criteria.length}` : ''}
                        </div>
                        <div className="text-xs font-semibold text-[#EDF4FC] leading-snug">
                          {card.title}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#38BDF8] mt-0.5">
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
                      <div className="px-3 pb-3 pt-1.5 border-t border-[#24344D] space-y-2 bg-[#0F172A]">
                        <div className="text-[11px] text-[#889DBB]">{card.subtitle}</div>
                        {card.diagram && <MiniWaveformDiagram kind={card.diagram} />}

                        <ul className="space-y-1.5">
                          {card.criteria.map((line, idx) => {
                            const key = `${card.id}_${idx}`;
                            const checked = !!checkedItems[key];
                            return (
                              <li key={key}>
                                <button
                                  type="button"
                                  onClick={() => toggleCheck(key)}
                                  className="w-full text-left flex items-start gap-2 text-[11px] leading-snug group"
                                >
                                  {checked ? (
                                    <CheckSquare
                                      className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Square
                                      className="w-3.5 h-3.5 text-[#647A99] group-hover:text-[#CBD9EC] shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span
                                    className={
                                      checked
                                        ? 'text-[#BAE6FD] font-medium'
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

                        <div className="border-l-2 border-[#F59E0B] pl-2.5 py-1 text-[11px] text-[#CBD9EC] bg-[#0B1220]/60">
                          <span className="text-[#F59E0B] font-semibold">Perla: </span>
                          {card.pearl}
                        </div>

                        {onPinToBoard && (
                          <button
                            type="button"
                            onClick={() =>
                              onPinToBoard({
                                kind: 'criteria_card',
                                title: card.title,
                                criteriaId: card.id,
                              })
                            }
                            className="w-full min-h-[30px] px-2.5 border border-[#38BDF8]/70 bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            <span>Sacar a la pizarra</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredCards.length === 0 && (
                <div className="border border-[#24344D] bg-[#0B1220] p-4 text-center text-xs text-[#889DBB]">
                  No se encontraron criterios para "{query}".
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'hexaxial' && (
          <div className="space-y-2">
            {(onPinToBoard || onSelectBoardBg) && (
              <div className="flex items-center gap-1.5">
                {onPinToBoard && (
                  <button
                    type="button"
                    onClick={() =>
                      onPinToBoard({
                        kind: 'hexaxial',
                        title: 'Sistema Hexaxial (Bailey)',
                      })
                    }
                    className="flex-1 min-h-[34px] px-2.5 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="leading-tight text-center">Sacar Hexaxial</span>
                  </button>
                )}
                {onSelectBoardBg && (
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('atlas_hexaxial')}
                    className="min-h-[34px] px-2.5 border border-[#38BDF8]/70 bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center justify-center gap-1 shrink-0 transition-colors"
                  >
                    <span>Fondo completo</span>
                  </button>
                )}
              </div>
            )}
            <HexaxialAxisCard />
          </div>
        )}

        {activeTab === 'atlas' && (
          <div className="space-y-2.5">
            {onPinToBoard && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'electrodes',
                      title: 'Atlas · Electrodos 12D',
                    })
                  }
                  className="min-h-[32px] px-2.5 py-1 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Pin className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span className="leading-tight text-center">Sacar Electrodos</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'conduction',
                      title: 'Atlas · Conducción',
                    })
                  }
                  className="min-h-[32px] px-2.5 py-1 border border-[#38BDF8] bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Pin className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span className="leading-tight text-center">Sacar Conducción</span>
                </button>
              </div>
            )}

            {onSelectBoardBg && (
              <div className="border border-[#24344D] bg-[#0B1220] p-2 space-y-1.5">
                <div className="text-[10px] font-semibold text-[#889DBB]">
                  O usar lámina como fondo completo de la pizarra:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('atlas_electrodes')}
                    className="min-h-[28px] px-2 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-medium text-[#CBD9EC] hover:text-[#38BDF8] leading-tight text-center"
                  >
                    Electrodos
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('atlas_conduction')}
                    className="min-h-[28px] px-2 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-medium text-[#CBD9EC] hover:text-[#38BDF8] leading-tight text-center"
                  >
                    Conducción
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('atlas_hexaxial')}
                    className="min-h-[28px] px-2 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-medium text-[#CBD9EC] hover:text-[#38BDF8] leading-tight text-center"
                  >
                    Hexaxial 360°
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('upload')}
                    className="min-h-[28px] px-2 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-medium text-[#BAE6FD] inline-flex items-center justify-center gap-1 leading-tight text-center"
                  >
                    <Upload className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Subir img</span>
                  </button>
                </div>
              </div>
            )}

            {/* Catalog of all 24 High-Resolution Medical & Pathology Plates */}
            <div className="border border-[#38BDF8]/40 bg-[#131E33] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#EDF4FC] inline-flex items-center gap-1.5">
                    <Images className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                    <span className="leading-snug">
                      {BIBLIOGRAPHY_ATLAS_PLATES.length} Láminas Médicas HD y Patologías
                    </span>
                  </div>
                  <div className="text-[10px] text-[#889DBB]">
                    Úsalas como tarjeta flotante o fondo completo para dibujar en vivo
                  </div>
                </div>
                <span className="px-1.5 py-0.5 bg-[#0B1220] border border-[#24344D] text-[10px] font-mono-tabular text-[#38BDF8] shrink-0">
                  {filteredPlates.length}/{BIBLIOGRAPHY_ATLAS_PLATES.length}
                </span>
              </div>

              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#889DBB] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={plateQuery}
                  onChange={(e) => setPlateQuery(e.target.value)}
                  placeholder="Buscar lámina: pericarditis, TEP, WPW, Brugada, hiperK..."
                  className="w-full min-h-[30px] pl-7 pr-7 bg-[#0B1220] border border-[#24344D] text-[11px] text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
                />
                {plateQuery && (
                  <button
                    type="button"
                    onClick={() => setPlateQuery('')}
                    aria-label="Limpiar búsqueda de láminas"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#889DBB] hover:text-[#EDF4FC]"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setPlateFilter('all')}
                  className={`min-h-[24px] px-2 border text-[10px] font-medium transition-colors ${
                    plateFilter === 'all'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  Todas ({BIBLIOGRAPHY_ATLAS_PLATES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPlateFilter('pathology')}
                  className={`min-h-[24px] px-2 border text-[10px] font-medium transition-colors ${
                    plateFilter === 'pathology'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  Patologías ({BIBLIOGRAPHY_ATLAS_PLATES.filter((p) => p.isPathology).length})
                </button>
              </div>

              <div className="max-h-[300px] overflow-y-auto space-y-1.5 pr-0.5">
                {filteredPlates.map((plate) => (
                  <div
                    key={plate.key}
                    className="border border-[#24344D] bg-[#0B1220] p-1.5 flex items-center gap-2 hover:border-[#38BDF8]/60 transition-colors"
                  >
                    <div className="w-20 aspect-video shrink-0 border border-[#24344D] bg-[#08100E] overflow-hidden">
                      <MedicalPlateVisual
                        plateKey={plate.key}
                        alt={plate.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="text-[9px] font-mono-tabular uppercase tracking-wide text-[#38BDF8] leading-snug">
                          {plate.category}
                        </span>
                        {plate.format === 'vector' && (
                          <span className="px-1 bg-[#131E33] border border-[#24344D] text-[8px] font-mono-tabular text-[#BAE6FD]">
                            SVG HD
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-[#EDF4FC] leading-snug">
                        {plate.title}
                      </div>
                      <div className="text-[9px] text-[#889DBB] leading-snug">
                        {plate.ecgHallmarks ?? plate.subtitle}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      {onPinToBoard && (
                        <button
                          type="button"
                          onClick={() =>
                            onPinToBoard({
                              kind: 'hd_plate',
                              title: plate.title,
                              plateKey: plate.key,
                            })
                          }
                          title={`Sacar "${plate.title}" como tarjeta flotante`}
                          className="min-h-[24px] px-2 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          <Pin className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Sacar</span>
                        </button>
                      )}
                      {onSelectPlateBg && (
                        <button
                          type="button"
                          onClick={() => onSelectPlateBg(plate.key)}
                          title={`Usar "${plate.title}" como fondo completo de la pizarra`}
                          className="min-h-[24px] px-2 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[#BAE6FD] hover:text-[#38BDF8] text-[10px] font-medium inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          <Layers className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Fondo</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {filteredPlates.length === 0 && (
                  <div className="py-4 text-center text-[11px] text-[#889DBB]">
                    No se encontraron láminas con &ldquo;{plateQuery}&rdquo;.
                  </div>
                )}
              </div>
            </div>

            {/* Catalog of all 20 Fundamentos Visuales Atlases */}
            <div className="border border-[#24344D] bg-[#131E33] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-[#EDF4FC]">
                    20 Atlas Visuales de Electrocardiografía
                  </div>
                  <div className="text-[10px] text-[#889DBB]">
                    Anatomía, trazado, eje, vectores, ondas y errores técnicos
                  </div>
                </div>
                <span className="px-1.5 py-0.5 bg-[#0B1220] border border-[#24344D] text-[10px] font-mono-tabular text-[#38BDF8] shrink-0">
                  {filteredAtlases.length}/20
                </span>
              </div>

              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#889DBB] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={atlasQuery}
                  onChange={(e) => setAtlasQuery(e.target.value)}
                  placeholder="Buscar atlas: Wiggers, coronarias, hexaxial, P, QRS..."
                  className="w-full min-h-[30px] pl-7 pr-7 bg-[#0B1220] border border-[#24344D] text-[11px] text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
                />
                {atlasQuery && (
                  <button
                    type="button"
                    onClick={() => setAtlasQuery('')}
                    aria-label="Limpiar búsqueda de atlas"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#889DBB] hover:text-[#EDF4FC]"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setAtlasSection('all')}
                  className={`min-h-[24px] px-2 border text-[10px] font-medium transition-colors ${
                    atlasSection === 'all'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  Todos
                </button>
                {ATLAS_SECTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setAtlasSection(sec.id)}
                    className={`min-h-[24px] px-2 border text-[10px] font-medium transition-colors ${
                      atlasSection === sec.id
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    {sec.id}. {sec.shortTitle}
                  </button>
                ))}
              </div>

              <div className="max-h-[280px] overflow-y-auto space-y-1.5 pr-0.5">
                {filteredAtlases.map((atlas) => (
                  <div
                    key={atlas.id}
                    className="border border-[#24344D] bg-[#0B1220] p-2 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono-tabular font-bold text-[#38BDF8]">
                          #{atlas.number.toString().padStart(2, '0')}
                        </span>
                        <span className="text-[11px] font-semibold text-[#EDF4FC] leading-tight">
                          {atlas.title}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#889DBB] mt-0.5 leading-snug">
                        {atlas.subtitle}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="px-1.5 py-0.5 border border-[#24344D] bg-[#0F172A] text-[9px] font-mono-tabular text-[#CBD9EC]">
                          {atlas.difficulty}
                        </span>
                        <span className="text-[9px] font-mono-tabular text-[#E5B85C] leading-snug">
                          {atlas.hotspots.length} puntos · {atlas.ecgExamples.length} trazados
                        </span>
                      </div>
                    </div>
                    {onPinToBoard && (
                      <button
                        type="button"
                        onClick={() =>
                          onPinToBoard({
                            kind: 'fundamental_atlas',
                            title: `Atlas ${atlas.number} · ${atlas.title}`,
                            atlasId: atlas.id,
                          })
                        }
                        title={`Sacar "${atlas.title}" a la pizarra`}
                        className="shrink-0 min-h-[28px] px-2 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-[10px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Pin className="w-3 h-3" aria-hidden="true" />
                        Sacar
                      </button>
                    )}
                  </div>
                ))}
                {filteredAtlases.length === 0 && (
                  <div className="py-4 text-center text-[11px] text-[#889DBB]">
                    No se encontraron atlas con "{atlasQuery}".
                  </div>
                )}
              </div>
            </div>

            <ClinicalAnatomyAtlas initialTab="electrodes" />
          </div>
        )}

        {activeTab === 'measures' && (
          <div className="space-y-2">
            {onPinToBoard && (
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'rhythm_guide',
                      title: 'Laminilla · Lectura del Ritmo',
                    })
                  }
                  className="w-full min-h-[34px] px-3 border border-[#38BDF8] bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 text-[#38BDF8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ListChecks className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Sacar Laminilla · Lectura del Ritmo</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'measures',
                      title: 'Medidas P–QRS–T',
                    })
                  }
                  className="w-full min-h-[34px] px-3 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sacar Medidas a la pizarra</span>
                </button>
              </div>
            )}
            <EcgWaveMeasurementsCard />
          </div>
        )}
      </div>
    </aside>
  );
};
