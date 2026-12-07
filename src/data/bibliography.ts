import { BibliographyRule, BibliographySource, MegaCategoryId } from '../types/ecg';

export interface MegaCategoryMeta {
  id: MegaCategoryId;
  code: string;
  label: string;
  shortLabel: string;
  description: string;
  accentColor: string;
}

export const MEGA_CATEGORY_META: MegaCategoryMeta[] = [
  {
    id: 'sinusales',
    code: 'A',
    label: 'Ritmos Sinusales y Disfunción del Nodo SA',
    shortLabel: 'Sinusales',
    description: 'Automatismo fisiológico del nodo sinoauricular, arritmia respiratoria, pausas, bloqueos de salida y enfermedad del seno.',
    accentColor: '#00F068',
  },
  {
    id: 'supraventriculares',
    code: 'B',
    label: 'Arritmias Auriculares y Supraventriculares',
    shortLabel: 'Supraventriculares',
    description: 'Ectopias auriculares, taquicardias focales y multifocales, flutter típico/atípico, fibrilación auricular, TRNAV, TRAV y ritmos de la unión.',
    accentColor: '#38BDF8',
  },
  {
    id: 'ventriculares',
    code: 'C',
    label: 'Arritmias Ventriculares',
    shortLabel: 'Ventriculares',
    description: 'Extrasístoles aisladas, bigeminismo, trigeminismo, dupletas, TV monomórfica/polimórfica, Torsades de Pointes, FV, RIVA y escape.',
    accentColor: '#EF4444',
  },
  {
    id: 'bloqueos_av',
    code: 'D',
    label: 'Bloqueos Auriculoventriculares',
    shortLabel: 'Bloqueos AV',
    description: 'Retardo nodal AV de primer grado, Mobitz I (Wenckebach), Mobitz II, bloqueo avanzado 3:1 y bloqueo AV completo de tercer grado.',
    accentColor: '#F59E0B',
  },
  {
    id: 'conduccion_ramas',
    code: 'E',
    label: 'Bloqueos de Rama, Fasciculares y Preexcitación',
    shortLabel: 'Ramas y WPW',
    description: 'BRDHH, BRIHH, hemibloqueos anterior y posterior, bloqueos bi/trifasciculares, retraso inespecífico y patrón de Wolff-Parkinson-White.',
    accentColor: '#A78BFA',
  },
  {
    id: 'coronarios_isquemia',
    code: 'F',
    label: 'Síndromes Coronarios e Isquemia Miocárdica',
    shortLabel: 'Isquemia / SCA',
    description: 'Isquemia subendocárdica, IAMCEST anterior/anterolateral/lateral alto/inferior/inferolateral/posterior y del VD, IAM subagudo, SCASEST, Prinzmetal, reperfusión, Wellens, De Winter y T hiperagudas.',
    accentColor: '#FB7185',
  },
  {
    id: 'sindromes_especiales',
    code: 'G',
    label: 'Síndromes Eléctricos y Patrones Especiales',
    shortLabel: 'Síndromes',
    description: 'Pericarditis aguda, Brugada tipo 1, QT largo/corto, repolarización precoz, Takotsubo, S1Q3T3, alternancia eléctrica, épsilon e hipertrofias/crecimientos.',
    accentColor: '#2DD4BF',
  },
  {
    id: 'electrolitos_metabolicos',
    code: 'H',
    label: 'Alteraciones Electrolíticas, Metabólicas y Fármacos',
    shortLabel: 'Electrolitos',
    description: 'Hiper e hipopotasemia, hiper e hipocalcemia, hipomagnesemia, onda J de Osborn en hipotermia y efecto digitálico.',
    accentColor: '#FBBF24',
  },
  {
    id: 'paro_marcapasos',
    code: 'I',
    label: 'Paro Cardiorrespiratorio y Marcapasos',
    shortLabel: 'Marcapasos / Paro',
    description: 'Estimulación AAI, VVI y DDD, fallos de captura y sensado, asistolia, actividad eléctrica sin pulso (AESP) y ritmo agónico.',
    accentColor: '#F97316',
  },
  {
    id: 'artefactos_simulaciones',
    code: 'J',
    label: 'Artefactos Técnicos y Errores de Registro',
    shortLabel: 'Artefactos',
    description: 'Temblor muscular o movimiento, interferencia de red eléctrica (60 Hz), inversión de electrodos LA/RA y electrodo suelto.',
    accentColor: '#94A3B8',
  },
];

