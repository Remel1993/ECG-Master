import { EcgTemporalSequence } from '../../types/ecg';

export const ECG_TEMPORAL_SEQUENCES: EcgTemporalSequence[] = [
  {
    id: 'evo_anterior_stemi',
    title: 'Evolución Cronológica del Infarto Anterior (IAMCEST)',
    pathology: 'Oclusión Proximal de Arteria Descendente Anterior',
    description:
      'Progresión fisiopatológica completa desde las ondas T hiperagudas de los primeros minutos hasta la cicatriz crónica con ondas Q patológicas, incluyendo la fase en lápida y la respuesta electrocardiográfica a la reperfusión.',
    stages: [
      {
        stageLabel: 'Fase 1 · Hiperaguda (0–30 min)',
        timeOffsetLabel: 't = 15 min',
        ecgId: 'ECG-263',
        clinicalNote:
          'Ondas T altas, anchas y asimétricas en V2–V4 antes de establecerse un supradesnivel franco del ST. Ventana de máxima salvación miocárdica.',
      },
      {
        stageLabel: 'Fase 2 · Aguda Establecida (1–4 h)',
        timeOffsetLabel: 't = 2 h',
        ecgId: 'ECG-276',
        clinicalNote:
          'Elevación convexa del segmento ST en derivaciones anteriores V1–V4 con descenso recíproco especular en cara inferior.',
      },
      {
        stageLabel: 'Fase 3 · Lesión Transmural Severa ("Tombstoning")',
        timeOffsetLabel: 't = 4 h (sin reperfusión)',
        ecgId: 'ECG-279',
        clinicalNote:
          'Fusión del punto J y el vértice del segmento ST por encima de la onda R formando morfología en lápida; marcador de extenso territorio en riesgo.',
      },
      {
        stageLabel: 'Fase 4 · Reperfusión Exitosa (Post-ICP)',
        timeOffsetLabel: 't = 6 h',
        ecgId: 'ECG-314',
        clinicalNote:
          'Descenso > 50 % de la elevación del ST acompañado de inversión terminal o bifásica de la onda T por recuperación del flujo epicárdico.',
      },
      {
        stageLabel: 'Fase 5 · Subaguda (24–72 h)',
        timeOffsetLabel: 't = 48 h',
        ecgId: 'ECG-313',
        clinicalNote:
          'Aparición de complejos QS profundos por necrosis transmural establecida e inversión simétrica profunda de la onda T.',
      },
      {
        stageLabel: 'Fase 6 · Crónica / Cicatriz Miocárdica',
        timeOffsetLabel: 't > 4 semanas',
        ecgId: 'ECG-317',
        clinicalNote:
          'Regreso del segmento ST y de la onda T hacia la línea basal con persistencia permanente de ondas Q patológicas en V1–V4.',
      },
    ],
  },
  {
    id: 'evo_hyperkalemia',
    title: 'Progresión Electrocardiográfica de la Hiperpotasemia',
    pathology: 'Toxicidad Progresiva por Potasio Sérico',
    description:
      'Secuencia dosis-dependiente de la despolarización del potencial de membrana en reposo por elevación progresiva del potasio extracelular hasta culminar en patrón sinusoidal y parada desfibrilable.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Hiperpotasemia Leve (K+ 5.5–6.0 mEq/L)',
        timeOffsetLabel: 'K+ 5.7 mEq/L',
        ecgId: 'ECG-341',
        clinicalNote:
          'Aceleración de la repolarización fase 3: ondas T altas, simétricas, picudas y de base estrecha ("en tienda de campaña") en precordiales.',
      },
      {
        stageLabel: 'Estadio 2 · Hiperpotasemia Moderada (K+ 6.5–7.0 mEq/L)',
        timeOffsetLabel: 'K+ 6.6 mEq/L',
        ecgId: 'ECG-344',
        clinicalNote:
          'Aplanamiento progresivo de la onda P, prolongación del intervalo PR y ensanchamiento inicial del complejo QRS.',
      },
      {
        stageLabel: 'Estadio 3 · Hiperpotasemia Grave (K+ 7.5–8.0 mEq/L)',
        timeOffsetLabel: 'K+ 7.9 mEq/L',
        ecgId: 'ECG-347',
        clinicalNote:
          'Desaparición de la onda P (ritmo sinoventricular) y ensanchamiento marcado del QRS (> 160 ms) que se fusiona con la onda T.',
      },
      {
        stageLabel: 'Estadio 4 · Patrón Sinusoidal Premortem (K+ > 8.5 mEq/L)',
        timeOffsetLabel: 'K+ 8.8 mEq/L',
        ecgId: 'ECG-350',
        clinicalNote:
          'Onda continua bifásica lisa tipo sinusoidal por retraso extremo de la conducción intraventricular. Riesgo inminente de asistolia o FV.',
      },
      {
        stageLabel: 'Estadio 5 · Desenlace en Fibrilación Ventricular',
        timeOffsetLabel: 'Paro Cardíaco',
        ecgId: 'ECG-441',
        clinicalNote:
          'Desorganización eléctrica total con actividad ventricular caótica desfibrilable que exige RCP, desfibrilación y gluconato cálcico IV inmediato.',
      },
    ],
  },
  {
    id: 'evo_avb_progression',
    title: 'Degradación Progresiva de la Conducción Auriculoventricular',
    pathology: 'Enfermedad Degenerativa del Sistema de Conducción',
    description:
      'Evolución desde el retraso nodal simple hasta el fallo completo de la conducción infranodal que requiere implante de marcapasos definitivo.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Bloqueo AV de Primer Grado',
        timeOffsetLabel: 'Mes 0',
        ecgId: 'ECG-196',
        clinicalNote:
          'Todas las ondas P conducen con relación 1:1, pero el intervalo PR supera de forma constante los 200 ms (220 ms).',
      },
      {
        stageLabel: 'Estadio 2 · Bloqueo AV 2.º Grado Mobitz I',
        timeOffsetLabel: 'Mes 6',
        ecgId: 'ECG-202',
        clinicalNote:
          'Alargamiento progresivo del PR en cada latido hasta que una onda P no conduce (fenómeno de Wenckebach), con acortamiento del R-R previo a la pausa.',
      },
      {
        stageLabel: 'Estadio 3 · Bloqueo AV 2.º Grado Mobitz II',
        timeOffsetLabel: 'Mes 12',
        ecgId: 'ECG-206',
        clinicalNote:
          'Intervalos PR constantes seguidos de fallas súbitas de conducción sin aviso previo; localización típicamente infranodal.',
      },
      {
        stageLabel: 'Estadio 4 · Bloqueo AV 2:1',
        timeOffsetLabel: 'Mes 15',
        ecgId: 'ECG-209',
        clinicalNote:
          'Solo la mitad de las ondas P sinusales despolarizan los ventrículos, generando bradicardia sintomática significativa.',
      },
      {
        stageLabel: 'Estadio 5 · Bloqueo AV Completo (3.º Grado)',
        timeOffsetLabel: 'Urgencia',
        ecgId: 'ECG-217',
        clinicalNote:
          'Disociación AV total: aurículas y ventrículos laten de manera independiente con ritmo de escape ventricular lento de QRS ancho (32 lpm).',
      },
    ],
  },
  {
    id: 'evo_wellens_stemi',
    title: 'Síndrome de Wellens y Oclusión Dinámica de la DA',
    pathology: 'Suboclusión Crítica Proximal de Descendente Anterior',
    description:
      'Evolución clásica del patrón de Wellens tras un episodio de angina ya resuelto: transición de ondas T bifásicas (tipo A) a ondas T invertidas profundas (tipo B) y riesgo de reoclusión si no se revasculariza.',
    stages: [
      {
        stageLabel: 'Fase 1 · Patrón de Wellens Tipo A (Temprano)',
        timeOffsetLabel: 't = 2 h post-dolor',
        ecgId: 'ECG-327',
        clinicalNote:
          'Ondas T bifásicas (componente inicial positivo seguido de deflexión negativa profunda) en V2–V3 sin ondas Q ni pérdida de R.',
      },
      {
        stageLabel: 'Fase 2 · Patrón de Wellens Tipo B (Evolucionado)',
        timeOffsetLabel: 't = 12 h',
        ecgId: 'ECG-330',
        clinicalNote:
          'Ondas T profundamente invertidas y simétricas en V2–V3 (y a menudo V4), signo de estenosis crítica proximal de la DA.',
      },
      {
        stageLabel: 'Fase 3 · Pseudonormalización (Reisquemia)',
        timeOffsetLabel: 'Recidiva del dolor',
        ecgId: 'ECG-322',
        clinicalNote:
          'Las ondas T previamente invertidas se vuelven abruptamente positivas durante un nuevo episodio anginoso: señal de reoclusión inminente.',
      },
      {
        stageLabel: 'Fase 4 · IAMCEST Anterior Franco',
        timeOffsetLabel: 'Oclusión total',
        ecgId: 'ECG-276',
        clinicalNote:
          'Elevación convexa del ST en V1–V4 al completarse la trombosis coronaria si no se intervino precozmente.',
      },
    ],
  },
  {
    id: 'evo_cardiac_arrest',
    title: 'Cascada Arrítmica hacia Paro Cardíaco Desfibrilable',
    pathology: 'Inestabilidad Eléctrica Ventricular Aguda',
    description:
      'Secuencia crítica en monitorización de UCI/Urgencias desde el fenómeno R-sobre-T hasta la fibrilación ventricular fina y el deterioro final a asistolia sin soporte.',
    stages: [
      {
        stageLabel: 'Fase 1 · Fenómeno R-sobre-T',
        timeOffsetLabel: 't = 0 s',
        ecgId: 'ECG-129',
        clinicalNote:
          'Extrasístole ventricular muy precoz que cae sobre la rama descendente de la onda T previa (período vulnerable de repolarización heterogénea).',
      },
      {
        stageLabel: 'Fase 2 · Taquicardia Ventricular Monomórfica',
        timeOffsetLabel: 't = 10 s',
        ecgId: 'ECG-157',
        clinicalNote:
          'Circuito de reentrada ventricular sostenido rápido con complejos anchos regulares y pérdida progresiva de gasto cardíaco.',
      },
      {
        stageLabel: 'Fase 3 · Fibrilación Ventricular Gruesa',
        timeOffsetLabel: 't = 45 s',
        ecgId: 'ECG-441',
        clinicalNote:
          'Múltiples frentes de onda caóticos de alta amplitud (> 0.5 mV). Máxima probabilidad de éxito con desfibrilación temprana.',
      },
      {
        stageLabel: 'Fase 4 · Fibrilación Ventricular Fina',
        timeOffsetLabel: 't = 5 min',
        ecgId: 'ECG-445',
        clinicalNote:
          'Depleción de ATP miocárdico con caída marcada del voltaje fibrilatorio (< 0.2 mV), fácilmente confundible con asistolia.',
      },
      {
        stageLabel: 'Fase 5 · Asistolia Terminal',
        timeOffsetLabel: 't > 8 min',
        ecgId: 'ECG-465',
        clinicalNote:
          'Ausencia absoluta de despolarización ventricular; ritmo no desfibrilable que requiere RCP de alta calidad y adrenalina IV.',
      },
    ],
  },
  {
    id: 'evo_hypothermia',
    title: 'Hipotermia Sistémica Progresiva y Onda J de Osborn',
    pathology: 'Enfriamiento Central Progresivo (< 35 °C a < 28 °C)',
    description:
      'Correlación entre descenso de temperatura central, bradicardia sinusal progresiva, prolongación de todos los intervalos y crecimiento proporcional de la deflexión J positiva.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Hipotermia Leve (34.5 °C)',
        timeOffsetLabel: '34.5 °C',
        ecgId: 'ECG-374',
        clinicalNote:
          'Bradicardia sinusal discreta, prolongación leve de intervalos e incipiente elevación del punto J en derivaciones precordiales e inferiores.',
      },
      {
        stageLabel: 'Estadio 2 · Hipotermia Moderada (31.5 °C)',
        timeOffsetLabel: '31.5 °C',
        ecgId: 'ECG-375',
        clinicalNote:
          'Bradicardia más acentuada (42 lpm), PR y QTc prolongados con onda J de Osborn bien delimitada en V4–V6 y II.',
      },
      {
        stageLabel: 'Estadio 3 · Hipotermia Grave (28.5 °C)',
        timeOffsetLabel: '28.5 °C',
        ecgId: 'ECG-376',
        clinicalNote:
          'Bradicardia extrema (32 lpm), onda J gigante ("joroba de camello") y altísima vulnerabilidad a fibrilación ventricular ante manipulación brusca.',
      },
      {
        stageLabel: 'Estadio 4 · Fibrilación Ventricular por Hipotermia',
        timeOffsetLabel: '< 28 °C / Complicación',
        ecgId: 'ECG-447',
        clinicalNote:
          'FV fina refractaria a desfibrilaciones repetidas hasta alcanzar recalentamiento activo central por encima de 30 °C.',
      },
    ],
  },
];
