import { EcgTemporalCategory, EcgTemporalSequence } from '../../types/ecg';

export const ECG_TEMPORAL_CATEGORIES: Array<{
  id: EcgTemporalCategory;
  label: string;
  shortLabel: string;
}> = [
  { id: 'isquemia', label: 'Isquemia e Infarto (SCACEST / SCASEST)', shortLabel: 'Isquemia / IAM' },
  { id: 'conduccion', label: 'Automatismo y Sistema de Conducción', shortLabel: 'Conducción' },
  { id: 'arritmias', label: 'Arritmias Supraventriculares y Ventriculares', shortLabel: 'Arritmias' },
  { id: 'pericardio_canalopatias', label: 'Pericardio, Canalopatías y TEP', shortLabel: 'Pericardio / Canalopatías' },
  { id: 'electrolitos_toxicidad', label: 'Electrolitos, Metabolismo y Toxicidad', shortLabel: 'Electrolitos / Fármacos' },
  { id: 'marcapasos', label: 'Dispositivos y Marcapasos', shortLabel: 'Marcapasos' },
];

export const ECG_TEMPORAL_SEQUENCES: EcgTemporalSequence[] = [
  // ===========================================================================
  // 1. ISQUEMIA E INFARTO (SCACEST / SCASEST)
  // ===========================================================================
  {
    id: 'evo_anterior_stemi',
    category: 'isquemia',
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
    id: 'evo_anterior_st_morphology',
    category: 'isquemia',
    title: 'Espectro Morfológico del ST en SCACEST Anterior (Sutil a Lápida)',
    pathology: 'Gradiente Morfológico de Lesión Subepicárdica',
    description:
      'Comparación progresiva de las distintas formas que adopta el segmento ST en la oclusión aguda de la DA: desde la elevación mínima limítrofe y el patrón cóncavo hasta la meseta horizontal, convexidad severa y lápida.',
    stages: [
      {
        stageLabel: 'Grado 1 · Elevación Mínima Limítrofe (~1 mm)',
        timeOffsetLabel: 'Inicio sutil',
        ecgId: 'ECG-1008',
        clinicalNote:
          'Elevación discreta de 0.9–1.3 mm en V2–V3 que exige comparar seriamente con el cuadro anginoso y derivaciones recíprocas para no pasar por alto un SCACEST incipiente.',
      },
      {
        stageLabel: 'Grado 2 · Segmento ST Cóncavo Precoz',
        timeOffsetLabel: 'Fase temprana',
        ecgId: 'ECG-1001',
        clinicalNote:
          'Concavidad superior preservada en V2–V4 que puede simular repolarización precoz o pericarditis, diferenciable por el territorio anatómico y ausencia de descenso PR.',
      },
      {
        stageLabel: 'Grado 3 · Rectificación Horizontal del Segmento ST',
        timeOffsetLabel: 'Pérdida de concavidad',
        ecgId: 'ECG-1004',
        clinicalNote:
          'El segmento ST pierde su concavidad fisiológica y se vuelve recto/plano antes de abombarse hacia la convexidad clásica.',
      },
      {
        stageLabel: 'Grado 4 · Punto J Muy Ascendido en Meseta',
        timeOffsetLabel: 'Lesión extensa',
        ecgId: 'ECG-1013',
        clinicalNote:
          'Ascenso marcado del punto J con segmento ST en meseta horizontal sostenida en precordiales anteriores V1–V4.',
      },
      {
        stageLabel: 'Grado 5 · Punto J Muy Ascendido y Convexo',
        timeOffsetLabel: 'Domo isquémico',
        ecgId: 'ECG-1014',
        clinicalNote:
          'Curva de Pardee francamente convexa hacia arriba con pérdida progresiva de la amplitud de la onda R.',
      },
      {
        stageLabel: 'Grado 6 · Morfología en Lápida ("Tombstoning")',
        timeOffsetLabel: 'Máximo riesgo',
        ecgId: 'ECG-279',
        clinicalNote:
          'Fusión masiva del complejo QRS con el domo del ST, asociada a alta incidencia de shock cardiogénico y arritmias ventriculares.',
      },
    ],
  },
  {
    id: 'evo_wellens_stemi',
    category: 'isquemia',
    title: 'Síndrome de Wellens y Oclusión Dinámica de la DA',
    pathology: 'Suboclusión Crítica Proximal de Descendente Anterior',
    description:
      'Evolución clásica del patrón de Wellens tras un episodio de angina ya resuelto: transición de ondas T bifásicas (tipo A) a ondas T invertidas profundas (tipo B), pseudonormalización durante la reisquemia y riesgo de IAMCEST anterior.',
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
        stageLabel: 'Fase 3 · Pseudonormalización (Reisquemia Aguda)',
        timeOffsetLabel: 'Recidiva del dolor',
        ecgId: 'ECG-1053',
        clinicalNote:
          'Las ondas T previamente invertidas en V2–V4 se vuelven abruptamente positivas o isoeléctricas durante un nuevo episodio anginoso: señal de reoclusión inminente.',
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
    id: 'evo_extensive_atrial_mi',
    category: 'isquemia',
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
        stageLabel: 'Infarto Auricular Concomitante (Criterios de Liu)',
        timeOffsetLabel: 'Lesión auricular',
        ecgId: 'ECG-611',
        clinicalNote:
          'Desviación del segmento PR/PTa (> 0.5 mm en I/V5–V6), ondas P melladas y propensión a arritmias supraventriculares por isquemia auricular asociada.',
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
    id: 'evo_inferior_rv_dressler',
    category: 'isquemia',
    title: 'IAM Inferior-VD, Síndrome de Dressler y Remodelado Crónico',
    pathology: 'Oclusión Proximal de Coronaria Derecha y Secuelas Tardías',
    description:
      'Historia natural cronológica desde el infarto inferior aislado y su extensión al ventrículo derecho hasta el síndrome de Dressler (semana 4), la cicatriz crónica con ondas Q y el aneurisma ventricular inferior (mes 4).',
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
        timeOffsetLabel: 't = 4 h (ACD proximal)',
        ecgId: 'ECG-854',
        clinicalNote:
          'Supradesnivel concomitante en V1 acompañando al infarto inferior; contraindica vasodilatadores venosos por dependencia de precarga.',
      },
      {
        stageLabel: 'Fase 3 · Síndrome de Dressler Post-IAM',
        timeOffsetLabel: 'Semana 4',
        ecgId: 'ECG-867',
        clinicalNote:
          'Pericarditis inflamatoria autoinmune tardía con descenso del segmento PR y elevación cóncava difusa superpuesta al territorio infartado.',
      },
      {
        stageLabel: 'Fase 4 · Cicatriz Crónica con Ondas Q Inferiores',
        timeOffsetLabel: 'Mes 2',
        ecgId: 'ECG-318',
        clinicalNote:
          'Resolución del supradesnivel agudo del ST con persistencia de ondas Q patológicas establecidas en II, III y aVF.',
      },
      {
        stageLabel: 'Fase 5 · Remodelado con Aneurisma Inferior Crónico',
        timeOffsetLabel: 'Mes 4',
        ecgId: 'ECG-864',
        clinicalNote:
          'Persistencia crónica de ondas Q profundas junto con elevación fija del ST en II, III y aVF sin cambios evolutivos agudos.',
      },
    ],
  },
  {
    id: 'evo_nstemi_to_lmca',
    category: 'isquemia',
    title: 'Progresión del SCASEST e Isquemia Subendocárdica hasta Tronco Común',
    pathology: 'Insuficiencia Coronaria Multivaso y Tronco Común Izquierdo',
    description:
      'Espectro creciente de isquemia subendocárdica: desde el SCASEST sutil con onda T aplanada y depresión lateral localizada hasta la isquemia circunferencial difusa con ascenso del ST en aVR.',
    stages: [
      {
        stageLabel: 'Estadio 1 · SCASEST Sutil (Onda T Aplanada / ST Recto)',
        timeOffsetLabel: 'Isquemia inicial',
        ecgId: 'ECG-1051',
        clinicalNote:
          'Rectificación horizontal discreta del segmento ST (−0.5 mm) y aplanamiento de la onda T en cara lateral V4–V6 sin elevación franca.',
      },
      {
        stageLabel: 'Estadio 2 · SCASEST con Depresión Horizontal Lateral',
        timeOffsetLabel: 'Isquemia moderada',
        ecgId: 'ECG-254',
        clinicalNote:
          'Infradesnivel horizontal franco del ST en V4–V6 con inversión terminal de la onda T compatible con lesión subendocárdica localizada.',
      },
      {
        stageLabel: 'Estadio 3 · Isquemia Subendocárdica Severa Descendente',
        timeOffsetLabel: 'Angina en curso',
        ecgId: 'ECG-252',
        clinicalNote:
          'Depresión descendente profunda del ST (−0.30 mV) que refleja desbalance grave entre oferta y demanda miocárdica.',
      },
      {
        stageLabel: 'Estadio 4 · Isquemia Subendocárdica Circunferencial Difusa',
        timeOffsetLabel: 'Alto riesgo multivaso',
        ecgId: 'ECG-846',
        clinicalNote:
          'Infradesnivel generalizado en ≥ 6 derivaciones acompañado de elevación especular en aVR (> V1).',
      },
      {
        stageLabel: 'Estadio 5 · Patrón de Tronco Común Izquierdo (ST↑ aVR)',
        timeOffsetLabel: 'Emergencia coronaria',
        ecgId: 'ECG-258',
        clinicalNote:
          'Supradesnivel marcado en aVR (≥ 1.5 mm) con depresión difusa intensa anterolateral e inferior, equivalente de oclusión crítica del TCI.',
      },
    ],
  },

  // ===========================================================================
  // 2. AUTOMATISMO Y SISTEMA DE CONDUCCIÓN
  // ===========================================================================
  {
    id: 'evo_sinus_node_disease',
    category: 'conduccion',
    title: 'Enfermedad Progresiva del Nodo Sinusal (Disfunción Sinusal)',
    pathology: 'Degeneración del Automatismo y Conducción Sinoauricular',
    description:
      'Secuencia evolutiva desde la bradicardia sinusal acentuada y las pausas sinusales hasta los bloqueos de salida sinoauriculares, el síndrome taquicardia-bradicardia y el soporte con marcapasos AAI.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Bradicardia Sinusal Marcada',
        timeOffsetLabel: 'Fase inicial',
        ecgId: 'ECG-512',
        clinicalNote:
          'Descenso sostenido del automatismo sinusal (< 50 lpm) con ondas P sinusales normales y conducción AV 1:1 conservada.',
      },
      {
        stageLabel: 'Estadio 2 · Pausas Sinusales Intermitentes',
        timeOffsetLabel: 'Mes 6',
        ecgId: 'ECG-028',
        clinicalNote:
          'Fallo transitorio en la generación del impulso sinusal que origina pausas no múltiplos exactos del ciclo P-P basal.',
      },
      {
        stageLabel: 'Estadio 3 · Bloqueo Sinoauricular 2.º Grado Tipo I',
        timeOffsetLabel: 'Mes 12',
        ecgId: 'ECG-725',
        clinicalNote:
          'Acortamiento progresivo de los intervalos P-P previo a la pausa por conducción decremental desde el nodo SA hacia la aurícula.',
      },
      {
        stageLabel: 'Estadio 4 · Bloqueo Sinoauricular Tipo II (Salida 2:1)',
        timeOffsetLabel: 'Mes 18',
        ecgId: 'ECG-031',
        clinicalNote:
          'Pausas súbitas equivalentes a un múltiplo exacto (2×) del intervalo P-P basal por fallo intermitente de salida sinoauricular.',
      },
      {
        stageLabel: 'Estadio 5 · Síndrome Taquicardia-Bradicardia',
        timeOffsetLabel: 'Fase sintomática',
        ecgId: 'ECG-706',
        clinicalNote:
          'Alternancia entre paroxismos de taquiarritmia supraventricular y pausas sinusales prolongadas al revertir (síncope o presíncope).',
      },
      {
        stageLabel: 'Estadio 6 · Soporte con Marcapasos Auricular (AAI)',
        timeOffsetLabel: 'Tratamiento definitivo',
        ecgId: 'ECG-434',
        clinicalNote:
          'Estimulación auricular programada con espícula previa a cada onda P capturada y conducción intrínseca normal por nodo AV intacto.',
      },
    ],
  },
  {
    id: 'evo_avb_progression',
    category: 'conduccion',
    title: 'Degradación Progresiva de la Conducción Auriculoventricular',
    pathology: 'Enfermedad Degenerativa del Nodo AV / Sistema His-Purkinje',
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
    id: 'evo_his_purkinje_lenegre',
    category: 'conduccion',
    title: 'Esclerosis Progresiva His-Purkinje (Enfermedad de Lenègre-Lev)',
    pathology: 'Bloqueo Monofascicular a Trifascicular Completo',
    description:
      'Progresión anatómica de la fibrosis del sistema de conducción infranodal: desde el bloqueo incompleto de rama derecha hasta el bloqueo bifascicular, trifascicular con Mobitz II y necesidad de marcapasos DDD.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Bloqueo Incompleto de Rama Derecha (BIRD)',
        timeOffsetLabel: 'Año 0',
        ecgId: 'ECG-227',
        clinicalNote:
          'Patrón rSr\' en V1 con QRS entre 100 y 119 ms que refleja retraso inicial en la conducción de la rama derecha.',
      },
      {
        stageLabel: 'Estadio 2 · Bloqueo Completo de Rama Derecha (BRDHH)',
        timeOffsetLabel: 'Año 2',
        ecgId: 'ECG-224',
        clinicalNote:
          'Ensanchamiento del QRS ≥ 120 ms (140 ms) con morfología rsR\' en V1–V2 y ondas S empastadas en I, aVL y V6.',
      },
      {
        stageLabel: 'Estadio 3 · Bloqueo Bifascicular (BRDHH + HBAI)',
        timeOffsetLabel: 'Año 4',
        ecgId: 'ECG-239',
        clinicalNote:
          'Asociación de BRDHH con hemibloqueo anterior izquierdo (desviación axial izquierda extrema a −60°): solo conduce íntegro el fascículo posterior.',
      },
      {
        stageLabel: 'Estadio 4 · Bloqueo Trifascicular Incompleto (PR Largo)',
        timeOffsetLabel: 'Año 6',
        ecgId: 'ECG-241',
        clinicalNote:
          'Aparición de BAV de 1.º grado (PR 250 ms) sobre bloqueo bifascicular previo, indicando afectación trifascicular incipiente.',
      },
      {
        stageLabel: 'Estadio 5 · Bloqueo Trifascicular Verdadero (Mobitz II 3:2)',
        timeOffsetLabel: 'Alto riesgo de asistolia',
        ecgId: 'ECG-814',
        clinicalNote:
          'Bloqueo intermitente del último fascículo remanente generando fallos súbitos de conducción AV infranodal.',
      },
      {
        stageLabel: 'Estadio 6 · Rescate con Marcapasos Bicameral DDD',
        timeOffsetLabel: 'Implante definitivo',
        ecgId: 'ECG-436',
        clinicalNote:
          'Estimulación secuencial sincronizada AV que previene el síndrome de Stokes-Adams y garantiza frecuencia fisiológica.',
      },
    ],
  },
  {
    id: 'evo_chagas_conduction',
    category: 'conduccion',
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
    id: 'evo_rate_dependent_lbbb',
    category: 'conduccion',
    title: 'Conducción Normal a BRIHH Frecuencia-Dependiente y Normalización',
    pathology: 'Aberrancia Intraventricular Taquicardia-Dependiente (Fase 3)',
    description:
      'Secuencia cotidiana de urgencias y consulta: conducción normal basal que desarrolla bloqueo de rama izquierda al cruzar una frecuencia crítica por fiebre o ansiedad, normalizándose al reducir la frecuencia cardíaca.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Conducción Basal Normal (QRS Estrecho)',
        timeOffsetLabel: 'FC basal 72 lpm',
        ecgId: 'ECG-001',
        clinicalNote:
          'Ritmo sinusal estable con complejo QRS estrecho (< 90 ms) por debajo del umbral refractario de la rama izquierda.',
      },
      {
        stageLabel: 'Estadio 2 · Transición Intermitente a BRIHH (Fase 3)',
        timeOffsetLabel: 'FC 88 lpm (umbral)',
        ecgId: 'ECG-1078',
        clinicalNote:
          'Al acortarse puntualmente el intervalo R-R surgen latidos anchos con morfología típica de BRIHH manteniendo el intervalo PR sinusal intacto.',
      },
      {
        stageLabel: 'Estadio 3 · BRIHH Sostenido en Taquicardia por Fiebre',
        timeOffsetLabel: 'FC 98 lpm',
        ecgId: 'ECG-1079',
        clinicalNote:
          'Por encima de la frecuencia crítica todos los complejos se conducen con morfología de BRIHH hasta ceder el desencadenante hipertérmico o adrenérgico.',
      },
      {
        stageLabel: 'Estadio 4 · Normalización al Frenar Frecuencia con Betabloqueador',
        timeOffsetLabel: 'FC 52 lpm (recuperación)',
        ecgId: 'ECG-1057',
        clinicalNote:
          'El alargamiento de la diástole permite que la rama izquierda complete su repolarización y recupere una conducción estrecha estable.',
      },
    ],
  },

  // ===========================================================================
  // 3. ARRITMIAS SUPRAVENTRICULARES Y VENTRICULARES
  // ===========================================================================
  {
    id: 'evo_accessory_pathways',
    category: 'arritmias',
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
    id: 'evo_afib_to_frederick',
    category: 'arritmias',
    title: 'Evolución de la Fibrilación Auricular hasta Síndrome de Frederick',
    pathology: 'Remodelado Eléctrico Auricular y Deterioro Nodal AV',
    description:
      'Transición clínica desde los focos ectópicos auriculares desencadenantes hasta la FA paroxística rápida, aberrancia de Ashman y bloqueo AV completo asociado (síndrome de Frederick).',
    stages: [
      {
        stageLabel: 'Fase 1 · Extrasístoles Auriculares Frecuentes (Disparadores)',
        timeOffsetLabel: 'Inicio paroxístico',
        ecgId: 'ECG-104',
        clinicalNote:
          'Latidos auriculares prematuros procedentes de venas pulmonares con onda P\' precoz que pueden iniciar micro-reentradas auriculares.',
      },
      {
        stageLabel: 'Fase 2 · Bigeminismo Auricular Sostenido',
        timeOffsetLabel: 'Carga ectópica alta',
        ecgId: 'ECG-108',
        clinicalNote:
          'Alternancia 1:1 de latidos sinusales y extrasístoles auriculares que favorece la dispersión refractaria auricular.',
      },
      {
        stageLabel: 'Fase 3 · Fibrilación Auricular Paroxística con RVR',
        timeOffsetLabel: 'FA rápida (142 lpm)',
        ecgId: 'ECG-747',
        clinicalNote:
          'Ausencia de ondas P sustituidas por ondas f caóticas e intervalos R-R irregularmente irregulares con respuesta ventricular rápida.',
      },
      {
        stageLabel: 'Fase 4 · FA con Fenómeno de Ashman (Aberrancia)',
        timeOffsetLabel: 'Ciclo largo–corto',
        ecgId: 'ECG-545',
        clinicalNote:
          'Conducción ventricular aberrante con morfología de BRDHH tras un ciclo R-R largo seguido de uno corto; no confundir con extrasistolia ventricular.',
      },
      {
        stageLabel: 'Fase 5 · Síndrome de Frederick (FA + BAV Completo)',
        timeOffsetLabel: 'Regularización bradicárdica',
        ecgId: 'ECG-730',
        clinicalNote:
          'La FA pierde su irregularidad clásica y se vuelve regular y lenta (38 lpm) debido a bloqueo AV completo con ritmo de escape autónomo.',
      },
    ],
  },
  {
    id: 'evo_afib_conversion_pause',
    category: 'arritmias',
    title: 'Fibrilación Auricular Paroxística, Pausa Post-Conversión y Sinusal',
    pathology: 'Reversión de FA y Supresión Transitoria del Nodo Sinusal',
    description:
      'Evolución monitorizada muy frecuente en urgencias tras cardioversión farmacológica o reversión espontánea: fin abrupto de la fibrilación auricular, pausa de recuperación sinusal por supresión previa y retorno estable a ritmo sinusal.',
    stages: [
      {
        stageLabel: 'Fase 1 · Fibrilación Auricular con Respuesta Rápida',
        timeOffsetLabel: 'FA activa (142 lpm)',
        ecgId: 'ECG-747',
        clinicalNote:
          'Ausencia de ondas P con línea base fibrilatoria irregular e intervalos R-R irregulares que someten al nodo SA a supresión por sobreestimulación.',
      },
      {
        stageLabel: 'Fase 2 · Cese de FA y Pausa Post-Conversión (2.1 s)',
        timeOffsetLabel: 'Instante de reversión',
        ecgId: 'ECG-1067',
        clinicalNote:
          'Desaparición brusca de las ondas f seguida de una pausa eléctrica de ~2 segundos antes del primer escape o despertar sinusal normal.',
      },
      {
        stageLabel: 'Fase 3 · Ritmo Sinusal Normal Restablecido',
        timeOffsetLabel: 'Post-conversión estable',
        ecgId: 'ECG-001',
        clinicalNote:
          'Recuperación completa del automatismo sinoauricular con ondas P sinusales 1:1, intervalo PR normal e intervalos R-R regulares.',
      },
    ],
  },
  {
    id: 'evo_ventricular_ectopy_to_vt',
    category: 'arritmias',
    title: 'Escalada de Ectopia Ventricular hasta TV Sostenida y RIVA',
    pathology: 'Automatismo y Reentrada Ventricular Progresiva',
    description:
      'Gradación arrítmica ventricular desde las extrasístoles aisladas hasta la organización en bigeminismo, parejas, tripletas, TV no sostenida, TV monomórfica y ritmo idioventricular acelerado post-reperfusión.',
    stages: [
      {
        stageLabel: 'Grado 1 · Extrasístoles Ventriculares Unifocales Aisladas',
        timeOffsetLabel: 'Ectopia simple',
        ecgId: 'ECG-121',
        clinicalNote:
          'Complejos QRS anchos prematuros sin onda P previa seguidos generalmente de pausa compensadora completa.',
      },
      {
        stageLabel: 'Grado 2 · Bigeminismo Ventricular',
        timeOffsetLabel: 'Relación 1:1',
        ecgId: 'ECG-137',
        clinicalNote:
          'Cada latido sinusal se sigue invariablemente de una extrasístole ventricular, reduciendo el gasto cardíaco efectivo.',
      },
      {
        stageLabel: 'Grado 3 · Parejas Ventriculares (Dupletas)',
        timeOffsetLabel: '2 EV consecutivas',
        ecgId: 'ECG-147',
        clinicalNote:
          'Dos despolarizaciones ventriculares prematuras seguidas que indican mayor inestabilidad del sustrato miocárdico.',
      },
      {
        stageLabel: 'Grado 4 · Tripletas Ventriculares',
        timeOffsetLabel: 'Racha de 3 EV',
        ecgId: 'ECG-152',
        clinicalNote:
          'Tres complejos ventriculares consecutivos (> 100 lpm), frontera mínima de la taquicardia ventricular no sostenida.',
      },
      {
        stageLabel: 'Grado 5 · Taquicardia Ventricular No Sostenida (TVNS)',
        timeOffsetLabel: '< 30 segundos',
        ecgId: 'ECG-166',
        clinicalNote:
          'Salvas autolimitadas de 3 a 5 latidos ventriculares rápidos que señalan riesgo elevado en cardiopatía estructural.',
      },
      {
        stageLabel: 'Grado 6 · Taquicardia Ventricular Monomórfica Sostenida',
        timeOffsetLabel: '> 30 s / Emergencia',
        ecgId: 'ECG-157',
        clinicalNote:
          'Circuito reentrante ventricular estable a 166 lpm con disociación AV y riesgo de degeneración hemodinámica.',
      },
      {
        stageLabel: 'Resolución · RIVA Post-Reperfusión Coronaria',
        timeOffsetLabel: 'Post-ICP exitosa',
        ecgId: 'ECG-565',
        clinicalNote:
          'Ritmo ventricular lento (78 lpm) de apariencia similar a una TV lenta pero benigno y autolimitado, marcador clásico de reperfusión.',
      },
    ],
  },
  {
    id: 'evo_cardiac_arrest',
    category: 'arritmias',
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

  // ===========================================================================
  // 4. PERICARDIO, CANALOPATÍAS Y TROMBOEMBOLIA PULMONAR
  // ===========================================================================
  {
    id: 'evo_pericarditis_stages',
    category: 'pericardio_canalopatias',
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
    id: 'evo_effusion_tamponade',
    category: 'pericardio_canalopatias',
    title: 'Progresión del Derrame Pericárdico hacia Taponamiento y AESP',
    pathology: 'Compresión Cardíaca Extrínseca y Bamboleo Eléctrico',
    description:
      'Evolución mecánica y eléctrica desde la pericarditis inflamatoria inicial hasta la atenuación del voltaje por líquido pericárdico, la alternancia eléctrica total por movimiento pendular del corazón y el colapso en AESP.',
    stages: [
      {
        stageLabel: 'Fase 1 · Pericarditis Aguda Exudativa Inicial',
        timeOffsetLabel: 'Derrame leve',
        ecgId: 'ECG-414',
        clinicalNote:
          'Elevación cóncava difusa del ST con descenso del PR antes de acumularse volumen pericárdico significativo.',
      },
      {
        stageLabel: 'Fase 2 · Derrame Moderado-Severo (Bajo Voltaje QRS)',
        timeOffsetLabel: 'Amortiguación eléctrica',
        ecgId: 'ECG-417',
        clinicalNote:
          'Reducción marcada de la amplitud del QRS (< 5 mm en derivaciones de miembros) junto con taquicardia sinusal compensadora.',
      },
      {
        stageLabel: 'Fase 3 · Alternancia Eléctrica Moderada',
        timeOffsetLabel: 'Pre-taponamiento',
        ecgId: 'ECG-431',
        clinicalNote:
          'Variación latido a latido de la amplitud del QRS por oscilación mecánica incipiente dentro del saco pericárdico distendido.',
      },
      {
        stageLabel: 'Fase 4 · Alternancia Eléctrica Total en Taponamiento',
        timeOffsetLabel: 'Taponamiento clínico',
        ecgId: 'ECG-430',
        clinicalNote:
          'Alternancia marcada de P, QRS y T con taquicardia a 124 lpm y compromiso grave del llenado diastólico; requiere pericardiocentesis urgente.',
      },
      {
        stageLabel: 'Fase 5 · Paro en Actividad Eléctrica Sin Pulso (AESP)',
        timeOffsetLabel: 'Colapso obstructivo',
        ecgId: 'ECG-696',
        clinicalNote:
          'Persistencia de complejos eléctricos lentos sin gasto cardíaco efectivo; el tratamiento definitivo es la descompresión pericárdica inmediata.',
      },
    ],
  },
  {
    id: 'evo_brugada_unmasking',
    category: 'pericardio_canalopatias',
    title: 'Espectro Dinámico de Brugada y Desenmascaramiento por Fiebre',
    pathology: 'Canalopatía del Canal de Sodio (SCN5A)',
    description:
      'Transición dinámica en derivaciones precordiales derechas V1–V2 desde los patrones intermedios Tipo 3 y Tipo 2 ("silla de montar") hasta el patrón diagnóstico Tipo 1 ("aleta de tiburón"), su exacerbación febril y el riesgo de FV.',
    stages: [
      {
        stageLabel: 'Patrón Tipo 3 · Elevación J Discreta (< 2 mm)',
        timeOffsetLabel: 'Basal limítrofe',
        ecgId: 'ECG-390',
        clinicalNote:
          'Ascenso del punto J < 2 mm en V1–V2 en silla de montar; patrón no diagnóstico por sí solo que requiere vigilancia o test farmacológico.',
      },
      {
        stageLabel: 'Patrón Tipo 2 · "En Silla de Montar" (Saddleback)',
        timeOffsetLabel: 'Patrón intermedio',
        ecgId: 'ECG-388',
        clinicalNote:
          'Elevación del punto J ≥ 2 mm con segmento ST cóncavo descendente y onda T positiva o bifásica en V1–V2.',
      },
      {
        stageLabel: 'Patrón Tipo 1 Basal · "Aleta de Tiburón" (Coved)',
        timeOffsetLabel: 'Diagnóstico',
        ecgId: 'ECG-386',
        clinicalNote:
          'Supradesnivel convexo ≥ 2 mm del punto J que desciende linealmente hacia una onda T simétrica negativa en V1–V2.',
      },
      {
        stageLabel: 'Desenmascaramiento Febril · Tipo 1 Acentuado',
        timeOffsetLabel: 'Fiebre 39.2 °C',
        ecgId: 'ECG-387',
        clinicalNote:
          'La hipertermia inactiva los canales rápidos de sodio y acentúa la elevación coved del ST (+0.34 mV), disparando riesgo arrítmico nocturno.',
      },
      {
        stageLabel: 'Complicación · Fibrilación Ventricular Primaria',
        timeOffsetLabel: 'Muerte súbita / DAI',
        ecgId: 'ECG-441',
        clinicalNote:
          'Desencadenamiento de arritmia ventricular polimórfica/FV que justifica control agresivo de la fiebre y evaluación para DAI.',
      },
    ],
  },
  {
    id: 'evo_pulmonary_embolism',
    category: 'pericardio_canalopatias',
    title: 'Sobrecarga Aguda del Ventrículo Derecho en Embolia Pulmonar (TEP)',
    pathology: 'Hipertensión Pulmonar Aguda y Cor Pulmonale Agudo',
    description:
      'Progresión hemodinámica reflejada en el ECG ante obstrucción vascular pulmonar creciente: desde taquicardia sinusal aislada hasta patrón S1Q3T3 de McGinn-White, sobrecarga grave del VD y AESP obstructiva.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Taquicardia Sinusal en TEP Submasiva',
        timeOffsetLabel: 'Signo más frecuente',
        ecgId: 'ECG-021',
        clinicalNote:
          'Taquicardia sinusal inexplicable (118 lpm), el hallazgo electrocardiográfico más común y precoz en el tromboembolismo pulmonar.',
      },
      {
        stageLabel: 'Estadio 2 · Patrón S1Q3T3 Clásico (McGinn-White)',
        timeOffsetLabel: 'Sobrecarga moderada',
        ecgId: 'ECG-403',
        clinicalNote:
          'Onda S profunda en I, onda Q en III y onda T invertida en III acompañadas de inversión T en precordiales derechas V1–V3.',
      },
      {
        stageLabel: 'Estadio 3 · Sobrecarga Aguda Grave del VD en TEP Masivo',
        timeOffsetLabel: 'Eje derecho + V1–V4',
        ecgId: 'ECG-404',
        clinicalNote:
          'Taquicardia severa (130 lpm), desviación axial derecha, BRDHH incompleto/completo e inversión T extensa anteroseptal.',
      },
      {
        stageLabel: 'Estadio 4 · Paro en AESP por Embolia Pulmonar Masiva',
        timeOffsetLabel: 'Shock obstructivo',
        ecgId: 'ECG-989',
        clinicalNote:
          'Actividad eléctrica organizada sin pulso palpable por obstrucción crítica del tracto de salida pulmonar; valorar trombólisis en RCP.',
      },
    ],
  },
  {
    id: 'evo_cardiac_memory_vs_ischemia',
    category: 'pericardio_canalopatias',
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

  // ===========================================================================
  // 5. ELECTROLITOS, METABOLISMO Y TOXICIDAD FARMACOLÓGICA
  // ===========================================================================
  {
    id: 'evo_hyperkalemia',
    category: 'electrolitos_toxicidad',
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
        stageLabel: 'Estadio 3 · Hiperpotasemia Grave Sinoventricular (K+ 7.5–8.0 mEq/L)',
        timeOffsetLabel: 'K+ 7.9 mEq/L',
        ecgId: 'ECG-347',
        clinicalNote:
          'Desaparición de la onda P (ritmo sinoventricular) y ensanchamiento marcado del QRS (> 160 ms) que enlaza directamente con la onda T picuda gigante.',
      },
      {
        stageLabel: 'Estadio 4 · Patrón Pre-Sinusoidal · Sinusoide Agudo (K+ 8.2–8.6 mEq/L)',
        timeOffsetLabel: 'K+ 8.4 mEq/L',
        ecgId: 'ECG-348',
        clinicalNote:
          'QRS muy ensanchado (> 180 ms) con onda S profunda y T picuda gigantesca que eliminan la línea basal plana creando una oscilación angulada tipo "sinusoide agudo".',
      },
      {
        stageLabel: 'Estadio 5 · Patrón Sinusoidal Premortem (K+ > 8.8 mEq/L)',
        timeOffsetLabel: 'K+ 9.0 mEq/L',
        ecgId: 'ECG-350',
        clinicalNote:
          'Onda continua bifásica lisa tipo sinusoidal por retraso extremo de la conducción intraventricular. Riesgo inminente de asistolia o FV.',
      },
      {
        stageLabel: 'Estadio 6 · Desenlace en Fibrilación Ventricular',
        timeOffsetLabel: 'Paro Cardíaco',
        ecgId: 'ECG-441',
        clinicalNote:
          'Desorganización eléctrica total con actividad ventricular caótica desfibrilable que exige RCP, desfibrilación y gluconato cálcico IV inmediato.',
      },
    ],
  },
  {
    id: 'evo_metabolic_electrolyte_shifts',
    category: 'electrolitos_toxicidad',
    title: 'Acidosis Metabólica e Hiperpotasemia Progresiva hasta Paro',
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
        timeOffsetLabel: 'K+ 5.6 mEq/L',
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
    category: 'electrolitos_toxicidad',
    title: 'Depleción Progresiva de Potasio (Leve a Torsades de Pointes)',
    pathology: 'Hipopotasemia Progresiva con Inestabilidad Ventricular',
    description:
      'Espectro completo de la hipopotasemia desde el aplanamiento inicial ST-T hasta la inversión de onda T con onda U prominente, fusión T-U gigante, ectopia precoz y tormenta de Torsades de Pointes.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Hipopotasemia Leve (Línea Plana ST-T)',
        timeOffsetLabel: 'K+ 3.3 mEq/L',
        ecgId: 'ECG-1017',
        clinicalNote:
          'Pérdida inicial de amplitud de la onda T con rectificación plana de la repolarización antes de emerger ondas U evidentes.',
      },
      {
        stageLabel: 'Estadio 2 · Hipopotasemia Moderada (ST↓ + Onda U)',
        timeOffsetLabel: 'K+ 2.8 mEq/L',
        ecgId: 'ECG-920',
        clinicalNote:
          'Descenso leve del segmento ST, aplanamiento marcado de T y aparición de onda U prominente en precordiales medias V2–V4.',
      },
      {
        stageLabel: 'Estadio 3 · Hipopotasemia Moderada-Grave (T Invertida + U)',
        timeOffsetLabel: 'K+ 2.6 mEq/L',
        ecgId: 'ECG-1020',
        clinicalNote:
          'Inversión clara de la onda T seguida de onda U positiva prominente creando la clásica morfología en "montaña rusa" o S itálica.',
      },
      {
        stageLabel: 'Estadio 4 · Hipopotasemia Severa con Ectopia Precoz',
        timeOffsetLabel: 'K+ 2.2 mEq/L',
        ecgId: 'ECG-908',
        clinicalNote:
          'Onda U supera ampliamente en amplitud a la onda T con aparición de posdespolarizaciones precoces y extrasistolia ventricular.',
      },
      {
        stageLabel: 'Estadio 5 · Hipopotasemia Crítica (Onda U Gigante)',
        timeOffsetLabel: 'K+ 2.0 mEq/L',
        ecgId: 'ECG-906',
        clinicalNote:
          'Depresión marcada del ST (−1.8 mm) y onda U gigante creando aparente prolongación extrema del intervalo QU.',
      },
      {
        stageLabel: 'Estadio 6 · Fusión T-U Extrema Post-Insulina',
        timeOffsetLabel: 'K+ 1.9 mEq/L',
        ecgId: 'ECG-907',
        clinicalNote:
          'Fusión casi completa entre onda T aplanada y U gigante con altísima vulnerabilidad a fenómeno R-sobre-U.',
      },
      {
        stageLabel: 'Estadio 7 · Tormenta de Torsades de Pointes',
        timeOffsetLabel: 'Complicación arrítmica',
        ecgId: 'ECG-993',
        clinicalNote:
          'Taquicardia ventricular polimórfica helicoidal pausa-dependiente que requiere sulfato de magnesio IV, reposición de K+ y desfibrilación si inestable.',
      },
    ],
  },
  {
    id: 'evo_hypocalcemia_lqt_tdp',
    category: 'electrolitos_toxicidad',
    title: 'Hipocalcemia y Prolongación Progresiva del QTc hasta Torsades',
    pathology: 'Prolongación de la Fase 2 del Potencial de Acción',
    description:
      'Correlación entre descenso del calcio sérico, estiramiento isoeléctrico del segmento ST sin alterar inicialmente la onda T, aparición de alternancia macroscópica de T y degeneración en Torsades de Pointes.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Hipocalcemia Leve-Moderada',
        timeOffsetLabel: 'QTc 472 ms',
        ecgId: 'ECG-360',
        clinicalNote:
          'Alargamiento discreto e isoeléctrico del segmento ST manteniendo una onda T de morfología y duración prácticamente normales.',
      },
      {
        stageLabel: 'Estadio 2 · Hipocalcemia Moderada',
        timeOffsetLabel: 'Ca2+ 7.0 mg/dL · QTc 513 ms',
        ecgId: 'ECG-921',
        clinicalNote:
          'Prolongación inequívoca del intervalo QTc a expensas del segmento ST plano; sin ondas U prominentes (diferencial clave frente a hipokalemia).',
      },
      {
        stageLabel: 'Estadio 3 · Hipocalcemia Severa Post-Tiroidectomía',
        timeOffsetLabel: 'Ca2+ 5.7 mg/dL · QTc 539 ms',
        ecgId: 'ECG-922',
        clinicalNote:
          'Segmento ST sumamente elongado que supera el 50 % del ciclo R-R y retrasa la repolarización ventricular global.',
      },
      {
        stageLabel: 'Estadio 4 · QT Largo Crítico con Alternancia de Onda T',
        timeOffsetLabel: 'Macro-TWA (inestable)',
        ecgId: 'ECG-394',
        clinicalNote:
          'Alternancia latido a latido en amplitud/polaridad de la onda T: marcador eléctrico de inestabilidad extrema previo a arritmia helicoidal.',
      },
      {
        stageLabel: 'Estadio 5 · Torsades de Pointes Pausa-Dependiente',
        timeOffsetLabel: 'Emergencia arrítmica',
        ecgId: 'ECG-463',
        clinicalNote:
          'Taquicardia ventricular polimórfica girando sobre su eje basal; precisa magnesio IV, corrección urgente de Ca2+/K+ y desfibrilación si inestable.',
      },
    ],
  },
  {
    id: 'evo_hypothermia',
    category: 'electrolitos_toxicidad',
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
    id: 'evo_digitalis_toxicity',
    category: 'electrolitos_toxicidad',
    title: 'Espectro Digitálico: Del Efecto Terapéutico a la TV Bidireccional',
    pathology: 'Inhibición Progresiva de la Bomba Na+/K+-ATPasa',
    description:
      'Diferenciación evolutiva entre la impregnación digitálica terapéutica (cubeta digitálica sin arritmias) y la intoxicación manifiesta con automatismo auricular aumentado, bloqueo AV y taquicardia ventricular bidireccional.',
    stages: [
      {
        stageLabel: 'Fase 1 · Efecto Digitálico Terapéutico (Cubeta)',
        timeOffsetLabel: 'Nivel terapéutico',
        ecgId: 'ECG-379',
        clinicalNote:
          'Descenso cóncavo suave del segmento ST ("en cucharada" o "bigote de Dalí") con acortamiento relativo del QT; no indica toxicidad por sí solo.',
      },
      {
        stageLabel: 'Fase 2 · Efecto Digitálico con BAV de 1.º Grado',
        timeOffsetLabel: 'Aumento vagotónico',
        ecgId: 'ECG-380',
        clinicalNote:
          'Prolongación progresiva del intervalo PR (236 ms) secundaria al incremento del tono vagal sobre el nodo AV.',
      },
      {
        stageLabel: 'Fase 3 · Intoxicación Clásica (TAP con Bloqueo 2:1)',
        timeOffsetLabel: 'Toxicidad manifiesta',
        ecgId: 'ECG-647',
        clinicalNote:
          'Combinación patognomónica de hiperexcitabilidad (taquicardia auricular paroxística a 140 lpm) con depresión nodal (bloqueo AV 2:1) y ectopia ventricular.',
      },
      {
        stageLabel: 'Fase 4 · Intoxicación Aguda con BAV Avanzado y Ectopia',
        timeOffsetLabel: 'Toxicidad grave',
        ecgId: 'ECG-695',
        clinicalNote:
          'Agravamiento del bloqueo AV combinado con bigeminismo/extrasistolia ventricular frecuente, a menudo precipitado por hipopotasemia o fallo renal.',
      },
      {
        stageLabel: 'Fase 5 · Taquicardia Ventricular Bidireccional Crítica',
        timeOffsetLabel: 'Emergencia vital',
        ecgId: 'ECG-692',
        clinicalNote:
          'Alternancia latido a latido del eje QRS (176 lpm) altamente característica de intoxicación digitálica masiva; requiere fragmentos Fab antidigoxina.',
      },
    ],
  },
  {
    id: 'evo_na_channel_toxicity',
    category: 'electrolitos_toxicidad',
    title: 'Toxicidad Progresiva por Bloqueadores de Canales de Sodio',
    pathology: 'Sobredosis de Antidepresivos Tricíclicos y Antiarrítmicos Ic',
    description:
      'Secuencia tóxica de bloqueo progresivo de canales rápidos de sodio (INa) y canales de potasio: taquicardia sinusal anticolinérgica, ensanchamiento creciente del QRS, onda R terminal prominente en aVR y arritmia maligna.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Toxicidad Inicial (Taquicardia + QRS Ensanchado)',
        timeOffsetLabel: 'Ingreso temprano',
        ecgId: 'ECG-381',
        clinicalNote:
          'Taquicardia sinusal por efecto anticolinérgico acompañada de ensanchamiento inicial del QRS y prolongación incipiente del QTc.',
      },
      {
        stageLabel: 'Estadio 2 · Bloqueo Moderado-Severo (R Alta en aVR)',
        timeOffsetLabel: 'R en aVR > 3 mm',
        ecgId: 'ECG-932',
        clinicalNote:
          'QRS de 150 ms, desviación del eje terminal a la derecha con R/S > 0.7 en aVR y alto riesgo de convulsiones y toxicidad miocárdica.',
      },
      {
        stageLabel: 'Estadio 3 · Bloqueo Severo INa (Flecainida / Tricíclicos)',
        timeOffsetLabel: 'QRS > 150 ms',
        ecgId: 'ECG-913',
        clinicalNote:
          'Retraso marcado de conducción intraventricular (154 ms) con morfología tipo bloqueo de rama derecha atípico y R prominente en aVR.',
      },
      {
        stageLabel: 'Estadio 4 · Sobredosis Crítica (QRS Muy Ancho 168 ms)',
        timeOffsetLabel: 'Pre-paro',
        ecgId: 'ECG-500',
        clinicalNote:
          'Ensanchamiento extremo del QRS (168 ms) con hipotensión refractaria; requiere bolos inmediatos de bicarbonato sódico hipertónico IV.',
      },
      {
        stageLabel: 'Estadio 5 · Desenlace en TV Polimórfica Sin Pulso',
        timeOffsetLabel: 'Paro cardíaco',
        ecgId: 'ECG-457',
        clinicalNote:
          'Inestabilidad eléctrica ventricular terminal secundaria a bloqueo masivo de canales rápidos de sodio y prolongación de repolarización.',
      },
    ],
  },
  {
    id: 'evo_drug_lqt_to_torsades',
    category: 'electrolitos_toxicidad',
    title: 'QT Basal Normal a Prolongación Farmacológica Cotidiana y Torsades',
    pathology: 'Toxicidad Acumulativa sobre Canal IKr (Macrólidos / Psicofármacos)',
    description:
      'Progresión clínica preventiva desde el QTc normal basal hasta el alargamiento moderado por fármacos de prescripción cotidiana, la acumulación farmacológica con bradicardia, la alternancia crítica de onda T y la aparición de Torsades de Pointes.',
    stages: [
      {
        stageLabel: 'Estadio 1 · Repolarización Basal Normal',
        timeOffsetLabel: 'QTc basal ~416 ms',
        ecgId: 'ECG-001',
        clinicalNote:
          'Ritmo sinusal limpio sin fármacos bloqueadores de canales IKr; intervalo QTc dentro de límites fisiológicos antes de iniciar medicación.',
      },
      {
        stageLabel: 'Estadio 2 · Alargamiento Moderado por Macrólido (Azitromicina)',
        timeOffsetLabel: 'QTc ~496 ms',
        ecgId: 'ECG-1083',
        clinicalNote:
          'Zona de alerta temprana (QTc 480–500 ms): obliga a vigilar electrolitos séricos y evitar sumar antieméticos o psicofármacos prolongadores.',
      },
      {
        stageLabel: 'Estadio 3 · Asociación de Alto Riesgo (Haloperidol + Citalopram)',
        timeOffsetLabel: 'Bradicardia + QT prolongado',
        ecgId: 'ECG-1085',
        clinicalNote:
          'La combinación de fármacos IKr sobre frecuencia sinusal lenta acentúa el retraso de fase 3 y favorece posdespolarizaciones precoces.',
      },
      {
        stageLabel: 'Estadio 4 · QT Crítico con Alternancia Macroscópica de Onda T',
        timeOffsetLabel: 'Pre-arritmia helicoidal',
        ecgId: 'ECG-394',
        clinicalNote:
          'Alternancia latido a latido de la amplitud de onda T que anuncia inestabilidad eléctrica inmediata si no se suspenden fármacos y se corrige Mg2+/K+.',
      },
      {
        stageLabel: 'Estadio 5 · Torsades de Pointes Pausa-Dependiente',
        timeOffsetLabel: 'Emergencia vital',
        ecgId: 'ECG-463',
        clinicalNote:
          'Taquicardia ventricular polimórfica helicoidal cuyo manejo urgente requiere sulfato de magnesio IV, corrección de potasio y acelerar frecuencia si persiste.',
      },
    ],
  },

  // ===========================================================================
  // 6. DISPOSITIVOS Y MARCAPASOS
  // ===========================================================================
  {
    id: 'evo_pacemaker_emergencies',
    category: 'marcapasos',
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
];