export const BIBLIOGRAPHY_SOURCES: BibliographySource[] = [
  {
    id: 'velez',
    type: 'Libro de ECG',
    title: 'Pautas de Electrocardiografía (ECG)',
    author: 'Dr. D. Vélez Rodríguez',
    edition: 'Edición clínica de referencia en español',
    year: 'Ed. Marbán',
    chapters: [
      'Fundamentos electrofisiológicos y derivaciones',
      'Ritmo sinusal y arritmias supraventriculares',
      'Arritmias ventriculares y preexcitación',
      'Bloqueos AV, bloqueos de rama y hemibloqueos',
      'Isquemia, lesión, necrosis y alteraciones electrolíticas',
      'Electrocardiografía de marcapasos',
    ],
    topics: ['derivaciones', 'ritmo sinusal', 'arritmias', 'bloqueos', 'isquemia', 'marcapasos', 'electrolitos'],
    notes: 'Base estructural para morfología clásica, hemibloqueos, crecimiento auricular/ventricular, electrolitos y modos de marcapasos.',
  },
  {
    id: 'dubin',
    type: 'Libro de ECG',
    title: 'Interpretación de ECG (Rapid Interpretation of EKG\'s)',
    author: 'Dale Dubin, MD',
    edition: '6.ª Edición',
    year: '2000',
    chapters: [
      'Principios básicos, vectores y derivaciones',
      'Frecuencia y ritmo (Regla del conteo regresivo 300–150–100–75–60–50)',
      'Eje eléctrico',
      'Hipertrofias auriculares y ventriculares',
      'Bloqueos AV y de rama',
      'Isquemia, infarto y miscelánea',
    ],
    topics: ['frecuencia', 'conteo regresivo', 'regla 300', 'regla 1500', 'eje', 'hipertrofia', 'bloqueos', 'marcapasos', 'qt', 'ondas u'],
    notes: 'Enfoque didáctico escalonado para cálculo rápido de frecuencia por conteo regresivo (300–150–100–75–60–50 lpm), eje, regla del QT > 50% R-R, onda U y lectura sistemática.',
  },
  {
    id: 'castellano',
    type: 'Libro de ECG',
    title: 'Electrocardiografía Clínica',
    author: 'Carlos Castellano, Miguel Ángel Pérez de Juan, Francisco Attie',
    edition: '2.ª Edición',
    year: '2004',
    chapters: [
      'Electrocardiograma normal y crecimiento de cavidades',
      'Trastornos de la conducción intraventricular',
      'Cardiopatía isquémica y síndromes coronarios',
      'Arritmias supraventriculares y ventriculares',
      'Canalopatías, pericarditis, electrolitos y marcapasos',
    ],
    topics: ['crecimiento auricular', 'hemibloqueos', 'cardiopatia isquemica', 'pericarditis', 'brugada', 'marcapasos'],
    notes: 'Referencia clínica hispanoamericana para bloqueos fasciculares, cambios recíprocos coronarios, pericarditis vs IAM y marcapasos.',
  },
  {
    id: 'aha_acls',
    type: 'Manual de Emergencias',
    title: 'ACLS Provider Manual & Guidelines for CPR and Emergency Cardiovascular Care',
    author: 'American Heart Association (AHA)',
    edition: 'Guías 2020 / Actualizaciones ECC',
    year: '2020–2025',
    chapters: [
      'Paro cardíaco adulto: FV/TV sin pulso vs Asistolia/AESP',
      'Bradicardia con pulso',
      'Taquicardia con pulso (estable e inestable)',
      'Circunstancias especiales: Hiperpotasemia, Hipotermia, Torsades',
    ],
    topics: ['paro cardiaco', 'fv', 'tv', 'bradicardia', 'taquicardia', 'aesp', 'asistolia', 'hiperpotasemia'],
    notes: 'Marco educativo de referencia para algoritmos de emergencia, ritmos desfibrilables vs no desfibrilables y prioridades de estabilización.',
  },
  {
    id: 'esc_acs_2023',
    type: 'Guía Clínica Internacional',
    title: '2023 ESC Guidelines for the Management of Acute Coronary Syndromes',
    author: 'European Society of Cardiology (ESC) Task Force',
    edition: 'European Heart Journal',
    year: '2023',
    chapters: [
      'Diagnóstico inicial e interpretación ECG en dolor torácico agudo',
      'IAMCEST y equivalentes de oclusión coronaria aguda',
      'SCASEST e isquemia subendocárdica',
      'Infarto de ventrículo derecho y cara posterior',
    ],
    topics: ['iamcest', 'scasest', 'de winter', 'wellens', 'bri', 'vd', 'posterior'],
    notes: 'Criterios actuales de elevación del ST, equivalentes de oclusión (De Winter, Wellens, BRI/Sgarbossa) y derivaciones adicionales (V3R-V4R, V7-V9).',
  },
  {
    id: 'esc_afib_2024',
    type: 'Guía Clínica Internacional',
    title: '2024 ESC Guidelines for the Management of Atrial Fibrillation',
    author: 'European Society of Cardiology (ESC) / EACTS',
    edition: 'European Heart Journal',
    year: '2024',
    chapters: [
      'Definición y documentación ECG de fibrilación auricular',
      'Diagnóstico diferencial con flutter auricular y taquicardias auriculares',
      'Control de frecuencia y ritmo',
    ],
    topics: ['fibrilacion auricular', 'flutter', 'auricular', 'anticoagulacion'],
    notes: 'Referencia internacional para criterios diagnósticos de FA en trazado de 12 derivaciones o tira de ritmo ≥ 30 s.',
  },
  {
    id: 'esc_svt_2019',
    type: 'Guía Clínica Internacional',
    title: '2019 ESC Guidelines for the Management of Patients with Supraventricular Tachycardia',
    author: 'European Society of Cardiology (ESC)',
    edition: 'European Heart Journal',
    year: '2019',
    chapters: [
      'Clasificación de taquicardias de QRS estrecho',
      'TRNAV (AVNRT), TRAV (AVRT) y síndrome de WPW',
      'Taquicardia auricular focal, multifocal y de la unión',
    ],
    topics: ['tsv', 'trnav', 'trav', 'wpw', 'tam', 'taquicardia union'],
    notes: 'Diferenciación basada en relación RP/PR, pseudo-r\' en V1, pseudo-S inferior y contraindicaciones nodales en FA preexcitada.',
  },
  {
    id: 'esc_va_2022',
    type: 'Guía Clínica Internacional',
    title: '2022 ESC Guidelines for Ventricular Arrhythmias and Sudden Cardiac Death',
    author: 'European Society of Cardiology (ESC)',
    edition: 'European Heart Journal',
    year: '2022',
    chapters: [
      'Diagnóstico diferencial de taquicardias de QRS ancho',
      'Canalopatías: Síndrome de Brugada, QT Largo, QT Corto',
      'Miocardiopatías: Displasia Arritmogénica del VD (ondas Épsilon)',
    ],
    topics: ['tv', 'torsades', 'brugada', 'qt largo', 'qt corto', 'epsilon', 'qrs ancho'],
    notes: 'Estándar internacional para estratificación diagnóstica de taquicardias ventriculares y síndromes arrítmicos hereditarios.',
  },
  {
    id: 'esc_pacing_2021',
    type: 'Guía Clínica Internacional',
    title: '2021 ESC Guidelines on Cardiac Pacing and Cardiac Resynchronization Therapy',
    author: 'European Society of Cardiology (ESC) / EHRA',
    edition: 'European Heart Journal',
    year: '2021',
    chapters: [
      'Disfunción del nodo sinusal y pausas sinusales',
      'Bloqueos AV adquiridos y trastornos de conducción',
      'Modos de estimulación AAI, VVI, DDD y disfunción de marcapasos',
    ],
    topics: ['marcapasos', 'aai', 'vvi', 'ddd', 'bloqueo av', 'nodo sinusal enfermo'],
    notes: 'Referencia oficial para indicaciones de estimulación permanente, sincronía AV y análisis de captura/sensado.',
  },
  {
    id: 'aha_acCF_hrs_std',
    type: 'Guía Clínica Internacional',
    title: 'AHA/ACCF/HRS Recommendations for the Standardization and Interpretation of the ECG',
    author: 'Surawicz B, Kligfield P, Mason JW, et al. (AHA/ACCF/HRS)',
    edition: 'Circulation / JACC Consensus Series',
    year: '2007–2009',
    chapters: [
      'Estandarización técnica, artefactos y colocación de electrodos',
      'Trastornos de conducción intraventricular (BRD, BRI, HBAI, HBPI)',
      'Segmento ST, onda T, onda U e intervalo QT',
      'Hipertrofias y crecimiento de cavidades',
    ],
    topics: ['estandarizacion', 'artefactos', 'inversion electrodos', 'ramas', 'hemibloqueos', 'qt', 'hipertrofia'],
    notes: 'Estándar técnico de ingeniería biomédica y cardiología para anchos de banda (0.05–150 Hz), derivaciones, artefactos y criterios diagnósticos.',
  },
];

