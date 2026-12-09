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
  {
    id: 'evo_pericarditis_stages',
    title: 'Estadios Clásicos I–IV de la Pericarditis Aguda y Miopericarditis',
    pathology: 'Inflamación Pericárdica Evolutiva',
    description:
      'Secuencia temporal descrita por Spodick desde la elevación cóncava difusa del ST con descenso del PR (Estadio I) hasta la normalización completa del trazado (Estadio IV), diferenciando la extensión subepicárdica en miopericarditis.',
    stages: [
      {
        stageLabel: 'Estadio I · Lesión Subepicárdica Difusa (Horas–Días 1–3)',
        timeOffsetLabel: 'Día 1',
        ecgId: 'ECG-681',
        clinicalNote:
          'Elevación cóncava del ST ("en guirnalda") en la mayoría de derivaciones con descenso del segmento PR (elevación recíproca en aVR).',
      },
      {
        stageLabel: 'Estadio II · Pseudonormalización y Aplanamiento de T',
        timeOffsetLabel: 'Día 4–7',
        ecgId: 'ECG-656',
        clinicalNote:
          'El segmento ST retorna hacia la línea isoeléctrica mientras las ondas T pierden amplitud y se aplanan de forma generalizada.',
      },
      {
        stageLabel: 'Estadio III · Inversión Difusa de la Onda T',
        timeOffsetLabel: 'Semana 2–3',
        ecgId: 'ECG-661',
        clinicalNote:
          'Inversión simétrica difusa de la onda T sin ondas Q patológicas ni pérdida de onda R; puede persistir semanas antes de resolverse.',
      },
      {
        stageLabel: 'Estadio IV · Resolución y Normalización Basal',
        timeOffsetLabel: 'Semana 6',
        ecgId: 'ECG-666',
        clinicalNote:
          'Recuperación completa de la polaridad positiva de las ondas T con retorno al trazado basal sin secuelas de necrosis.',
      },
      {
        stageLabel: 'Variante · Miopericarditis con Afectación Miocárdica',
        timeOffsetLabel: 'Con elevación de troponina',
        ecgId: 'ECG-670',
        clinicalNote:
          'Elevación cóncava del ST asociada a taquicardia sinusal y ectopia ventricular frecuente por compromiso inflamatorio miocárdico.',
      },
    ],
  },
  {
    id: 'evo_accessory_pathways',
    title: 'Espectro Electrofisiológico de las Vías Accesorias (WPW, TRAV y Coumel)',
    pathology: 'Circuitos de Macro-Reentrada Auriculoventricular',
    description:
      'Comparación del patrón basal de preexcitación con las distintas taquicardias mediadas por vía accesoria: ortodrómica típica, taquicardia incesante de Coumel (PJRT), antidrómica de QRS ancho y fibrilación auricular preexcitada.',
    stages: [
      {
        stageLabel: 'Basal · Preexcitación Manifiesta (WPW)',
        timeOffsetLabel: 'Ritmo sinusal',
        ecgId: 'ECG-584',
        clinicalNote:
          'Intervalo PR corto (< 120 ms), onda delta de empastamiento inicial y QRS ensanchado por fusión ventricular.',
      },
      {
        stageLabel: 'TRAV Ortodrómica Típica',
        timeOffsetLabel: 'RP\' corto (> 70 ms)',
        ecgId: 'ECG-535',
        clinicalNote:
          'Conducción anterógrada por el nodo AV (QRS estrecho) y retrógrada por la vía accesoria con P\' negativa inferior claramente separada del QRS.',
      },
      {
        stageLabel: 'PJRT de Coumel (Vía Lenta Decremental)',
        timeOffsetLabel: 'RP\' largo (incesante)',
        ecgId: 'ECG-520',
        clinicalNote:
          'Conducción retrógrada lenta posteroseptal que origina RP\' > P\'R con ondas P\' profundas y negativas en II, III y aVF.',
      },
      {
        stageLabel: 'TRAV Antidrómica',
        timeOffsetLabel: 'QRS ancho regular',
        ecgId: 'ECG-524',
        clinicalNote:
          'Conducción anterógrada por la vía accesoria (preexcitación máxima) y retrógrada por el nodo AV, indistinguible a simple vista de una TV.',
      },
      {
        stageLabel: 'Fibrilación Auricular Preexcitada (Alto Riesgo)',
        timeOffsetLabel: 'Emergencia (FBI)',
        ecgId: 'ECG-544',
        clinicalNote:
          'Ritmo irregularmente irregular, rápido y con QRS de anchura variable; los bloqueadores del nodo AV están estrictamente contraindicados.',
      },
    ],
  },
  {
    id: 'evo_extensive_atrial_mi',
    title: 'Extensión Territorial del Infarto Anterior y Compromiso Auricular',
    pathology: 'Oclusión Proximal de Descendente Anterior y Ramas Auriculares',
    description:
      'Espectro anatómico desde el compromiso septal localizado hasta el IAMCEST anterior extenso, el infarto auricular acompañante y la morfología extrema en lápida ("tombstoning").',
    stages: [
      {
        stageLabel: 'Territorio Septal Focal (V1–V2)',
        timeOffsetLabel: 'Oclusión rama septal',
        ecgId: 'ECG-591',
        clinicalNote:
          'Elevación del segmento ST limitada a V1–V2 con preservación relativa de derivaciones laterales altas.',
      },
      {
        stageLabel: 'IAMCEST Anterior Extenso (V1–V6, I, aVL)',
        timeOffsetLabel: 'Oclusión DA proximal',
        ecgId: 'ECG-597',
        clinicalNote:
          'Supradesnivel del ST extenso en todo el plano anterior y lateral alto acompañado de descenso especular marcado en cara inferior.',
      },
      {
        stageLabel: 'Infarto Auricular Concomitante (Signos de Liu)',
        timeOffsetLabel: 'Lesión auricular',
        ecgId: 'ECG-612',
        clinicalNote:
          'Desviación del segmento PR/PTa (> 0.5 mm en I/II/III), ondas P melladas y propensión a arritmias supraventriculares.',
      },
      {
        stageLabel: 'Patrón en Lápida ("Tombstoning")',
        timeOffsetLabel: 'Máximo riesgo transmural',
        ecgId: 'ECG-627',
        clinicalNote:
          'Fusión masiva del segmento ST con la porción terminal de la onda R formando un domo convexo de altísima mortalidad sin reperfusión inmediata.',
      },
    ],
  },
  {
    id: 'evo_metabolic_electrolyte_shifts',
    title: 'Descompensación Metabólica e Hiperpotasemia Progresiva hasta Paro',
    pathology: 'Acidosis Metabólica e Intoxicación Potásica Crítica',
    description:
      'Transición clínica desde la acidosis metabólica severa con redistribución extracelular de potasio hasta los estadios leve, moderado, sinusoidal premortem y fibrilación ventricular terminal.',
    stages: [
      {
        stageLabel: 'Fase 1 · Acidosis Metabólica Severa',
        timeOffsetLabel: 'pH 7.04',
        ecgId: 'ECG-653',
        clinicalNote:
          'Taquicardia sinusal compensadora, acortamiento relativo del umbral de repolarización y ondas T acuminadas incipientes por salida celular de K+.',
      },
      {
        stageLabel: 'Fase 2 · Hiperpotasemia Leve',
        timeOffsetLabel: 'K+ 5.7 mEq/L',
        ecgId: 'ECG-631',
        clinicalNote:
          'Ondas T simétricas, estrechas y picudas ("en tienda de campaña") manteniendo onda P normal y QRS estrecho.',
      },
      {
        stageLabel: 'Fase 3 · Hiperpotasemia Moderada',
        timeOffsetLabel: 'K+ 6.6 mEq/L',
        ecgId: 'ECG-635',
        clinicalNote:
          'Aplanamiento marcado de la onda P, prolongación del intervalo PR y ensanchamiento progresivo del complejo QRS.',
      },
      {
        stageLabel: 'Fase 4 · Patrón Sinusoidal Premortem',
        timeOffsetLabel: 'K+ 9.1 mEq/L',
        ecgId: 'ECG-693',
        clinicalNote:
          'Fusión completa QRS-ST-T en una oscilación sinusoidal continua que anuncia asistolia o FV inminente.',
      },
      {
        stageLabel: 'Fase 5 · Fibrilación Ventricular Gruesa',
        timeOffsetLabel: 'Paro cardíaco',
        ecgId: 'ECG-698',
        clinicalNote:
          'Actividad eléctrica ventricular caótica desfibrilable que requiere RCP inmediata, descarga y estabilización de membrana con calcio IV.',
      },
    ],
  },
  {
    id: 'evo_hypokalemia_spectrum',
    title: 'Depleción Progresiva de Potasio hasta Torsades de Pointes',
    pathology: 'Hipopotasemia Moderada a Severa con Inestabilidad Ventricular',
    description:
      'Espectro electrocardiográfico desde el descenso incipiente del ST y onda U visible hasta la fusión T-U gigante, ectopia precoz y degeneración en taquicardia helicoidal.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Hipopotasemia Moderada (K+ 2.8 mEq/L)',
        timeOffsetLabel: 'K+ 2.8 mEq/L',
        ecgId: 'ECG-920',
        clinicalNote:
          'Aplanamiento inicial de la onda T, descenso leve del segmento ST y aparición de onda U prominente en V2–V4.',
      },
      {
        stageLabel: 'Estadio 2 · Hipopotasemia Severa con Ectopia Precoz',
        timeOffsetLabel: 'K+ 2.2 mEq/L',
        ecgId: 'ECG-908',
        clinicalNote:
          'Onda U supera ampliamente en amplitud a la onda T con aparición de posdespolarizaciones precoces y extrasistolia ventricular.',
      },
      {
        stageLabel: 'Estadio 3 · Hipopotasemia Crítica (Onda U Gigante)',
        timeOffsetLabel: 'K+ 2.0 mEq/L',
        ecgId: 'ECG-906',
        clinicalNote:
          'Depresión marcada del ST (-1.8 mm) y onda U gigante creando aparente prolongación extrema del intervalo QU.',
      },
      {
        stageLabel: 'Estadio 4 · Fusión T-U Extrema Post-Insulina',
        timeOffsetLabel: 'K+ 1.9 mEq/L',
        ecgId: 'ECG-907',
        clinicalNote:
          'Fusión casi completa entre onda T aplanada y U gigante con altísima vulnerabilidad a fenómeno R-sobre-U.',
      },
      {
        stageLabel: 'Estadio 5 · Tormenta de Torsades de Pointes',
        timeOffsetLabel: 'Complicación arrítmica',
        ecgId: 'ECG-993',
        clinicalNote:
          'Taquicardia ventricular polimórfica helicoidal pausa-dependiente que requiere sulfato de magnesio IV, reposición de K+ y desfibrilación si inestable.',
      },
    ],
  },
  {
    id: 'evo_inferior_rv_dressler',
    title: 'IAM Inferior-VD, Aneurisma Diafragmático y Síndrome de Dressler',
    pathology: 'Oclusión Proximal de Coronaria Derecha y Secuelas Tardías',
    description:
      'Historia natural desde el infarto inferior aislado y la extensión biventricular derecha hasta el remodelado aneurismático inferior o pericarditis autoinmune tardía (Dressler).',
    stages: [
      {
        stageLabel: 'Fase 1 · IAMCEST Inferior Agudo',
        timeOffsetLabel: 't = 2 h',
        ecgId: 'ECG-879',
        clinicalNote:
          'Elevación convexa del ST en II, III y aVF (III > II) con depresión especular marcada en I y aVL.',
      },
      {
        stageLabel: 'Fase 2 · Extensión Biventricular (IAM Inferior + VD)',
        timeOffsetLabel: 'Oclusión proximal ACD',
        ecgId: 'ECG-854',
        clinicalNote:
          'Supradesnivel concomitante en V1 acompañando al infarto inferior; contraindica vasodilatadores venosos por dependencia de precarga.',
      },
      {
        stageLabel: 'Fase 3 · Remodelado con Aneurisma Inferior Crónico',
        timeOffsetLabel: 'Mes 4',
        ecgId: 'ECG-864',
        clinicalNote:
          'Persistencia crónica de ondas Q profundas y elevación fija del ST en II, III y aVF sin cambios evolutivos agudos.',
      },
      {
        stageLabel: 'Fase 4 · Síndrome de Dressler Post-IAM',
        timeOffsetLabel: 'Semana 4',
        ecgId: 'ECG-867',
        clinicalNote:
          'Pericarditis inflamatoria tardía autoinmune con descenso del segmento PR y elevación cóncava difusa superpuesta a cicatriz previa.',
      },
    ],
  },
  {
    id: 'evo_pacemaker_emergencies',
    title: 'Estimulación Secuencial DDD y Emergencias de Marcapasos',
    pathology: 'Espectro de Normofunción a Disfunción Crítica del Generador',
    description:
      'Comparación clínica entre estimulación bicameral normofuncionante, fallos de captura y sensado, taquicardia en asa sin fin (PMT) y fallo electrónico desbocado ("runaway").',
    stages: [
      {
        stageLabel: 'Basal · Marcapasos Bicameral DDD Normofuncionante',
        timeOffsetLabel: 'Seguimiento normal',
        ecgId: 'ECG-996',
        clinicalNote:
          'Estimulación secuencial auricular y ventricular con captura 1:1 y sincronía auriculoventricular preservada.',
      },
      {
        stageLabel: 'Fallo 1 · Fallo de Captura Ventricular Intermitente',
        timeOffsetLabel: 'Umbral elevado',
        ecgId: 'ECG-997',
        clinicalNote:
          'Espículas de estimulación visibles a tiempo sin despolarización ventricular subsiguiente por microdesplazamiento o fibrosis del electrodo.',
      },
      {
        stageLabel: 'Fallo 2 · Fallo de Sensado (Infrasensado)',
        timeOffsetLabel: 'Riesgo R-sobre-T',
        ecgId: 'ECG-998',
        clinicalNote:
          'El generador ignora los complejos QRS propios y emite espículas asincrónicas fijas con riesgo de caer en período vulnerable.',
      },
      {
        stageLabel: 'Fallo 3 · Taquicardia Mediada por Marcapasos (PMT)',
        timeOffsetLabel: 'Asa sin fin DDD',
        ecgId: 'ECG-976',
        clinicalNote:
          'Retroconducción VA sensada como onda P que dispara estimulación ventricular al límite superior; revierte al colocar imán (modo DOO/VOO).',
      },
      {
        stageLabel: 'Emergencia · Marcapasos Desbocado ("Runaway")',
        timeOffsetLabel: 'Fallo crítico hardware',
        ecgId: 'ECG-979',
        clinicalNote:
          'Descarga acelerada y errática por agotamiento severo o daño electrónico del generador que requiere desconexión quirúrgica urgente.',
      },
    ],
  },
  {
    id: 'evo_chagas_conduction',
    title: 'Evolución del Daño Miocárdico y de Conducción en Enfermedad de Chagas',
    pathology: 'Miocardiopatía Chagásica Crónica',
    description:
      'Progresión típica de la fibrosis chagásica desde disfunción sinusal y bloqueo bifascicular hasta alta carga arrítmica ventricular, bloqueo trifascicular y bloqueo AV completo.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Disfunción Sinusal + BRDHH + HBAI Inicial',
        timeOffsetLabel: 'Fase temprana',
        ecgId: 'ECG-947',
        clinicalNote:
          'Bradicardia relativa combinada con bloqueo completo de rama derecha y hemibloqueo anterior izquierdo (-58°).',
      },
      {
        stageLabel: 'Estadio 2 · Miocardiopatía Chagásica con Ectopia Ventricular',
        timeOffsetLabel: 'Fase intermedia',
        ecgId: 'ECG-945',
        clinicalNote:
          'Tríada clásica de Chagas: BRDHH + HBAI + extrasistolia ventricular frecuente por focos fibrosos inferolaterales y apicales.',
      },
      {
        stageLabel: 'Estadio 3 · Bloqueo Trifascicular Verdadero (Mobitz II)',
        timeOffsetLabel: 'Fase avanzada',
        ecgId: 'ECG-814',
        clinicalNote:
          'Aparición de bloqueos súbitos 3:2 en el fascículo posterior único restante, con indicación urgente de marcapasos definitivo.',
      },
      {
        stageLabel: 'Estadio 4 · Bloqueo AV Completo Establecido',
        timeOffsetLabel: 'Fase terminal conducción',
        ecgId: 'ECG-827',
        clinicalNote:
          'Disociación AV completa con escape ventricular o hisiano lento independiente de la actividad auricular.',
      },
    ],
  },
  {
    id: 'evo_cardiac_memory_vs_ischemia',
    title: 'Memoria Cardíaca de Chatterjee frente a Isquemia Subendocárdica',
    pathology: 'Diagnóstico Diferencial de Inversión Profunda de Ondas T',
    description:
      'Secuencia docente para distinguir la inversión de T benigna post-estimulación o post-BRIHH intermitente (T positiva en I/aVL) de la isquemia multivaso real.',
    stages: [
      {
        stageLabel: 'Fase 1 · Estimulación Apical Crónica de VD (Marcapasos VVI)',
        timeOffsetLabel: 'Durante estimulación',
        ecgId: 'ECG-995',
        clinicalNote:
          'Activación ventricular anómala desde el ápex derecho que induce remodelado eléctrico transitorio de canales de potasio.',
      },
      {
        stageLabel: 'Fase 2 · Memoria Cardíaca Post-Estimulación (T+ en aVL/I)',
        timeOffsetLabel: 'Tras recuperar ritmo propio',
        ecgId: 'ECG-939',
        clinicalNote:
          'Ondas T profundamente negativas en V2–V4 y cara inferior imitando isquemia, pero con T claramente positiva en I y aVL (criterio de Shvilkin).',
      },
      {
        stageLabel: 'Fase 3 · Memoria Cardíaca Post-BRIHH Intermitente',
        timeOffsetLabel: 'Variante post-bloqueo',
        ecgId: 'ECG-941',
        clinicalNote:
          'Persistencia transitoria de ondas T negativas en precordiales derechas y medias siguiendo la polaridad del QRS bloqueado previo.',
      },
      {
        stageLabel: 'Contraste · Isquemia Subendocárdica Circunferencial Real',
        timeOffsetLabel: 'SCASEST alto riesgo',
        ecgId: 'ECG-846',
        clinicalNote:
          'A diferencia de la memoria cardíaca, cursa con depresión horizontal difusa del ST en ≥ 6 derivaciones, ascenso en aVR y clínica anginosa.',
      },
    ],
  },
];