export function getBibliographySourceById(id: string): BibliographySource | undefined {
  return BIBLIOGRAPHY_SOURCES.find((s) => s.id === id);
}

export const BIBLIOGRAPHY_CLINICAL_RULES: BibliographyRule[] = [
  {
    id: 'rule_hr_countdown',
    title: 'Regla del Conteo Regresivo para FC (300 – 150 – 100 – 75 – 60 – 50)',
    category: 'Cálculo de Frecuencia Cardíaca',
    sourceId: 'dubin',
    chapterRef: 'Frecuencia y ritmo (Interpretación rápida de la FC a 25 mm/s)',
    summary:
      'Método clásico descrito por Dale Dubin para estimar al instante la frecuencia cardíaca en ritmos regulares mediante una secuencia decreciente asignada a cada línea vertical gruesa (cuadro grande de 5 mm = 200 ms) a partir de una onda R de referencia.',
    steps: [
      '1. Localiza una onda R cuyo pico coincida sobre una línea vertical gruesa del papel milimetrado (punto de partida "0").',
      '2. Avanza hacia la derecha por cada línea gruesa sucesiva contando de forma regresiva la secuencia: "300 – 150 – 100 – 75 – 60 – 50" hasta alcanzar la siguiente onda R.',
      '3. Si la segunda onda R cae entre dos líneas gruesas, realiza ajuste fino interpolando por cuadros pequeños (1 mm): cada milímetro resta una fracción proporcional entre ambos valores (ej. entre 100 y 75 lpm cada mm equivale a 5 lpm; entre 75 y 60 lpm cada mm equivale a 3 lpm).',
    ],
    table: [
      { marker: '1.ª línea gruesa (1 CG)', value: '300 lpm', detail: '5 mm · R-R = 200 ms' },
      { marker: '2.ª línea gruesa (2 CG)', value: '150 lpm', detail: '10 mm · R-R = 400 ms' },
      { marker: '3.ª línea gruesa (3 CG)', value: '100 lpm', detail: '15 mm · R-R = 600 ms' },
      { marker: '4.ª línea gruesa (4 CG)', value: '75 lpm', detail: '20 mm · R-R = 800 ms' },
      { marker: '5.ª línea gruesa (5 CG)', value: '60 lpm', detail: '25 mm · R-R = 1000 ms' },
      { marker: '6.ª línea gruesa (6 CG)', value: '50 lpm', detail: '30 mm · R-R = 1200 ms' },
      { marker: '7.ª línea gruesa (7 CG)', value: '~43 lpm', detail: '35 mm · R-R = 1400 ms' },
    ],
    clinicalCaveat:
      'Válida únicamente en ritmos regulares a velocidad estándar de 25 mm/s. Si el trazado se registra a 50 mm/s, la secuencia regresiva por cuadro grande se duplica (600 – 300 – 200 – 150 – 120 – 100 lpm). En ritmos irregulares no debe usarse sobre un único R-R.',
  },
  {
    id: 'rule_hr_1500',
    title: 'Regla Exacta de los 1500 (Cuadros Pequeños / Milímetros)',
    category: 'Cálculo de Frecuencia Cardíaca',
    sourceId: 'velez',
    chapterRef: 'Fundamentos electrofisiológicos y cálculo preciso de intervalos',
    summary:
      'Calcula la frecuencia cardíaca exacta en ritmos regulares cuando la segunda onda R no coincide con una línea gruesa, aprovechando que a 25 mm/s transcurren 1500 mm (cuadros pequeños) en un minuto.',
    steps: [
      '1. Cuenta el número exacto de cuadros pequeños (1 mm = 0.04 s) entre los picos de dos ondas R consecutivas.',
      '2. Divide 1500 entre ese número de milímetros (FC = 1500 / mm).',
      '3. Para mayor rapidez, multiplica los cuadros grandes completos por 5 y suma los milímetros residuales.',
    ],
    table: [
      { marker: '12 mm (2.4 CG)', value: '125 lpm', detail: '1500 / 12 · R-R = 480 ms' },
      { marker: '16 mm (3.2 CG)', value: '~94 lpm', detail: '1500 / 16 · R-R = 640 ms' },
      { marker: '18 mm (3.6 CG)', value: '~83 lpm', detail: '1500 / 18 · R-R = 720 ms' },
      { marker: '22 mm (4.4 CG)', value: '~68 lpm', detail: '1500 / 22 · R-R = 880 ms' },
    ],
    clinicalCaveat:
      'Requiere regularidad R-R. A 50 mm/s la constante pasa de 1500 a 3000 mm/min (FC = 3000 / cuadros pequeños).',
  },
  {
    id: 'rule_hr_6sec',
    title: 'Regla de los 6 Segundos (30 Cuadros Grandes × 10)',
    category: 'Cálculo de Frecuencia Cardíaca',
    sourceId: 'castellano',
    chapterRef: 'Electrocardiograma normal y arritmias irregulares',
    summary:
      'Método estándar de referencia para estimar la frecuencia ventricular promedio en ritmos irregulares (fibrilación auricular, taquicardia auricular multifocal o extrasistolia frecuente).',
    steps: [
      '1. Delimita un segmento continuo de 30 cuadros grandes (150 mm = 6.0 segundos a 25 mm/s).',
      '2. Cuenta todos los complejos QRS completos contenidos dentro de ese tramo de 6 segundos.',
      '3. Multiplica el total de QRS por 10 para obtener la frecuencia ventricular promedio en latidos por minuto.',
    ],
    table: [
      { marker: '6 QRS en 30 CG', value: '60 lpm', detail: '6 × 10 · ritmo lento/normal' },
      { marker: '8 QRS en 30 CG', value: '80 lpm', detail: '8 × 10 · respuesta controlada' },
      { marker: '11 QRS en 30 CG', value: '110 lpm', detail: '11 × 10 · respuesta rápida' },
      { marker: '14 QRS en 30 CG', value: '140 lpm', detail: '14 × 10 · taquiarritmia' },
    ],
    clinicalCaveat:
      'Para mayor exactitud en tiras de 10 segundos completos (50 cuadros grandes) se multiplica el total de QRS por 6.',
  },
];

