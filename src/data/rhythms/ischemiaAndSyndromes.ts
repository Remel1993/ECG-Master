import { RhythmDefinition } from '../../types/ecg';
import { buildRhythmWithSheet, makeParams } from './helpers';

export const ISCHEMIA_AND_SYNDROME_RHYTHMS: RhythmDefinition[] = [
  // =========================================================
  // F. SÍNDROMES CORONARIOS E ISQUEMIA (11)
  // =========================================================
  buildRhythmWithSheet(
    {
      id: 'subendocardial_ischemia',
      name: 'Isquemia Subendocárdica Difusa',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '70 – 120 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Estrecho (< 120 ms)',
      characteristics: [
        'Descenso horizontal o descendente del segmento ST ≥ 0.5–1 mm en ≥ 6–8 derivaciones (especialmente V4–V6, I, II).',
        'Elevación recíproca del segmento ST en aVR ≥ 1 mm.',
        'Sugiere enfermedad multivaso, lesión del tronco coronario izquierdo o desajuste grave oferta/demanda.',
      ],
      differentialDiagnosis: ['SCASEST focal', 'Sobrecarga sistólica del VI (HVI)', 'Efecto digitálico'],
      physiologicalExplanation:
        'La hipoperfusión global del subendocardio genera un vector de lesión dirigido hacia la cavidad ventricular derecha/basal (apuntando hacia aVR y alejándose de I, II y V4–V6).',
      clinicalRelevance:
        'Asociada a clínica anginosa, la tríada descenso difuso del ST + ascenso en aVR orienta fuertemente a tronco coronario izquierdo o enfermedad trivaso.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'subendocardial_ischemia', heartRate: 96, amplitudeMv: 0.92, pWaveMv: 0.13, prIntervalMs: 168, qrsDurationMs: 92, stDeviationMv: -0.22, tWaveMv: 0.14, qtIntervalMs: 350, axisDegrees: 32 }),
      exercise: {
        question: 'En un paciente con dolor torácico, ¿qué sugiere la combinación de descenso difuso del ST en ≥ 6 derivaciones junto con elevación del ST en aVR?',
        options: [
          'Isquemia subendocárdica difusa por posible lesión del tronco coronario izquierdo o enfermedad multivaso',
          'Pericarditis aguda benigna sin riesgo coronario',
          'Repolarización precoz del atleta',
          'Bloqueo completo de rama derecha aislado',
        ],
        correctIndex: 0,
        explanation: 'Las guías ESC 2023 resaltan que el descenso difuso del ST en ≥ 6–7 derivaciones con ST↑ en aVR indica isquemia global grave (tronco/multivaso o shock).',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Isquemia Subendocárdica',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'SCASEST e isquemia subendocárdica' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Patrón de isquemia/lesión subendocárdica difusa de alto riesgo',
      definition: 'Infradesnivel horizontal o descendente del segmento ST en múltiples derivaciones precordiales y de miembros acompañado típicamente de supradesnivel del ST en aVR.',
      electrophysiologicalMechanism: 'El subendocardio es la capa más vulnerable a la hipoperfusión; la corriente de lesión apunta desde epicardio hacia endocardio (alejándose de V4–V6/I/II y dirigiéndose a aVR).',
      stSegment: 'Descenso horizontal o descendente ≥ 0.5–1 mm en ≥ 6 derivaciones; ascenso ≥ 1 mm en aVR.',
      tWave: 'Aplanada, bifásica o invertida en territorios afectados.',
      qtInterval: 'Normal o levemente prolongado.',
      characteristicMorphology: 'Infradesnivel ST plano o descendente en I, II, V3–V6 con elevación especular en aVR.',
      bestLeads: ['V4', 'V5', 'V6', 'aVR', 'I', 'II'],
      diagnosticCriteria: [
        'Infradesnivel ST ≥ 1 mm en ≥ 6 derivaciones (típicamente V3–V6, I, II, aVL).',
        'Supradesnivel ST en aVR (≥ 1 mm) mayor o igual que en V1.',
      ],
      commonCauses: ['Enfermedad de tronco coronario izquierdo o multivaso', 'Anemia grave, shock, taquicardia extrema o estenosis aórtica crítica'],
      clinicalManifestations: ['Angina de pecho opresiva, diaforesis, disnea o hipotensión'],
      severitySigns: ['Inestabilidad hemodinámica, arritmias ventriculares o troponina elevada en ascenso'],
      educationalManagement: 'Estratificación invasiva temprana según ESC 2023 ACS, antiagregación/anticoagulación según protocolo y corrección inmediata de causas secundarias (anemia, hipoxia, hipotensión).',
      commonPitfalls: ['Desestimar el infradesnivel difuso pensando que "no hay elevación del ST", ignorando la elevación en aVR.'],
      relatedRhythmIds: ['nstemi', 'stemi_anterior', 'lvh_strain', 'digitalis_effect'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_anterior',
      name: 'IAMCEST Anterior (Elevación ST V1–V4)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 120 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales presentes',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal o con ondas Q incipientes / pérdida de R en V1–V4',
      characteristics: [
        'Elevación convexa del segmento ST ≥ 1–2 mm en derivaciones precordiales anteriores (V1–V4).',
        'Cambios recíprocos (infradesnivel ST) en derivaciones inferiores (II, III, aVF).',
        'Territorio de la arteria descendente anterior izquierda (DA).',
      ],
      differentialDiagnosis: ['Pericarditis aguda', 'Repolarización precoz', 'Patrón de Brugada', 'BRI'],
      physiologicalExplanation:
        'Lesión transmural aguda en territorio de la arteria descendente anterior que genera una corriente de lesión hacia la cara anterior del tórax.',
      clinicalRelevance:
        'Patrón de oclusión coronaria aguda que demanda reperfusión urgente (angioplastia primaria o fibrinólisis según ventana).',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'stemi_anterior', heartRate: 92, amplitudeMv: 0.92, pWaveMv: 0.14, qrsDurationMs: 90, stDeviationMv: 0.28, tWaveMv: 0.42, qtIntervalMs: 360, axisDegrees: 44 }),
      exercise: {
        question: 'En una lesión transmural anterior (descendente anterior), ¿dónde se esperan encontrar los cambios recíprocos ("en espejo")?',
        options: [
          'Descenso del segmento ST en derivaciones inferiores (II, III, aVF)',
          'Elevación del segmento PR en aVR',
          'Desaparición completa de la onda P en V6',
          'Ondas F en diente de sierra en V1',
        ],
        correctIndex: 0,
        explanation: 'El vector de lesión anterior se aleja de la cara inferior, produciendo descenso recíproco del ST en II, III y aVF.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAMCEST Territorial',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Infarto agudo de miocardio con elevación del ST anterior',
      definition: 'Oclusión coronaria aguda de la arteria descendente anterior manifestada por elevación persistente del punto J/ST en ≥ 2 derivaciones precordiales anteriores contiguas (V1–V4).',
      electrophysiologicalMechanism: 'Isquemia transmural que despolariza parcialmente el potencial de reposo ventricular y acorta la fase 2, creando un vector sistólico hacia las derivaciones anteriores.',
      stSegment: 'Elevación convexa ("en lomo de delfín" / Pardee) ≥ 2 mm en V2–V3 (≥ 1.5 mm en mujeres; ≥ 1 mm en otras contiguas) con descenso recíproco en II, III, aVF.',
      tWave: 'Integrada inicialmente con el ST elevado; se invierte evolutivamente tras horas/reperfusión.',
      qtInterval: 'Variable; vigilar prolongación subaguda.',
      characteristicMorphology: 'Supradesnivel convexo del ST en V1–V4 englobando la onda T, con disminución progresiva de onda R y descenso especular inferior.',
      bestLeads: ['V2', 'V3', 'V4', 'V1', 'II', 'III', 'aVF'],
      diagnosticCriteria: [
        'Elevación del ST en punto J en V2–V3 ≥ 2 mm en varones ≥ 40 años (≥ 2.5 mm en < 40 años; ≥ 1.5 mm en mujeres) y ≥ 1 mm en contiguas.',
        'Cambios recíprocos en cara inferior apoyan fuertemente el diagnóstico.',
      ],
      commonCauses: ['Rotura de placa aterosclerótica y trombosis oclusiva de la arteria descendente anterior'],
      clinicalManifestations: ['Dolor torácico opresivo > 20 min irradiado a brazo izquierdo/cuello, disnea, diaforesis, náuseas'],
      severitySigns: ['Edema agudo de pulmón, shock cardiogénico, bloqueo de rama nuevo o TV/FV'],
      educationalManagement: 'Activación inmediata de código infarto para reperfusión coronaria urgente (ICP primaria < 90–120 min o fibrinólisis si demora > 120 min), antiagregación dual, anticoagulación y monitorización continua.',
      commonPitfalls: ['Confundir una elevación cóncava benigna de V2–V3 con IAMCEST, o demorar reperfusión esperando resultado de troponinas.'],
      relatedRhythmIds: ['hyperacute_t', 'de_winter', 'wellens_type_a', 'pericarditis'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_tombstone',
      name: 'IAMCEST en Lápida ("Tombstoning" Anterior)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '75 – 125 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales presentes',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Onda R muy reducida/amputada cuyo descenso se fusiona sin transición con una elevación masiva convexa del ST',
      characteristics: [
        'Elevación extrema convexa del segmento ST (> 5–10 mm) en V1–V4 que iguala o supera la altura de la onda R residual ("patrón en lápida" o "tombstone").',
        'Borramiento completo del punto J: la rama descendente de la onda R no desciende a la línea isoeléctrica y forma un gran domo monofásico con la onda T.',
        'Marcado infradesnivel recíproco en cara inferior (II, III, aVF); indica oclusión muy proximal de la DA con gran área de miocardio en riesgo (ESC 2023 ACS).',
      ],
      differentialDiagnosis: ['IAMCEST anterior clásico menos extenso', 'Patrón de Brugada tipo 1', 'Hiperpotasemia severa (en V1–V2 con pseudoinfarto)'],
      physiologicalExplanation:
        'Oclusión trombótica súbita y extensa de la arteria descendente anterior proximal sin circulación colateral previa, generando una corriente de lesión transmural masiva que eleva el potencial diastólico y fusiona despolarización con repolarización.',
      clinicalRelevance:
        'Asociado a mayor tamaño de infarto, disfunción sistólica severa, arritmias malignas tempranas y choque cardiogénico si no se logra reperfusión inmediata.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'stemi_tombstone', heartRate: 96, stDeviationMv: 0.36, tWaveMv: 0.48 }),
      exercise: {
        question: '¿Qué rasgo define al patrón "en lápida" (tombstoning) dentro de un IAMCEST anterior?',
        options: [
          'Supradesnivel convexo masivo del ST que nace directamente desde una R amputada y supera en altura al QRS, borrando el punto J',
          'Descenso cóncavo del ST exclusivo en V5–V6 con onda U prominente',
          'Onda P picuda > 3 mm con QRS estrecho y ST isoeléctrico',
          'Elevación cóncava leve de 1 mm sin cambios recíprocos ni depresión en II, III, aVF',
        ],
        correctIndex: 0,
        explanation: 'En el patrón en lápida la corriente de lesión es tan intensa que oblitera la onda S, reduce la R y crea una cúpula monofásica gigante continua sobre V1–V4 con marcado espejo inferior.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAMCEST de Alto Riesgo',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'IAMCEST hiperagudo/transmural masivo en lápida',
      definition: 'Variante de extrema gravedad del IAMCEST anterior caracterizada por elevación convexa gigante del segmento ST cuya amplitud supera la onda R y fusiona QRS, ST y onda T en una sola cúpula.',
      electrophysiologicalMechanism: 'Lesión transmural masiva de pared anterior extensa con ausencia de flujo colateral que reduce el voltaje R local y crea una corriente de lesión sistólica gigante.',
      stSegment: 'Elevación convexa masiva (> 4–8+ mm) en V1–V4 (y frecuentemente I/aVL) sin retorno a línea basal tras la onda R.',
      tWave: 'Completamente absorbida dentro del domo monofásico en lápida.',
      qtInterval: 'Difícil de delimitar por fusión QRS–ST–T.',
      characteristicMorphology: 'Onda R diminuta seguida de un arco convexo gigante en V2–V4 ("lápida sepulcral") acompañado de profundo infradesnivel recíproco en II, III y aVF.',
      bestLeads: ['V2', 'V3', 'V4', 'V1', 'II', 'III', 'aVF'],
      diagnosticCriteria: [
        'Elevación masiva convexa del ST que supera la amplitud de la onda R precedente en V1–V4.',
        'Ausencia de segmento descendente neto de R hacia línea isoeléctrica (punto J obliterado).',
        'Infradesnivel recíproco marcado en cara inferior (II, III, aVF).',
      ],
      commonCauses: ['Oclusión aguda trombótica proximal de arteria descendente anterior (DA) sin precondicionamiento isquémico ni colaterales'],
      clinicalManifestations: ['Angor intenso, diaforesis profusa, hipotensión incipiente, disnea por fallo ventricular agudo'],
      severitySigns: ['Choque cardiogénico, bloqueo bifascicular agudo o arritmias ventriculares primarias (FV/TV)'],
      educationalManagement: 'Prioridad máxima de angioplastia primaria inmediata ("código infarto"), preparación de soporte hemodinámico/desfibrilador y terapia antitrombótica completa sin retrasos.',
      commonPitfalls: ['Confundir un gran patrón en lápida con artefacto o bloqueo de rama sin valorar la clínica y los cambios especulares inferiores.'],
      relatedRhythmIds: ['stemi_anterior', 'stemi_anterolateral', 'hyperacute_t'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_inferior',
      name: 'IAMCEST Inferior (Elevación ST II, III, aVF)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '55 – 100 lpm (frecuente bradicardia vagal refleja)',
      regularity: 'Regular',
      pWaves: 'Sinusales presentes',
      prInterval: '120 – 200 ms (vigilar bloqueos AV asociados)',
      qrsComplex: 'Normal o con ondas Q patológicas en cara inferior',
      characteristics: [
        'Elevación convexa del segmento ST en derivaciones inferiores: II, III y aVF.',
        'Cambios recíprocos ("en espejo"): descenso del ST en derivaciones laterales altas I y aVL.',
        'Si ST↑ en III > ST↑ en II sugiere compromiso de arteria coronaria derecha (Castellano / Vélez).',
      ],
      differentialDiagnosis: ['Pericarditis aguda', 'IAMCEST anterior', 'Repolarización precoz'],
      physiologicalExplanation:
        'Oclusión aguda habitualmente de la arteria coronaria derecha (~85%) o circunfleja que genera corriente de lesión dirigida hacia la cara diafragmática.',
      clinicalRelevance:
        'Obliga a descartar extensión al ventrículo derecho (V3R–V4R) y cara posterior (V7–V9) antes de administrar nitratos.',
      guidelineReference: 'ESC 2023 ACS · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'stemi_inferior', heartRate: 64, amplitudeMv: 0.94, pWaveMv: 0.13, prIntervalMs: 174, stDeviationMv: 0.28, tWaveMv: 0.32, qtIntervalMs: 395, axisDegrees: 70 }),
      exercise: {
        question: 'En un infarto agudo con elevación del ST en II, III y aVF, ¿en qué derivaciones aparece el descenso recíproco "en espejo" más precoz?',
        options: ['I y aVL', 'V5 y V6 exclusivamente', 'Únicamente en V1', 'No existen cambios recíprocos en el IAMCEST inferior'],
        correctIndex: 0,
        explanation: 'El vector de lesión inferior apunta hacia +120° y se aleja de aVL (-30°) y I (0°), causando infradesnivel recíproco en I y aVL.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAMCEST Territorial',
      citations: [
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
        { sourceId: 'esc_acs_2023', chapter: 'Infarto de ventrículo derecho y cara posterior' },
      ],
      classification: 'Infarto agudo de miocardio con elevación del ST inferior',
      definition: 'Lesión transmural aguda de la cara inferior/diafragmática del ventrículo izquierdo con elevación del ST ≥ 1 mm en al menos dos derivaciones entre II, III y aVF.',
      electrophysiologicalMechanism: 'Oclusión de arteria coronaria derecha (≈85%) o circunfleja dominante con vector de lesión inferior (+90° a +120°).',
      stSegment: 'Elevación ≥ 1 mm en II, III y aVF con descenso recíproco precoz en aVL y I.',
      tWave: 'Integrada en la elevación del ST en fase aguda.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Supradesnivel convexo en II, III y aVF combinado con infradesnivel especular en aVL y I.',
      bestLeads: ['II', 'III', 'aVF', 'aVL', 'I'],
      diagnosticCriteria: [
        'Elevación del ST ≥ 1 mm en ≥ 2 derivaciones contiguas de cara inferior (II, III, aVF).',
        'ST↑ III > ST↑ II y descenso ST en I sugieren CD; ST↑ II ≥ III sugiere Cx.',
      ],
      commonCauses: ['Trombosis oclusiva de coronaria derecha o arteria circunfleja'],
      clinicalManifestations: ['Dolor epigástrico/torácico, bradicardia, náuseas, vómitos, diaforesis (reflejo de Bezold-Jarisch)'],
      severitySigns: ['Hipotensión con campos pulmonares limpios (sospechar infarto de VD) o bloqueo AV completo'],
      educationalManagement: 'Registrar derivaciones derechas (V3R–V4R) y posteriores (V7–V9); evitar nitroglicerina si hay sospecha de infarto del VD por riesgo de hipotensión severa; activar reperfusión urgente.',
      commonPitfalls: ['Administrar nitratos en un IAM inferior sin descartar extensión al ventrículo derecho, precipitando shock profundo.'],
      relatedRhythmIds: ['rv_infarction', 'stemi_posterior', 'avb_2_mobitz1'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_lateral',
      name: 'IAMCEST Lateral (Elevación ST I, aVL, V5–V6)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '60 – 110 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales presentes',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal o ondas Q en I, aVL, V5–V6',
      characteristics: [
        'Elevación convexa del ST en derivaciones laterales altas (I, aVL) y/o bajas (V5, V6).',
        'Cambios recíprocos frecuentes en derivaciones inferiores (III y aVF).',
        'Relacionado con oclusión de arteria circunfleja izquierda o primera rama diagonal de la DA.',
      ],
      differentialDiagnosis: ['Pericarditis aguda', 'HVI con sobrecarga (ST descendente, no elevado)', 'IAMCEST anterior extenso'],
      physiologicalExplanation:
        'Oclusión de arteria circunfleja o rama diagonal que genera vector de lesión orientado hacia la pared lateral izquierda (0° a -30°).',
      clinicalRelevance:
        'La cara lateral alta (I, aVL) puede tener elevaciones sutiles ("infarto silencioso en 12 derivaciones"); buscar siempre depresión recíproca en III/aVF.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'stemi_lateral', heartRate: 84, amplitudeMv: 0.96, pWaveMv: 0.13, prIntervalMs: 166, stDeviationMv: 0.24, tWaveMv: 0.28, qtIntervalMs: 365, axisDegrees: 15 }),
      exercise: {
        question: '¿Qué derivaciones reflejan un infarto agudo lateral alto (p. ej. oclusión de 1.ª diagonal o circunfleja)?',
        options: [
          'I y aVL (a menudo con descenso recíproco en III y aVF)',
          'V1 y V2 exclusivamente',
          'II, III y aVF sin cambios en I/aVL',
          'Únicamente aVR',
        ],
        correctIndex: 0,
        explanation: 'Las derivaciones I y aVL exploran la pared lateral alta del ventrículo izquierdo; cuando su ST asciende, III y aVF suelen mostrar depresión recíproca.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAMCEST Territorial',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Infarto agudo de miocardio con elevación del ST lateral / lateral alto',
      definition: 'Corriente de lesión transmural en la pared lateral del VI con elevación del ST ≥ 1 mm en I y aVL y/o V5–V6.',
      electrophysiologicalMechanism: 'Isquemia transmural en territorio de la arteria circunfleja o rama diagonal de la DA con vector dirigido hacia -30° / +30°.',
      stSegment: 'Elevación convexa en I, aVL y V5–V6; infradesnivel especular en III y aVF.',
      tWave: 'Positiva hiperaguda o fusionada al ST elevado inicialmente.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Supradesnivel del ST en I, aVL (y V5–V6) acompañado de descenso especular en cara inferior (III, aVF).',
      bestLeads: ['I', 'aVL', 'V5', 'V6', 'III', 'aVF'],
      diagnosticCriteria: [
        'Elevación del ST ≥ 1 mm en ≥ 2 derivaciones laterales contiguas (I/aVL o V5/V6).',
        'Frecuente descenso recíproco en III y aVF.',
      ],
      commonCauses: ['Oclusión de arteria circunfleja izquierda, rama obtusa marginal o primera diagonal'],
      clinicalManifestations: ['Dolor torácico anginoso, disnea, diaforesis'],
      severitySigns: ['Extensión anterior o posterior asociada, insuficiencia mitral aguda isquémica'],
      educationalManagement: 'Reperfusión urgente según protocolo IAMCEST; completar con V7–V9 si se sospecha compromiso posterolateral por oclusión de circunfleja.',
      commonPitfalls: ['Pasar por alto una elevación discreta de 1 mm en aVL sin mirar el descenso recíproco marcado en III.'],
      relatedRhythmIds: ['stemi_anterior', 'stemi_posterior', 'stemi_inferior'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_posterior',
      name: 'Infarto Posterior (Espejo en V1–V3)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '65 – 105 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Onda R alta y ancha (R/S > 1) en V1–V2 (equivalente especular de onda Q posterior)',
      characteristics: [
        'Descenso horizontal del ST ≥ 0.5–1 mm en precordiales derechas-anteriores V1–V3.',
        'Ondas R altas y anchas en V1–V2 junto con ondas T positivas altas terminales en V1–V3.',
        'Al registrar derivaciones posteriores (V7–V9) se observa elevación directa del ST ≥ 0.5 mm.',
      ],
      differentialDiagnosis: ['Isquemia subendocárdica anterior (sin R alta en V1–V2)', 'Hipertrofia ventricular derecha', 'BRD'],
      physiologicalExplanation:
        'Las derivaciones V1–V3 miran la pared posterior desde el frente tóracico inversamente ("imagen en espejo"): la onda Q posterior se ve como R alta, el ST elevado se ve descendido y la T invertida se ve positiva.',
      clinicalRelevance:
        'Equivalente de IAMCEST que frecuentemente pasa inadvertido como "SCASEST", retrasando la angioplastia primaria urgente.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'stemi_posterior', heartRate: 86, stDeviationMv: -0.24, tWaveMv: 0.28 }),
      exercise: {
        question: '¿Qué hallazgos en V1–V3 obligan a colocar derivaciones posteriores (V7–V9) por sospecha de infarto posterior agudo?',
        options: [
          'Descenso horizontal del ST en V1–V3 con onda R alta (R/S ≥ 1) y onda T positiva prominente',
          'Elevación cóncava del ST con descenso del PR en todas las derivaciones',
          'Ondas F en dientes de sierra',
          'Bloqueo AV de primer grado aislado',
        ],
        correctIndex: 0,
        explanation: 'El infarto posterior se proyecta especularmente en V1–V3: la elevación ST posterior aparece como depresión ST anterior, y la Q posterior como R alta en V1–V2.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Equivalentes de IAMCEST',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'Infarto de ventrículo derecho y cara posterior' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Infarto agudo de cara posterior/inferobasal (equivalente IAMCEST)',
      definition: 'Oclusión coronaria de la pared posterior del VI (circunfleja o coronaria derecha) que en el ECG estándar de 12 derivaciones se expresa como imagen especular en V1–V3.',
      electrophysiologicalMechanism: 'Al no existir electrodos estándar en la espalda, V1–V3 registran el opuesto exacto del vector posterior: depresión ST + R alta + T alta.',
      stSegment: 'Descenso horizontal del ST ≥ 0.5 mm en V1–V3 (y elevación ≥ 0.5 mm en V7–V9).',
      tWave: 'Alta y positiva en V1–V3 (espejo de T negativa isquémica posterior).',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Onda R prominente en V1–V2, depresión ST horizontal en V1–V3 y onda T erguida en V1–V3.',
      bestLeads: ['V1', 'V2', 'V3', 'II', 'III', 'aVF'],
      diagnosticCriteria: [
        'Infradesnivel horizontal ST ≥ 0.5 mm en V1–V3.',
        'R/S ≥ 1 en V1–V2 (especialmente en evolución) con T positiva alta.',
        'Confirmación con elevación ST ≥ 0.5 mm en V7, V8 y V9.',
      ],
      commonCauses: ['Oclusión de arteria circunfleja izquierda o rama posterolateral de coronaria derecha'],
      clinicalManifestations: ['Dolor anginoso agudo, disnea, frecuentemente asociado a infarto inferior o lateral'],
      severitySigns: ['Disfunción de músculo papilar posteromedial con insuficiencia mitral aguda y edema pulmonar'],
      educationalManagement: 'Realizar de inmediato V7–V9; si confirma elevación ST ≥ 0.5 mm activar código IAMCEST para reperfusión urgente (ICP primaria) según ESC 2023.',
      commonPitfalls: ['Etiquetarlo como simple "angina inestable/SCASEST" y posponer el cateterismo 24–48 horas.'],
      relatedRhythmIds: ['stemi_inferior', 'stemi_lateral', 'rvh'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'rv_infarction',
      name: 'Infarto del Ventrículo Derecho',
      category: 'Otros',
      level: 'Experto',
      rateRange: '45 – 90 lpm (frecuente bradicardia / bloqueo AV)',
      regularity: 'Regular',
      pWaves: 'Sinusales o disociadas si bloqueo AV',
      prInterval: '120 – 220 ms',
      qrsComplex: 'Normal o con Q inferior',
      characteristics: [
        'Acompaña al 30–50% de los infartos inferiores por oclusión proximal de la arteria coronaria derecha.',
        'Elevación del ST en cara inferior (con ST↑ en III > ST↑ en II) más elevación del ST en V1.',
        'Confirmación obligatoria con derivación derecha V4R (elevación ST ≥ 0.5–1 mm).',
      ],
      differentialDiagnosis: ['IAMCEST inferior aislado', 'Patrón de Brugada en V1', 'TEP agudo'],
      physiologicalExplanation:
        'Oclusión proximal de la coronaria derecha antes de las ramas marginales agudas del VD, produciendo fallo agudo de precarga ventricular derecha.',
      clinicalRelevance:
        'La tríada hipotensión + ingurgitación yugular + auscultación pulmonar limpia en IAM inferior es clásica; los nitratos y diuréticos están contraindicados.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'rv_infarction', heartRate: 56, stDeviationMv: 0.28, axisDegrees: 75 }),
      exercise: {
        question: 'En un paciente con IAMCEST inferior (III > II), elevación ST en V1 e hipotensión con pulmones limpios, ¿qué fármaco debe evitarse?',
        options: [
          'Nitroglicerina / nitratos (reducen la precarga crítica del ventrículo derecho)',
          'Ácido acetilsalicílico',
          'Reperfusión coronaria urgente',
          'Expansión cuidadosa con cristaloides si no hay congestión',
        ],
        correctIndex: 0,
        explanation: 'El ventrículo derecho isquémico depende críticamente de la precarga; los venodilatadores como los nitratos precipitan hipotensión refractaria.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAMCEST Territorial Especial',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'Infarto de ventrículo derecho y cara posterior' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Infarto agudo del ventrículo derecho (habitualmente asociado a IAM inferior)',
      definition: 'Lesión transmural de la pared libre del ventrículo derecho causada por oclusión proximal de la coronaria derecha, expresada en V1 y confirmada en V3R–V4R.',
      electrophysiologicalMechanism: 'Fallo isquémico agudo del VD que reduce el llenado del VI; vector eléctrico adicional orientado hacia adelante y a la derecha (V1 y V4R).',
      stSegment: 'Elevación ST en II, III, aVF (III > II) combinada con elevación ST en V1 (y depresión en V2) y en V4R.',
      tWave: 'Integrada al ST elevado en fase aguda.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'IAMCEST inferior con elevación ST en V1 y descenso recíproco marcado en aVL/I.',
      bestLeads: ['III', 'II', 'aVF', 'V1', 'aVL'],
      diagnosticCriteria: [
        'Elevación del ST en cara inferior (ST↑ III > II).',
        'Elevación del ST en V1 (especialmente con descenso en V2).',
        'Elevación del ST ≥ 0.5–1 mm en derivación derecha V4R.',
      ],
      commonCauses: ['Oclusión proximal de la arteria coronaria derecha antes de las ramas del VD'],
      clinicalManifestations: ['Hipotensión arterial, ingurgitación yugular (signo de Kussmaul) con campos pulmonares limpios'],
      severitySigns: ['Shock cardiogénico dependiente de precarga y bloqueo AV completo'],
      educationalManagement: 'Mantener precarga con bolos cautelosos de cristaloides si hipotensión, evitar nitratos/diuréticos/morfina, mantener sincronía AV (marcapasos DDD si BAV) y reperfusión urgente.',
      commonPitfalls: ['Administrar nitroglicerina sublingual automática por rutina a un IAM inferior con elevación en V1.'],
      relatedRhythmIds: ['stemi_inferior', 'avb_3', 's1q3t3'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'nstemi',
      name: 'SCASEST / Infarto sin Elevación del ST',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '65 – 110 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Estrecho (< 120 ms)',
      characteristics: [
        'Descenso horizontal o descendente del segmento ST ≥ 0.5 mm y/o inversión profunda de la onda T en ≥ 2 derivaciones contiguas.',
        'Ausencia de elevación persistente del segmento ST en derivaciones estándar o posteriores.',
        'Requiere correlación obligatoria con troponinas cardíacas seriadas para diferenciar IAMEST-no Q de angina inestable.',
      ],
      differentialDiagnosis: ['Isquemia subendocárdica difusa (tronco)', 'HVI con sobrecarga sistólica', 'Patrón de Wellens'],
      physiologicalExplanation:
        'Oclusión coronaria subtotal, trombo no totalmente oclusivo o espasmo coronario que limita el flujo principalmente al subendocardio sin necrosis transmural completa.',
      clinicalRelevance:
        'La magnitud del infradesnivel del ST (> 1–2 mm) y el número de derivaciones afectadas se correlacionan directamente con la mortalidad.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'nstemi', heartRate: 88, amplitudeMv: 0.88, pWaveMv: 0.12, prIntervalMs: 172, qrsDurationMs: 92, stDeviationMv: -0.18, tWaveMv: -0.22, qtIntervalMs: 365, axisDegrees: 34 }),
      exercise: {
        question: '¿Qué hallazgo electrocardiográfico territorial es típico en un SCASEST (NSTEMI)?',
        options: [
          'Descenso horizontal/descendente del ST ≥ 0.5 mm o inversión dinámica de la onda T en ≥ 2 derivaciones contiguas sin elevación persistente del ST',
          'Elevación convexa del ST ≥ 3 mm en V2–V4',
          'Ondas P en diente de sierra',
          'QRS ancho tipo BRI sin clínica alguna',
        ],
        correctIndex: 0,
        explanation: 'El SCASEST se caracteriza por cambios dinámicos de isquemia subendocárdica (depresión ST o inversión de T) sin supradesnivel persistente del ST.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Síndrome Coronario Sin Elevación del ST',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'SCASEST e isquemia subendocárdica' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Síndrome coronario agudo sin elevación del segmento ST',
      definition: 'Cuadro isquémico agudo con troponina elevada sin supradesnivel persistente del ST, manifestado frecuentemente por infradesnivel del ST o inversión dinámica de onda T en ≥ 2 derivaciones contiguas.',
      electrophysiologicalMechanism: 'Trombo coronario suboclusivo o embolización distal que provoca lesión/isquemia predominantemente subendocárdica.',
      stSegment: 'Descenso horizontal o descendente ≥ 0.5 mm en ≥ 2 derivaciones contiguas (V4–V6, I, aVL o II).',
      tWave: 'Invertida simétrica o aplanada en derivaciones afectadas.',
      qtInterval: 'Normal o discretamente prolongado durante isquemia.',
      characteristicMorphology: 'Infradesnivel ST plano/descendente con onda T negativa o aplanada en derivaciones laterales o anteriores.',
      bestLeads: ['V4', 'V5', 'V6', 'I', 'aVL'],
      diagnosticCriteria: [
        'Infradesnivel ST ≥ 0.5 mm nuevo (horizontal o descendente) en ≥ 2 derivaciones contiguas y/o inversión dinámica de T ≥ 1 mm.',
        'Descartar equivalentes de IAMCEST (posterior V7–V9, De Winter, aVR multivaso).',
      ],
      commonCauses: ['Accidente de placa aterosclerótica con trombo no oclusivo', 'Isquemia tipo 2 (taquiarritmia, anemia, crisis hipertensiva)'],
      clinicalManifestations: ['Angina de reposo o de esfuerzo progresivo, disnea, diaforesis'],
      severitySigns: ['Angina refractaria, depresión ST > 2 mm, elevación de troponinas marcada o arritmias ventriculares'],
      educationalManagement: 'Algoritmo ESC 2023: troponina ultrasensible 0h/1h, antiagregación, anticoagulación y coronariografía según estratificación de riesgo (< 2h muy alto riesgo, < 24h alto riesgo).',
      commonPitfalls: ['Dar por "ECG normal" un único trazado inicial sin repetir ECG seriados durante dolor recurrente ni revisar V7–V9.'],
      relatedRhythmIds: ['subendocardial_ischemia', 'wellens_type_a', 'stemi_posterior'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'old_q_infarct',
      name: 'Infarto Previo con Ondas Q Patológicas',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Ondas Q anchas (≥ 40 ms) y profundas (> 25% de la altura de R) en derivaciones territoriales',
      characteristics: [
        'Las ondas Q patológicas reflejan necrosis miocárdica eléctrica estable previa ("ventana eléctrica").',
        'Segmento ST habitualmente isoeléctrico (si persiste ST elevado semanas después sospechar aneurisma ventricular).',
        'Ondas T con frecuencia invertidas de forma simétrica o normalizadas.',
      ],
      differentialDiagnosis: ['Onda q septal fisiológica (< 40 ms y < 25% R)', 'Patrón WPW (pseudo-Q por delta negativa)', 'HBAI / Miocardiopatía hipertrófica'],
      physiologicalExplanation:
        'El tejido fibroso cicatricial es eléctricamente inactivo; el electrodo explora a través de esa "ventana" los vectores opuestos que se alejan hacia la pared sana contralateral.',
      clinicalRelevance:
        'Indica cicatriz miocárdica previa con potencial sustrato de disfunción sistólica o reentrada ventricular (TV monomórfica).',
      guidelineReference: 'Vélez · Dubin · Castellano · ESC 2023 ACS',
      defaultParams: makeParams({ rhythmId: 'old_q_infarct', heartRate: 68, amplitudeMv: 0.88, pWaveMv: 0.13, qrsDurationMs: 94, stDeviationMv: 0, tWaveMv: -0.22, axisDegrees: 24 }),
      exercise: {
        question: '¿Qué características definen una onda Q patológica de necrosis frente a una onda q septal fisiológica?',
        options: [
          'Duración ≥ 40 ms (1 mm) y profundidad ≥ 25% de la onda R siguiente (o complejo QS) en ≥ 2 derivaciones contiguas',
          'Duración menor de 20 ms únicamente en aVR',
          'Onda Q aislada únicamente en V6 menor de 1 mm',
          'Presencia de PR corto con onda Delta',
        ],
        correctIndex: 0,
        explanation: 'Las ondas q septales fisiológicas en I, aVL, V5–V6 son estrechas (< 30–40 ms) y pequeñas (< 25% R); las Q patológicas son anchas y profundas.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Necrosis Miocárdica Establecida',
      citations: [
        { sourceId: 'velez', chapter: 'Isquemia, lesión, necrosis y alteraciones electrolíticas' },
        { sourceId: 'dubin', chapter: 'Isquemia, infarto y miscelánea' },
      ],
      classification: 'Secuela electrocardiográfica de infarto miocárdico previo (necrosis)',
      definition: 'Presencia de ondas Q patológicas anchas y profundas en ≥ 2 derivaciones territoriales contiguas con segmento ST isoeléctrico, indicativas de cicatriz miocárdica previa.',
      electrophysiologicalMechanism: 'Ausencia de fuerzas eléctricas iniciales en el territorio cicatricial; predomina el vector opuesto alejándose de las derivaciones que miran la escara.',
      stSegment: 'Isoeléctrico (si permanece elevado crónicamente sugiere aneurisma ventricular izquierdo).',
      tWave: 'Invertida simétrica crónica o normalizada.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Onda Q ≥ 40 ms y > 25% de la onda R (o complejos QS) con segmento ST plano.',
      bestLeads: ['V2', 'V3', 'V4', 'II', 'III', 'aVF'],
      diagnosticCriteria: [
        'Onda Q ≥ 30–40 ms de ancho o ≥ 25% de amplitud de la R en ≥ 2 derivaciones contiguas (o QS en V1–V3).',
        'Segmento ST isoeléctrico (ausencia de lesión aguda evolutiva).',
      ],
      commonCauses: ['Infarto de miocardio previo evolucionado'],
      clinicalManifestations: ['Puede estar asintomático o presentar insuficiencia cardíaca / angina crónica'],
      severitySigns: ['Elevación persistente crónica del ST (sospechar aneurisma ventricular) o asociación a TV monomórfica'],
      educationalManagement: 'Comparar siempre con ECG previos para confirmar cronicidad y evitar falsas alarmas de IAM agudo; optimización médica de cardiopatía isquémica crónica.',
      commonPitfalls: ['Llamar "infarto antiguo" a un QS aislado en III o aVL sin confirmación en derivaciones contiguas.'],
      relatedRhythmIds: ['stemi_anterior', 'stemi_inferior', 'vt_mono'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'wellens_type_a',
      name: 'Patrón de Wellens Tipo A',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Ondas R preservadas en V1–V4 sin ondas Q patológicas',
      characteristics: [
        'Ondas T bifásicas (+ / -) características en V2 y V3 (a veces V1–V4) en paciente que ha tenido angina previa y suele estar SIN dolor al tomar el ECG.',
        'Segmento ST isoeléctrico o mínimamente elevado (< 1 mm).',
        'Alta especificidad para estenosis crítica proximal de la arteria descendente anterior (DA).',
      ],
      differentialDiagnosis: ['Wellens Tipo B (T invertidas profundas simétricas)', 'Miocardiopatía de Takotsubo', 'Isquemia subendocárdica'],
      physiologicalExplanation:
        'Edema y aturdimiento miocárdico tras reperfusión espontánea temporal de una estenosis crítica proximal de la DA.',
      clinicalRelevance:
        'Alto riesgo de infarto anterior extenso inminente; la prueba de esfuerzo está CONTRAINDICADA (puede precipitar IAM masivo o paro).',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'wellens_type_a', heartRate: 72, amplitudeMv: 0.96, pWaveMv: 0.13, qrsDurationMs: 88, stDeviationMv: 0.02, tWaveMv: 0.16, axisDegrees: 44 }),
      exercise: {
        question: 'Ante un paciente con historia reciente de angina (actualmente sin dolor) y ondas T bifásicas (+/-) en V2–V3 sin ondas Q (Patrón de Wellens Tipo A), ¿qué prueba está CONTRAINDICADA?',
        options: [
          'La prueba de esfuerzo (ergometría), por alto riesgo de desencadenar IAM anterior extenso',
          'La monitorización electrocardiográfica continua',
          'La coronariografía diagnóstica',
          'La determinación seriada de troponinas',
        ],
        correctIndex: 0,
        explanation: 'El síndrome de Wellens traduce estenosis crítica proximal de la DA; someter al paciente a estrés miocárdico puede provocar oclusión total catastrófica.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Equivalentes de Alto Riesgo (DA Proximal)',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Patrón isquémico de alto riesgo (estenosis crítica de DA proximal)',
      definition: 'Hallazgo ECG caracterizado por ondas T bifásicas (+/- en Tipo A) o profundamente invertidas simétricas (Tipo B) en V2–V3 sin ondas Q ni elevación significativa del ST tras un episodio anginoso.',
      electrophysiologicalMechanism: 'Reperfusión transitoria tras suboclusión crítica proximal de la arteria descendente anterior, alterando la repolarización epicárdica en región anterior.',
      stSegment: 'Isoeléctrico o ascenso mínimo < 1 mm con concavidad/convexidad sutil.',
      tWave: 'Bifásica con deflexión inicial positiva y terminal profundamente negativa (+/-) en V2–V3 (Tipo A).',
      qtInterval: 'Normal o moderadamente prolongado.',
      characteristicMorphology: 'Ondas T bifásicas (+/-) muy nítidas en V2–V3 con progresión normal de R y sin ondas Q.',
      bestLeads: ['V2', 'V3', 'V4'],
      diagnosticCriteria: [
        'Ondas T bifásicas (+/-) en V2–V3 (Tipo A, ~25%) o invertidas profundas simétricas (Tipo B, ~75%).',
        'ST isoeléctrico o < 1 mm de elevación.',
        'Ausencia de ondas Q anteriores y progresión preservada de R.',
        'Antecedente reciente de dolor anginoso (ECG usualmente en fase sin dolor).',
      ],
      commonCauses: ['Estenosis crítica proximal de la arteria descendente anterior izquierda (o vasoespasmo severo / cocaína)'],
      clinicalManifestations: ['Paciente a menudo asintomático en el instante del ECG tras episodio de angina horas antes'],
      severitySigns: ['Reaparición del dolor con pseudonormalización súbita de la T hacia elevación franca del ST'],
      educationalManagement: 'Ingreso hospitalario inmediato, terapia antiisquémica/antiagregante de SCA y coronariografía precoz. Prohibida la ergometría.',
      commonPitfalls: ['Dar de alta al paciente porque "está sin dolor, la troponina es negativa/mínima y no hay elevación del ST".'],
      subtypes: ['Wellens Tipo A (T bifásica +/- en V2–V3)', 'Wellens Tipo B (T invertida profunda simétrica en V2–V3)'],
      relatedRhythmIds: ['de_winter', 'stemi_anterior', 'takotsubo'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'de_winter',
      name: 'Patrón de De Winter (Oclusión DA Proximal)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '70 – 115 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Estrecho con pobre progresión de R en V1–V4',
      characteristics: [
        'Infradesnivel ascendente ("upsloping") del punto J y ST de 1–3 mm en V1–V6 (máximo V2–V4).',
        'Continuado directamente por ondas T altas, picudas y simétricas en derivaciones precordiales.',
        'Elevación discreta del ST (0.5–1 mm) en aVR. Equivalente estricto de IAMCEST por oclusión de DA proximal (~2% de los IAM anteriores).',
      ],
      differentialDiagnosis: ['Hiperpotasemia (T picudas sin descenso J ascendente)', 'Ondas T hiperagudas simples', 'Isquemia subendocárdica'],
      physiologicalExplanation:
        'Oclusión trombótica aguda de la descendente anterior proximal con variante de canales K-ATP sensibles o circulación colateral parcial que impide la elevación clásica del ST.',
      clinicalRelevance:
        'Equivalente de IAMCEST que exige activación inmediata de sala de hemodinámica para angioplastia primaria urgente.',
      guidelineReference: 'ESC 2023 ACS Guidelines',
      defaultParams: makeParams({ rhythmId: 'de_winter', heartRate: 94, stDeviationMv: -0.20, tWaveMv: 0.72 }),
      exercise: {
        question: '¿Cómo se define el patrón de De Winter en un paciente con dolor torácico agudo?',
        options: [
          'Depresión ascendente del punto J/ST en V1–V6 que continúa en ondas T altas simétricas + leve ST↑ en aVR (equivalente de IAMCEST de DA)',
          'Elevación difusa cóncava del ST con PR descendido',
          'Onda U gigante con QT de 600 ms',
          'Bloqueo AV completo con escape nodal',
        ],
        correctIndex: 0,
        explanation: 'Las guías ESC 2023 reconocen al patrón de De Winter (depresión ascendente del punto J + T altas simétricas en V2–V5 + ST↑ en aVR) como equivalente de oclusión aguda de la DA.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Equivalentes de IAMCEST',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Equivalente de IAMCEST por oclusión aguda de DA proximal',
      definition: 'Patrón electrocardiográfico de oclusión coronaria aguda de la DA proximal caracterizado por depresión ascendente del punto J/ST en precordiales que desemboca en ondas T altas simétricas, sin elevación clásica del ST en precordiales.',
      electrophysiologicalMechanism: 'Alteración endocardio-epicárdica de los canales IK(ATP) durante isquemia transmural aguda de la pared anterior sin manifestar vector positivo clásico en superficie.',
      stSegment: 'Descenso ascendente del punto J (1–3 mm) en V1–V6; discreto ascenso en aVR.',
      tWave: 'Alta, prominente, simétrica y persistente en V2–V5.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Punto J hundido en V2–V4 con pendiente rápida ascendente que se eleva en una gran onda T simétrica.',
      bestLeads: ['V2', 'V3', 'V4', 'V5', 'aVR'],
      diagnosticCriteria: [
        'Depresión del punto J > 1 mm con segmento ST ascendente en V1–V6.',
        'Ondas T altas, prominentes y simétricas en derivaciones precordiales.',
        'Ausencia de elevación del ST en V1–V6 y leve elevación (0.5–1 mm) en aVR.',
      ],
      commonCauses: ['Oclusión aguda de la arteria descendente anterior proximal'],
      clinicalManifestations: ['Dolor torácico anginoso agudo intenso, diaforesis y cortejo vegetativo'],
      severitySigns: ['Evolución rápida a shock cardiogénico o FV si no se reperfunde'],
      educationalManagement: 'Tratar exactamente igual que un IAMCEST anterior: activación urgente de código infarto para ICP primaria inmediata según ESC 2023.',
      commonPitfalls: ['Interpretar la depresión del ST como "SCASEST" o la T picuda como "hiperpotasemia", demorando el cateterismo urgente.'],
      relatedRhythmIds: ['stemi_anterior', 'hyperacute_t', 'wellens_type_a', 'hyperkalemia'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'hyperacute_t',
      name: 'Ondas T Hiperagudas (Fase Hiperaguda)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '70 – 110 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal',
      characteristics: [
        'Primera manifestación electrocardiográfica del IAM transmural (minutos 0–30 tras oclusión).',
        'Ondas T altas, anchas de base y asimétricas/simétricas localizadas en un territorio coronario.',
        'Precede a la elevación franca del segmento ST.',
      ],
      differentialDiagnosis: ['Hiperpotasemia (T picudas difusas y de base estrecha)', 'Repolarización precoz', 'Patrón de De Winter'],
      physiologicalExplanation:
        'La isquemia subendocárdica hiperaguda altera los flujos de potasio extracelular local generando una onda T voluminosa de base ancha en el territorio afectado.',
      clinicalRelevance:
        'Realizar ECG seriados cada 10–15 minutos permite capturar la progresión hacia elevación del ST y acelerar la reperfusión.',
      guidelineReference: 'ESC 2023 ACS · Vélez · Castellano',
      defaultParams: makeParams({ rhythmId: 'hyperacute_t', heartRate: 64, stDeviationMv: 0.08, tWaveMv: 0.86 }),
      exercise: {
        question: '¿Cómo se diferencian morfológicamente las ondas T hiperagudas isquémicas de las ondas T picudas de la hiperpotasemia?',
        options: [
          'Las T hiperagudas isquémicas tienen base ancha, suelen ser regionales y se acompañan de angina; las de hiperK+ son estrechas/puntiagudas y difusas',
          'Las T hiperagudas siempre tienen QTc de 700 ms con onda U gigante',
          'La hiperpotasemia solo afecta a III y aVF',
          'Las T hiperagudas desaparecen con atropina',
        ],
        correctIndex: 0,
        explanation: 'Las ondas T hiperagudas isquémicas son voluminosas y de base ancha en un territorio anatómico, mientras la hiperpotasemia genera T estrechas, simétricas y picudas de forma difusa.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Fase Hiperaguda Coronaria',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'Diagnóstico inicial e interpretación ECG en dolor torácico agudo' },
        { sourceId: 'velez', chapter: 'Isquemia, lesión, necrosis y alteraciones electrolíticas' },
      ],
      classification: 'Manifestación hiperaguda inicial de oclusión coronaria (minutos 0–30)',
      definition: 'Ondas T anormalmente altas, voluminosas y de base ancha limitadas a un territorio coronario antes de que aparezca la elevación evidente del ST o las ondas Q.',
      electrophysiologicalMechanism: 'Acumulación local de potasio extracelular e isquemia subendocárdica inmediata tras oclusión coronaria súbita.',
      stSegment: 'Aún casi isoeléctrico o comenzando a ascender progresivamente.',
      tWave: 'Muy alta (> 50–75% del QRS), de base ancha y prominente.',
      qtInterval: 'Levemente prolongado en la fase hiperaguda.',
      characteristicMorphology: 'Ondas T gigantes de base ancha regionales en derivaciones contiguas sin elevación franca del ST todavía.',
      bestLeads: ['V2', 'V3', 'V4', 'II'],
      diagnosticCriteria: [
        'Ondas T desproporcionadamente altas respecto al QRS previo en ≥ 2 derivaciones contiguas.',
        'Base ancha (a diferencia de la T estrecha de hiperpotasemia).',
      ],
      commonCauses: ['Oclusión coronaria aguda en fase hiperaguda (primeros minutos) o espasmo coronario (Prinzmetal)'],
      clinicalManifestations: ['Dolor torácico agudo reciente, ansiedad, diaforesis'],
      severitySigns: ['Evolución en minutos hacia elevación convexa del ST y arritmias de reperfusión/isquemia'],
      educationalManagement: 'Repetir ECG cada 10–15 minutos y monitorización continua; si persiste dolor torácico refractario o progresa a IAMCEST/De Winter, activar reperfusión urgente.',
      commonPitfalls: ['Descartar IAM porque "todavía no hay elevación del ST" sin repetir el trazado a los 15 minutos.'],
      relatedRhythmIds: ['stemi_anterior', 'de_winter', 'hyperkalemia'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'lmca_avr_pattern',
      name: 'Lesión de Tronco Común / Multivaso (ST↑ en aVR)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '85 – 125 lpm (taquicardia sinusal adrenérgica frecuente)',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal (< 120 ms)',
      characteristics: [
        'Infradesnivel marcado y difuso del segmento ST (≥ 1 mm) en ≥ 6–8 derivaciones (I, II, V3–V6).',
        'Supradesnivel recíproco del segmento ST ≥ 1 mm en aVR (a menudo aVR ≥ V1) y con frecuencia también en V1.',
        'Equivalente de alto riesgo extremo de estenosis crítica del Tronco Coronario Izquierdo (TCI) o enfermedad grave de 3 vasos (ESC 2023 ACS).',
      ],
      differentialDiagnosis: ['Isquemia subendocárdica difusa por demanda (taquiarritmia/anemia severa)', 'IAMCEST anterior', 'Hipertrofia ventricular izquierda con sobrecarga'],
      physiologicalExplanation:
        'La isquemia subendocárdica global severa del ventrículo izquierdo genera un vector de lesión dirigido desde el epicardio hacia el endocardio basal/derecho, produciendo descenso generalizado en precordiales/miembros y ascenso especular hacia aVR.',
      clinicalRelevance:
        'En pacientes con dolor torácico agudo e inestabilidad hemodinámica, falla cardíaca o troponina en ascenso exige estrategia invasiva inmediata (ESC 2023).',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'lmca_avr_pattern', heartRate: 102, stDeviationMv: -0.26, tWaveMv: -0.18 }),
      exercise: {
        question: 'En un paciente con angina severa y diaforesis, ¿qué significa encontrar descenso del ST ≥ 1 mm en ≥ 6 derivaciones (I, II, V3–V6) sumado a elevación del ST en aVR (aVR > V1)?',
        options: [
          'Sospecha alta de isquemia subendocárdica global por lesión crítica de Tronco Coronario Izquierdo o enfermedad multivaso severa',
          'Pericarditis aguda benigna sin riesgo coronario',
          'Inversión técnica simple de los cables LA y RA',
          'Repolarización precoz fisiológica del deportista',
        ],
        correctIndex: 0,
        explanation: 'Las guías ESC 2023 destacan el patrón de depresión difusa del ST en ≥ 6 derivaciones + elevación en aVR (≥ V1) como marcador de TCI o enfermedad grave de 3 vasos.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Equivalentes de Alto Riesgo Coronario',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'SCASEST e isquemia subendocárdica' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Patrón de isquemia subendocárdica global crítica (patrón TCI/multivaso)',
      definition: 'Depresión horizontal o descendente del segmento ST ≥ 1 mm en seis o más derivaciones combinada con elevación del segmento ST ≥ 1 mm en aVR (y frecuentemente V1).',
      electrophysiologicalMechanism: 'Isquemia circunferencial severa del subendocardio ventricular izquierdo cuyo vector resultante apunta hacia la base cardíaca derecha (hacia aVR).',
      stSegment: 'Descenso marcado en I, II, aVL y V3–V6 con elevación recíproca evidente en aVR (mayor que en V1).',
      tWave: 'Aplanada o invertida en precordiales laterales; positiva o bifásica en aVR.',
      qtInterval: 'Normal o levemente prolongado.',
      characteristicMorphology: 'Descenso extenso "en cascada" del ST en derivaciones inferolaterales acompañado de elevación conspicua del ST en aVR.',
      bestLeads: ['aVR', 'V1', 'V4', 'V5', 'V6', 'II'],
      diagnosticCriteria: [
        'Infradesnivel ST ≥ 0.1 mV (1 mm) en ≥ 6 derivaciones.',
        'Supradesnivel ST ≥ 0.1 mV en aVR (habitualmente ST↑ aVR > ST↑ V1).',
      ],
      commonCauses: ['Estenosis crítica del Tronco Coronario Izquierdo (TCI)', 'Enfermedad coronaria grave de 3 vasos', 'Isquemia circunferencial grave por shock, anemia severa o estenosis aórtica crítica'],
      clinicalManifestations: ['Angina opresiva intensa, diaforesis, disnea, hipotensión o edema agudo de pulmón'],
      severitySigns: ['Shock cardiogénico, arritmias ventriculares malignas o elevación de ST en aVR > 1.5 mm'],
      educationalManagement: 'Manejo inmediato como SCA de muy alto riesgo según ESC 2023: monitorización continua, estabilización y coronariografía urgente (< 2 h si inestabilidad/dolor refractario); evitar carga previa de prasugrel/ticagrelor si es probable cirugía de revascularización urgente de TCI.',
      commonPitfalls: ['Ignorar sistemáticamente la derivación aVR ("la derivación olvidada") y subestimar el cuadro como un SCASEST rutinario sin urgencia hemodinámica.'],
      relatedRhythmIds: ['subendocardial_ischemia', 'nstemi', 'de_winter'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'sgarbossa_lbbb',
      name: 'IAM con BRIHH (Criterios de Sgarbossa Modificados)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '70 – 110 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS ancho ≥ 120 ms con morfología de BRIHH (rS/QS en V1 y R ancha en I, V5–V6)',
      characteristics: [
        'Permite diagnosticar oclusión coronaria aguda (IAMCEST) en presencia de BRIHH o marcapasos ventricular derecho.',
        'Criterio 1: Elevación CONCORDANTE del ST ≥ 1 mm en cualquier derivación con QRS positivo (p. ej. V5, V6, I o II).',
        'Criterio 2: Descenso CONCORDANTE del ST ≥ 1 mm en V1, V2 o V3 (donde el QRS es negativo).',
        'Criterio 3 (Smith modificado): Elevación DISCORDANTE excesiva del ST ≥ 25% de la profundidad de la onda S (ST/S ≤ -0.25) en V1–V4.',
      ],
      differentialDiagnosis: ['BRIHH crónico sin isquemia (discordancia apropiada < 25%)', 'Estimulación ventricular por marcapasos VVI/DDD', 'Pericarditis sobre BRI'],
      physiologicalExplanation:
        'En el BRI no isquémico el ST siempre es opuesto al QRS y proporcional a su amplitud; una corriente de lesión coronaria aguda rompe esa regla generando concordancia ST-QRS o una elevación discordante desproporcionada (> 25% de la onda S).',
      clinicalRelevance:
        'La aplicación de Smith-Sgarbossa modificado identifica qué pacientes con BRI y dolor torácico necesitan angioplastia primaria inmediata evitando tanto retrasos fatales como falsos códigos infarto.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'sgarbossa_lbbb', heartRate: 88, qrsDurationMs: 148, stDeviationMv: 0.24 }),
      exercise: {
        question: 'En un paciente con dolor torácico agudo y Bloqueo de Rama Izquierda (BRI), ¿cuál hallazgo cumple criterios modificados de Sgarbossa para IAMCEST?',
        options: [
          'Elevación concordante del ST ≥ 1 mm en derivación con QRS positivo (ej. V5–V6) o elevación discordante ≥ 25% de la onda S',
          'Elevación discordante leve del ST de 1.5 mm en V2 frente a una onda S de 22 mm (relación 7%)',
          'Descenso leve del ST de 1 mm en V6 donde la R mide 14 mm',
          'Onda P positiva normal antes de cada QRS ancho',
        ],
        correctIndex: 0,
        explanation: 'Cualquier elevación concordante del ST ≥ 1 mm en derivaciones positivas, descenso concordante ≥ 1 mm en V1–V3 o elevación discordante ≥ 25% de la onda S indica oclusión coronaria aguda en presencia de BRI.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAM en Trastornos de Conducción',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Equivalente de IAMCEST en Bloqueo Completo de Rama Izquierda',
      definition: 'Diagnóstico electrocardiográfico de oclusión coronaria aguda sobre un BRIHH (o ritmo estimulado de VD) basado en la pérdida de discordancia apropiada (criterios de Sgarbossa / Smith modificados).',
      electrophysiologicalMechanism: 'La corriente de lesión subepicárdica aguda se suma al vector de repolarización secundario del BRI, volviendo el segmento ST concordante con el QRS o exagerando desproporcionadamente su elevación discordante.',
      stSegment: 'Elevación concordante ≥ 1 mm en derivaciones con R dominante (I, aVL, V5–V6) y/o elevación discordante excesiva (> 25% de S) en V1–V3.',
      tWave: 'Hiperaguda o concordante con el ST elevado.',
      qtInterval: 'Levemente prolongado por QRS ancho.',
      characteristicMorphology: 'Morfología basal de BRIHH en la que el segmento ST asciende de forma concordante en V5–V6 (con R positiva) o sobresale excesivamente en V1–V3.',
      bestLeads: ['V5', 'V6', 'I', 'V1', 'V2', 'V3'],
      diagnosticCriteria: [
        'Elevación concordante del ST ≥ 1 mm en ≥ 1 derivación con QRS positivo (5 puntos Sgarbossa).',
        'Depresión concordante del ST ≥ 1 mm en V1, V2 o V3 (3 puntos Sgarbossa).',
        'Smith modificado: relación ST/S ≤ -0.25 (elevación discordante ≥ 25% de la profundidad de la onda S precedente).',
      ],
      commonCauses: ['Oclusión coronaria aguda (frecuentemente DA proximal o circunfleja) en paciente con BRI nuevo o preexistente'],
      clinicalManifestations: ['Dolor torácico anginoso típico, disnea súbita, diaforesis o shock'],
      severitySigns: ['Inestabilidad hemodinámica, edema pulmonar agudo o múltiples criterios positivos'],
      educationalManagement: 'Si se cumplen criterios de Sgarbossa / Smith modificados con clínica isquémica: manejar como equivalente de IAMCEST con activación urgente de reperfusión (angioplastia primaria) según ESC 2023.',
      commonPitfalls: ['Activar código IAMCEST solo porque "tiene BRI" sin comprobar Sgarbossa, o descartar un infarto grave pensando que "el BRI no se puede interpretar".'],
      relatedRhythmIds: ['lbbb', 'stemi_anterior', 'pacemaker'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'wellens_type_b',
      name: 'Patrón de Wellens Tipo B (Ondas T Invertidas Profundas)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Estrecho, sin ondas Q patológicas en V1–V4 y con progresión conservada de R',
      characteristics: [
        'Variante más frecuente del síndrome de Wellens (~75% de los casos) frente al tipo A (~25%, bifásico).',
        'Ondas T profundamente invertidas y SIMÉTRICAS en V2 y V3 (a menudo extendiéndose a V1–V5).',
        'Segmento ST isoeléctrico o mínimamente elevado (< 1 mm), sin ondas Q anteriores y habitualmente registrado cuando el dolor anginoso ya cedió.',
      ],
      differentialDiagnosis: ['Wellens tipo A (T bifásica +/-)', 'Miocardiopatía de Takotsubo (extensión difusa + QT > 500 ms)', 'Hipertrofia ventricular derecha / TEP (sobrecarga derecha)'],
      physiologicalExplanation:
        'Reperfusión miocárdica espontánea tras oclusión suboclusiva crítica proximal de la descendente anterior, generando edema subepicárdico y gradiente transitorio con T simétrica profundamente invertida.',
      clinicalRelevance:
        'Predice infarto anterior extenso inminente en días o semanas si se realiza prueba de esfuerzo (CONTRAINDICADA) en lugar de coronariografía precoz.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'wellens_type_b', heartRate: 70, amplitudeMv: 0.94, pWaveMv: 0.13, qrsDurationMs: 90, stDeviationMv: 0.02, tWaveMv: -0.58, axisDegrees: 38 }),
      exercise: {
        question: '¿Qué diferencia al patrón de Wellens Tipo B del Tipo A y qué prueba está CONTRAINDICADA en ambos?',
        options: [
          'El Tipo B presenta ondas T invertidas profundas y simétricas en V2–V4 (en vez de bifásicas +/-) y la prueba de esfuerzo está contraindicada',
          'El Tipo B solo afecta la cara inferior y requiere ergometría inmediata',
          'El Tipo B tiene ondas Q profundas y elevación convexa del ST > 5 mm',
          'El Tipo B indica pericarditis crónica resuelta',
        ],
        correctIndex: 0,
        explanation: 'El patrón de Wellens tipo B (~75%) muestra ondas T invertidas profundas y simétricas en V2–V4 sin ondas Q; realizar una prueba de esfuerzo puede provocar reoclusión de la DA proximal y muerte súbita.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Equivalentes de Alto Riesgo Coronario',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Equivalente de estenosis crítica proximal de arteria descendente anterior (Tipo B)',
      definition: 'Ondas T profundamente invertidas y simétricas en precordiales anteriores (V2–V3, frecuentemente V1–V5) sin ondas Q patológicas, detectadas en un paciente recientemente libre de dolor torácico.',
      electrophysiologicalMechanism: 'Aturdimiento miocárdico post-isquémico tras reperfusión espontánea de una lesión suboclusiva crítica proximal de la arteria descendente anterior.',
      stSegment: 'Isoeléctrico o convexo muy discreto (< 1 mm).',
      tWave: 'Profundamente invertida, puntiaguda y estrictamente simétrica en V2–V4.',
      qtInterval: 'Levemente prolongado (450–480 ms).',
      characteristicMorphology: 'QRS conservado sin Q en V2–V4 seguido de descenso simétrico profundo en V de la onda T.',
      bestLeads: ['V2', 'V3', 'V4', 'V1'],
      diagnosticCriteria: [
        'Ondas T invertidas profundas y simétricas en V2–V3 (y a menudo V1, V4–V5).',
        'Ausencia de ondas Q anteriores y progresión normal de R precordial.',
        'Historia reciente de angina resuelta con troponina normal o levemente elevada.',
      ],
      commonCauses: ['Estenosis crítica proximal de la arteria descendente anterior (DA)'],
      clinicalManifestations: ['Paciente a menudo asintomático en el momento del ECG tras haber sufrido angina en las horas previas'],
      severitySigns: ['Recurrencia de dolor con seudonormalización de onda T (indica reoclusión aguda de DA)'],
      educationalManagement: 'Ingreso hospitalario, tratamiento médico antiisquémico/antitrombótico completo y coronariografía precoz (ESC 2023). CONTRAINDICACIÓN absoluta de prueba de esfuerzo provocadora de isquemia.',
      commonPitfalls: ['Dar de alta al paciente o solicitar ergometría ambulatoria al ver troponina baja y ausencia de dolor en ese momento.'],
      relatedRhythmIds: ['wellens_type_a', 'stemi_anterior', 'takotsubo'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_anterolateral',
      name: 'IAMCEST Anterolateral Extenso (V1–V6, I, aVL)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '75 – 125 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Pérdida de progresión de onda R en V1–V3 u ondas Q incipientes',
      characteristics: [
        'Elevación convexa del segmento ST ("lomo de Pardee") en toda la cara anterior y lateral: V1–V6, I y aVL.',
        'Descenso recíproco marcado en derivaciones inferiores (III y aVF, y frecuentemente II).',
        'Traduce oclusión proximal de la arteria descendente anterior antes de la primera diagonal o enfermedad severa proximal.',
      ],
      differentialDiagnosis: ['IAMCEST anterior limitado (V1–V4)', 'Pericarditis aguda (cóncava sin recíprocos en III/aVF)', 'Miocardiopatía de Takotsubo'],
      physiologicalExplanation:
        'La oclusión proximal de la descendente anterior izquierda antes de las ramas septales y diagonales compromete simultáneamente el tabique, la pared anterior y la cara lateral del ventrículo izquierdo.',
      clinicalRelevance:
        'Infarto de gran masa miocárdica con alto riesgo de shock cardiogénico, bloqueo de rama nuevo, ruptura cardíaca y fibrilación ventricular.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'stemi_anterolateral', heartRate: 98, stDeviationMv: 0.30, tWaveMv: 0.40, axisDegrees: 25 }),
      exercise: {
        question: '¿Qué arteria y nivel de oclusión sugiere un IAMCEST con elevación del ST en V1–V6, I y aVL más descenso recíproco en III y aVF?',
        options: [
          'Oclusión proximal de la arteria descendente anterior izquierda (antes de la primera rama diagonal)',
          'Oclusión distal aislada de la arteria coronaria derecha',
          'Pericarditis viral benigna',
          'Hipertrofia ventricular derecha crónica',
        ],
        correctIndex: 0,
        explanation: 'La afectación simultánea de V1–V6 más la cara lateral alta (I y aVL) con descenso especular inferior señala oclusión muy proximal de la DA izquierda.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAMCEST Territorial',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Infarto agudo de miocardio con elevación del ST anterolateral extenso',
      definition: 'Lesión transmural masiva de las paredes anterior y lateral del VI con elevación convexa del ST en V1–V6, I y aVL acompañada de descenso recíproco en cara inferior.',
      electrophysiologicalMechanism: 'Isquemia transmural extensa desde el septo hasta la pared lateral alta cuyo vector apunta hacia adelante y a la izquierda (-15° a +30°), alejándose de III y aVF.',
      stSegment: 'Elevación convexa prominente en V1–V6, I y aVL con infradesnivel recíproco en III, aVF y II.',
      tWave: 'Fusionada inicialmente en el domo del ST elevado.',
      qtInterval: 'Normal o levemente prolongado.',
      characteristicMorphology: 'Supradesnivel convexo en bloque de V1 a V6 + I/aVL con amputación de onda R anterior y espejo profundo en III/aVF.',
      bestLeads: ['V2', 'V3', 'V4', 'V5', 'I', 'aVL', 'III'],
      diagnosticCriteria: [
        'Elevación del ST ≥ 1–2 mm en precordiales V1–V6 contiguas y en derivaciones laterales altas I y aVL.',
        'Descenso recíproco evidente en cara inferior (III y aVF).',
      ],
      commonCauses: ['Oclusión proximal de la arteria descendente anterior (pre-diagonal) o lesión suboclusiva crítica multivaso'],
      clinicalManifestations: ['Angina intensa, disnea súbita, diaforesis profusa, hipotensión o estertores pulmonares'],
      severitySigns: ['Shock cardiogénico (Killip IV), edema agudo de pulmón, bloqueo de rama agudo o TV/FV'],
      educationalManagement: 'Activación inmediata de código infarto para angioplastia primaria emergente y soporte hemodinámico/ventilatorio precoz si hay signos de bajo gasto.',
      commonPitfalls: ['Confundir la elevación difusa anterior+lateral con pericarditis ignorando la convexidad y el claro descenso recíproco en III y aVF.'],
      relatedRhythmIds: ['stemi_anterior', 'stemi_high_lateral', 'subacute_stemi_qs'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_high_lateral',
      name: 'IAMCEST Lateral Alto ("Bandera de Sudáfrica": I, aVL, V2)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '65 – 110 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Estrecho, ondas Q incipientes en aVL/I',
      characteristics: [
        'Signo de la "Bandera de Sudáfrica": elevación del ST en I, aVL y V2 junto con descenso recíproco profundo en III (y aVF).',
        'Suele pasar inadvertido porque V3–V6 e II permanecen prácticamente isoeléctricos.',
        'Característico de oclusión aguda de la primera rama diagonal (D1) de la DA o de una rama obtusa marginal alta.',
      ],
      differentialDiagnosis: ['IAMCEST inferior (diagnóstico erróneo si solo se fija en el descenso de III como isquemia inferior)', 'HVI con sobrecarga', 'IAMCEST lateral extenso'],
      physiologicalExplanation:
        'La primera rama diagonal irriga la región anterolateral alta; el vector de lesión apunta hacia -30° (aVL y I) y anteriormente hacia V2, alejándose directamente de III (+120°).',
      clinicalRelevance:
        'Es uno de los IAMCEST que más se pasan por alto en urgencias cuando el clínico busca cambios en bloques de derivaciones contiguas clásicas.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'stemi_high_lateral', heartRate: 86, stDeviationMv: 0.26, axisDegrees: 10 }),
      exercise: {
        question: 'En un paciente con dolor torácico y elevación del ST en aVL, I y V2 más descenso marcado del ST en III ("Bandera de Sudáfrica"), ¿qué vaso suele estar ocluido?',
        options: [
          'La primera rama diagonal (D1) de la arteria descendente anterior o una marginal alta',
          'La arteria coronaria derecha proximal',
          'Únicamente una rama septal menor sin relevancia clínica',
          'Ninguna arteria: corresponde a variación postural normal',
        ],
        correctIndex: 0,
        explanation: 'El patrón de la Bandera de Sudáfrica (ST↑ en I, aVL y V2 con espejo profundo en III) es patognomónico de oclusión de la primera diagonal o lateral alta.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Equivalentes de IAMCEST',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Infarto agudo lateral alto (oclusión de 1.ª diagonal / signo de la Bandera de Sudáfrica)',
      definition: 'Oclusión coronaria lateral alta manifestada por elevación del ST en aVL, I y V2 acompañada de infradesnivel recíproco prominente en III y aVF en la presentación de 12 derivaciones.',
      electrophysiologicalMechanism: 'Vector de lesión dirigido hacia la pared anterolateral alta (-30° frontal y levemente anterior), generando elevación máxima en aVL/I/V2 y depresión especular en III.',
      stSegment: 'Elevación ≥ 1 mm en aVL y I más ascenso en V2; depresión recíproca profunda en III y aVF.',
      tWave: 'Integrada o picuda positiva en aVL y V2; invertida o deprimida en III.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Disposición visual en el formato 4×3 del ECG con I, aVL y V2 elevados y III descendido en diagonal ("Bandera de Sudáfrica").',
      bestLeads: ['aVL', 'I', 'V2', 'III', 'aVF'],
      diagnosticCriteria: [
        'Elevación del ST en aVL (a menudo ≥ 1 mm) y en I.',
        'Elevación concomitante del ST en V2 sin ascenso en V3–V6.',
        'Descenso recíproco conspicuo en derivación III (y aVF).',
      ],
      commonCauses: ['Oclusión aguda de la primera rama diagonal (D1) de la DA o rama obtusa marginal alta de la circunfleja'],
      clinicalManifestations: ['Dolor torácico anginoso agudo, diaforesis, opresión precordial'],
      severitySigns: ['Extensión hacia territorio anterior o arritmias ventriculares agudas'],
      educationalManagement: 'Reconocerlo como equivalente directo de IAMCEST y activar angioplastia primaria urgente; comparar cuidadosamente aVL frente a III ante cualquier infradesnivel en cara inferior.',
      commonPitfalls: ['Interpretar el descenso aislado de III/aVF como "SCASEST inferior" pasando por alto la elevación clave en aVL y V2.'],
      relatedRhythmIds: ['stemi_lateral', 'stemi_anterolateral', 'stemi_inferior'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_inferolateral',
      name: 'IAMCEST Inferolateral (II, III, aVF, V5–V6)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '55 – 105 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal o con ondas Q en cara inferior',
      characteristics: [
        'Elevación convexa del ST simultáneamente en cara inferior (II, III, aVF) y cara lateral baja (V5–V6).',
        'Descenso recíproco del ST en aVL y en precordiales anteriores V1–V2 (frecuente compromiso posterolateral asociado).',
        'Típico de oclusión de arteria circunfleja dominante o coronaria derecha extensa con ramas posterolaterales.',
      ],
      differentialDiagnosis: ['IAMCEST inferior aislado', 'Pericarditis aguda (elevación difusa sin depresión en aVL ni V1–V2)', 'Infarto de VD (presenta ST↑ en V1)'],
      physiologicalExplanation:
        'El territorio inferior y lateral apical comparten irrigación cuando la arteria circunfleja es dominante o cuando una coronaria derecha extensa da ramas posterolaterales amplias.',
      clinicalRelevance:
        'Implica mayor área isquémica que el IAM inferior aislado, mayor riesgo de insuficiencia mitral isquémica y obliga a buscar compromiso posterior (V7–V9).',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'stemi_inferolateral', heartRate: 68, stDeviationMv: 0.28, axisDegrees: 55 }),
      exercise: {
        question: '¿Qué hallazgo diferencia un IAMCEST inferolateral (II, III, aVF, V5–V6) de una pericarditis aguda estadio I?',
        options: [
          'La presencia de descenso recíproco del ST en aVL y V1–V2 con elevación convexa localizada',
          'La ausencia de ondas P en todo el trazado',
          'La elevación del PR en todas las derivaciones',
          'La presencia de complejos QRS menores de 40 ms',
        ],
        correctIndex: 0,
        explanation: 'Aunque ambos afectan cara inferior y V5–V6, el IAMCEST inferolateral muestra morfología convexa y marcado descenso especular en aVL y V1–V2 (ausente en la pericarditis).',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAMCEST Territorial',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'Infarto de ventrículo derecho y cara posterior' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Infarto agudo de miocardio inferolateral con elevación del ST',
      definition: 'Lesión transmural combinada de las paredes inferior y lateral baja del VI expresada con elevación del ST en II, III, aVF, V5 y V6.',
      electrophysiologicalMechanism: 'Oclusión de arteria circunfleja izquierda o coronaria derecha dominante extensa con vector dirigido hacia abajo, atrás e izquierda.',
      stSegment: 'Elevación convexa en II, III, aVF, V5 y V6; infradesnivel especular en aVL y V1–V2.',
      tWave: 'Positiva fusionada inicialmente al ST elevado.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Supradesnivel convexo en II, III, aVF, V5 y V6 combinado con espejo en aVL y V1–V2.',
      bestLeads: ['II', 'III', 'aVF', 'V5', 'V6', 'aVL', 'V1', 'V2'],
      diagnosticCriteria: [
        'Elevación del ST ≥ 1 mm en ≥ 2 derivaciones inferiores (II, III, aVF) más V5 y V6.',
        'Descenso recíproco del ST en aVL (y frecuentemente V1–V2 si existe extensión posterior).',
      ],
      commonCauses: ['Oclusión aguda de arteria circunfleja dominante o rama distal extensa de coronaria derecha'],
      clinicalManifestations: ['Dolor precordial o epigástrico intenso, cortejo vagal, disnea'],
      severitySigns: ['Disfunción de músculo papilar posteromedial (soplo mitral nuevo, edema pulmonar) o bloqueo AV'],
      educationalManagement: 'Registrar derivaciones V7–V9 y V4R; evitar nitratos hasta descartar compromiso del VD; activar reperfusión coronaria urgente.',
      commonPitfalls: ['Confundirlo con pericarditis por afectar cara inferior y lateral a la vez, olvidando mirar el descenso recíproco en aVL y V1–V2.'],
      relatedRhythmIds: ['stemi_inferior', 'stemi_posterior', 'pericarditis'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'subacute_stemi_qs',
      name: 'IAM Subagudo Evolucionado (Onda Q + ST + T Invertida)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '60 – 100 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Complejos QS o Qr profundos patológicos (≥ 40 ms) en V1–V4',
      characteristics: [
        'Patrón clásico de infarto transmural en fase subaguda / evolutiva (6–48 horas tras la oclusión): coexistencia de necrosis, lesión y reperfusión/isquemia.',
        'Complejos QS en V1–V2 / ondas Q patológicas en V3–V4 con pérdida de onda R.',
        'Segmento ST aún elevado en arco convexo ("en cúpula de Pardee") que desciende bruscamente hacia ondas T invertidas profundas y simétricas.',
      ],
      differentialDiagnosis: ['IAMCEST hiperagudo inicial (sin Q ni T invertida todavía)', 'Secuela crónica antigua (ST isoeléctrico)', 'Aneurisma ventricular izquierdo (si persiste > 3–4 semanas)'],
      physiologicalExplanation:
        'A medida que la necrosis transmural progresa se pierden fuerzas iniciales (onda Q/QS), la corriente de lesión subepicárdica disminuye parcialmente y aparece retardo de repolarización epicárdica (onda T invertida simétrica).',
      clinicalRelevance:
        'Permite datar cronológicamente un infarto evolucionado que acude tardíamente a urgencias y valorar viabilidad o riesgo de complicaciones mecánicas/aneurisma.',
      guidelineReference: 'Vélez · Castellano · ESC 2023 ACS Guidelines',
      defaultParams: makeParams({ rhythmId: 'subacute_stemi_qs', heartRate: 82, stDeviationMv: 0.18, tWaveMv: -0.36 }),
      exercise: {
        question: '¿Qué combinación electrocardiográfica caracteriza la fase subaguda/evolutiva de un IAM transmural (6–48 horas)?',
        options: [
          'Ondas Q patológicas/QS con elevación convexa residual del ST y onda T terminal invertida profunda y simétrica',
          'Ondas R gigantes con PR corto y onda delta',
          'Elevación cóncava difusa sin ondas Q y PR descendido',
          'Ausencia de ondas P con ondas F en diente de sierra',
        ],
        correctIndex: 0,
        explanation: 'La tríada evolutiva del IAM subagudo combina necrosis establecida (Q/QS), lesión residual (ST en arco) e isquemia epicárdica (T invertida simétrica).',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Evolución Cronológica del IAM',
      citations: [
        { sourceId: 'velez', chapter: 'Isquemia, lesión, necrosis y alteraciones electrolíticas' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Infarto de miocardio en fase evolutiva / subaguda',
      definition: 'Estadio intermedio del infarto transmural en el que coexisten ondas Q patológicas o complejos QS, elevación convexa residual del ST y ondas T invertidas profundas y simétricas.',
      electrophysiologicalMechanism: 'Combinación temporal de tejido necrótico inexcitable (onda Q), miocardio periinfarto parcialmente despolarizado (ST convexo) y prolongación epicárdica del potencial de acción (T negativa simétrica).',
      stSegment: 'Elevación residual en arco convexo ("Pardee evolutivo") en V1–V4.',
      tWave: 'Invertida terminal profunda y simétrica en V1–V4.',
      qtInterval: 'Moderadamente prolongado en precordiales anteriores.',
      characteristicMorphology: 'Complejos QS/Qr seguidos de ST elevado arqueado que cae en una onda T negativa simétrica en V1–V4.',
      bestLeads: ['V1', 'V2', 'V3', 'V4'],
      diagnosticCriteria: [
        'Ondas Q ≥ 40 ms o complejos QS en ≥ 2 derivaciones contiguas.',
        'Supradesnivel convexo residual del ST que se invierte terminalmente en onda T negativa simétrica.',
      ],
      commonCauses: ['Infarto transmural de presentación tardía (> 6–12 h) o tras reperfusión parcial'],
      clinicalManifestations: ['Antecedente de dolor torácico horas o días antes, disnea progresiva o angina residual'],
      severitySigns: ['Persistencia de ST elevado > 3 semanas (sospechar aneurisma ventricular), derrame pericárdico o TV monomórfica'],
      educationalManagement: 'Evaluar clínica actual (dolor activo o inestabilidad eléctrica aún indican estrategia invasiva según ESC 2023), ecocardiograma para FEVI y complicaciones mecánicas.',
      commonPitfalls: ['Asumir automáticamente que un ECG con QS + ST elevado corresponde a "infarto viejo" sin verificar si existe dolor actual o elevación aguda dinámica.'],
      relatedRhythmIds: ['stemi_anterior', 'old_q_infarct', 'reperfusion_t_inversion'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'prinzmetal_vasospasm',
      name: 'Angina Vasospástica de Prinzmetal (Espasmo Coronario)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '60 – 105 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con ondas R preservadas y SIN ondas Q patológicas',
      characteristics: [
        'Elevación marcada y transitoria del segmento ST fusionada con ondas T altas y picudas durante crisis anginosas en reposo (típicamente nocturnas/madrugada).',
        'Ausencia de ondas Q de necrosis; el trazado se normaliza por completo en minutos al ceder el espasmo o tras nitroglicerina.',
        'Puede desencadenar extrasístoles ventriculares, taquicardia ventricular polimórfica o bloqueo AV transitorio durante el pico del espasmo.',
      ],
      differentialDiagnosis: ['IAMCEST trombótico (persistente y evoluciona a Q)', 'Ondas T hiperagudas iniciales', 'Repolarización precoz'],
      physiologicalExplanation:
        'Hiperreactividad del músculo liso vascular epicárdico coronario que produce oclusión funcional transitoria completa y corriente de lesión transmural reversible.',
      clinicalRelevance:
        'El tratamiento de elección se basa en nitratos y bloqueadores de los canales de calcio (evitar betabloqueantes no selectivos que pueden empeorar el espasmo alfa-adrenérgico).',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'prinzmetal_vasospasm', heartRate: 84, stDeviationMv: 0.34, tWaveMv: 0.62 }),
      exercise: {
        question: '¿Qué rasgo clínico-electrocardiográfico distingue la angina vasospástica de Prinzmetal de un IAMCEST trombótico establecido?',
        options: [
          'Elevación transitoria del ST con T altas sin desarrollo de ondas Q que revierte completamente con nitratos al ceder el espasmo',
          'Aparición permanente de complejos QS con T invertidas crónicas',
          'Onda J de Osborn con bradicardia extrema',
          'Bloqueo completo de rama derecha fijo de por vida',
        ],
        correctIndex: 0,
        explanation: 'El espasmo coronario transitorio de Prinzmetal provoca lesión transmural reversible que se resuelve rápidamente tras nitroglicerina sin dejar ondas Q de necrosis.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Síndromes Vasospásticos Coronarios',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'Diagnóstico inicial e interpretación ECG en dolor torácico agudo' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Isquemia transmural transitoria por vasoespasmo coronario epicárdico',
      definition: 'Elevación aguda reversible del segmento ST acompañada de ondas T altas durante episodios de angina de reposo por espasmo focal de una arteria coronaria epicárdica.',
      electrophysiologicalMechanism: 'Espasmo intenso reversible mediado por disfunción endotelial y vasoconstricción alfa/serotoninérgica que provoca isquemia transmural aguda sin trombosis fija.',
      stSegment: 'Elevación prominente monofásica en territorio afectado (p. ej. V2–V5 y cara inferior) durante la crisis.',
      tWave: 'Alta, picuda y positiva fusionada al ST elevado.',
      qtInterval: 'Normal o discretamente prolongado durante el espasmo.',
      characteristicMorphology: 'Onda monofásica gigante ST-T positiva sin ondas Q patológicas ni amputación de la onda R.',
      bestLeads: ['V2', 'V3', 'V4', 'V5', 'II'],
      diagnosticCriteria: [
        'Elevación transitoria del ST ≥ 1 mm coincidente con angina de reposo.',
        'Resolución rápida del ST y del dolor tras administración de nitratos (sin evolución a ondas Q).',
      ],
      commonCauses: ['Tabaquismo intenso, consumo de cocaína/anfetaminas, triptanes, ergotamina o disfunción vasomotora endotelial'],
      clinicalManifestations: ['Angina intensa de reposo predominante de madrugada/mañana, palpitaciones o síncope arrítmico'],
      severitySigns: ['TV polimórfica, FV, bloqueo AV completo transitorio o síncope durante el episodio'],
      educationalManagement: 'Nitroglicerina sublingual/IV y calcioantagonistas (amlodipino/diltiazem); descartar enfermedad aterosclerótica asociada si es el primer episodio y evitar betabloqueantes no selectivos.',
      commonPitfalls: ['Administrar betabloqueantes no selectivos en vasoespasmo activo (p. ej. por cocaína) exacerbando la vasoconstricción alfa-mediada.'],
      relatedRhythmIds: ['hyperacute_t', 'stemi_anterior', 'early_repolarization'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'reperfusion_t_inversion',
      name: 'Isquemia Subepicárdica / Reperfusión (T Invertida Simétrica)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '60 – 95 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con ondas R preservadas y sin ondas Q',
      characteristics: [
        'Ondas T negativas, picudas y estrictamente SIMÉTRICAS en precordiales anteriores/laterales (V2–V6, I, aVL) con segmento ST isoeléctrico.',
        'Representa isquemia subepicárdica clásica o patrón electrocardiográfico de reperfusión exitosa tras trombólisis / angioplastia.',
        'En pacientes sin reperfusión previa requiere diferenciar de patrón de Wellens (cuando se localiza en V2–V3 sin dolor) y de miocardiopatía.',
      ],
      differentialDiagnosis: ['Patrón de Wellens Tipo B (focal en V2–V3)', 'HVI con sobrecarga (T invertida ASIMÉTRICA + descenso ST)', 'Miocardiopatía de Takotsubo (QT muy largo > 500 ms)'],
      physiologicalExplanation:
        'La isquemia subepicárdica y la reperfusión miocárdica alargan selectivamente la duración del potencial de acción del epicardio respecto al endocardio, invirtiendo el sentido de la repolarización ventricular.',
      clinicalRelevance:
        'Su aparición temprana tras fibrinólisis o ICP indica recanalización coronaria exitosa; en cambio, si aparece de novo con clínica anginosa traduce isquemia coronaria activa de alto riesgo.',
      guidelineReference: 'Vélez · Castellano · ESC 2023 ACS Guidelines',
      defaultParams: makeParams({ rhythmId: 'reperfusion_t_inversion', heartRate: 74, stDeviationMv: 0.0, tWaveMv: -0.34 }),
      exercise: {
        question: '¿Qué diferencia morfológica permite distinguir la onda T de isquemia subepicárdica / reperfusión frente a la onda T negativa de la sobrecarga ventricular (HVI)?',
        options: [
          'La T isquémica es simétrica ("en punta de flecha") con ST isoeléctrico, mientras la de sobrecarga es asimétrica con descenso descendente del ST',
          'La T isquémica solo aparece en aVR',
          'La T isquémica siempre tiene duración menor a 20 ms',
          'La sobrecarga ventricular nunca invierte la onda T en V5–V6',
        ],
        correctIndex: 0,
        explanation: 'La onda T de isquemia subepicárdica o reperfusión es simétrica con vértice agudo y ST plano; la sobrecarga sistólica (HVI) muestra descenso gradual del ST seguido de T asimétrica.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Isquemia Subepicárdica y Reperfusión',
      citations: [
        { sourceId: 'velez', chapter: 'Isquemia, lesión, necrosis y alteraciones electrolíticas' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
        { sourceId: 'esc_acs_2023', chapter: 'SCASEST e isquemia subendocárdica' },
      ],
      classification: 'Patrón de isquemia subepicárdica / reperfusión post-isquémica',
      definition: 'Inversión simétrica y puntiaguda de la onda T en múltiples derivaciones anterolaterales (V2–V6, I, aVL) sobre un segmento ST isoeléctrico y sin ondas Q patológicas.',
      electrophysiologicalMechanism: 'Prolongación homogénea de la repolarización en la capa subepicárdica que invierte el gradiente transmural normal del vector T.',
      stSegment: 'Isoeléctrico (punto J en línea base).',
      tWave: 'Negativa, profunda y simétrica ("en punta de flecha") en V2–V6, I y aVL.',
      qtInterval: 'Normal o levemente prolongado.',
      characteristicMorphology: 'Segmento ST plano seguido de ondas T invertidas simétricas de ramas iguales sin descenso J ni ondas Q.',
      bestLeads: ['V2', 'V3', 'V4', 'V5', 'V6', 'I', 'aVL'],
      diagnosticCriteria: [
        'Ondas T invertidas simétricas ≥ 1–2 mm en ≥ 2 derivaciones contiguas.',
        'Segmento ST en línea base y ausencia de ondas Q de necrosis.',
      ],
      commonCauses: ['Reperfusión exitosa post-ICP o fibrinólisis', 'Isquemia subepicárdica / SCASEST en evolución', 'Post-taquicardia o miocarditis'],
      clinicalManifestations: ['Resolución del dolor tras reperfusión coronaria, o angina subaguda si no se ha intervenido'],
      severitySigns: ['Pseudonormalización súbita a T positiva alta acompañada de dolor (indica reoclusión aguda del vaso)'],
      educationalManagement: 'Interpretar en contexto clínico: tras reperfusión confirma permeabilidad vascular; en paciente con angina reciente sin cateterismo, tratar como SCA de alto riesgo.',
      commonPitfalls: ['Confundir T invertidas simétricas isquémicas con "cambios inespecíficos de la repolarización" o sobrecarga izquierda.'],
      relatedRhythmIds: ['wellens_type_b', 'nstemi', 'lvh_strain'],
    }
  ),

  // =========================================================
  // G. SÍNDROMES Y PATRONES ESPECIALES (15)
  // =========================================================
  buildRhythmWithSheet(
    {
      id: 'pericarditis',
      name: 'Pericarditis Aguda (Estadio I)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '80 – 120 lpm (taquicardia sinusal reactiva frecuente)',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms con descenso del segmento PR en múltiples derivaciones (y ascenso en aVR)',
      qrsComplex: 'Estrecho sin ondas Q patológicas',
      characteristics: [
        'Elevación difusa y cóncava hacia arriba ("en silla de montar") del ST en I, II, aVL, aVF y V2–V6.',
        'Descenso característico del segmento PR respecto a la línea TP (y elevación del PR en aVR).',
        'Ausencia de cambios recíprocos territoriales y sin ondas Q de necrosis (Castellano / Vélez).',
      ],
      differentialDiagnosis: ['IAMCEST agudo', 'Repolarización precoz benigna', 'Miocarditis'],
      physiologicalExplanation:
        'Inflamación difusa del epicardio subpericárdico ventricular y auricular que genera corriente de lesión difusa no limitada a un territorio coronario.',
      clinicalRelevance:
        'Distinguirla del infarto agudo mediante morfología cóncava difusa, descenso del PR y ausencia de cambios recíprocos evita fibrinólisis innecesaria.',
      guidelineReference: 'Castellano · Vélez · ESC Pericardial Diseases',
      defaultParams: makeParams({ rhythmId: 'pericarditis', heartRate: 104, amplitudeMv: 0.98, pWaveMv: 0.15, qrsDurationMs: 84, stDeviationMv: 0.2, tWaveMv: 0.36, qtIntervalMs: 325, axisDegrees: 54 }),
      exercise: {
        question: '¿Qué hallazgo ayuda clásicamente a diferenciar la pericarditis aguda (Estadio I) de un síndrome coronario con elevación del ST?',
        options: [
          'Elevación difusa cóncava del ST ("en silla de montar") acompañada de descenso del segmento PR',
          'Elevación convexa localizada en un único territorio coronario con ondas Q y descenso recíproco',
          'Ausencia total de ondas P y QRS de 180 ms',
          'Onda U gigante con ST descendido',
        ],
        correctIndex: 0,
        explanation: 'La inflamación pericárdica produce elevación difusa cóncava del ST que respeta territorios coronarios y desciende el segmento PR (elevándolo en aVR).',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Inflamación Pericárdica',
      citations: [
        { sourceId: 'castellano', chapter: 'Canalopatías, pericarditis, electrolitos y marcapasos' },
        { sourceId: 'velez', chapter: 'Isquemia, lesión, necrosis y alteraciones electrolíticas' },
      ],
      classification: 'Patrón inflamatorio epicárdico/pericárdico agudo (Estadio I de Spodick)',
      definition: 'Alteración difusa de la repolarización auricular y ventricular por inflamación pericárdica aguda caracterizada por ascenso cóncavo del ST y descenso del segmento PR.',
      electrophysiologicalMechanism: 'Lesión superficial difusa del subepicardio ventricular (eleva el ST difusamente) y auricular (desciende el PR en derivaciones estándar y lo eleva en aVR).',
      stSegment: 'Elevación cóncava hacia arriba difusa (I, II, aVL, aVF, V2–V6) sin cambios recíprocos (salvo aVR y V1).',
      tWave: 'Positiva concordante en Estadio I; se aplana/invierte en estadios II–III.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Signo de Spodick (descenso PR + elevación cóncava difusa del ST "en guirnalda" o silla de montar).',
      bestLeads: ['II', 'V4', 'V5', 'V6', 'aVR'],
      diagnosticCriteria: [
        'Elevación cóncava difusa del ST en múltiples territorios no coronarios.',
        'Descenso del segmento PR (> 0.5 mm) en II/V4–V6 y ascenso del PR en aVR.',
        'Ausencia de ondas Q y relación ST/T en V6 > 0.25 (útil frente a repolarización precoz).',
      ],
      commonCauses: ['Pericarditis viral/idiopática', 'Autoinmune, urémica, post-IAM (Dressler), pospericardiotomía o neoplásica'],
      clinicalManifestations: ['Dolor torácico pleurítico que mejora al inclinarse hacia delante, roce pericárdico, febrícula'],
      severitySigns: ['Derrame pericárdico severo con alternancia eléctrica y taponamiento cardíaco'],
      educationalManagement: 'Antiinflamatorios (AINEs + colchicina en pericarditis aguda no complicada) y descartar derrame/taponamiento mediante ecocardiografía y elevación de troponinas (miopericarditis).',
      commonPitfalls: ['Administrar trombolíticos o anticoagulación plena confundiendo una pericarditis aguda con IAMCEST, aumentando el riesgo de hemopericardio.'],
      relatedRhythmIds: ['early_repolarization', 'stemi_anterior', 'electrical_alternans'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'brugada_type1',
      name: 'Patrón de Brugada Tipo 1',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Imagen similar a BRD incompleto en V1–V2 con elevación J ≥ 2 mm',
      characteristics: [
        'Elevación convexa ("en aleta de tiburón" o coved) del punto J y ST ≥ 2 mm (0.2 mV) en V1 y V2.',
        'Descenso progresivo del segmento ST hacia una onda T negativa simétrica en V1–V2.',
        'Ausencia de S empastada en derivaciones laterales I, V5 y V6 (diferencia con BRD verdadero).',
      ],
      differentialDiagnosis: ['Bloqueo completo de rama derecha', 'IAMCEST anteroseptal', 'Hiperpotasemia / DAVD'],
      physiologicalExplanation:
        'Canalopatía de sodio (frecuentemente SCN5A) que genera un gradiente transmural de repolarización en el tracto de salida del ventrículo derecho.',
      clinicalRelevance:
        'Asociado a síncope arrítmico y riesgo de FV nocturna o febril; la fiebre debe tratarse agresivamente y se prohíben bloqueadores de canales de Na+.',
      guidelineReference: 'ESC 2022 Ventricular Arrhythmias · Castellano',
      defaultParams: makeParams({ rhythmId: 'brugada_type1', heartRate: 70, qrsDurationMs: 108, stDeviationMv: 0.24 }),
      exercise: {
        question: '¿En qué derivaciones se diagnostica característicamente el patrón de Brugada Tipo 1 ("en aleta de tiburón")?',
        options: [
          'V1 y V2, con elevación convexa J/ST ≥ 2 mm y onda T negativa',
          'II, III y aVF exclusivamente',
          'I y aVL con ondas Q profundas',
          'V5 y V6 con T picudas',
        ],
        correctIndex: 0,
        explanation: 'El patrón tipo 1 se expresa en precordiales derechas (V1–V2) con elevación convexa coved ≥ 2 mm seguida de T invertida.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Canalopatías Hereditarias',
      citations: [
        { sourceId: 'esc_va_2022', chapter: 'Canalopatías: Síndrome de Brugada, QT Largo, QT Corto' },
        { sourceId: 'castellano', chapter: 'Canalopatías, pericarditis, electrolitos y marcapasos' },
      ],
      classification: 'Canalopatía arritmogénica hereditaria (patrón diagnóstico Tipo 1)',
      definition: 'Patrón electrocardiográfico diagnóstico caracterizado por elevación convexa (coved) del punto J ≥ 2 mm en al menos una derivación precordial derecha (V1 o V2) seguida de onda T negativa.',
      electrophysiologicalMechanism: 'Pérdida de función de canales de sodio (INa) con predominio de corriente transitoria de salida de potasio (Ito) en el epicardio del tracto de salida del VD, creando reentrada de fase 2.',
      stSegment: 'Elevación convexa ("coved") ≥ 2 mm desde punto J descendiendo hacia la onda T en V1–V2.',
      tWave: 'Negativa y simétrica en V1–V2.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Morfología en "aleta de tiburón" o silla convexa en V1–V2 sin S empastada en I ni V6.',
      bestLeads: ['V1', 'V2'],
      diagnosticCriteria: [
        'Elevación J/ST ≥ 2 mm de morfología coved en ≥ 1 derivación entre V1 y V2 (estándar o 2.º–3.er espacio intercostal).',
        'Onda T negativa terminal en la misma derivación.',
        'Síndrome de Brugada si se asocia a muerte súbita recuperada, síncope arrítmico o FV/TV polimórfica.',
      ],
      commonCauses: ['Mutaciones SCN5A (herencia autosómica dominante); desenmascarado por fiebre, cocaína, alcohol o fármacos bloqueadores de Na+'],
      clinicalManifestations: ['Asintomático (patrón aislado), síncopes nocturnos o respiración agónica nocturna'],
      severitySigns: ['Síncope arrítmico, historia familiar de muerte súbita o patrón tipo 1 espontáneo'],
      educationalManagement: 'Evitar estrictamente fármacos de lista Brugada (brugadadrugs.org: flecainida, propafenona, antidepresivos tricíclicos, propofol prolongado), tratar la fiebre de inmediato con antipiréticos y valorar DAI en sintomáticos según ESC 2022.',
      commonPitfalls: ['Confundir un Brugada tipo 1 en un paciente febril con IAMCEST anteroseptal o BRD simple.'],
      subtypes: ['Patrón Tipo 1 (coved, diagnóstico)', 'Patrón Tipo 2 (en silla de montar, no diagnóstico por sí solo)'],
      relatedRhythmIds: ['rbbb', 'stemi_anterior', 'long_qt'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'long_qt',
      name: 'Síndrome de QT Largo',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '55 – 85 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Estrecho (< 120 ms) con repolarización muy prolongada',
      characteristics: [
        'Intervalo QTc (Bazett) > 480–500 ms.',
        'Regla rápida de Dubin/Vélez: si la onda T termina más allá de la mitad del R-R, sospechar QT largo.',
        'Alto riesgo de degenerar en Torsades de Pointes tras pausas o estímulos adrenérgicos.',
      ],
      differentialDiagnosis: ['Hipopotasemia (fusión T-U)', 'Hipocalcemia (prolonga segmento ST)', 'Isquemia cerebral / HSA'],
      physiologicalExplanation:
        'Prolongación de la meseta o fase 3 del potencial de acción ventricular por canalopatías congénitas o fármacos bloqueadores de canales de potasio (IKr).',
      clinicalRelevance:
        'Identificar un QTc > 500 ms permite suspender fármacos prolongadores del QT y corregir K+/Mg2+ antes de que ocurra Torsades de Pointes.',
      guidelineReference: 'ESC 2022 Ventricular Arrhythmias · Dubin · Vélez',
      defaultParams: makeParams({ rhythmId: 'long_qt', heartRate: 64, amplitudeMv: 0.94, pWaveMv: 0.13, qtIntervalMs: 540, tWaveMv: 0.34, qrsDurationMs: 86, axisDegrees: 52 }),
      exercise: {
        question: '¿Cuál es la regla práctica rápida (Dubin / Vélez) para sospechar un intervalo QT prolongado en la tira de ritmo a simple vista?',
        options: [
          'El final de la onda T sobrepasa la mitad de la distancia entre dos ondas R consecutivas (QT > 50% del R-R)',
          'El intervalo PR mide menos de 120 ms',
          'El complejo QRS mide menos de 80 ms',
          'La onda P desaparece antes del QRS',
        ],
        correctIndex: 0,
        explanation: 'A frecuencias normales (60–100 lpm), un QT que supera la mitad del intervalo R-R orienta de inmediato a prolongación patológica del QTc.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Trastornos de Repolarización / Canalopatías',
      citations: [
        { sourceId: 'dubin', chapter: 'Isquemia, infarto y miscelánea' },
        { sourceId: 'esc_va_2022', chapter: 'Canalopatías: Síndrome de Brugada, QT Largo, QT Corto' },
      ],
      classification: 'Síndrome de prolongación congénita o adquirida de la repolarización ventricular',
      definition: 'Prolongación del intervalo QT corregido (QTc ≥ 480 ms diagnóstico o > 500 ms de alto riesgo; normal < 450 ms varón / < 460 ms mujer) que predispone a Torsades de Pointes.',
      electrophysiologicalMechanism: 'Disminución de corrientes repolarizantes de potasio (LQT1, LQT2, fármacos IKr) o aumento tardío de corriente de sodio (LQT3), alargando la duración del potencial de acción.',
      stSegment: 'Normal o prolongado según etiología.',
      tWave: 'Amplia, bífida, con muescas o de base prolongada.',
      qtInterval: 'Marcadamente prolongado (QTc > 480–500 ms).',
      characteristicMorphology: 'Complejo QRS estrecho seguido de una onda T desplazada hacia la segunda mitad del ciclo R-R.',
      bestLeads: ['II', 'V5', 'V6'],
      diagnosticCriteria: [
        'QTc (Bazett o Fridericia) ≥ 480 ms repetido (o ≥ 460 ms con síncope inexplicado).',
        'A frecuencias 60–100 lpm, el final de la T supera la mitad del intervalo R-R.',
      ],
      commonCauses: [
        'Adquirido: antiarrítmicos clase IA/III, macrólidos, fluoroquinolonas, antipsicóticos, antieméticos, hipopotasemia, hipomagnesemia, bradicardia.',
        'Congénito: LQT1, LQT2, LQT3.',
      ],
      clinicalManifestations: ['Asintomático hasta episodios de síncope arrítmico durante ejercicio/estrés (LQT1), ruidos (LQT2) o reposo/sueño (LQT3)'],
      severitySigns: ['QTc > 500 ms, alternancia macroscópica de onda T o extrasístoles R sobre T'],
      educationalManagement: 'En formas adquiridas: suspender de inmediato fármacos culpables (crediblemeds.org), corregir K+ y Mg2+ (sulfato de magnesio si inestabilidad). En congénitos: betabloqueadores (nadolol/propranolol) y evitar fármacos QT-prolongadores.',
      commonPitfalls: ['Incluir una onda U separada y pequeña dentro de la medición del QT o usar Bazett sin corregir en frecuencias > 100 lpm o < 50 lpm.'],
      subtypes: ['QT largo congénito (LQT1–LQT3)', 'QT largo adquirido (farmacológico / electrolítico)'],
      relatedRhythmIds: ['torsades', 'hypocalcemia', 'hypokalemia', 'short_qt'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'short_qt',
      name: 'Síndrome de QT Corto',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 95 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 180 ms',
      qrsComplex: 'Estrecho (< 120 ms)',
      characteristics: [
        'Intervalo QTc ≤ 330–340 ms (o ≤ 360 ms con historia clínica/genética según ESC 2022).',
        'Ausencia prácticamente completa de segmento ST: la onda T nace inmediatamente del punto J.',
        'Ondas T altas, estrechas y simétricas en precordiales.',
      ],
      differentialDiagnosis: ['Hipercalcemia (acorta el segmento ST)', 'Efecto digitálico', 'Hiperpotasemia'],
      physiologicalExplanation:
        'Ganancia de función en canales de potasio (KCNH2, KCNQ1, KCNJ2) que acelera drásticamente la repolarización ventricular y acorta los períodos refractarios.',
      clinicalRelevance:
        'Canalopatía rara pero asociada a FA paroxística en jóvenes y alto riesgo de fibrilación ventricular y muerte súbita.',
      guidelineReference: 'ESC 2022 Ventricular Arrhythmias',
      defaultParams: makeParams({ rhythmId: 'short_qt', heartRate: 74, amplitudeMv: 1.12, pWaveMv: 0.14, qtIntervalMs: 265, tWaveMv: 0.48, qrsDurationMs: 82, axisDegrees: 66 }),
      exercise: {
        question: '¿Qué umbral de QTc y hallazgo morfológico sugieren Síndrome de QT Corto en ausencia de hipercalcemia o digoxina?',
        options: [
          'QTc ≤ 330–340 ms con ausencia casi total de segmento ST y onda T alta/picuda pegada al QRS',
          'QTc > 520 ms con onda T aplanada y onda U gigante',
          'PR de 300 ms con QRS de 160 ms',
          'Elevación convexa del ST en V1–V2 con T negativa',
        ],
        correctIndex: 0,
        explanation: 'En el QT corto la repolarización está tan acelerada que el segmento ST desaparece y el QTc cae ≤ 340 ms.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Canalopatías Hereditarias',
      citations: [
        { sourceId: 'esc_va_2022', chapter: 'Canalopatías: Síndrome de Brugada, QT Largo, QT Corto' },
      ],
      classification: 'Canalopatía genética con acortamiento extremo de la repolarización',
      definition: 'Trastorno eléctrico hereditario definido por QTc ≤ 340 ms (o ≤ 360 ms con evento arrítmico/mutación/antecedente familiar) y ausencia del segmento ST.',
      electrophysiologicalMechanism: 'Aceleración de la fase 2–3 de repolarización con acortamiento heterogéneo de los períodos refractarios auriculares y ventriculares, facilitando reentrada rápida.',
      stSegment: 'Prácticamente ausente (la onda T se inserta directamente en el punto J).',
      tWave: 'Alta, simétrica y de base estrecha en precordiales.',
      qtInterval: 'Marcadamente acortado (QTc ≤ 330–340 ms) sin adaptarse normalmente a cambios de frecuencia.',
      characteristicMorphology: 'Onda T simétrica erguida adherida al final del QRS sin segmento ST plano.',
      bestLeads: ['V2', 'V3', 'II'],
      diagnosticCriteria: [
        'QTc ≤ 340 ms (ESC 2022), o QTc ≤ 360 ms junto con mutación patogénica, historia familiar de muerte súbita < 40 años o supervivencia a FV/TV.',
        'Descartar causas secundarias (hipercalcemia, hiperpotasemia, digital, hipertermia).',
      ],
      commonCauses: ['Mutaciones de canales de K+ (SQT1–3) o pérdida de función de Ca2+ (SQT4–6)'],
      clinicalManifestations: ['Palpitaciones (FA en jóvenes), síncope o muerte súbita cardíaca'],
      severitySigns: ['Historia de paro cardíaco recuperado, TV polimórfica/FV o síncope arrítmico'],
      educationalManagement: 'Exclusión de causas secundarias metabólicas; valoración por electrofisiología especializada para DAI y quinidina (que prolonga el QT) según guías ESC 2022.',
      commonPitfalls: ['Confundir un acortamiento adquirido por hipercalcemia o efecto digitálico con un síndrome congénito sin revisar laboratorio ni fármacos.'],
      relatedRhythmIds: ['hypercalcemia', 'long_qt', 'digitalis_effect'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'early_repolarization',
      name: 'Repolarización Precoz Benigna',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '50 – 85 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Estrecho con muesca o empastamiento terminal en el punto J ("anzuelo" / J-notching)',
      characteristics: [
        'Elevación cóncava del punto J ≥ 1 mm (0.1 mV) en derivaciones precordiales anterolaterales (V3–V6) o inferiores.',
        'Morfología característica en "anzuelo" (fishhook) o empastamiento al final de la R antes del ST.',
        'Ausencia de descenso del segmento PR (a diferencia de la pericarditis) y sin cambios recíprocos.',
      ],
      differentialDiagnosis: ['Pericarditis aguda', 'IAMCEST anterior/lateral', 'Patrón de Brugada'],
      physiologicalExplanation:
        'Aumento fisiológico del tono vagal e incremento heterogéneo de la corriente transitoria de potasio (Ito) en jóvenes y deportistas.',
      clinicalRelevance:
        'Hallazgo habitualmente benigno en atletas y jóvenes; solo un subtipo infrecuente inferolateral con ST horizontal/descendente y síncope inexplicado se asocia a síndrome de repolarización precoz maligna.',
      guidelineReference: 'Castellano · ESC 2022 Ventricular Arrhythmias · AHA/ACCF/HRS',
      defaultParams: makeParams({ rhythmId: 'early_repolarization', heartRate: 58, amplitudeMv: 1.12, pWaveMv: 0.14, prIntervalMs: 148, qrsDurationMs: 88, stDeviationMv: 0.14, tWaveMv: 0.45, qtIntervalMs: 410, axisDegrees: 72 }),
      exercise: {
        question: '¿Qué rasgo ayuda a distinguir la repolarización precoz benigna en V4–V6 de una pericarditis aguda?',
        options: [
          'Muesca en "anzuelo" (fishhook) en el punto J con ST ascendente, T altas y segmento PR normal (sin descenso del PR)',
          'Descenso marcado del segmento PR y relación ST/T > 0.25 en V6 con taquicardia sinusal',
          'Elevación convexa en V1–V2 con T invertida',
          'Ausencia completa de ondas P',
        ],
        correctIndex: 0,
        explanation: 'La repolarización precoz suele presentar bradicardia sinusal, muesca J en anzuelo, ondas T altas (relación ST/T en V6 < 0.25) y segmento PR isoeléctrico normal.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Variantes Fisiológicas y J-Wave',
      citations: [
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
        { sourceId: 'esc_va_2022', chapter: 'Canalopatías: Síndrome de Brugada, QT Largo, QT Corto' },
      ],
      classification: 'Patrón de repolarización precoz (habitualmente variante normal benigna)',
      definition: 'Elevación del punto J ≥ 1 mm con muesca ("fishhook") o empastamiento al final del QRS en ≥ 2 derivaciones contiguas inferiores y/o laterales, acompañada típicamente de ST cóncavo ascendente y ondas T prominentes.',
      electrophysiologicalMechanism: 'Activación temprana de la repolarización epicárdica mediada por Ito e hipertonía vagal.',
      stSegment: 'Elevación cóncava suave que nace del punto J muesqueado (1–3 mm).',
      tWave: 'Alta, asimétrica y concordante.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Muesca en "anzuelo" en el descenso terminal de la R (V4–V6) seguida de ST cóncavo ascendente y T alta.',
      bestLeads: ['V4', 'V5', 'V6', 'II'],
      diagnosticCriteria: [
        'Elevación del punto J ≥ 1 mm (0.1 mV) en ≥ 2 derivaciones contiguas (excluyendo V1–V3).',
        'Presencia de muesca terminal (notching) o empastamiento (slurring) en el descenso de la R.',
        'Segmento PR normal sin descenso y ausencia de cambios recíprocos.',
      ],
      commonCauses: ['Jóvenes sanos, varones, atletas entrenados, predominio vagal'],
      clinicalManifestations: ['Completamente asintomática'],
      severitySigns: ['Patrón inferolateral horizontal/descendente en superviviente de FV idiopática o síncope arrítmico familiar'],
      educationalManagement: 'Si es hallazgo incidental asintomático: no requiere restricción ni tratamiento; documentar en historia clínica para evitar futuras confusiones con IAMCEST.',
      commonPitfalls: ['Activar código infarto o trombólisis en un joven sano con dolor musculoesquelético por desconocer la morfología en anzuelo.'],
      relatedRhythmIds: ['pericarditis', 'stemi_anterior', 'brugada_type1'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'takotsubo',
      name: 'Miocardiopatía de Takotsubo',
      category: 'Otros',
      level: 'Experto',
      rateRange: '75 – 120 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal (sin ondas Q patológicas persistentes en evolución típica)',
      characteristics: [
        'Fase inicial: elevación difusa del ST en derivaciones anteriores/apicales (V2–V6) que simula IAMCEST anterior.',
        'Fase evolutiva (24–72 h): inversiones gigantes, profundas y simétricas de la onda T en V2–V6, I, II, aVL con marcada prolongación del QTc (> 500 ms).',
        'Típicamente respeta V1 y no se limita a un único territorio arterial coronario.',
      ],
      differentialDiagnosis: ['IAMCEST anterior / Patrón de Wellens', 'Hemorragia subaracnoidea (ondas T cerebrales)', 'Pericarditis aguda'],
      physiologicalExplanation:
        'Aturdimiento miocárdico apical reversible inducido por descarga masiva de catecolaminas tras estrés emocional o físico agudo.',
      clinicalRelevance:
        'Indistinguible inicialmente del IAMCEST sin coronariografía urgente; la marcada prolongación del QTc en fase subaguda conlleva riesgo de Torsades de Pointes.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Castellano',
      defaultParams: makeParams({ rhythmId: 'takotsubo', heartRate: 92, amplitudeMv: 0.86, pWaveMv: 0.13, qrsDurationMs: 90, qtIntervalMs: 520, tWaveMv: -0.45, stDeviationMv: 0.04, axisDegrees: 42 }),
      exercise: {
        question: '¿Qué evolución electrocardiográfica subaguda caracteriza clásicamente a la miocardiopatía de Takotsubo tras la fase inicial?',
        options: [
          'Inversiones profundas, simétricas y difusas de la onda T (V2–V6, I, II, aVL) con prolongación marcada del QTc',
          'Acortamiento extremo del QT a 240 ms con onda Delta',
          'Onda P picuda aislada sin cambios en ST-T',
          'Bloqueo completo de rama derecha fijo',
        ],
        correctIndex: 0,
        explanation: 'Tras simular un IAMCEST inicial, el Takotsubo desarrolla inversiones gigantes y difusas de T con QTc muy prolongado (> 500 ms), respetando habitualmente V1.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Miocardiopatías Agudas por Estrés',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'Diagnóstico diferencial e interpretación ECG en dolor torácico agudo' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Miocardiopatía por estrés (síndrome de balonización apical)',
      definition: 'Disfunción sistólica transitoria del ápex ventricular izquierdo desencadenada por estrés severo que imita un SCA en clínica y ECG, evolucionando a T invertidas gigantes difusas con QT largo.',
      electrophysiologicalMechanism: 'Edema miocárdico apical y toxicidad catecolamínica con gradiente transmural de repolarización que prolonga el potencial de acción.',
      stSegment: 'Elevación leve-moderada en fase hiperaguda que se resuelve dando paso a T negativas profundas.',
      tWave: 'Inversión profunda, ancha y simétrica en múltiples derivaciones (V2–V6, I, aVL, II) respetando habitualmente V1.',
      qtInterval: 'Marcadamente prolongado (QTc con frecuencia > 500 ms).',
      characteristicMorphology: 'Ondas T negativas gigantes y simétricas en cara anterolateral e inferior con QT largo marcado.',
      bestLeads: ['V2', 'V3', 'V4', 'V5', 'V6', 'aVL'],
      diagnosticCriteria: [
        'Cambios ECG dinámicos extensos (ST↑ o T invertidas gigantes difusas + QTc > 480–500 ms).',
        'Coronariografía sin lesiones oclusivas que expliquen la extensión del trastorno segmentario.',
        'Disquinesia apical circunferencial transitoria en ecocardiograma/ventriculografía.',
      ],
      commonCauses: ['Estrés emocional agudo ("corazón roto") o estrés físico severo (sepsis, cirugía, ictus, feocromocitoma)'],
      clinicalManifestations: ['Dolor torácico anginoso, disnea, insuficiencia cardíaca aguda en mujeres posmenopáusicas con mayor frecuencia'],
      severitySigns: ['Obstrucción dinámica del tracto de salida del VI, shock cardiogénico o Torsades de Pointes por QTc > 500 ms'],
      educationalManagement: 'En la fase aguda debe manejarse como SCA hasta descartar oclusión coronaria mediante coronariografía; vigilar el QTc evitando fármacos prolongadores del QT y administrar sulfato de magnesio si aparece ectopia.',
      commonPitfalls: ['Suponer Takotsubo solo por el antecedente emocional sin realizar coronariografía ni descartar oclusión de DA proximal.'],
      relatedRhythmIds: ['wellens_type_a', 'stemi_anterior', 'long_qt'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 's1q3t3',
      name: 'Patrón S1Q3T3 (Sobrecarga Aguda del VD)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '100 – 135 lpm (taquicardia sinusal asociada frecuente)',
      regularity: 'Regular',
      pWaves: 'Sinusales (a menudo picudas por sobrecarga auricular derecha aguda)',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Onda S profunda en derivación I + onda Q en III + eje derecho o BRD transitorio',
      characteristics: [
        'Patrón clásico de McGinn-White: S profunda en I + Q marcada en III + T invertida en III.',
        'Suele acompañarse de taquicardia sinusal (hallazgo ECG más frecuente en TEP) e inversión de T en V1–V3 (sobrecarga de VD).',
        'Su ausencia no descarta tromboembolia pulmonar; su presencia en disnea súbita la apoya fuertemente.',
      ],
      differentialDiagnosis: ['IAMCEST inferior (elevación ST en II, III, aVF)', 'Cor pulmonale crónico / EPOC', 'BRD aislado'],
      physiologicalExplanation:
        'El aumento súbito de la resistencia vascular pulmonar dilata el ventrículo derecho y rota el eje cardíaco en sentido horario y posterior, proyectando S en I, Q en III e inversión de T en cara inferior y V1–V3.',
      clinicalRelevance:
        'Marcador electrocardiográfico clásico de sobrecarga aguda derecha en tromboembolia pulmonar (TEP) moderada-masiva.',
      guidelineReference: 'Castellano · Vélez · ESC Pulmonary Embolism / Clinical ECG',
      defaultParams: makeParams({ rhythmId: 's1q3t3', heartRate: 114, axisDegrees: 95, qrsDurationMs: 96 }),
      exercise: {
        question: 'En un paciente con disnea súbita, taquicardia sinusal e inversión de T en V1–V3, ¿qué representa la tríada S1Q3T3?',
        options: [
          'Sobrecarga ventricular derecha aguda (clásica de tromboembolia pulmonar: S en I, Q en III, T invertida en III)',
          'Bloqueo completo de rama izquierda',
          'Hiperpotasemia severa',
          'Síndrome de Wolff-Parkinson-White',
        ],
        correctIndex: 0,
        explanation: 'El patrón de McGinn-White (S1Q3T3) refleja dilatación y sobrecarga aguda del ventrículo derecho (típica de TEP significativa).',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Sobrecarga Aguda de Cavidades Derechas',
      citations: [
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
        { sourceId: 'velez', chapter: 'Fundamentos electrofisiológicos y derivaciones' },
      ],
      classification: 'Patrón clásico de cor pulmonale agudo (McGinn-White)',
      definition: 'Combinación de onda S profunda en derivación I, onda Q prominente en derivación III y onda T invertida en III, habitualmente acompañada de taquicardia sinusal e inversión de T en V1–V3.',
      electrophysiologicalMechanism: 'Hipertensión pulmonar aguda dilata el VD, produce rotación horaria cardíaca sobre su eje longitudinal y genera isquemia/sobrecarga subendocárdica del VD.',
      stSegment: 'Isoeléctrico o leve depresión/ascenso discreto en V1–V2.',
      tWave: 'Invertida en III y en precordiales derechas (V1–V3).',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Taquicardia sinusal con onda S profunda en I, Q profunda en III y T negativa en III + T invertida V1–V3.',
      bestLeads: ['I', 'III', 'V1', 'V2', 'V3'],
      diagnosticCriteria: [
        'Onda S > 1.5 mm (o profunda) en derivación I.',
        'Onda Q patológica en derivación III (sin Q en II).',
        'Onda T invertida en derivación III (a menudo también en V1–V3).',
      ],
      commonCauses: ['Tromboembolia pulmonar aguda (TEP)', 'Broncoespasmo grave, neumotórax a tensión o hipertensión pulmonar descompensada'],
      clinicalManifestations: ['Disnea súbita, taquipnea, dolor pleurítico, hipoxemia o síncope'],
      severitySigns: ['Hipotensión arterial, síncope o BRD de nueva aparición en TEP de alto riesgo'],
      educationalManagement: 'Correlacionar de inmediato con probabilidad clínica (Wells/Ginebra), angioTC pulmonar o ecocardiograma a pie de cama; nunca retrasar anticoagulación/reperfusión si TEP masiva.',
      commonPitfalls: ['Confundir la Q3+T3 invertida de la TEP con un infarto inferior (en el IAM inferior también hay Q/ST en II y aVF).', 'Descartar TEP porque no aparece S1Q3T3 (solo está presente en ~15–25% de los TEP).'],
      relatedRhythmIds: ['sinus_tachy', 'rvh', 'rbbb', 'stemi_inferior'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'electrical_alternans',
      name: 'Alternancia Eléctrica (Derrame / Taponamiento)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '105 – 140 lpm (taquicardia sinusal compensadora)',
      regularity: 'Regular',
      pWaves: 'Sinusales presentes',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Alternancia latido a latido de la amplitud del QRS (alto – bajo – alto – bajo) con bajo voltaje global',
      characteristics: [
        'Variación cíclica 1:1 en la amplitud (y eje) del complejo QRS entre latidos consecutivos regulares.',
        'Cuando afecta a P, QRS y T ("alternancia eléctrica total") es altamente específica de derrame pericárdico masivo con taponamiento cardíaco.',
        'Se acompaña habitualmente de taquicardia sinusal y bajo voltaje generalizado (< 5 mm en miembros).',
      ],
      differentialDiagnosis: ['Bigeminismo ventricular (QRS ancho prematuro, aquí el R-R es regular y QRS estrecho)', 'TSV rápida (alternancia solo por frecuencia > 200 lpm)', 'EPOC / derrame pleural'],
      physiologicalExplanation:
        'El corazón "baila" o pendula mecánicamente de un lado a otro dentro del saco pericárdico repleto de líquido (swinging heart), acercándose y alejándose de los electrodos en cada latido.',
      clinicalRelevance:
        'Combinada con hipotensión, ingurgitación yugular y ruidos apagados (tríada de Beck) exige pericardiocentesis urgente.',
      guidelineReference: 'Castellano · Dubin · AHA ACLS',
      defaultParams: makeParams({ rhythmId: 'electrical_alternans', heartRate: 118, amplitudeMv: 0.76, qrsDurationMs: 84 }),
      exercise: {
        question: 'En un paciente con taquicardia sinusal, hipotensión, ingurgitación yugular y alternancia latido a latido de la altura del QRS estrecho, ¿cuál es el diagnóstico sospechado?',
        options: [
          'Derrame pericárdico severo con taponamiento cardíaco (movimiento pendular del corazón)',
          'Bloqueo AV Mobitz I',
          'Fibrilación auricular crónica',
          'Hipertrofia ventricular izquierda compensada',
        ],
        correctIndex: 0,
        explanation: 'La alternancia eléctrica en ritmo regular de QRS estrecho con taquicardia sinusal traduce el balanceo mecánico del corazón dentro de un gran derrame pericárdico.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Signos Pericárdicos Críticos',
      citations: [
        { sourceId: 'castellano', chapter: 'Canalopatías, pericarditis, electrolitos y marcapasos' },
        { sourceId: 'dubin', chapter: 'Isquemia, infarto y miscelánea' },
        { sourceId: 'aha_acls', chapter: 'Paro cardíaco adulto: FV/TV sin pulso vs Asistolia/AESP' },
      ],
      classification: 'Marcador electrocardiográfico de derrame pericárdico masivo / taponamiento',
      definition: 'Variación periódica latido a latido (1:1) en la amplitud y/o eje del complejo QRS (o de P-QRS-T) durante un ritmo supraventricular regular.',
      electrophysiologicalMechanism: 'Oscilación mecánica pendular del corazón flotando en un gran volumen de líquido pericárdico a mitad de la frecuencia cardíaca.',
      stSegment: 'Isoeléctrico o cambios residuales de pericarditis.',
      tWave: 'Normal o alternante junto al QRS.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Taquicardia sinusal regular con complejos QRS estrechos que alternan estrictamente entre alto y bajo voltaje en cada latido.',
      bestLeads: ['V2', 'V3', 'II', 'V5'],
      diagnosticCriteria: [
        'Alternancia repetitiva de amplitud del QRS (latido par vs impar) con R-R completamente regular.',
        'Frecuente asociación con taquicardia sinusal y microvoltaje (< 5 mm en derivaciones de miembros).',
      ],
      commonCauses: ['Derrame pericárdico neoplásico, urémico, infeccioso, traumático o post-disección aórtica'],
      clinicalManifestations: ['Disnea, taquicardia, pulso paradójico, ingurgitación yugular, hipotensión'],
      severitySigns: ['Taponamiento cardíaco con shock obstructivo o evolución a AESP'],
      educationalManagement: 'Ecocardiografía urgente a pie de cama y pericardiocentesis guiada inmediata si existe compromiso hemodinámico (causa reversible "T" del ACLS).',
      commonPitfalls: ['Confundir la alternancia mecánica 1:1 con bigeminismo (en la alternancia el R-R es constante y todos los QRS son estrechos con P sinusal).'],
      relatedRhythmIds: ['pericarditis', 'pea', 'sinus_tachy'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'epsilon_waves',
      name: 'Ondas Épsilon (Displasia Arritmogénica del VD)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Prolongación localizada del QRS en V1–V3 con muesca terminal positiva de baja amplitud (onda Épsilon)',
      characteristics: [
        'Pequeña deflexión positiva reproducible inmediatamente al final del QRS / inicio del ST en precordiales derechas (V1–V3).',
        'Acompañada clásicamente de inversión de la onda T en V1–V3 (> 14 años en ausencia de BRD completo).',
        'Criterio diagnóstico mayor de Miocardiopatía/Displasia Arritmogénica del Ventrículo Derecho (MAVD/DAVD).',
      ],
      differentialDiagnosis: ['Patrón de Brugada', 'Bloqueo de rama derecha incompleto', 'Artefacto eléctrico'],
      physiologicalExplanation:
        'Islotes de miocitos derechos rodeados de tejido fibroadiposo conducen con retraso extremo, generando potenciales ventriculares tardíos tras completarse la despolarización del resto del corazón.',
      clinicalRelevance:
        'Asocia alto riesgo de taquicardia ventricular monomórfica con morfología de BRI y muerte súbita en jóvenes y deportistas.',
      guidelineReference: 'ESC 2022 Ventricular Arrhythmias · Castellano',
      defaultParams: makeParams({ rhythmId: 'epsilon_waves', heartRate: 68, qrsDurationMs: 108, stDeviationMv: 0.0 }),
      exercise: {
        question: '¿Dónde se localizan y qué representan las ondas Épsilon en la Displasia Arritmogénica del Ventrículo Derecho?',
        options: [
          'Pequeñas muescas positivas justo al final del QRS en V1–V3 que reflejan despolarización tardía de islas de miocardio fibroadiposo del VD',
          'Ondas negativas gigantes antes de la onda P en aVL',
          'Depresiones cóncavas del ST en V5–V6 por digoxina',
          'Ondas F regulares a 300 lpm en cara inferior',
        ],
        correctIndex: 0,
        explanation: 'Las ondas Épsilon aparecen en V1–V3 como potenciales tardíos inmediatamente posteriores al QRS debido al retraso extremo en áreas fibroadiposas del VD.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Miocardiopatías Arritmogénicas',
      citations: [
        { sourceId: 'esc_va_2022', chapter: 'Miocardiopatías: Displasia Arritmogénica del VD (ondas Épsilon)' },
        { sourceId: 'castellano', chapter: 'Trastornos de la conducción intraventricular' },
      ],
      classification: 'Marcador diagnóstico de miocardiopatía arritmogénica del VD (DAVD)',
      definition: 'Potencial eléctrico reproducible de baja amplitud situado entre el final del complejo QRS y el inicio del segmento ST en precordiales derechas (V1–V3), típico de la DAVD.',
      electrophysiologicalMechanism: 'Reemplazo progresivo del miocardio del VD por tejido fibroadiposo que fragmenta y retrasa gravemente la conducción terminal derecha.',
      stSegment: 'Normal tras la onda Épsilon.',
      tWave: 'Invertida en V1–V3 (hallazgo más sensible en DAVD).',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Muesca positiva sutil inmediatamente tras el QRS en V1–V2 acompañada de T invertidas en V1–V3.',
      bestLeads: ['V1', 'V2', 'V3'],
      diagnosticCriteria: [
        'Deflexión positiva reproducible de baja amplitud entre el final del QRS y el comienzo del ST en V1–V3.',
        'Frecuente prolongación de la activación terminal (duración ascendente de S en V1–V3 ≥ 55 ms) y T invertidas en V1–V3.',
      ],
      commonCauses: ['Mutaciones desmosómicas hereditarias (PKP2, DSP, DSG2)'],
      clinicalManifestations: ['Palpitaciones por EV/TV con morfología de BRI, presíncope o síncope con el ejercicio'],
      severitySigns: ['TV sostenida, síncope arrítmico o historia familiar de muerte súbita'],
      educationalManagement: 'Restricción estricta de deporte competitivo de alta intensidad, resonancia cardíaca diagnóstica, estudio familiar y valoración de betabloqueadores o DAI según ESC 2022.',
      commonPitfalls: ['Descartar como "ruido" o filtro mal calibrado una muesca reproducible en V1–V3 en un joven con síncope o EV de eje izquierdo.'],
      relatedRhythmIds: ['brugada_type1', 'rbbb', 'vt_mono'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'lvh_strain',
      name: 'Hipertrofia Ventricular Izquierda con Sobrecarga',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: 'Según ritmo sinusal basal',
      regularity: 'Regular',
      pWaves: 'Sinusales (a menudo con componente negativo prominente en V1 por CAI)',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Aumento marcado de voltaje: S profunda en V1–V2 + R alta en V5–V6 (Sokolow-Lyon ≥ 35 mm)',
      characteristics: [
        'Criterios de voltaje: S en V1 + R en V5/V6 ≥ 35 mm (Sokolow-Lyon) o R en aVL > 11 mm (Dubin / Vélez).',
        'Patrón de sobrecarga sistólica ("strain"): descenso asimétrico del ST con T invertida asimétrica en I, aVL, V5–V6.',
        'Eje eléctrico desviado hacia la izquierda.',
      ],
      differentialDiagnosis: ['Isquemia subendocárdica lateral', 'Bloqueo de rama izquierda', 'Miocardiopatía hipertrófica'],
      physiologicalExplanation:
        'El aumento de masa muscular ventricular izquierda incrementa los vectores dirigidos hacia izquierda y atrás y retrasa la repolarización epicárdica generando inversión asimétrica de T.',
      clinicalRelevance:
        'Marcador clásico de daño de órgano blanco en hipertensión arterial crónica y estenosis aórtica.',
      guidelineReference: 'Dubin · Castellano · AHA/ACCF/HRS Standardization',
      defaultParams: makeParams({ rhythmId: 'lvh_strain', heartRate: 74, amplitudeMv: 1.68, axisDegrees: -15, qrsDurationMs: 100 }),
      exercise: {
        question: '¿Qué describe el índice clásico de Sokolow-Lyon para Hipertrofia Ventricular Izquierda?',
        options: [
          'Suma de la onda S en V1 más la onda R mayor en V5 o V6 ≥ 35 mm',
          'Onda R en aVR mayor de 25 mm',
          'Intervalo PR menor de 100 ms',
          'QRS menor de 60 ms en V1–V6',
        ],
        correctIndex: 0,
        explanation: 'Dubin y Vélez destacan S(V1) + R(V5 o V6) ≥ 35 mm (3.5 mV) junto con sobrecarga sistólica lateral.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Crecimiento de Cavidades Ventriculares',
      citations: [
        { sourceId: 'dubin', chapter: 'Hipertrofias auriculares y ventriculares' },
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
      ],
      classification: 'Hipertrofia ventricular izquierda con patrón de sobrecarga sistólica',
      definition: 'Incremento de voltaje de los complejos QRS orientado hacia la izquierda y atrás junto a alteraciones secundarias asimétricas del segmento ST y onda T en derivaciones laterales.',
      electrophysiologicalMechanism: 'Mayor masa miocárdica del VI amplifica el dipolo izquierdo (S en V1, R en V5–V6/aVL) y prolonga la despolarización de pared gruesa invirtiendo la secuencia de repolarización.',
      stSegment: 'Descenso descendente suave asimétrico en I, aVL, V5–V6.',
      tWave: 'Invertida asimétrica (descenso lento, ascenso rápido) en I, aVL, V5–V6.',
      qtInterval: 'Normal o discretamente prolongado.',
      characteristicMorphology: 'Ondas S muy profundas en V1–V2, ondas R gigantes en V5–V6/aVL y sobrecarga ST-T lateral asimétrica.',
      bestLeads: ['V1', 'V5', 'V6', 'aVL', 'I'],
      diagnosticCriteria: [
        'Sokolow-Lyon: S(V1) + máx R(V5 o V6) ≥ 35 mm.',
        'Cornell: R(aVL) + S(V3) > 28 mm (varones) o > 20 mm (mujeres); o R(aVL) ≥ 11 mm.',
        'Patrón de sobrecarga (strain): descenso ST y T invertida asimétrica en derivaciones izquierdas.',
      ],
      commonCauses: ['Hipertensión arterial crónica, estenosis aórtica, miocardiopatía hipertrófica, insuficiencia aórtica'],
      clinicalManifestations: ['Frecuentemente asintomática en reposo; disnea de esfuerzo o angina por aumento de demanda'],
      severitySigns: ['Patrón de sobrecarga severo asociado a mayor riesgo cardiovascular y fibrilación auricular'],
      educationalManagement: 'Confirmar mediante ecocardiografía transtorácica y optimizar control de presión arterial o valvulopatía causal.',
      commonPitfalls: ['Diagnosticar HVI solo por voltaje en jóvenes delgados atléticos sin patrón de sobrecarga ni contexto clínico.'],
      relatedRhythmIds: ['lbbb', 'lae', 'subendocardial_ischemia'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'rvh',
      name: 'Hipertrofia Ventricular Derecha',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '60 – 100 lpm',
      regularity: 'Regular',
      pWaves: 'Frecuentemente picudas (P pulmonale) por crecimiento auricular derecho asociado',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Onda R dominante en V1 (R/S > 1 o R ≥ 7 mm), S profunda en V5–V6 y desviación del eje a la derecha (> +90° a +110°)',
      characteristics: [
        'Inversión de la progresión precordial normal: onda R alta dominante en V1 y S profunda en V5–V6.',
        'Desviación del eje eléctrico frontal hacia la derecha (≥ +110°).',
        'Sobrecarga sistólica del VD (descenso ST y T invertida asimétrica en V1–V3).',
      ],
      differentialDiagnosis: ['Infarto posterior (R alta en V1–V2 con ST descendido horizontal y T positiva alta)', 'Bloqueo de rama derecha', 'WPW tipo A'],
      physiologicalExplanation:
        'La masa muscular aumentada del ventrículo derecho supera los vectores del izquierdo, atrayendo el eje medio del QRS hacia la derecha y adelante (V1).',
      clinicalRelevance:
        'Indica sobrecarga crónica de presión del ventrículo derecho (hipertensión pulmonar, estenosis mitral/pulmonar, EPOC avanzado, cardiopatías congénitas).',
      guidelineReference: 'Dubin · Castellano · AHA/ACCF/HRS Standardization',
      defaultParams: makeParams({ rhythmId: 'rvh', heartRate: 78, axisDegrees: 118, qrsDurationMs: 92 }),
      exercise: {
        question: '¿Cuál de los siguientes hallazgos es criterio clásico de Hipertrofia Ventricular Derecha en adultos?',
        options: [
          'Relación R/S > 1 en V1 (onda R dominante), eje derecho > +100° y onda S profunda en V5–V6',
          'Onda R alta en aVL > 18 mm con eje a -45°',
          'Intervalo PR < 100 ms con onda Delta',
          'QTc de 260 ms',
        ],
        correctIndex: 0,
        explanation: 'En condiciones normales V1 tiene un patrón rS (R < S). Cuando la masa del VD aumenta notablemente, V1 muestra R dominante (R/S > 1) con eje derecho y S en V5–V6.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Crecimiento de Cavidades Ventriculares',
      citations: [
        { sourceId: 'dubin', chapter: 'Hipertrofias auriculares y ventriculares' },
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
      ],
      classification: 'Crecimiento ventricular derecho por sobrecarga crónica de presión/volumen',
      definition: 'Predominio de las fuerzas eléctricas derechas y anteriores manifestado por eje frontal derecho, R dominante en V1, S profunda en V5–V6 y sobrecarga en V1–V3.',
      electrophysiologicalMechanism: 'Hipertrofia parietal del VD que contrarresta y supera al potencial eléctrico del VI, dirigiendo el vector resultante hacia V1 y cuadrante inferior derecho.',
      stSegment: 'Depresión leve asimétrica en V1–V3 (sobrecarga del VD).',
      tWave: 'Invertida asimétrica en V1–V3.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Onda R alta en V1 (qR o Rs) + S profunda persistente hasta V6 + eje derecho + a menudo P pulmonale.',
      bestLeads: ['V1', 'V2', 'V5', 'V6', 'I', 'III'],
      diagnosticCriteria: [
        'Desviación del eje eléctrico frontal > +90° a +110°.',
        'Relación R/S > 1 en V1 o R en V1 ≥ 7 mm (con QRS < 120 ms).',
        'Relación R/S < 1 en V5–V6 (onda S profunda lateral) y patrón de sobrecarga derecha en V1–V3.',
      ],
      commonCauses: ['EPOC avanzado / cor pulmonale', 'Hipertensión arterial pulmonar', 'Estenosis pulmonar, tetralogía de Fallot, estenosis mitral severa'],
      clinicalManifestations: ['Disnea progresiva, edemas maleolares, hepatomegalia congestiva, fatiga'],
      severitySigns: ['Insuficiencia cardíaca derecha descompensada o arritmias supraventriculares'],
      educationalManagement: 'Estudiar con ecocardiograma y pruebas respiratorias para identificar hipertensión pulmonar o cardiopatía estructural.',
      commonPitfalls: ['Confundir una R alta en V1 de HVD con un infarto posterior agudo (donde suele haber depresión horizontal del ST y T erguida, sin eje derecho ni S profunda crónica).'],
      relatedRhythmIds: ['rae', 's1q3t3', 'stemi_posterior', 'lpfb'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'lae',
      name: 'Crecimiento Auricular Izquierdo (P Mitral)',
      category: 'Auriculares',
      level: 'Intermedio',
      rateRange: '60 – 95 lpm',
      regularity: 'Regular',
      pWaves: 'Onda P ancha (≥ 120 ms) bífida/mellada en II ("en M" / P mitrale) y componente terminal negativo profundo en V1',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal (< 120 ms)',
      characteristics: [
        'Duración de la onda P ≥ 120 ms (≥ 3 cuadros pequeños) en derivaciones de miembros, especialmente en II.',
        'Muesca bimodal en la cima de P en II con distancia entre picos ≥ 40 ms ("P mitrale").',
        'Fuerza terminal negativa de P en V1 profunda y ancha (≥ 1 mm de profundidad × ≥ 40 ms de ancho, índice de Morris ≥ 0.04 mm·s).',
      ],
      differentialDiagnosis: ['Crecimiento auricular derecho (P alta y picuda)', 'Ritmo sinusal normal', 'Bloqueo interauricular avanzado (P +/- en II, III, aVF)'],
      physiologicalExplanation:
        'La aurícula izquierda se despolariza normalmente después de la derecha (segunda mitad de la onda P); al dilatarse o hipertrofiarse, la segunda porción se retrasa hacia atrás e izquierda.',
      clinicalRelevance:
        'Frecuente en hipertensión arterial, estenosis/insuficiencia mitral y disfunción diastólica; fuerte predictor de desarrollo futuro de fibrilación auricular.',
      guidelineReference: 'Dubin · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'lae', heartRate: 72, amplitudeMv: 0.94, pWaveMv: 0.16, prIntervalMs: 174, qrsDurationMs: 92, tWaveMv: 0.24, axisDegrees: 28 }),
      exercise: {
        question: '¿Qué describe clásicamente el signo electrocardiográfico de crecimiento auricular izquierdo en II y V1?',
        options: [
          'Onda P ancha (≥ 120 ms) y mellada en II ("P mitrale") con componente terminal negativo ancho y profundo en V1',
          'Onda P alta (> 2.5 mm) y picuda de duración normal en II ("P pulmonale")',
          'Ausencia total de ondas P con QRS ancho',
          'Onda Delta delante del QRS',
        ],
        correctIndex: 0,
        explanation: 'Dado que la aurícula izquierda se activa en la segunda mitad de la onda P, su crecimiento alarga la P (≥ 120 ms), produce doble joroba en II y profundiza su fase negativa terminal en V1.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Crecimiento de Cavidades Auriculares',
      citations: [
        { sourceId: 'dubin', chapter: 'Hipertrofias auriculares y ventriculares' },
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
      ],
      classification: 'Anomalía / dilatación auricular izquierda',
      definition: 'Prolongación y muesca característica de la porción terminal de la onda P por retraso de activación o dilatación de la aurícula izquierda.',
      electrophysiologicalMechanism: 'Activación normal de aurícula derecha (1.er pico) seguida de activación retardada y aumentada de la aurícula izquierda posterior (2.º pico negativo en V1 y positivo en II).',
      stSegment: 'Isoeléctrico.',
      tWave: 'Normal.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Onda P en M ancha en II + onda P difásica en V1 con cola negativa profunda y ancha.',
      bestLeads: ['II', 'V1'],
      diagnosticCriteria: [
        'Duración de onda P ≥ 120 ms en derivación II (con muesca entre picos ≥ 40 ms).',
        'Componente negativo terminal de P en V1 ≥ 1 mm de profundidad y ≥ 40 ms de duración.',
      ],
      commonCauses: ['Hipertensión arterial sistémica', 'Valvulopatía mitral (estenosis/insuficiencia), estenosis aórtica, miocardiopatías'],
      clinicalManifestations: ['Asintomática por sí misma; asociada a disnea de cardiopatía causal o predisposición a FA'],
      severitySigns: ['Precede con frecuencia a fibrilación auricular paroxística o persistente'],
      educationalManagement: 'Evaluar cardiopatía izquierda subyacente con ecocardiografía y vigilar aparición de fibrilación auricular.',
      commonPitfalls: ['Medir únicamente la altura de P e ignorar la anchura ≥ 120 ms y la deflexión negativa terminal en V1.'],
      relatedRhythmIds: ['rae', 'lvh_strain', 'afib'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'rae',
      name: 'Crecimiento Auricular Derecho (P Pulmonar)',
      category: 'Auriculares',
      level: 'Intermedio',
      rateRange: '70 – 105 lpm',
      regularity: 'Regular',
      pWaves: 'Onda P alta (≥ 2.5 mm), estrecha y picuda en II, III y aVF ("P pulmonale")',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal o con desviación derecha si hay HVD asociada',
      characteristics: [
        'Amplitud de la onda P ≥ 2.5 mm (0.25 mV) en derivaciones inferiores (II, III, aVF).',
        'Morfología estrecha (< 120 ms) y puntiaguda ("gótica").',
        'Componente inicial positivo prominente (≥ 1.5 mm) en V1.',
      ],
      differentialDiagnosis: ['Crecimiento auricular izquierdo (P ancha en M)', 'Taquicardia sinusal simpática (P moderadamente alta transitoria)', 'Hipopotasemia leve'],
      physiologicalExplanation:
        'La aurícula derecha se activa primero; su dilatación o hipertrofia suma voltaje a la fase inicial de la onda P sin prolongar su duración total más allá de 120 ms.',
      clinicalRelevance:
        'Marcador clásico de hipertensión pulmonar, EPOC grave ("cor pulmonale"), valvulopatía tricuspídea o cardiopatías congénitas.',
      guidelineReference: 'Dubin · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'rae', heartRate: 84, amplitudeMv: 0.92, pWaveMv: 0.28, prIntervalMs: 152, qrsDurationMs: 86, tWaveMv: 0.24, qtIntervalMs: 360, axisDegrees: 82 }),
      exercise: {
        question: '¿Qué aspecto tiene la onda P característica del Crecimiento Auricular Derecho ("P pulmonale")?',
        options: [
          'Onda P alta (≥ 2.5 mm), estrecha (< 120 ms) y picuda en II, III y aVF',
          'Onda P ancha y bífida (> 120 ms) con cola negativa profunda en V1',
          'Onda P invertida en II y positiva en aVR',
          'Sustitución completa de P por ondas f caóticas',
        ],
        correctIndex: 0,
        explanation: 'Al activarse primero la aurícula derecha, su crecimiento aumenta la amplitud inicial de P (≥ 2.5 mm en II/III/aVF) manteniendo anchura normal (< 120 ms).',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Crecimiento de Cavidades Auriculares',
      citations: [
        { sourceId: 'dubin', chapter: 'Hipertrofias auriculares y ventriculares' },
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
      ],
      classification: 'Anomalía / sobrecarga auricular derecha',
      definition: 'Aumento de amplitud de la onda P (≥ 2.5 mm) de morfología picuda en derivaciones inferiores sin prolongación significativa de su duración total (< 120 ms).',
      electrophysiologicalMechanism: 'Las fuerzas aumentadas de la aurícula derecha se superponen en el tiempo a las de la izquierda, aumentando la altura pico en dirección inferior (+60° a +90°).',
      stSegment: 'Isoeléctrico.',
      tWave: 'Normal.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Onda P picuda "en tienda" de ≥ 2.5 mm en II, III, aVF y pico positivo inicial agudo en V1.',
      bestLeads: ['II', 'III', 'aVF', 'V1'],
      diagnosticCriteria: [
        'Amplitud de onda P ≥ 2.5 mm (0.25 mV) en II, III o aVF.',
        'Duración total de onda P < 120 ms.',
        'Deflexión positiva inicial en V1 ≥ 1.5 mm.',
      ],
      commonCauses: ['EPOC e hipertensión pulmonar', 'Estenosis tricuspídea o pulmonar, cardiopatías congénitas (Ebstein, Tetralogía de Fallot)'],
      clinicalManifestations: ['Disnea, signos de sobrecarga derecha, cianosis o sibilancias según causa'],
      severitySigns: ['Asociación a HVD grave o taquicardia auricular multifocal en insuficiencia respiratoria'],
      educationalManagement: 'Estudiar patología pulmonar y presiones pulmonares (ecocardiografía) y optimizar oxigenación en EPOC.',
      commonPitfalls: ['Diagnosticar crecimiento auricular derecho definitivo durante una crisis adrenérgica o taquicardia sinusal aguda donde la P crece transitoriamente.'],
      relatedRhythmIds: ['rvh', 'lae', 's1q3t3', 'mat'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'brugada_type2',
      name: 'Patrón de Brugada Tipo 2 (En Silla de Montar)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Onda r\' ancha de base amplia (ángulo β ≥ 58°) en V1–V2 con punto J elevado',
      characteristics: [
        'Morfología "en silla de montar" (saddleback) en V1 y/o V2: r\' elevada (≥ 2 mm) que desciende a un ST elevado cóncavo (≥ 1 mm) antes de subir hacia una onda T positiva.',
        'A diferencia del Brugada Tipo 1 ("aleta de tiburón" con T negativa), el Tipo 2 es SUGESTIVO pero NO diagnóstico por sí solo.',
        'Requiere diferenciarlo del bloqueo incompleto de rama derecha (BIRD) y colocar V1–V2 un espacio intercostal más arriba o realizar test farmacológico (ajmalina/flecainida) si hay clínica sospechosa.',
      ],
      differentialDiagnosis: ['Bloqueo incompleto de rama derecha (ST isoeléctrico, r\' estrecha)', 'Patrón de Brugada Tipo 1 (coved + T negativa)', 'Colocación alta de electrodos V1–V2 en atletas'],
      physiologicalExplanation:
        'Gradiente eléctrico menos marcado que en el Tipo 1 en el epicardio del tracto de salida del VD; la cúpula de fase 2 se mantiene parcialmente conservada produciendo onda T positiva tras una depresión cóncava elevada del ST.',
      clinicalRelevance:
        'Su hallazgo en un paciente con síncope inexplicado o historia familiar de muerte súbita obliga a buscar conversión a patrón Tipo 1 (derivaciones altas en 2.º–3.er EIC o test de provocación según ESC 2022).',
      guidelineReference: 'ESC 2022 Ventricular Arrhythmias · Castellano',
      defaultParams: makeParams({ rhythmId: 'brugada_type2', heartRate: 72, qrsDurationMs: 106, stDeviationMv: 0.16 }),
      exercise: {
        question: '¿Cómo se diferencia morfológicamente el patrón de Brugada Tipo 2 ("silla de montar") del Tipo 1 ("aleta de tiburón") y del BIRD benigno?',
        options: [
          'En el Tipo 2 el punto J está elevado ≥ 2 mm con r\' ancha, segmento ST cóncavo elevado ≥ 1 mm y onda T POSITIVA (en el Tipo 1 es convexo con T negativa; en el BIRD el ST es plano)',
          'El Tipo 2 tiene ondas P invertidas en V1–V2 y QRS de 180 ms',
          'El Tipo 2 siempre presenta QTc > 550 ms',
          'El Tipo 2 solo aparece en las derivaciones II, III y aVF',
        ],
        correctIndex: 0,
        explanation: 'El patrón tipo 2 muestra configuración en silla de montar en V1–V2 con onda T positiva; no establece por sí solo el diagnóstico de Brugada salvo que convierta a Tipo 1 espontáneo, con fiebre o provocación.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Canalopatías Hereditarias',
      citations: [
        { sourceId: 'esc_va_2022', chapter: 'Canalopatías: Síndrome de Brugada, QT Largo, QT Corto' },
        { sourceId: 'castellano', chapter: 'Canalopatías, pericarditis, electrolitos y marcapasos' },
      ],
      classification: 'Patrón electrocardiográfico sugestivo de Brugada (Tipo 2 / saddleback)',
      definition: 'Elevación de la onda r\' ≥ 2 mm en V1–V2 seguida de segmento ST cóncavo que permanece elevado ≥ 1 mm ("en silla de montar") y culmina en una onda T positiva o bifásica.',
      electrophysiologicalMechanism: 'Retraso y acentuación parcial de la muesca de fase 1 mediada por Ito en epicardio del TSVD sin pérdida completa de la cúpula de fase 2.',
      stSegment: 'Elevación cóncava ≥ 1 mm en silla de montar en V1–V2.',
      tWave: 'Positiva (o levemente bifásica) en V1–V2.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Aspecto en silla de montar en V1–V2: pico J/r\' ancho elevado + depresión cóncava elevada del ST + T positiva.',
      bestLeads: ['V1', 'V2'],
      diagnosticCriteria: [
        'Elevación J/r\' ≥ 2 mm en V1–V2 con descenso gradual de base ancha (ángulo β ≥ 58° o base del triángulo ≥ 4 mm a 5 mm del pico).',
        'Segmento ST cóncavo elevado ≥ 0.5–1 mm ("saddleback") seguido de T positiva.',
      ],
      commonCauses: ['Canalopatía subclínica de sodio (SCN5A), variante fenocopia febril o colocación alta V1–V2'],
      clinicalManifestations: ['Frecuentemente asintomático; indagar síncopes o muerte súbita familiar'],
      severitySigns: ['Conversión a patrón Tipo 1 con fiebre, fármacos o en 2.º espacio intercostal en paciente sintomático'],
      educationalManagement: 'Si es hallazgo incidental asintomático sin historia familiar ni síncope: no diagnosticar síndrome de Brugada sin más; repetir ECG con V1–V2 en 4.º espacio estándar y valorar 2.º–3.er espacio o derivación a electrofisiología si hay síntomas según ESC 2022.',
      commonPitfalls: ['Etiquetar todo Brugada tipo 2 asintomático como síndrome de Brugada confirmado o, al revés, descartarlo como "BIRD simple" en un paciente con síncope nocturno.'],
      relatedRhythmIds: ['brugada_type1', 'incomplete_rbbb', 'rbbb'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'dextrocardia',
      name: 'Dextrocardia Anatómica Verdadera',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Onda P NEGATIVA en I y aVL; POSITIVA en aVR (eje auricular a la derecha)',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS negativo en I y positivo en aVR, MÁS progresión INVERSA de onda R de V1 a V6 (R grande en V1 que decrece hacia V6)',
      characteristics: [
        'Derivación I totalmente negativa (P, QRS y T invertidos) y aVR positiva (imagen idéntica en miembros a la inversión LA/RA).',
        'CLAVE DIFERENCIAL ABSOLUTA en precordiales: en la dextrocardia verdadera el corazón está en el hemitórax derecho, por lo que la onda R es más alta en V1–V2 y DISMINUYE progresivamente hacia V5–V6 ("progresión inversa").',
        'En la inversión técnica LA/RA, por el contrario, las precordiales V1–V6 son completamente normales.',
      ],
      differentialDiagnosis: ['Inversión de electrodos brazo izquierdo / brazo derecho (V1–V6 normales)', 'Hipertrofia ventricular derecha severa (P positiva en I)', 'Infarto lateral antiguo'],
      physiologicalExplanation:
        'Anomalía congénita posicional (frecuentemente dentro del situs inversus totalis) en la que el corazón se sitúa en espejo hacia el hemitórax derecho, invirtiendo tanto el eje frontal como la proyección horizontal precordial izquierda.',
      clinicalRelevance:
        'Para evaluar correctamente isquemia o hipertrofia en dextrocardia verdadera deben colocarse las precordiales en el lado derecho del tórax (V1R–V6R) e invertir las pinzas de brazos.',
      guidelineReference: 'Dubin · Castellano · AHA/ACCF/HRS Standardization',
      defaultParams: makeParams({ rhythmId: 'dextrocardia', heartRate: 72, axisDegrees: 48 }),
      exercise: {
        question: '¿Cómo se distingue con certeza una Dextrocardia Anatómica Verdadera de un intercambio accidental de electrodos de brazos (LA ↔ RA)?',
        options: [
          'En la dextrocardia disminuye progresivamente la altura de la onda R desde V1 hacia V6 (progresión inversa precordial), mientras en la inversión LA/RA las precordiales V1–V6 son normales',
          'En la dextrocardia la derivación I tiene P y QRS fuertemente positivos',
          'En la inversión LA/RA desaparecen las ondas P en todas las derivaciones',
          'En la dextrocardia las derivaciones precordiales siempre muestran elevación del ST de 5 mm',
        ],
        correctIndex: 0,
        explanation: 'Ambos cuadros invierten I y positivizan aVR en miembros, pero únicamente la dextrocardia verdadera invierte la progresión precordial (R decreciente de V1 a V6).',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Variantes Anatómicas Congénitas',
      citations: [
        { sourceId: 'dubin', chapter: 'Principios básicos, vectores y derivaciones' },
        { sourceId: 'aha_acCF_hrs_std', chapter: 'Estandarización técnica, artefactos y colocación de electrodos' },
      ],
      classification: 'Anomalía anatómica congénita de posición cardíaca (imagen en espejo)',
      definition: 'Localización del corazón en el hemitórax derecho con orientación del ápex hacia abajo y la derecha, provocando inversión global en derivación I, positividad en aVR y pérdida/inversión de progresión de onda R en V1–V6.',
      electrophysiologicalMechanism: 'La despolarización auricular y ventricular se orienta de izquierda a derecha, alejándose de I y de las precordiales izquierdas V4–V6.',
      stSegment: 'Isoeléctrico.',
      tWave: 'Invertida en I/aVL, positiva en aVR; concordante con QRS precordial.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Todo negativo en I + todo positivo en aVR + complejo rS/QS cada vez más pequeño hacia V5–V6 mientras V1–V2 muestran R dominante.',
      bestLeads: ['I', 'aVR', 'V1', 'V2', 'V5', 'V6'],
      diagnosticCriteria: [
        'Onda P, QRS y T negativos en derivación I.',
        'Onda P, QRS y T positivos en aVR.',
        'Disminución progresiva del voltaje QRS/onda R desde V1–V2 hacia V5–V6 (progresión reversa).',
      ],
      commonCauses: ['Dextrocardia aislada o situs inversus totalis (síndrome de Kartagener si asocia bronquiectasias/sinusitis)'],
      clinicalManifestations: ['Habitualmente asintomática salvo cardiopatía congénita asociada; latido apical palpable en hemitórax derecho'],
      severitySigns: ['Dextrocardia aislada sin situs inversus tiene mayor asociación con malformaciones cardíacas congénitas complejas'],
      educationalManagement: 'Confirmar ausencia de error de cables examinando las precordiales y auscultando en hemitórax derecho; si se sospecha síndrome coronario, repetir el ECG con electrodos especulares derechos (V1R–V6R).',
      commonPitfalls: ['Diagnosticar dextrocardia ante cualquier trazado negativo en I sin comprobar que las precordiales V1–V6 también estén invertidas (90% de los casos en clínica son inversión técnica LA/RA).'],
      relatedRhythmIds: ['lead_reversal_la_ra', 'rvh', 'nsr'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_anteroseptal',
      name: 'IAMCEST Anteroseptal (V1–V3)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '80 – 105 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales 1:1',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Pérdida precoz de onda R / complejos QS o rS en V1–V3 con R conservada en V5–V6',
      characteristics: [
        'Elevación convexa del segmento ST focalizada estrictamente en V1, V2 y V3 (máxima en V2), con transición abrupta a V5–V6 respetadas.',
        'Disminución marcada o desaparición de las ondas r septales iniciales en V1–V3 (complejos QS o micro-rS).',
        'Localiza una oclusión de la arteria descendente anterior proximal/media afectando tabique interventricular y pared anterior basal.',
      ],
      differentialDiagnosis: ['IAMCEST anterior extenso (abarca también V4–V6, I y aVL)', 'Síndrome de Brugada tipo 1 (coved en V1–V2 con rSR\' sin pérdida de R en V3 ni necrosis)', 'Pericarditis aguda (ST cóncavo difuso sin pérdida de R)'],
      physiologicalExplanation:
        'La isquemia transmural aguda de la porción anteroseptal del ventrículo izquierdo genera una corriente de lesión dirigida hacia los electrodos precordiales derechos-anteriores V1–V3, respetando la cara lateral baja (V5–V6) y la cara lateral alta (I, aVL).',
      clinicalRelevance:
        'Patrón clásico de código infarto que exige diferenciación inmediata frente a Brugada tipo 1 y BRIHH antiguo para activar reperfusión urgente.',
      guidelineReference: 'ESC 2023 ACS · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'stemi_anteroseptal', heartRate: 88, stDeviationMv: 0.30, qrsDurationMs: 92 }),
      exercise: {
        question: '¿En qué derivaciones precordiales se concentra la elevación convexa del ST y la pérdida de onda R en un IAMCEST Anteroseptal puro?',
        options: [
          'En V1, V2 y V3 (respetando habitualmente V5, V6, I y aVL)',
          'Exclusivamente en II, III y aVF',
          'En todas las derivaciones simultáneamente con descenso del PR',
          'Solo en aVR y V6 con ondas U gigantes',
        ],
        correctIndex: 0,
        explanation: 'El territorio anteroseptal se proyecta sobre V1–V3 (máximo en V2), acompañándose precozmente de pérdida de R/QS septal mientras V5–V6 laterales quedan prácticamente libres.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'IAMCEST Territorial',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Síndrome coronario agudo con elevación del ST septal/anterior focal',
      definition: 'Supradesnivelación convexa del segmento ST (≥ 2 mm en varones o ≥ 1.5 mm en mujeres en V2–V3) acompañada de pérdida precoz de ondas R en V1–V3 sin extensión lateral.',
      electrophysiologicalMechanism: 'Lesión transmural aguda en territorio de ramas septales y porción anterior proximal/media de la arteria descendente anterior.',
      stSegment: 'Elevación convexa marcada en V1–V3 (máxima en V2), mínima en V4 y ausente en V5–V6; discreto espejo inferior leve.',
      tWave: 'Fusionada inicialmente en cúpula positiva con el ST elevado en V1–V3.',
      qtInterval: 'Normal o discretamente prolongado.',
      characteristicMorphology: 'Complejos QS o rS diminuta en V1–V3 coronados por cúpula convexa del ST, en contraste con V5–V6 de aspecto basal conservado.',
      bestLeads: ['V1', 'V2', 'V3', 'V4', 'V6'],
      diagnosticCriteria: [
        'Elevación convexa del ST en V1–V3 (≥ 2 mm en V2–V3).',
        'Ausencia de progresión normal de R septal en V1–V3 (QS o r mínima).',
        'Ausencia de afectación significativa en V5–V6, I y aVL (diferencia frente a anterior extenso o anterolateral).',
      ],
      commonCauses: ['Oclusión trombótica de la arteria descendente anterior media o ramas septales principales'],
      clinicalManifestations: ['Dolor torácico opresivo retroesternal con cortejo vegetativo'],
      severitySigns: ['Aparición de bloqueo de rama derecha de novo o bloqueo fascicular anterior (alto riesgo de bloqueo AV infrahisiano)'],
      educationalManagement: 'Activar protocolo de reperfusión urgente (angioplastia primaria o fibrinólisis según tiempos) y vigilar aparición de trastornos de conducción septal.',
      commonPitfalls: ['Confundir un IAMCEST anteroseptal con pericarditis o Brugada tipo 1 por no valorar la pérdida de onda R en V2–V3 y la clínica isquémica.'],
      relatedRhythmIds: ['stemi_anterior', 'stemi_anterolateral', 'brugada_type1', 'wellens_type_a'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'low_voltage_qrs',
      name: 'Bajo Voltaje QRS Generalizado',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '80 – 110 lpm (frecuentemente taquicardia sinusal reactiva)',
      regularity: 'Regular',
      pWaves: 'Sinusales normales pero de amplitud reducida',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con amplitud total < 5 mm (0.5 mV) en todas las derivaciones de miembros y < 10 mm (1.0 mV) en todas las precordiales',
      characteristics: [
        'Amplitud pico-a-pico del QRS < 0.5 mV (< 5 mm) en I, II, III, aVR, aVL y aVF.',
        'Amplitud pico-a-pico del QRS < 1.0 mV (< 10 mm) en todas las precordiales V1–V6.',
        'Búsqueda obligada de derrame pericárdico grave/taponamiento, amiloidosis cardíaca, mixedema (hipotiroidismo severo) o enfisema pulmonar avanzado.',
      ],
      differentialDiagnosis: ['Taponamiento cardíaco (asocia taquicardia ± alternancia eléctrica)', 'Amiloidosis cardíaca (asocia patrón pseudoinfarto en V1–V3)', 'Calibración errónea a mitad de voltaje (5 mm/mV en lugar de 10 mm/mV)'],
      physiologicalExplanation:
        'La atenuación de los potenciales eléctricos registrados en superficie se debe a un aumento de la impedancia/efecto cortocircuito por líquido pericárdico o aire hiperinsuflado entre el corazón y la piel, o bien a pérdida/reemplazo real de miocitos contráctiles por infiltración amiloide o fibrosis difusa.',
      clinicalRelevance:
        'Un hallazgo sencillo pero de enorme valor clínico: exige comprobar primero que la calibración sea estándar (10 mm/mV) y después descartar derrame pericárdico o enfermedad infiltrativa.',
      guidelineReference: 'Dubin · Castellano · AHA/ACCF/HRS Standardization',
      defaultParams: makeParams({ rhythmId: 'low_voltage_qrs', heartRate: 88, amplitudeMv: 0.30, pWaveMv: 0.06, tWaveMv: 0.10, qrsDurationMs: 84, axisDegrees: 45 }),
      exercise: {
        question: 'Con calibración estándar (10 mm/mV), ¿qué umbrales definen el criterio diagnóstico de Bajo Voltaje QRS Generalizado?',
        options: [
          'Amplitud total QRS < 5 mm (0.5 mV) en todas las derivaciones de miembros y < 10 mm (1.0 mV) en todas las precordiales',
          'Onda R > 25 mm en V5–V6 con descenso del ST',
          'QRS ≥ 160 ms con espícula previa en cada complejo',
          'Intervalo QT > 520 ms con ondas U gigantes',
        ],
        correctIndex: 0,
        explanation: 'Tras verificar el pulso de calibración de 10 mm/mV, complejos menores de 5 mm en todo el plano frontal y menores de 10 mm en todo el plano precordial confirman bajo voltaje generalizado.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Trastornos de Voltaje y Miocardiopatías',
      citations: [
        { sourceId: 'dubin', chapter: 'Principios básicos, vectores y derivaciones' },
        { sourceId: 'aha_acCF_hrs_std', chapter: 'Hipertrofias y crecimiento de cavidades' },
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
      ],
      classification: 'Atenuación difusa de amplitud de potenciales ventriculares en superficie',
      definition: 'Disminución global del voltaje de los complejos QRS por debajo de 0.5 mV (5 mm) en todas las derivaciones de miembros y por debajo de 1.0 mV (10 mm) en todas las precordiales.',
      electrophysiologicalMechanism: 'Cortocircuito eléctrico por líquido pericárdico o anasarca, incremento de distancia corazón-pared torácica (enfisema, obesidad, neumotórax) o sustitución del miocardio por depósito amiloide/fibrosis.',
      stSegment: 'Isoeléctrico y de escaso desplazamiento.',
      tWave: 'Aplanada o de amplitud proporcionalmente reducida.',
      qtInterval: 'Normal (ocasionalmente alargado en hipotiroidismo severo).',
      characteristicMorphology: 'Complejos QRS diminutos en las 12 derivaciones pese a observar un pulso de calibración estándar correcto de 10 mm (1.0 mV).',
      bestLeads: ['I', 'II', 'III', 'V2', 'V5'],
      diagnosticCriteria: [
        'Pulso de calibración confirmado a 10 mm/mV.',
        'Amplitud total (R + |S|) < 5 mm en I, II, III, aVR, aVL y aVF.',
        'Amplitud total < 10 mm en V1, V2, V3, V4, V5 y V6.',
      ],
      commonCauses: ['Derrame pericárdico / taponamiento cardíaco', 'Amiloidosis cardíaca (disociación hipertrofia ecocardiográfica vs bajo voltaje ECG)', 'EPOC / enfisema pulmonar, hipotiroidismo (mixedema), anasarca u obesidad mórbida'],
      clinicalManifestations: ['Dependen de la causa: disnea e hipotensión en taponamiento, intolerancia al frío en mixedema, insuficiencia cardíaca restrictiva en amiloidosis'],
      severitySigns: ['Asociación con taquicardia sinusal e hipotensión o alternancia eléctrica (sospechar taponamiento cardíaco urgente)'],
      educationalManagement: 'Verificar primero la ganancia del electrocardiógrafo (10 mm/mV) y realizar ecocardiograma transtorácico para descartar derrame pericárdico o miocardiopatía infiltrativa.',
      commonPitfalls: ['No revisar la calibración de ganancia (5 mm/mV simula un bajo voltaje falso) o ignorar un bajo voltaje nuevo en un paciente post-cirugía/oncológico con derrame pericárdico.'],
      relatedRhythmIds: ['electrical_alternans', 'pericarditis', 'hypothermia'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'juvenile_t_wave',
      name: 'Patrón Juvenil de Onda T (Variante Normal V1–V3)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '60 – 85 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con progresión normal de onda R de V1 a V6',
      characteristics: [
        'Ondas T negativas ASIMÉTRICAS (descenso lento, ascenso rápido) limitadas a las precordiales derechas-anteriores V1, V2 y V3.',
        'Ausencia total de elevación/descenso patológico del segmento ST, ausencia de ondas Q patológicas y T completamente positiva en V4–V6, I y II.',
        'Variante fisiológica persistente en niños, adolescentes y mujeres jóvenes; obligado diferenciar de isquemia anterior (Wellens), TEP (S1Q3T3) o miocardiopatía arritmogénica del VD (ondas Épsilon).',
      ],
      differentialDiagnosis: ['Síndrome de Wellens tipo B (ondas T negativas PROFUNDAS y SIMÉTRICAS en V2–V4 tras angina)', 'Tromboembolismo pulmonar (asocia taquicardia sinusal y S1Q3T3)', 'Displasia arritmogénica del VD (asocia ondas Épsilon y QRS > 110 ms en V1–V3)'],
      physiologicalExplanation:
        'Persistencia fisiológica del predominio relativo de la repolarización epicárdica/endocárdica ventricular derecha propia de la infancia durante la adolescencia y juventud temprana.',
      clinicalRelevance:
        'Su reconocimiento en pacientes jóvenes asintomáticos evita alarmas falsas de isquemia miocárdica aguda e ingresos o cateterismos innecesarios, siempre que se correlacione con la clínica y se descarte asimetría/profundidad patológica.',
      guidelineReference: 'AHA/ACCF/HRS Standardization · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'juvenile_t_wave', heartRate: 70, tWaveMv: 0.28, qrsDurationMs: 86 }),
      exercise: {
        question: '¿Qué características permiten sospechar un Patrón Juvenil Benigno de Onda T en una mujer joven asintomática frente a una isquemia anterior aguda (Wellens)?',
        options: [
          'Ondas T negativas asimétricas y poco profundas limitadas a V1–V3 con ST isoeléctrico, R normal y T positivas en V4–V6, sin dolor torácico',
          'Ondas T negativas profundas (≥ 5 mm) y estrictamente simétricas en V2–V5 tras episodio de angina',
          'Elevación convexa del ST de 4 mm en V1–V4 con complejos QS profundos',
          'Presencia de ondas Épsilon al final del QRS con historia de síncope arrítmico',
        ],
        correctIndex: 0,
        explanation: 'El patrón juvenil cursa con T invertidas asimétricas y moderadas confinadas a V1–V3 (sobre todo V1–V2), ST normal y ausencia de clínica isquémica o signos de sobrecarga derecha.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Variantes Fisiológicas de la Repolarización',
      citations: [
        { sourceId: 'aha_acCF_hrs_std', chapter: 'Segmento ST, onda T, onda U e intervalo QT' },
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
      ],
      classification: 'Variante fisiológica persistente de la repolarización precordial derecha',
      definition: 'Inversión asimétrica benigna de las ondas T en V1–V3 (y ocasionalmente V3 superficial) en niños, adolescentes y adultos jóvenes sanos con segmento ST isoeléctrico y V4–V6 normales.',
      electrophysiologicalMechanism: 'Gradiente de repolarización ventricular derecho inmaduro que persiste fisiológicamente más allá de la pubertad en ~1–3% de adultos jóvenes sanos.',
      stSegment: 'Isoeléctrico y normal (sin supradesnivel convexo ni depresión isquémica).',
      tWave: 'Negativa asimétrica (rama descendente gradual y ascendente más rápida) confinada a V1–V3; positiva normal en V4–V6, I y II.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Ritmo sinusal normal con T invertida asimétrica discreta en V1–V3 y transición a onda T francamente positiva a partir de V4.',
      bestLeads: ['V1', 'V2', 'V3', 'V4', 'V6'],
      diagnosticCriteria: [
        'Onda T invertida asimétrica confinada a V1–V3 (con menor amplitud progresiva de V1 hacia V3).',
        'Segmento ST isoeléctrico, complejo QRS estrecho y ausencia de ondas Q patológicas o Épsilon.',
        'Ondas T claramente positivas en V4–V6 y derivaciones laterales.',
      ],
      commonCauses: ['Variante fisiológica normal pediátrica y en adultos jóvenes (especialmente mujeres jóvenes)'],
      clinicalManifestations: ['Totalmente asintomático'],
      severitySigns: ['Si aparecen síncope, historia familiar de muerte súbita o T invertidas más allá de V3 en > 16 años, descartar miocardiopatía arritmogénica del VD o TEP'],
      educationalManagement: 'Correlacionar siempre con clínica y ECG previos; evitar diagnosticar isquemia subepicárdica si el paciente es joven asintomático, aunque ante dolor torácico agudo debe manejarse como síndrome coronario hasta demostrar estabilidad.',
      commonPitfalls: ['Diagnosticar "isquemia anterior" automática en jóvenes sanos con T negativa en V1–V2, o bien descartar como "patrón juvenil" una T negativa profunda y simétrica en V2–V4 en un paciente con angina (Wellens).'],
      relatedRhythmIds: ['nsr', 'wellens_type_b', 'epsilon_waves', 's1q3t3'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_inferoposterior',
      name: 'IAMCEST Inferoposterior (II, III, aVF + Espejo V1–V3)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '60 – 85 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con onda R alta y ancha en V1–V2 (espejo de Q posterior)',
      characteristics: [
        'Elevación convexa del ST ≥ 1 mm en cara inferior (II, III, aVF) con depresión recíproca especular en aVL e I.',
        'Simultáneamente en V1–V3 aparece infradesnivel horizontal del ST, onda R prominente y onda T positiva ("espejo" de pared posterior basal).',
        'El registro de derivaciones posteriores V7–V9 confirma elevación directa del ST ≥ 0.5 mm y mayor extensión miocárdica en riesgo.',
      ],
      differentialDiagnosis: ['IAMCEST inferior aislado (sin depresión marcada ni R alta en V1–V3)', 'Hipertrofia ventricular derecha (desviación derecha extrema sin ST↑ inferior)', 'IAMCEST inferolateral (elevación ST directa en V5–V6)'],
      physiologicalExplanation:
        'La oclusión de una arteria coronaria derecha dominante grande o circunfleja dominante compromete tanto la pared diafragmática inferior como la pared basal posterior (lateral inferior) del ventrículo izquierdo.',
      clinicalRelevance:
        'Indica un área miocárdica en riesgo mayor que el IAM inferior aislado, conlleva más disfunción sistólica o insuficiencia mitral y obliga a reperfusión inmediata.',
      guidelineReference: 'ESC ACS 2023 · Marriott · Vélez',
      defaultParams: makeParams({ rhythmId: 'stemi_inferoposterior', heartRate: 68, stDeviationMv: 0.34, qrsDurationMs: 90, axisDegrees: 58 }),
      exercise: {
        question: 'En un paciente con IAMCEST inferior (↑ST en II, III, aVF) que además presenta depresión horizontal del ST y onda R prominente en V1–V2, ¿qué territorio adicional está afectado?',
        options: [
          'La pared posterior basal del ventrículo izquierdo (IAM inferoposterior; confirmar con V7–V9)',
          'Exclusivamente la aurícula derecha sin extensión ventricular',
          'Bloqueo completo de rama izquierda previo estable',
          'Pericarditis aguda benigna sin enfermedad coronaria',
        ],
        correctIndex: 0,
        explanation: 'Las derivaciones V1–V3 miran la pared posterior desde adelante de forma invertida: la necrosis/lesión posterior genera R alta + ↓ST + T positiva en V1–V2.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Infarto con extensión posterior',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'Infarto de ventrículo derecho y cara posterior' },
        { sourceId: 'marriott', chapter: 'Isquemia miocárdica, lesión y evolución del infarto' },
      ],
      classification: 'Síndrome coronario agudo con elevación del ST territorial combinada',
      definition: 'Oclusión coronaria aguda que afecta simultáneamente la cara inferior (II, III, aVF) y la cara posterior basal (espejo en V1–V3 y ↑ST en V7–V9).',
      electrophysiologicalMechanism: 'Lesión transmural simultánea de pared inferior y segmento basal inferolateral/posterior con vector de lesión dirigido hacia abajo y atrás.',
      stSegment: 'Elevación ST en II, III, aVF; depresión horizontal del ST en V1–V3 y aVL.',
      tWave: 'Positiva prominente en V1–V3 (espejo de T hiperaguda/invertida posterior) e integrada en domo inferior.',
      qtInterval: 'Normal o discretamente prolongado.',
      characteristicMorphology: 'Doble firma territorial: ↑ST II-III-aVF + ↓ST V1-V3 con R alta en V1-V2.',
      bestLeads: ['II', 'III', 'aVF', 'V1', 'V2'],
      diagnosticCriteria: [
        'Elevación del ST ≥ 1 mm en al menos dos derivaciones inferiores (II, III, aVF).',
        'Infradesnivel horizontal del ST ≥ 0.5–1 mm en V1–V3 acompañado de R/S ≥ 1 en V2 y T positiva.',
        'Confirmación recomendada con V7–V9 (↑ST ≥ 0.5 mm) y V3R–V4R para descartar VD.',
      ],
      commonCauses: ['Oclusión de arteria coronaria derecha dominante', 'Oclusión de arteria circunfleja dominante'],
      clinicalManifestations: ['Dolor retroesternal o epigástrico intenso, cortejo vegetativo, eventual bradicardia o hipotensión'],
      severitySigns: ['Hipotensión, bloqueo AV de alto grado, soplo nuevo de insuficiencia mitral por disfunción papilar'],
      educationalManagement: 'Activar código infarto para angioplastia primaria urgente; obtener V7–V9 y V3R–V4R antes de administrar nitratos.',
      commonPitfalls: ['Interpretar la depresión del ST en V1–V3 como isquemia anterior aislada e ignorar el compromiso transmural posterior.'],
      relatedRhythmIds: ['stemi_inferior', 'stemi_posterior', 'rv_infarction', 'stemi_inferolateral'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_apical',
      name: 'IAMCEST Apical / Anterior Distal (V3–V6)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '75 – 105 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con preservación relativa inicial de R en V1–V2',
      characteristics: [
        'Elevación convexa del segmento ST focalizada en la región apical-anterior distal (máxima en V4 y V5, extendida a V3 y V6).',
        'V1 permanece prácticamente isoeléctrica o con mínima elevación, a diferencia de la oclusión proximal de la DA.',
        'Puede asociar leve descenso recíproco del ST en aVR y cara inferior basal (III).',
      ],
      differentialDiagnosis: ['IAMCEST anterior extenso (afecta intensamente V1–V2 y aVL)', 'Repolarización precoz benigna (ST cóncavo con muesca J en jóvenes sin clínica)', 'Miocardiopatía de Takotsubo (abalonamiento apical sin lesión epicárdica)'],
      physiologicalExplanation:
        'La oclusión de la porción distal de la arteria descendente anterior (distal a las ramas septales y diagonales principales) produce lesión transmural concentrada en el ápex cardíaco.',
      clinicalRelevance:
        'Permite localizar el nivel distal de oclusión en la DA, con menor riesgo de bloqueo de rama derecha o disfunción extensa que la lesión proximal, pero sigue siendo código infarto urgente.',
      guidelineReference: 'ESC ACS 2023 · Marriott · Castellano',
      defaultParams: makeParams({ rhythmId: 'stemi_apical', heartRate: 88, stDeviationMv: 0.32, qrsDurationMs: 90, axisDegrees: 42 }),
      exercise: {
        question: '¿Qué patrón electrocardiográfico sugiere una oclusión DISTAL de la arteria descendente anterior (territorio apical) frente a una proximal?',
        options: [
          'Elevación del ST centrada en V3–V6 (máxima en V4–V5) respetando relativamente V1 y aVL',
          'Elevación marcada en V1, aVR y aVL con bloqueo bifascicular nuevo',
          'Elevación aislada en II, III y V4R con bradicardia extrema',
          'Descenso difuso del ST en 8 derivaciones con elevación en aVR',
        ],
        correctIndex: 0,
        explanation: 'Las oclusiones distales de la DA afectan el ápex (V3–V6) sin comprometer el septo basal (V1) ni la cara lateral alta (aVL).',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Infarto anterior',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'marriott', chapter: 'Isquemia miocárdica, lesión y evolución del infarto' },
      ],
      classification: 'IAMCEST focal de territorio anterior distal / apical',
      definition: 'Lesión transmural aguda localizada en el ápex ventricular izquierdo que se expresa con supradesnivel convexo del ST predominante en V3–V6.',
      electrophysiologicalMechanism: 'Oclusión trombótica del segmento distal de la arteria descendente anterior con respeto del septo proximal.',
      stSegment: 'Elevación convexa del ST centrada en V4–V5 (con participación de V3 y V6) y V1 casi respetada.',
      tWave: 'Integrada al domo ST y discretamente amplia en V4–V5.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Domos convexos de Pardee máximos en V4–V5 con V1 respetada.',
      bestLeads: ['V3', 'V4', 'V5', 'V6'],
      diagnosticCriteria: [
        'Elevación del ST ≥ 1.5–2 mm en V3–V6 con pico máximo en derivaciones apicales V4–V5.',
        'Respeto relativo de V1 y derivación lateral alta aVL.',
      ],
      commonCauses: ['Oclusión trombótica de la arteria descendente anterior distal'],
      clinicalManifestations: ['Dolor torácico opresivo agudo, disnea leve o sudoración'],
      severitySigns: ['Formación precoz de trombo apical o disfunción ventricular si se retrasa la reperfusión'],
      educationalManagement: 'Activación inmediata de estrategia de reperfusión coronaria (angioplastia primaria).',
      commonPitfalls: ['Confundir un IAMCEST apical temprano en V4–V5 con repolarización precoz benigna sin revisar la convexidad del ST y la clínica.'],
      relatedRhythmIds: ['stemi_anterior', 'stemi_anteroseptal', 'stemi_low_lateral', 'early_repolarization'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'stemi_low_lateral',
      name: 'IAMCEST Lateral Bajo Aislado (V5–V6)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '70 – 100 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con morfología conservada',
      characteristics: [
        'Elevación convexa focal del segmento ST localizada estrictamente en las derivaciones precordiales laterales bajas V5 y V6.',
        'A diferencia del IAM lateral completo o lateral alto, I, aVL y V1–V3 no muestran supradesnivel significativo.',
        'Suele traducir oclusión de una rama obtusa marginal distal o segunda diagonal pequeña, frecuentemente subdiagnosticada.',
      ],
      differentialDiagnosis: ['IAMCEST lateral alto (afecta I, aVL y V2 respetando V5–V6)', 'IAMCEST lateral extenso (afecta I, aVL, V5 y V6 juntos)', 'Sobrecarga sistólica del VI (infradesnivel ST descendente con T asimétrica negativa)'],
      physiologicalExplanation:
        'La lesión subepicárdica queda restringida a la porción lateral baja y apical lateral del ventrículo izquierdo, irrigada por ramas distales de la circunfleja o diagonales bajas.',
      clinicalRelevance:
        'Al manifestarse solo en dos derivaciones contiguas periféricas del plano horizontal (V5–V6), exige lectura minuciosa para no pasar por alto una oclusión coronaria tributaria de angioplastia.',
      guidelineReference: 'ESC ACS 2023 · Chou · Marriott',
      defaultParams: makeParams({ rhythmId: 'stemi_low_lateral', heartRate: 84, stDeviationMv: 0.28, qrsDurationMs: 88, axisDegrees: 32 }),
      exercise: {
        question: 'Un paciente con dolor torácico presenta elevación convexa del ST de 2 mm exclusivamente en V5 y V6, con I, aVL y V1–V3 sin supradesnivel. ¿Qué territorio está afectado?',
        options: [
          'Cara lateral baja (oclusión de rama obtusa marginal distal o diagonal distal)',
          'Cara lateral alta (bandera sudafricana en aVL y V2)',
          'Ventrículo derecho (V1 y V4R)',
          'Territorio anteroseptal puro (V1–V2)',
        ],
        correctIndex: 0,
        explanation: 'V5 y V6 exploran específicamente la pared lateral baja del ventrículo izquierdo; la afectación exclusiva de ambas define el IAMCEST lateral bajo aislado.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Infarto lateral',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'chou', chapter: 'Infarto de miocardio en territorios especiales' },
      ],
      classification: 'IAMCEST focal del territorio lateral bajo',
      definition: 'Supradesnivel agudo del segmento ST restringido a las derivaciones precordiales V5 y V6 sin compromiso de V1–V3 ni elevación franca en aVL.',
      electrophysiologicalMechanism: 'Oclusión trombótica de una rama obtusa marginal distal de la arteria circunfleja o rama diagonal baja.',
      stSegment: 'Elevación convexa del ST ≥ 1 mm en V5 y V6 con discreto descenso recíproco posible en V1.',
      tWave: 'Amplia y positiva sobre el domo ST en V5–V6.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Supradesnivel convexo en V5–V6 con el resto del trazado aparentemente poco expresivo.',
      bestLeads: ['V5', 'V6', 'V4', 'V1'],
      diagnosticCriteria: [
        'Elevación del ST ≥ 1 mm en ambas derivaciones contiguas V5 y V6.',
        'Ausencia de elevación en V1–V3 y ausencia de supradesnivel franco en aVL.',
      ],
      commonCauses: ['Oclusión de rama obtusa marginal de arteria circunfleja o rama diagonal distal'],
      clinicalManifestations: ['Dolor anginoso lateral o precordial, frecuentemente confundido con cuadro atípico'],
      severitySigns: ['Extensión hacia cara posterior (V7–V9) o aparición de arritmias ventriculares'],
      educationalManagement: 'Considerar equivalente a oclusión coronaria aguda que requiere reperfusión urgente; complementar con V7–V9.',
      commonPitfalls: ['Pasar por alto V5–V6 por revisar únicamente la tira de ritmo inferior DII y precordiales anteriores V1–V3.'],
      relatedRhythmIds: ['stemi_lateral', 'stemi_high_lateral', 'stemi_apical', 'stemi_posterior'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'aslanger_pattern',
      name: 'Patrón de Aslanger (IAM Inferior + Enfermedad Multivaso)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '75 – 110 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con morfología conservada',
      characteristics: [
        'Criterio 1: Elevación del segmento ST AISLADA en DIII (sin elevación simultánea en DII ni aVF, por lo que no cumple criterios clásicos de 2 derivaciones contiguas).',
        'Criterio 2: Depresión del segmento ST en derivaciones precordiales V4–V6 con segmento ST positivo/onda T terminal positiva.',
        'Criterio 3: Segmento ST en V1 mayor que en V2 (↑ST V1 > V2) junto con elevación discreta en aVR y descenso en I/aVL.',
      ],
      differentialDiagnosis: ['IAMCEST inferior clásico (eleva II, III y aVF simultáneamente)', 'Patrón de tronco común izquierdo (↓ST difuso con ↑ST aVR sin elevación focal en III)', 'SCASEST multivaso sin oclusión coronaria aguda'],
      physiologicalExplanation:
        'La suma vectorial de un infarto inferior agudo (vector hacia +120°, DIII) con una isquemia subendocárdica circunferencial concomitante por enfermedad multivaso (vector hacia aVR, -150°) desvía el vector ST resultante hacia la derecha, anulando la elevación en DII/aVF pero manteniendo ↑ST en DIII y V1.',
      clinicalRelevance:
        'Equivalente de oclusión coronaria aguda inferior sobre enfermedad multivaso con mortalidad intrahospitalaria significativamente elevada si se demora el cateterismo urgente por "no cumplir criterios de IAMCEST en 2 derivaciones".',
      guidelineReference: 'ESC ACS 2023 · Aslanger Pattern (2020)',
      defaultParams: makeParams({ rhythmId: 'aslanger_pattern', heartRate: 92, stDeviationMv: 0.24, tWaveMv: 0.34, qrsDurationMs: 90, axisDegrees: 46 }),
      exercise: {
        question: '¿Qué combinación exacta define el Patrón de Aslanger en un paciente con dolor torácico agudo e indica oclusión inferior con enfermedad multivaso?',
        options: [
          'Elevación ST aislada en DIII (sin II/aVF), descenso ST en V4–V6 con T terminal positiva y ST en V1 > V2',
          'Elevación cóncava difusa en todas las derivaciones salvo aVR con descenso del PR',
          'Ondas T negativas simétricas profundas en V2–V3 sin dolor torácico',
          'Elevación convexa clásica en II, III y aVF de 4 mm sin depresión lateral',
        ],
        correctIndex: 0,
        explanation: 'El patrón de Aslanger suma un vector de lesión inferior con isquemia subendocárdica multivaso: eleva DIII de forma aislada y V1 > V2 mientras deprime V4–V6 con T terminal positiva.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Equivalentes de oclusión coronaria aguda',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'IAMCEST y equivalentes de oclusión coronaria aguda' },
        { sourceId: 'marriott', chapter: 'Isquemia miocárdica, lesión y evolución del infarto' },
      ],
      classification: 'Equivalente de IAMCEST (oclusión coronaria inferior con enfermedad multivaso)',
      definition: 'Patrón electrocardiográfico de alto riesgo caracterizado por ↑ST aislado en III, ↓ST en V4–V6 con onda T terminal positiva y ST V1 > ST V2.',
      electrophysiologicalMechanism: 'Combinación vectorial entre lesión transmural inferior aguda (arteria culpable) e isquemia subendocárdica difusa por estenosis severa en otros vasos.',
      stSegment: 'Elevación aislada del ST en III (y discreta en aVR/V1); II casi isoeléctrico; descenso ST en V4–V6 y aVL.',
      tWave: 'Terminal positiva en V4–V6 tras el descenso del ST.',
      qtInterval: 'Normal.',
      characteristicMorphology: '↑ST solo en DIII + ↑ST en V1 (> V2) + ↓ST en V4–V6 con T terminal positiva.',
      bestLeads: ['III', 'II', 'aVF', 'V1', 'V5'],
      diagnosticCriteria: [
        'Elevación del ST únicamente en DIII dentro de la cara inferior (DII y aVF sin criterio de IAMCEST).',
        'Infradesnivel del ST en V4–V6 (con componente terminal positivo de la onda T).',
        'Segmento ST en V1 más elevado que en V2 (ST V1 > ST V2).',
      ],
      commonCauses: ['Oclusión aguda inferior (CD o Cx) en paciente con enfermedad coronaria multivaso severa'],
      clinicalManifestations: ['Angina aguda prolongada, disnea y alto riesgo de inestabilidad hemodinámica'],
      severitySigns: ['Evolución hacia shock cardiogénico o arritmias malignas por extensa carga isquémica'],
      educationalManagement: 'Tratar como equivalente de oclusión coronaria aguda (código infarto urgente) sin esperar elevación en DII/aVF ni seriación tardía de troponinas.',
      commonPitfalls: ['Descartar código infarto alegando que solo existe elevación del ST en una derivación inferior (DIII) y catalogarlo erróneamente como SCASEST no urgente.'],
      relatedRhythmIds: ['stemi_inferior', 'lmca_avr_pattern', 'de_winter', 'subendocardial_ischemia'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'old_q_inferior',
      name: 'Infarto Antiguo de Cara Inferior (Ondas Q en II, III, aVF)',
      category: 'Otros',
      level: 'Básico',
      rateRange: '55 – 85 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con ondas Q patológicas anchas (≥ 40 ms) y profundas en II, III y aVF',
      characteristics: [
        'Presencia de ondas Q patológicas (≥ 40 ms de ancho y > 25 % de la amplitud de la R siguiente) en las tres derivaciones inferiores: II, III y aVF.',
        'Segmento ST completamente isoeléctrico (descarta fase aguda) con ondas T normales, aplanadas o levemente invertidas de forma crónica.',
        'Progresión normal de la onda R en derivaciones precordiales V1–V6, diferenciándolo del infarto anterior antiguo.',
      ],
      differentialDiagnosis: ['Onda Q aislada en DIII (variante posicional normal sin Q en II ni aVF)', 'Síndrome de WPW pseudo-inferior (PR corto y onda delta positiva)', 'Patrón S1Q3T3 (Q solo en III con S1 profunda y taquicardia sinusal)'],
      physiologicalExplanation:
        'La cicatriz fibrótica eléctricamente inactiva en la pared inferior deja una "ventana eléctrica" que permite registrar los potenciales negativos intracavitarios a través de los electrodos inferiores II, III y aVF.',
      clinicalRelevance:
        'Es uno de los hallazgos cotidianos más frecuentes en cardiología ambulatoria y preoperatorios; confirma cardiopatía isquémica crónica previa y orienta a cardioprotección secundaria.',
      guidelineReference: 'AHA/ACCF/HRS Standardization · Vélez · Dubin',
      defaultParams: makeParams({ rhythmId: 'old_q_inferior', heartRate: 68, qrsDurationMs: 92, stDeviationMv: 0, tWaveMv: 0.22, axisDegrees: 22 }),
      exercise: {
        question: '¿Qué diferencia un Infarto Antiguo de Cara Inferior verdadero de una onda Q posicional inocente en DIII?',
        options: [
          'En el infarto antiguo inferior la onda Q patológica (≥ 40 ms) aparece en al menos dos derivaciones contiguas (típicamente II, III y aVF), mientras en la variante posicional es aislada en DIII',
          'En el infarto antiguo siempre hay elevación convexa aguda del ST de 4 mm',
          'La variante posicional presenta PR menor de 100 ms con onda delta',
          'El infarto antiguo inferior borra la onda R en V1–V3',
        ],
        correctIndex: 0,
        explanation: 'Las ondas Q patológicas en II, III y aVF juntas traducen cicatriz inferior verdadera; una Q aislada en DIII sin afectar aVF ni II suele ser posicional benigna.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Ondas Q patológicas',
      citations: [
        { sourceId: 'velez', chapter: 'Isquemia, lesión, necrosis y alteraciones electrolíticas' },
        { sourceId: 'aha_acCF_hrs_std', chapter: 'Segmento ST, onda T, onda U e intervalo QT' },
      ],
      classification: 'Necrosis miocárdica cicatricial crónica en cara inferior',
      definition: 'Persistencia crónica de ondas Q patológicas (duración ≥ 40 ms o profundidad > 25 % de la R) en derivaciones II, III y aVF con segmento ST isoeléctrico.',
      electrophysiologicalMechanism: 'Ausencia de fuerzas eléctricas iniciales dirigidas hacia la pared inferior cicatricial; el vector inicial se aleja hacia arriba creando Q en II/III/aVF y r inicial recíproca en aVL.',
      stSegment: 'Isoeléctrico y estable.',
      tWave: 'Aplanada o ligeramente invertida en cara inferior; normal en precordiales.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Ondas Q anchas y profundas en II, III y aVF sin supradesnivel agudo del ST.',
      bestLeads: ['II', 'III', 'aVF', 'aVL'],
      diagnosticCriteria: [
        'Onda Q ≥ 30–40 ms y ≥ 1–2 mm de profundidad en al menos dos derivaciones inferiores contiguas (II, III, aVF).',
        'Segmento ST isoeléctrico (ausencia de lesión aguda activa).',
      ],
      commonCauses: ['Infarto inferior previo cicatrizado (oclusión antigua de CD o Cx)'],
      clinicalManifestations: ['Frecuentemente asintomático en controles rutinarios o con antecedentes de cardiopatía isquémica'],
      severitySigns: ['Si coexiste con dolor anginoso nuevo o supradesnivel agudo del ST sobre las Q, sospechar reinfarto'],
      educationalManagement: 'Comparar con ECG previos del paciente, optimizar prevención secundaria y valorar función ventricular mediante ecocardiografía si no se conoce.',
      commonPitfalls: ['Confundir ondas Q cicatriciales antiguas en II-III-aVF con infarto agudo, o bien con un síndrome de WPW de vía inferior que simula Q en II-III-aVF (revisar intervalo PR).'],
      relatedRhythmIds: ['old_q_infarct', 'old_q_lateral', 'isolated_q3', 'stemi_inferior'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'old_q_lateral',
      name: 'Infarto Antiguo Lateral (Ondas Q en I, aVL, V5–V6)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '55 – 85 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con ondas Q patológicas anchas en I, aVL, V5 y V6; V1–V3 conservadas',
      characteristics: [
        'Ondas Q anchas (≥ 40 ms) y profundas (> 25 % de R) localizadas en el territorio lateral: DI, aVL, V5 y V6.',
        'Las precordiales derechas y septales V1–V3 muestran morfología rS conservada sin complejos QS anteriores.',
        'Segmento ST isoeléctrico con ondas T ligeramente aplanadas en cara lateral.',
      ],
      differentialDiagnosis: ['Miocardiopatía hipertrófica septal (ondas Q estrechas < 40 ms y muy profundas en V5–V6/I/aVL con alto voltaje R)', 'Infarto antiguo anterior (QS en V1–V4)', 'Sobrecarga sistólica del VI (R muy altas sin Q anchas patológicas)'],
      physiologicalExplanation:
        'La fibrosis transmural de la pared lateral libre del ventrículo izquierdo elimina las fuerzas eléctricas dirigidas hacia la izquierda, permitiendo registrar una deflexión Q patológica en I, aVL, V5 y V6.',
      clinicalRelevance:
        'Requiere distinguir las Q anchas isquémicas laterales de las Q septales estrechas y profundas de la miocardiopatía hipertrófica en pacientes jóvenes.',
      guidelineReference: 'AHA/ACCF/HRS Standardization · Castellano · Marriott',
      defaultParams: makeParams({ rhythmId: 'old_q_lateral', heartRate: 70, qrsDurationMs: 92, stDeviationMv: 0, tWaveMv: 0.14, axisDegrees: 68 }),
      exercise: {
        question: '¿Cómo se diferencian las ondas Q laterales de un Infarto Antiguo Lateral frente a las de una Miocardiopatía Hipertrófica (MCH) en I, aVL y V5–V6?',
        options: [
          'En el infarto antiguo las ondas Q son ANCHAS (≥ 40 ms) con voltaje R normal o disminuido; en la MCH son ESTRECHAS (< 40 ms, "en puñal") con voltajes R gigantes',
          'En el infarto antiguo lateral las ondas Q solo aparecen en V1–V2',
          'La MCH borra por completo la onda P en todas las derivaciones',
          'El infarto antiguo lateral siempre prolonga el PR por encima de 280 ms',
        ],
        correctIndex: 0,
        explanation: 'Las Q por cicatriz isquémica lateral son anchas (≥ 40 ms) por retardo cicatricial, mientras las Q septales de la MCH son finas y estrechas ("dagger Q waves").',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Ondas Q patológicas',
      citations: [
        { sourceId: 'marriott', chapter: 'Isquemia miocárdica, lesión y evolución del infarto' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Necrosis miocárdica cicatricial crónica en cara lateral',
      definition: 'Presencia permanente de ondas Q patológicas anchas (≥ 40 ms) en derivaciones laterales I, aVL, V5 y V6 con segmento ST basal isoeléctrico.',
      electrophysiologicalMechanism: 'Pérdida crónica de miocardio viable en la pared lateral libre tras oclusión antigua de la arteria circunfleja o rama diagonal.',
      stSegment: 'Isoeléctrico.',
      tWave: 'Levemente aplanada o discretamente invertida en derivaciones laterales; normal en cara inferior.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Ondas Q anchas patológicas en I, aVL y V5–V6 con progresión normal en V1–V3.',
      bestLeads: ['I', 'aVL', 'V5', 'V6'],
      diagnosticCriteria: [
        'Onda Q ≥ 30–40 ms y > 25 % de la amplitud R en al menos dos derivaciones laterales contiguas (I, aVL, V5, V6).',
        'Segmento ST isoeléctrico y ausencia de complejos QS anteriores en V1–V3.',
      ],
      commonCauses: ['Infarto lateral antiguo (territorio de arteria circunfleja o primera diagonal)'],
      clinicalManifestations: ['Control ambulatorio en paciente con cardiopatía isquémica crónica o hallazgo incidental'],
      severitySigns: ['Aparición de infradesnivel ST nuevo en precordiales laterales durante angina'],
      educationalManagement: 'Contrastar con trazados históricos y evaluar fracción de eyección ventricular izquierda mediante ecocardiograma.',
      commonPitfalls: ['Confundir las Q anchas cicatriciales laterales con las Q septales estrechas de la miocardiopatía hipertrófica o con inversión de cables LA/RA (que también vuelve negativa la onda P en DI).'],
      relatedRhythmIds: ['old_q_infarct', 'old_q_inferior', 'stemi_lateral', 'lvh_strain'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'ventricular_aneurysm',
      name: 'Aneurisma Ventricular Izquierdo Post-IAM (QS + ST↑ Persistente)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Complejos QS profundos establecidos en V1–V4',
      characteristics: [
        'Elevación persistente y fija del segmento ST (convexa o en cúpula) en V1–V4 más de 4 semanas después de un infarto anterior extenso.',
        'Complejos QS profundos ya establecidos en las mismas derivaciones anteriores con ondas T levemente invertidas (sin ondas T hiperagudas gigantes).',
        'Ausencia de depresión recíproca aguda en cara inferior (II, III, aVF) y estabilidad morfológica al comparar con registros previos.',
      ],
      differentialDiagnosis: ['IAMCEST anterior agudo / reinfarto (muestra T hiperaguda alta, cambios dinámicos seriados y depresión recíproca inferior)', 'Pericarditis aguda (elevación ST cóncava difusa sin complejos QS)', 'Patrón de Brugada (rSr\' en V1–V2 sin QS ni antecedente isquémico)'],
      physiologicalExplanation:
        'La pared ventricular adelgazada y discinética del aneurisma apical/anterior ejerce tracción mecánica diastólica y genera una corriente de lesión persistente crónica en los bordes de la cicatriz transmural.',
      clinicalRelevance:
        'Es una trampa clásica en urgencias: el paciente consulta por un síntoma no isquémico y la elevación persistente del ST anterior simula un código infarto si no se revisa el ECG previo y los criterios diferenciales.',
      guidelineReference: 'Marriott · Chou · ESC ACS 2023',
      defaultParams: makeParams({ rhythmId: 'ventricular_aneurysm', heartRate: 74, stDeviationMv: 0.20, tWaveMv: -0.10, qrsDurationMs: 96, axisDegrees: 24 }),
      exercise: {
        question: 'Un paciente con antecedente de IAM anterior hace 2 años acude asintomático y su ECG muestra complejos QS en V1–V4 con elevación fija del ST de 2 mm y T levemente invertida. ¿Qué dato apoya Aneurisma Ventricular frente a IAMCEST agudo?',
        options: [
          'Trazado idéntico al previo tras semanas/meses, ausencia de depresión recíproca inferior y ausencia de T hiperaguda positiva alta',
          'Presencia de ondas T hiperagudas gigantes positivas > 10 mm',
          'Elevación del ST únicamente en II, III y V4R',
          'Aparición súbita de bloqueo AV completo con QTc de 600 ms',
        ],
        correctIndex: 0,
        explanation: 'El aneurisma post-IAM presenta QS + ST↑ fijo y T discretamente negativa sin cambios dinámicos ni depresión recíproca, mientras el IAMCEST agudo muestra cambios evolutivos y suele acompañarse de T positiva hiperaguda o espejo inferior.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Evolución electrocardiográfica del infarto',
      citations: [
        { sourceId: 'marriott', chapter: 'Isquemia miocárdica, lesión y evolución del infarto' },
        { sourceId: 'chou', chapter: 'Aneurisma ventricular y cambios crónicos post-infarto' },
      ],
      classification: 'Secuela crónica estructural post-infarto transmural',
      definition: 'Persistencia crónica (> 2–4 semanas) de elevación del segmento ST sobre complejos QS establecidos en derivaciones anteriores tras un infarto extenso.',
      electrophysiologicalMechanism: 'Tracción mecánica crónica de la zona cicatricial adelgazada y discinética sobre el miocardio viable adyacente, manteniendo un gradiente de potencial diastólico fijo.',
      stSegment: 'Elevación convexa residual fija (1–3 mm) en V1–V4 sin cambios dinámicos seriados ni descenso recíproco agudo.',
      tWave: 'Levemente invertida o aplanada tras el domo ST (relación amplitud T / QRS baja).',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Complejos QS profundos V1–V4 + ST↑ persistente + T suavemente negativa.',
      bestLeads: ['V1', 'V2', 'V3', 'V4'],
      diagnosticCriteria: [
        'Elevación persistente del ST en derivaciones con ondas QS profundas ≥ 3–4 semanas después de un IAM.',
        'Estabilidad electrocardiográfica respecto a registros previos (sin evolución horaria).',
        'Ausencia de depresión recíproca aguda en derivaciones opuestas y relación amplitud T / QRS < 0.36 en V1–V4.',
      ],
      commonCauses: ['Infarto anterior extenso previo sin reperfusión temprana (oclusión antigua de DA proximal)'],
      clinicalManifestations: ['Frecuentemente estable o con síntomas de insuficiencia cardíaca crónica'],
      severitySigns: ['Riesgo de trombo mural intraventricular (embolia sistémica), insuficiencia cardíaca o taquicardia ventricular cicatricial'],
      educationalManagement: 'Comparar obligatoriamente con ECG previos del paciente y realizar ecocardiograma para valorar aneurisma apical, FEVI y descartar trombo intraventricular; ante dolor torácico activo, seriar ECG y troponinas para descartar reinfarto.',
      commonPitfalls: ['Activar cateterismo emergente innecesario en un paciente asintomático con aneurisma conocido, o por el contrario atribuir falsamente a "aneurisma" un nuevo IAMCEST agudo sin comparar trazados previos.'],
      relatedRhythmIds: ['old_q_infarct', 'subacute_stemi_qs', 'stemi_anterior'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'nonspecific_st_t',
      name: 'Alteración Inespecífica de Repolarización (Ondas T Aplanadas / ST Rectificado)',
      category: 'Otros',
      level: 'Básico',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con progresión normal de onda R en V1–V6',
      characteristics: [
        'Ondas T difusamente aplanadas (amplitud < 1 mm o < 10 % de la onda R correspondiente) sin inversión profunda ni morfología picuda.',
        'Segmento ST discretamente rectificado o con descenso sutil plano (< 0.5 mm), sin criterios de isquemia aguda ni lesión transmural.',
        'Es el hallazgo electrocardiográfico anormal más común en la práctica médica cotidiana ambulatoria y de urgencias.',
      ],
      differentialDiagnosis: ['Hipopotasemia (asocia ondas U prominentes V2–V4)', 'Hipotiroidismo (asocia bradicardia sinusal y bajo voltaje difuso)', 'Isquemia miocárdica sin elevación del ST / SCASEST (contexto anginoso y cambios dinámicos)'],
      physiologicalExplanation:
        'Múltiples factores metabólicos, autonómicos, farmacológicos o cardiopatías crónicas leves homogeneizan mínimamente o lentifican la fase 3 de repolarización ventricular sin generar un gradiente isquémico localizado.',
      clinicalRelevance:
        'Aunque inespecífico por sí mismo, exige una lectura contextual: en un paciente asintomático puede ser crónico o secundario a fármacos/electrolitos, mientras en un paciente con dolor torácico o factores de riesgo obliga a comparar ECG previos y descartar cardiopatía subyacente.',
      guidelineReference: 'AHA/ACCF/HRS Standardization · Dubin · Vélez',
      defaultParams: makeParams({ rhythmId: 'nonspecific_st_t', heartRate: 74, stDeviationMv: -0.03, tWaveMv: 0.045, qrsDurationMs: 86, axisDegrees: 52 }),
      exercise: {
        question: '¿Cómo se define la Alteración Inespecífica de la Repolarización con ondas T aplanadas en un ECG cotidiano?',
        options: [
          'Ondas T de muy baja amplitud (< 1 mm) o casi isoeléctricas con ST plano o rectificado (< 0.5 mm de desvío) y QRS normal',
          'Ondas T picudas y simétricas > 8 mm con QRS ancho de 160 ms',
          'Elevación convexa del ST de 4 mm en V1–V4 con ondas Q patológicas',
          'Ondas T invertidas simétricas de 6 mm en V2–V3 tras angina reciente',
        ],
        correctIndex: 0,
        explanation: 'El aplanamiento difuso de ondas T (< 0.10 mV) con ST rectificado o mínima desviación (< 0.5 mm) constituye la alteración inespecífica de repolarización más frecuente en la clínica diaria.',
      },
    },
    {
      megaCategory: 'coronarios_isquemia',
      subcategory: 'Cambios inespecíficos y diarios de repolarización',
      citations: [
        { sourceId: 'aha_acCF_hrs_std', chapter: 'Segmento ST, onda T, onda U e intervalo QT' },
        { sourceId: 'velez', chapter: 'Isquemia, lesión, necrosis y alteraciones electrolíticas' },
      ],
      classification: 'Trastorno inespecífico de la repolarización ventricular',
      definition: 'Aplanamiento difuso o regional de las ondas T (< 1 mm / < 10 % de la onda R) con rectificación leve o descenso mínimo (< 0.5 mm) del segmento ST sin cumplir criterios específicos de isquemia o canalopatía.',
      electrophysiologicalMechanism: 'Disminución discreta de los gradientes transmurales de repolarización ventricular por causas funcionales, fármacos, disionías leves o cardiopatía crónica incipiente.',
      stSegment: 'Rectificado o discretamente descendido (< 0.5 mm), sin supradesnivel ni depresión horizontal franca.',
      tWave: 'Aplanada, roma y de amplitud muy reducida (< 0.1 mV en múltiples derivaciones).',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Complejos P y QRS normales seguidos de línea ST plana y ondas T casi borradas o muy bajas.',
      bestLeads: ['II', 'V3', 'V4', 'V5', 'V6'],
      diagnosticCriteria: [
        'Ondas T positivas de amplitud < 1 mm (0.1 mV) o planas en varias derivaciones donde habitualmente son ≥ 2 mm.',
        'Desviación del segmento ST < 0.5 mm (sin criterio de IAMCEST ni SCASEST franco).',
        'Ausencia de ondas Q patológicas u ondas U gigantes.',
      ],
      commonCauses: ['Cardiopatía hipertensiva o isquémica crónica estable', 'Fármacos (antidepresivos, antiarrítmicos, betabloqueantes), anemia, fiebre o hiperventilación', 'Alteraciones electrolíticas leves, obesidad o cambios posturales/postprandiales'],
      clinicalManifestations: ['Habitualmente asintomático como hallazgo cotidiano; valorar siempre en contexto clínico'],
      severitySigns: ['Cambio agudo respecto a ECG previo basal en paciente con dolor torácico o disnea'],
      educationalManagement: 'Interpretar siempre junto con la clínica y trazados previos; solicitar ionograma (K+, Ca2+, Mg2+) o TSH si es difuso y de nueva aparición.',
      commonPitfalls: ['Ignorar por completo unas ondas T recién aplanadas en un paciente con clínica coronaria o hipopotasemia inicial, o bien sobretratar como infarto agudo un hallazgo basal crónico inespecífico.'],
      relatedRhythmIds: ['nstemi', 'hypothyroidism', 'hypokalemia', 'low_voltage_limb'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'low_voltage_limb',
      name: 'Bajo Voltaje Aislado en Miembros (Plano Frontal < 5 mm)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '60 – 95 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales atenuadas en plano frontal, normales en precordiales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS < 5 mm (< 0.5 mV) en TODAS las derivaciones de miembros, con voltaje normal ≥ 10 mm en V2–V5',
      characteristics: [
        'Amplitud total pico-a-pico del QRS inferior a 5 mm (0.5 mV) en todas las derivaciones frontales: I, II, III, aVR, aVL y aVF.',
        'A diferencia del bajo voltaje generalizado, las derivaciones precordiales V2–V5 conservan amplitud normal (≥ 10–15 mm).',
        'Hallazgo cotidiano muy frecuente en obesidad, edema periférico/anasarca, derrame pleural/pericárdico moderado, hipotiroidismo y miocardiopatía dilatada inicial.',
      ],
      differentialDiagnosis: ['Bajo voltaje QRS difuso (también < 10 mm en TODAS las precordiales)', 'Amiloidosis cardíaca (asocia complejo QS pseudoinfarto V1–V3 y PR largo)', 'Error de calibración (ganancia a 5 mm/mV afecta todas las derivaciones y el pulso de calibración)'],
      physiologicalExplanation:
        'Las fuerzas eléctricas del plano frontal sufren mayor cortocircuito eléctrico por líquido intersticial/anasarca en extremidades o mayor atenuación adiposa y pulmonar en los ejes frontales mientras la proximidad del corazón a V2–V5 preserva el voltaje precordial.',
      clinicalRelevance:
        'Permite diferenciar la atenuación puramente extracardíaca periférica o miocardiopatía inicial de la afectación infiltrativa o taponamiento difuso.',
      guidelineReference: 'AHA/ACCF/HRS Standardization · Chou · Dubin',
      defaultParams: makeParams({ rhythmId: 'low_voltage_limb', heartRate: 76, amplitudeMv: 1.0, pWaveMv: 0.11, tWaveMv: 0.18, qrsDurationMs: 84, axisDegrees: 48 }),
      exercise: {
        question: 'Si un ECG correctamente calibrado (10 mm/mV) muestra complejos QRS < 5 mm en I, II, III, aVR, aVL y aVF, pero ondas R y S de 14–16 mm en V2–V5, ¿cómo se clasifica?',
        options: [
          'Bajo voltaje aislado en derivaciones de miembros (plano frontal)',
          'Bajo voltaje QRS generalizado',
          'Hipertrofia ventricular izquierda severa por criterio de Cornell',
          'Error de calibración a 5 mm/mV',
        ],
        correctIndex: 0,
        explanation: 'Cuando el voltaje es < 5 mm en todas las derivaciones de miembros pero las precordiales superan los 10 mm, se trata específicamente de bajo voltaje aislado del plano frontal.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Trastornos de Voltaje y Miocardiopatías',
      citations: [
        { sourceId: 'aha_acCF_hrs_std', chapter: 'Hipertrofias y crecimiento de cavidades' },
        { sourceId: 'chou', chapter: 'Bajo voltaje y variantes de amplitud QRS' },
      ],
      classification: 'Atenuación selectiva de potenciales en el plano frontal',
      definition: 'Amplitud pico-a-pico del QRS < 5 mm (0.5 mV) en todas las derivaciones de miembros (I, II, III, aVR, aVL, aVF) manteniendo amplitud normal (≥ 10 mm) en derivaciones precordiales.',
      electrophysiologicalMechanism: 'Cortocircuito eléctrico periférico por edema/anasarca o atenuación en planos frontales manteniendo buena transmisión hacia la pared torácica anterior.',
      stSegment: 'Isoeléctrico.',
      tWave: 'Aplanada proporcionalmente en plano frontal y normal en precordiales.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Disociación llamativa entre derivaciones frontales pequeñas (< 5 mm) y precordiales de amplitud conservada (≥ 10 mm).',
      bestLeads: ['I', 'II', 'aVF', 'V3', 'V5'],
      diagnosticCriteria: [
        'Pulso de calibración verificado a 10 mm/mV.',
        'Amplitud pico-a-pico QRS < 5 mm en las 6 derivaciones de miembros (I, II, III, aVR, aVL, aVF).',
        'Al menos una o más derivaciones precordiales con amplitud ≥ 10 mm.',
      ],
      commonCauses: ['Anasarca / insuficiencia cardíaca descompensada con edema periférico', 'Obesidad o derrame pleural bilateral', 'Miocardiopatía dilatada o hipotiroidismo leve-moderado'],
      clinicalManifestations: ['Edema en miembros inferiores, disnea de esfuerzo o hallazgo rutinario en paciente con sobrepeso'],
      severitySigns: ['Evolución hacia bajo voltaje generalizado progresivo o taquicardia con hipotensión (descartar derrame pericárdico)'],
      educationalManagement: 'Verificar calibración a 10 mm/mV y correlacionar con estado de volemia, ecocardiograma y función tiroidea.',
      commonPitfalls: ['Etiquetar todo bajo voltaje periférico como "artefacto o calibración errónea" sin revisar la tira de calibración ni buscar anasarca/derrame.'],
      relatedRhythmIds: ['low_voltage_qrs', 'amyloidosis_low_voltage', 'copd_emphysema', 'hypothyroidism'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'amyloidosis_low_voltage',
      name: 'Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto V1–V3)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 95 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales de baja amplitud con tendencia a disfunción auricular',
      prInterval: 'Prolongado (> 200 ms, bloqueo AV de 1.º grado frecuente)',
      qrsComplex: 'Bajo voltaje difuso + patrón pseudoinfarto (complejos QS en V1–V3) sin isquemia aguda',
      characteristics: [
        'Tríada electrocardiográfica característica: bajo voltaje QRS difuso (especialmente discordante con paredes gruesas en ecocardiograma), patrón pseudoinfarto en V1–V3 (complejos QS) y retraso de conducción AV (PR > 200 ms).',
        'Ondas T aplanadas o discretamente invertidas sin elevación convexa aguda del ST ni cambios seriados de infarto.',
        'Eje frontal frecuentemente desviado a la izquierda.',
      ],
      differentialDiagnosis: ['Infarto anterior antiguo + bajo voltaje (antecedente coronario definido y motilidad segmentaria alterada)', 'Derrame pericárdico (bajo voltaje sin complejos QS en V1–V3 ni bloqueo AV)', 'Miocardiopatía hipertrófica sarcomérica (voltajes QRS muy ALTOS en lugar de bajos)'],
      physiologicalExplanation:
        'El depósito extracelular masivo de fibrillas amiloides engrosa rígidamente las paredes ventriculares pero sustituye y aísla los cardiomiocitos eléctricos, reduciendo el voltaje superficial e infiltrando el septo y sistema His-Purkinje.',
      clinicalRelevance:
        'Permite sospechar precozmente amiloidosis cardíaca (ATTR o AL) ante la paradoja clínica de hipertrofia ventricular concéntrica en imagen con bajo voltaje y patrón pseudoinfarto en el ECG.',
      guidelineReference: 'ESC Cardio-Oncology / Cardiomyopathies · Chou · Castellano',
      defaultParams: makeParams({ rhythmId: 'amyloidosis_low_voltage', heartRate: 78, amplitudeMv: 0.42, pWaveMv: 0.08, prIntervalMs: 218, qrsDurationMs: 96, tWaveMv: 0.08, qtIntervalMs: 410, axisDegrees: -18 }),
      exercise: {
        question: '¿Qué tríada electrocardiográfica sugiere fuertemente Amiloidosis Cardíaca frente a una hipertrofia hipertensiva o miocardiopatía hipertrófica sarcomérica?',
        options: [
          'Bajo voltaje QRS difuso (discordante con paredes gruesas), patrón pseudoinfarto (QS en V1–V3) y prolongación del PR/conducción AV',
          'Ondas R de 35 mm en V5–V6 con S de 25 mm en V1',
          'QT corto < 300 ms con elevación J en silla de montar',
          'Ondas delta con PR corto < 100 ms',
        ],
        correctIndex: 0,
        explanation: 'En la amiloidosis cardíaca el infiltrado amiloide aumenta el grosor parietal sin aumentar los miocitos eléctricos: bajo voltaje + QS pseudoinfarto en V1–V3 + bloqueo AV de 1.º grado.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Trastornos de Voltaje y Miocardiopatías',
      citations: [
        { sourceId: 'chou', chapter: 'Miocardiopatías infiltrativas y amiloidosis cardíaca' },
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
      ],
      classification: 'Miocardiopatía restrictiva infiltrativa con atenuación eléctrica',
      definition: 'Patrón clásico de amiloidosis cardíaca que combina bajo voltaje QRS, complejos QS pseudoinfarto en V1–V3 y trastorno de conducción AV (PR prolongado) con ondas T aplanadas.',
      electrophysiologicalMechanism: 'Sustitución e infiltración intersticial del miocardio y del tejido de conducción por proteínas amiloides insolubles eléctricamente inertes.',
      stSegment: 'Isoeléctrico sin supradesnivel isquémico agudo.',
      tWave: 'Aplanada difusamente.',
      qtInterval: 'Normal o levemente prolongado.',
      characteristicMorphology: 'Complejos pequeños + QS en V1–V3 sin elevación ST + PR > 200 ms.',
      bestLeads: ['I', 'II', 'V1', 'V2', 'V3', 'V5'],
      diagnosticCriteria: [
        'Bajo voltaje QRS en miembros (< 5 mm) y/o precordiales o relación voltaje/masa ecocardiográfica muy baja.',
        'Patrón pseudoinfarto (ausencia de R o complejos QS en V1–V3) sin historia de infarto anterior.',
        'Prolongación del PR (> 200 ms) o trastornos de conducción intraventricular.',
      ],
      commonCauses: ['Amiloidosis por transtiretina (ATTR wild-type o hereditaria)', 'Amiloidosis de cadenas ligeras (AL)'],
      clinicalManifestations: ['Insuficiencia cardíaca con fracción de eyección preservada, disnea, edemas, síndrome del túnel carpiano o hipotensión ortostática'],
      severitySigns: ['Progresión a bloqueo AV completo, fibrilación auricular con estasis auricular o muerte súbita'],
      educationalManagement: 'Solicitar ecocardiograma con strain longitudinal ("apical sparing"), resonancia cardíaca y estudio de cadenas ligeras + gammagrafía ósea.',
      commonPitfalls: ['Diagnosticar erróneamente un "infarto anteroseptal antiguo" en un paciente sin cardiopatía isquémica o descartar hipertrofia ventricular solo porque el ECG no cumple criterios de Sokolow.'],
      relatedRhythmIds: ['low_voltage_qrs', 'low_voltage_limb', 'old_q_infarct', 'avb_1'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'copd_emphysema',
      name: 'EPOC / Enfisema Pulmonar (P Pulmonar + Rotación Horaria + Bajo Voltaje)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '75 – 105 lpm',
      regularity: 'Regular',
      pWaves: 'Ondas P picudas ("P pulmonar") en II, III y aVF (≥ 2.5 mm)',
      prInterval: '120 – 190 ms',
      qrsComplex: 'Eje vertical/derecho (+90° a +110°), bajo voltaje en DI/laterales y S persistente hasta V5–V6',
      characteristics: [
        'Eje del QRS verticalizado o desviado a la derecha (+98°) acompañado de un complejo muy pequeño en DI (signo de "DI isoeléctrico/plano").',
        'Onda P alta y picuda ("P pulmonar") en las derivaciones inferiores II, III y aVF.',
        'Rotación horaria en plano horizontal: pobre progresión de onda R en V1–V4 y onda S persistente hasta V5–V6 con voltaje atenuado por interposición de aire pulmonar.',
      ],
      differentialDiagnosis: ['Pobre progresión de R aislada (sin eje derecho, sin P pulmonar y sin S profunda en V5–V6)', 'Infarto anterior antiguo (complejos QS sin S persistente hasta V6 ni P pulmonar)', 'Hipertrofia ventricular derecha severa (R dominante muy alta en V1)'],
      physiologicalExplanation:
        'La hiperinsuflación pulmonar crónica desciende el diafragma verticalizando el corazón (eje derecho +95°), interpone aire aislante entre el corazón y la pared torácica lateral (bajo voltaje lateral/DI) y sobrecarga la aurícula derecha (P pulmonar).',
      clinicalRelevance:
        'Patrón cotidiano emblemático en neumología y urgencias; permite reconocer un corazón pulmonar enfisematoso y evitar diagnosticar erróneamente infartos anteriores antiguos por pobre progresión de R.',
      guidelineReference: 'Chou · Castellano · Vélez',
      defaultParams: makeParams({ rhythmId: 'copd_emphysema', heartRate: 92, amplitudeMv: 0.82, pWaveMv: 0.23, prIntervalMs: 152, qrsDurationMs: 84, tWaveMv: 0.18, axisDegrees: 98 }),
      exercise: {
        question: '¿Qué conjunto de signos electrocardiográficos es característico del Enfisema Pulmonar / EPOC avanzado?',
        options: [
          'Eje vertical/derecho (+95°), onda P picuda en II-III-aVF, bajo voltaje en DI y rotación horaria (pobre R y S persistente en V5–V6)',
          'Eje muy izquierdo (−60°) con ondas R de 30 mm en V5–V6 y P bimodal ancha',
          'Elevación cóncava difusa del ST con descenso del PR',
          'Onda J de Osborn con bradicardia sinusal de 35 lpm',
        ],
        correctIndex: 0,
        explanation: 'El enfisema verticaliza el corazón, atenúa la amplitud lateral por el aire pulmonar (bajo voltaje en DI y V5–V6), rota el corazón en sentido horario (S hasta V6) y genera P pulmonar.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Trastornos Pulmonares y Sobrecarga Derecha',
      citations: [
        { sourceId: 'chou', chapter: 'Enfermedad pulmonar obstructiva crónica y cor pulmonale' },
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
      ],
      classification: 'Efecto anatómico-eléctrico de hiperinsuflación pulmonar y sobrecarga derecha',
      definition: 'Conjunto típico de eje QRS vertical/derecho, ondas P pulmonares picudas en cara inferior, bajo voltaje en DI/precordiales laterales y rotación horaria con S persistente hasta V6.',
      electrophysiologicalMechanism: 'Descenso diafragmático que verticaliza y rota en sentido horario la posición cardíaca, combinado con aumento de impedancia eléctrica por el parénquima pulmonar hiperinsuflado.',
      stSegment: 'Isoeléctrico (puede presentar discreto descenso Ta por ondas P altas).',
      tWave: 'Normal o discretamente aplanada en derivaciones laterales.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'DI diminuto + P picuda inferior + transición tardía con S persistente en V5–V6.',
      bestLeads: ['I', 'II', 'aVF', 'V3', 'V5', 'V6'],
      diagnosticCriteria: [
        'Onda P picuda en II, III y aVF (> 2.0–2.5 mm).',
        'Eje QRS vertical o derecho (> +90°) con amplitud muy reducida en DI.',
        'Rotación horaria precordial: R baja en V1–V4 y persistencia de onda S hasta V5–V6.',
      ],
      commonCauses: ['Enfermedad pulmonar obstructiva crónica (EPOC) / enfisema pulmonar avanzado'],
      clinicalManifestations: ['Disnea crónica, tos, tórax en tonel, uso de musculatura accesoria o exacerbación respiratoria'],
      severitySigns: ['Aparición de taquicardia auricular multifocal (TAM) o signos francos de cor pulmonale descompensado'],
      educationalManagement: 'Interpretar en contexto respiratorio y evitar catalogar automáticamente la pobre R de V1–V4 como infarto anterior previo; vigilar posible evolución a TAM en exacerbaciones.',
      commonPitfalls: ['Diagnosticar "infarto anteroseptal antiguo" en un paciente enfisematoso únicamente por la escasa onda R en V1–V3 (si se colocan los electrodos un espacio intercostal más abajo, la R suele reaparecer).'],
      relatedRhythmIds: ['rae', 'rvh', 'poor_r_progression', 'mat'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'poor_r_progression',
      name: 'Pobre Progresión de Onda R (Transición Tardía V5–V6)',
      category: 'Otros',
      level: 'Básico',
      rateRange: '60 – 90 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'QRS estrecho con onda R ≤ 2–3 mm en V1–V3 y transición tardía hacia V5–V6 (sin Q patológica)',
      characteristics: [
        'La onda R apenas crece desde V1 hasta V3–V4 (R V3 ≤ 3 mm), manteniéndose predominio de ondas S hasta V4.',
        'La transición a complejo dominante R se recupera bruscamente en V5 y V6.',
        'Crucial en la clínica diaria: ausencia de ondas Q patológicas, ausencia de desniveles del ST y derivaciones frontales conservadas.',
      ],
      differentialDiagnosis: ['Infarto anteroseptal antiguo (presenta complejos QS francos sin r inicial en V1–V3)', 'Malposición superior de electrodos precordiales V1–V3 (causa técnica muy frecuente)', 'EPOC / rotación horaria o HVI (asocian alteraciones del eje, S hasta V6 o voltajes altos)'],
      physiologicalExplanation:
        'Puede deberse simplemente a rotación horaria fisiológica del corazón, colocación excesivamente alta de los electrodos V2–V3 o a pérdida inicial de fuerzas septales anteriores sin necrosis transmural franca.',
      clinicalRelevance:
        'Es uno de los motivos de consulta cardiológica y dudas diagnósticas más frecuentes en atención primaria y preoperatorios; requiere saber descartar el infarto anterior y el error técnico de electrodos.',
      guidelineReference: 'AHA/ACCF/HRS Standardization · Marriott · Dubin',
      defaultParams: makeParams({ rhythmId: 'poor_r_progression', heartRate: 72, qrsDurationMs: 84, stDeviationMv: 0, tWaveMv: 0.26, axisDegrees: 35 }),
      exercise: {
        question: 'En un ECG cotidiano con onda R muy pequeña en V1–V3 (R V3 < 3 mm) y transición normal en V5–V6, ¿qué hallazgo orienta hacia Pobre Progresión de R no isquémica / variante frente a IAM anteroseptal antiguo?',
        options: [
          'Presencia de una pequeña r inicial conservada (sin complejo QS franco), ST isoeléctrico y ausencia de T invertida simétrica patológica',
          'Elevación convexa de 4 mm en V1–V3 con complejos QS profundos',
          'Ondas Q anchas de 50 ms en II, III y aVF',
          'Onda R gigante en V1 (> 15 mm) con S profunda en V6',
        ],
        correctIndex: 0,
        explanation: 'Cuando persiste una pequeña r inicial (sin QS verdadero), el ST es isoeléctrico y las ondas T son normales, suele tratarse de rotación horaria, colocación alta de electrodos o variante normal.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Variantes Cotidianas de Despolarización',
      citations: [
        { sourceId: 'marriott', chapter: 'Bases electrofisiológicas y ondas normales' },
        { sourceId: 'aha_acCF_hrs_std', chapter: 'Estandarización técnica, artefactos y colocación de electrodos' },
      ],
      classification: 'Variante cotidiana de transición precordial tardía',
      definition: 'Crecimiento lento o insuficiente de la onda R entre V1 y V4 (R V3 ≤ 3 mm) con recuperación en V5–V6 y ausencia de signos agudos de isquemia o complejos QS.',
      electrophysiologicalMechanism: 'Desplazamiento posterior/horario del vector medio de despolarización septal-ventricular o registro desde un plano intercostal superior al óptimo.',
      stSegment: 'Isoeléctrico normal.',
      tWave: 'Normal y positiva desde V2–V6.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Complejos rS con onda r diminuta desde V1 hasta V4 y transición tardía a R dominante en V5–V6.',
      bestLeads: ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
      diagnosticCriteria: [
        'Onda R ≤ 3 mm en V3 (y R V3 ≤ R V2 o escaso crecimiento V1–V4).',
        'Ausencia de complejos QS puros, segmento ST isoeléctrico y onda T normal.',
        'Recuperación normal de R dominante en V5–V6.',
      ],
      commonCauses: ['Colocación demasiado alta de electrodos precordiales V1–V3 (error técnico muy habitual)', 'Variante normal en tórax asténico o mamas voluminosas', 'Rotación horaria, EPOC, HVI o cardiopatía incipiente'],
      clinicalManifestations: ['Asintomático en la mayoría de los casos cotidianos'],
      severitySigns: ['Aparición nueva respecto a un ECG previo reciente en un paciente con dolor torácico'],
      educationalManagement: 'Verificar primero la correcta altura anatómica de los electrodos precordiales (4.º y 5.º espacio intercostal), comparar con trazados previos y solicitar ecocardiograma solo si persiste duda clínica.',
      commonPitfalls: ['Diagnosticar sistemáticamente "probable infarto anteroseptal antiguo" en pacientes sanos generando ansiedad y estudios innecesarios sin comprobar primero la posición de los electrodos.'],
      relatedRhythmIds: ['nsr', 'old_q_infarct', 'copd_emphysema'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'isolated_q3',
      name: 'Onda Q Aislada en DIII (Variante Posicional Cotidiana)',
      category: 'Otros',
      level: 'Intermedio',
      rateRange: '60 – 85 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Onda Q profunda estrictamente aislada en DIII; ausente en DII y sin Q patológica en aVF ni S1 profunda',
      characteristics: [
        'Onda Q llamativa únicamente en la derivación DIII (+120°), sin acompañarse de onda Q patológica en DII (+60°).',
        'La onda T en DIII suele ser positiva o aplanada (o se atenúa/desaparece la Q durante la inspiración profunda al descender el diafragma).',
        'Ausencia de onda S profunda en DI (descarta S1Q3T3) y precordiales completamente normales.',
      ],
      differentialDiagnosis: ['Infarto antiguo de cara inferior (Q patológica presente en al menos 2 derivaciones: II, III y aVF)', 'Patrón S1Q3T3 de tromboembolismo pulmonar (asocia S profunda en I, T invertida en III y V1–V3 + taquicardia)', 'WPW de vía posteroseptal (PR corto y onda delta)'],
      physiologicalExplanation:
        'Un corazón en posición relativamente horizontal o con el diafragma elevado proyecta el vector inicial septal-ventricular casi perpendicularmente a DIII en dirección negativa, creando una Q aislada sin que exista necrosis miocárdica.',
      clinicalRelevance:
        'Es una de las causas más frecuentes de falsas alarmas por "posible infarto inferior" en personas sanas; la regla clásica exige al menos DOS derivaciones contiguas inferiores con Q patológica antes de sospechar necrosis.',
      guidelineReference: 'Dubin · Vélez · AHA/ACCF/HRS Standardization',
      defaultParams: makeParams({ rhythmId: 'isolated_q3', heartRate: 70, qrsDurationMs: 84, stDeviationMv: 0, tWaveMv: 0.26, axisDegrees: 30 }),
      exercise: {
        question: 'En un adulto sano asintomático observas una onda Q evidente en DIII, pero DII muestra complejo qR/R sin Q patológica, aVF tiene r inicial normal y DI no tiene S profunda. ¿Cuál es la interpretación más probable?',
        options: [
          'Onda Q aislada posicional en DIII (variante fisiológica benigna; una Q en una sola derivación no hace diagnóstico de infarto)',
          'Infarto antiguo extenso de cara inferior con indicación de cateterismo',
          'Embolia pulmonar masiva con patrón S1Q3T3',
          'Bloqueo completo de rama izquierda',
        ],
        correctIndex: 0,
        explanation: 'Para diagnosticar necrosis inferior se requieren ondas Q patológicas en al menos dos derivaciones contiguas (p. ej. III y aVF o II, III y aVF); una Q aislada en DIII es una variante posicional diaria clásica.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Variantes Cotidianas de Despolarización',
      citations: [
        { sourceId: 'velez', chapter: 'Fundamentos electrofisiológicos y derivaciones' },
        { sourceId: 'dubin', chapter: 'Isquemia, infarto y miscelánea' },
      ],
      classification: 'Variante posicional fisiológica normal del plano frontal',
      definition: 'Presencia de una deflexión Q aislada en la derivación DIII sin ondas Q patológicas en DII ni aVF y con segmento ST-T normal.',
      electrophysiologicalMechanism: 'Proyección perpendicular-negativa del vector inicial septal sobre el eje de +120° (DIII) debido a posición anatómica horizontal o elevación diafragmática fisiológica (que se corrige en inspiración profunda).',
      stSegment: 'Isoeléctrico.',
      tWave: 'Normal o suavemente aplanada en DIII; positiva en I, II y precordiales V3–V6.',
      qtInterval: 'Normal.',
      characteristicMorphology: 'Onda Q llamativa únicamente en DIII, completamente ausente en DII y sin S1 profunda.',
      bestLeads: ['III', 'II', 'aVF', 'I'],
      diagnosticCriteria: [
        'Onda Q presente exclusivamente en DIII.',
        'Ausencia de ondas Q patológicas en DII y aVF.',
        'Ausencia de S1 profunda (descarta S1Q3T3) y ausencia de elevación/descenso isquémico del ST.',
      ],
      commonCauses: ['Variante posicional diafragmática benigna en adultos sanos, embarazo o biotipo pícnico'],
      clinicalManifestations: ['Totalmente asintomático'],
      severitySigns: ['Ninguno'],
      educationalManagement: 'Si se desea confirmar su origen posicional al pie de la cama, repetir DIII durante inspiración profunda sostenida (el descenso del diafragma suele disminuir o hacer desaparecer la Q aislada).',
      commonPitfalls: ['Diagnosticar "infarto inferior antiguo" por una sola derivación (DIII) sin verificar la presencia de Q contiguas en aVF y DII.'],
      relatedRhythmIds: ['old_q_inferior', 's1q3t3', 'nsr'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'lgl_syndrome',
      name: 'Síndrome de Lown-Ganong-Levine (LGL)',
      category: 'Otros',
      level: 'Avanzado',
      rateRange: '60 – 100 lpm (basal); 150 – 220 lpm en crisis de TSV',
      regularity: 'Regular',
      pWaves: 'Sinusales normales positivas en I, II, aVF y negativas en aVR',
      prInterval: 'Corto (< 120 ms, típicamente 80 – 110 ms)',
      qrsComplex: 'Estrecho (< 120 ms) y normal, SIN onda Delta',
      characteristics: [
        'Tríada clásica: intervalo PR corto (< 120 ms), complejo QRS estrecho normal SIN empastamiento inicial (sin onda Delta) y antecedentes clínicos de taquicardias paroxísticas supraventriculares.',
        'La onda P sinusal conduce rápidamente hacia el haz de His saltándose total o parcialmente el retraso fisiológico del nodo AV.',
        'Diagnóstico diferencial obligado con el síndrome de Wolff-Parkinson-White (WPW), que sí presenta onda Delta y QRS ancho.',
      ],
      differentialDiagnosis: [
        'Síndrome de Wolff-Parkinson-White (PR corto + onda Delta + QRS ≥ 110–120 ms)',
        'Conducción nodal AV acelerada fisiológica (sin historia de taquiarritmias)',
        'Ritmo auricular bajo / de la unión alto (onda P negativa en II, III, aVF)',
      ],
      physiologicalExplanation:
        'Presencia de fibras paranodales accesorias (clásicamente descritas como haz de James o fibras atriohisias / conducción intranodal acelerada) que conectan la aurícula directamente con la porción distal del nodo AV o el haz de His, eliminando la pausa nodal AV fisiológica sin preexcitar directamente el miocardio ventricular.',
      clinicalRelevance:
        'Aunque hoy se reconoce que muchos casos representan conducción nodal acelerada o doble vía nodal con TSV asociada, sigue siendo una entidad clave en exámenes y diagnóstico diferencial de PR corto para evitar confundirlo con preexcitación tipo WPW o ritmo nodal.',
      guidelineReference: 'Castellano · Vélez · ESC 2019 Supraventricular Tachycardia',
      defaultParams: makeParams({
        rhythmId: 'lgl_syndrome',
        heartRate: 76,
        prIntervalMs: 96,
        qrsDurationMs: 84,
        pWaveMv: 0.14,
        stDeviationMv: 0,
        tWaveMv: 0.28,
        qtIntervalMs: 375,
        axisDegrees: 55,
      }),
      exercise: {
        question:
          '¿Qué combinación electrocardiográfica define el patrón basal del Síndrome de Lown-Ganong-Levine (LGL) frente al síndrome de Wolff-Parkinson-White?',
        options: [
          'Intervalo PR corto (< 120 ms) con onda P sinusal normal y QRS estrecho (< 120 ms) SIN onda Delta',
          'Intervalo PR corto (< 120 ms) con onda Delta prominente y QRS ancho (≥ 120 ms)',
          'Intervalo PR prolongado (> 200 ms) con caída intermitente del QRS',
          'Onda P ancha y bifásica (+/-) en II, III y aVF con PR normal',
        ],
        correctIndex: 0,
        explanation:
          'En el síndrome de Lown-Ganong-Levine la vía accesoria (fibras de James / atriohisias) puentea el nodo AV llegando directo al His: acorta el PR (< 120 ms) pero despolariza los ventrículos por la vía normal His-Purkinje, por lo que el QRS es estrecho y no hay onda Delta.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Síndromes de Preexcitación',
      citations: [
        { sourceId: 'castellano', chapter: 'Trastornos de la conducción intraventricular' },
        { sourceId: 'velez', chapter: 'Arritmias ventriculares y preexcitación' },
        { sourceId: 'esc_svt_2019', chapter: 'TRNAV (AVNRT), TRAV (AVRT) y síndrome de WPW' },
      ],
      classification: 'Preexcitación auriculohisiana (PR corto sin preexcitación ventricular)',
      definition:
        'Síndrome clínico-electrocardiográfico caracterizado por intervalo PR < 120 ms con complejo QRS estrecho de morfología normal (ausencia de onda Delta) acompañado de episodios paroxísticos de taquicardia supraventricular.',
      electrophysiologicalMechanism:
        'Conexión anómala atriofascicular/atriohisiana (fibras de James) o conducción nodal AV intrínsecamente acelerada que sortea el retardo fisiológico nodal y penetra directamente en el sistema His-Purkinje.',
      stSegment: 'Isoeléctrico normal (sin cambios secundarios de repolarización del WPW).',
      tWave: 'Normal y concordante con el QRS.',
      qtInterval: 'Normal.',
      characteristicMorphology:
        'Onda P sinusal normal pegada casi inmediatamente al inicio de un QRS fino y limpio (segmento PR prácticamente ausente, sin onda Delta).',
      bestLeads: ['II', 'V1', 'V2', 'V5'],
      diagnosticCriteria: [
        'Intervalo PR < 120 ms (< 3 cuadros pequeños) con onda P sinusal positiva en I, II y aVF.',
        'Duración del QRS normal (< 120 ms) sin empastamiento inicial (ausencia estricta de onda Delta).',
        'Antecedente documentado o clínico de taquicardias supraventriculares paroxísticas (para hablar de síndrome LGL; sin clínica se denomina "PR corto aislado").',
      ],
      commonCauses: [
        'Fibras accesorias paranodales / atriohisias (haz de James)',
        'Conducción nodal AV acelerada con doble vía nodal predispuesta a TRNAV',
      ],
      clinicalManifestations: [
        'Asintomático en ritmo basal; palpitaciones súbitas de inicio y fin brusco, mareo o disnea durante episodios de TSV',
      ],
      severitySigns: [
        'Taquiarritmias rápidas con conducción 1:1 durante fibrilación/flutter auricular (respuesta ventricular muy elevada) o síncope',
      ],
      educationalManagement:
        'Diferenciarlo cuidadosamente del WPW y del ritmo ectópico auricular; ante episodios sintomáticos de TSV, valorar maniobras vagales, fármacos frenadores nodales o estudio electrofisiológico con ablación según mecanismo (ESC 2019).',
      commonPitfalls: [
        'Etiquetar todo PR corto como Wolff-Parkinson-White sin verificar si realmente existe onda Delta o ensanchamiento del QRS.',
        'Confundir un ritmo auricular ectópico bajo (onda P negativa en II-III-aVF con PR corto) con LGL (donde la P es sinusal positiva en II-III-aVF).',
      ],
      relatedRhythmIds: ['wpw', 'avnrt', 'avrt', 'svt'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'bayes_syndrome',
      name: 'Síndrome de Bayés (Bloqueo Interauricular Avanzado)',
      category: 'Auriculares',
      level: 'Experto',
      rateRange: '55 – 95 lpm',
      regularity: 'Regular',
      pWaves: 'Onda P prolongada (≥ 120 ms) y morfología bifásica (+/-) en II, III y aVF',
      prInterval: 'Normal o discretamente prolongado (120 – 210 ms)',
      qrsComplex: 'Normal (< 120 ms)',
      characteristics: [
        'Duración de la onda P ≥ 120 ms (≥ 3 mm) en plano frontal.',
        'Morfología bifásica positiva-negativa (+/-) característica en las derivaciones inferiores II, III y aVF.',
        'En el Síndrome de Bayés, este bloqueo interauricular avanzado (BIA-A) se asocia a un altísimo riesgo de fibrilación auricular, flutter auricular atípico e ictus cardioembólico.',
      ],
      differentialDiagnosis: [
        'Crecimiento auricular izquierdo aislado / BIA parcial (P ≥ 120 ms mellada pero totalmente positiva en II, III, aVF)',
        'Ritmo ectópico auricular izquierdo o de la unión (onda P completamente negativa desde el inicio en cara inferior)',
        'Fibrilación auricular paroxística subyacente',
      ],
      physiologicalExplanation:
        'Bloqueo completo de la conducción a través del haz de Bachmann en el techo interauricular: la aurícula derecha se activa de arriba abajo (fase positiva inicial de la P en cara inferior), pero el estímulo debe rodear por el seno coronario inferior para despolarizar la aurícula izquierda de abajo arriba en sentido caudo-craneal (fase negativa terminal en II, III y aVF).',
      clinicalRelevance:
        'Descrito por Antoni Bayés de Luna: marcador electrocardiográfico de remodelado auricular fibroso severo ("atriopatía") que predice fuertemente el desarrollo de FA, flutter atípico y accidente cerebrovascular.',
      guidelineReference: 'Castellano · ESC 2024 Atrial Fibrillation · Consenso BIA (Bayés de Luna)',
      defaultParams: makeParams({
        rhythmId: 'bayes_syndrome',
        heartRate: 70,
        pWaveMv: 0.16,
        prIntervalMs: 175,
        qrsDurationMs: 88,
        qtIntervalMs: 390,
        axisDegrees: 45,
      }),
      exercise: {
        question:
          '¿Qué hallazgo electrocardiográfico en derivaciones inferiores (II, III, aVF) define al bloqueo interauricular avanzado del Síndrome de Bayés?',
        options: [
          'Onda P ≥ 120 ms con morfología bifásica (+/-) en II, III y aVF por activación retrógrada caudo-craneal de la aurícula izquierda',
          'Onda P picuda ≥ 2.5 mm y estrecha (< 100 ms) en II, III y aVF',
          'PR < 120 ms con QRS estrecho sin onda Delta',
          'Ausencia completa de ondas P con ondas f irregulares',
        ],
        correctIndex: 0,
        explanation:
          'Al bloquearse el haz de Bachmann, la aurícula izquierda se activa retrógradamente desde la región inferior del seno coronario, creando la porción negativa final tras la deflexión positiva derecha (P +/- ≥ 120 ms en II, III y aVF).',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Síndromes Auriculares y de Conducción',
      citations: [
        { sourceId: 'castellano', chapter: 'Electrocardiograma normal y crecimiento de cavidades' },
        { sourceId: 'esc_afib_2024', chapter: 'Diagnóstico diferencial con flutter auricular y taquicardias auriculares' },
      ],
      classification: 'Bloqueo interauricular avanzado asociado a arritmias supraventriculares',
      definition:
        'Asociación clínica entre bloqueo interauricular avanzado (onda P ≥ 120 ms con morfología bifásica +/- en derivaciones II, III y aVF) y aparición de taquiarritmias auriculares (especialmente fibrilación auricular y flutter auricular atípico).',
      electrophysiologicalMechanism:
        'Bloqueo completo del haz de Bachmann por fibrosis o isquemia auricular con activación retrógrada caudo-craneal lenta de la aurícula izquierda y dispersión de los períodos refractarios auriculares.',
      stSegment: 'Isoeléctrico.',
      tWave: 'Normal.',
      qtInterval: 'Normal.',
      characteristicMorphology:
        'Onda P ancha (≥ 120 ms) que sube positiva y desciende por debajo de la línea isoeléctrica (+/-) en II, III y aVF, manteniéndose positiva en DI.',
      bestLeads: ['II', 'III', 'aVF', 'I', 'V1'],
      diagnosticCriteria: [
        'Duración de la onda P ≥ 120 ms medida en derivaciones frontales.',
        'Morfología bifásica (+/-) en al menos las derivaciones inferiores (II, III y aVF).',
        'Contexto clínico de palpitaciones, FA paroxística o flutter auricular documentado (en el síndrome completo).',
      ],
      commonCauses: [
        'Edad avanzada, hipertensión arterial crónica, cardiopatía isquémica o valvular mitral',
        'Fibrosis y remodelado auricular izquierdo (atriopatía)',
      ],
      clinicalManifestations: [
        'Frecuentemente asintomático en fase basal; episodios intermitentes de palpitaciones, disnea o eventos embólicos en FA silente',
      ],
      severitySigns: [
        'Alto riesgo de evolución a fibrilación auricular persistente, flutter auricular atípico o ictus isquémico',
      ],
      educationalManagement:
        'Realizar cribado activo de fibrilación auricular oculta (Holter ECG prolongado o monitorización ambulatoria) y optimizar el control de factores de riesgo estructurales auriculares.',
      commonPitfalls: [
        'Medir únicamente la onda P en DI o V1 y pasar por alto el componente negativo terminal (+/-) en II, III y aVF.',
        'Confundirlo con crecimiento auricular izquierdo simple ("P mitrale"), donde la onda P permanece toda por encima de la línea base en II y aVF.',
      ],
      relatedRhythmIds: ['lae', 'afib', 'aflutter_atypical'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'haissaguerre_syndrome',
      name: 'Síndrome de Haïssaguerre (Repolarización Precoz Maligna)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '55 – 85 lpm',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Muesca u onda J prominente (≥ 2 mm) al final del QRS en cara inferior y/o lateral',
      characteristics: [
        'Elevación o muesca prominente del punto J (≥ 2 mm) localizada en derivaciones inferiores (II, III, aVF) y/o laterales (V4–V6).',
        'Signo de alto riesgo frente a la variante benigna del atleta: el segmento ST tras la onda J es HORIZONTAL o DESCENDENTE (no cóncavo ascendente rápido).',
        'Se asocia a tormenta eléctrica, taquicardia ventricular polimórfica y fibrilación ventricular idiopática, habitualmente desencadenada tras pausas o bradicardia.',
      ],
      differentialDiagnosis: [
        'Repolarización precoz benigna del deportista (muesca en V4–V6 con ST cóncavo ascendente rápido y ondas T altas)',
        'Síndrome de Brugada Tipo 1 (elevación coved confinada a V1–V2)',
        'Hipotermia / onda J de Osborn (bradicardia severa + QTc largo + contexto térmico)',
      ],
      physiologicalExplanation:
        'Acentuación marcada del gradiente transmural de corriente transitoria de potasio (Ito) o canales de calcio/sodio en regiones inferolaterales del miocardio ventricular, generando dispersión de repolarización y reentrada en fase 2 que dispara extrasístoles muy precoces sobre FV.',
      clinicalRelevance:
        'Descrito por Michel Haïssaguerre (NEJM 2008): exige distinguir entre la repolarización precoz benigna (prevalente en jóvenes sanos) y el patrón maligno inferolateral con ST horizontal/descendente en pacientes con síncope o parada cardíaca recuperada.',
      guidelineReference: 'ESC 2022 Ventricular Arrhythmias · Haïssaguerre NEJM · AHA',
      defaultParams: makeParams({
        rhythmId: 'haissaguerre_syndrome',
        heartRate: 64,
        prIntervalMs: 158,
        qrsDurationMs: 92,
        stDeviationMv: 0.02,
        tWaveMv: 0.22,
        qtIntervalMs: 390,
        axisDegrees: 50,
      }),
      exercise: {
        question:
          '¿Qué combinación morfológica distingue al Síndrome de Haïssaguerre (repolarización precoz maligna) frente a la repolarización precoz benigna del atleta?',
        options: [
          'Onda J / muesca prominente (≥ 2 mm) en derivaciones inferiores y/o laterales seguida de un segmento ST horizontal o descendente',
          'Muesca leve en V4–V6 seguida de segmento ST cóncavo rápidamente ascendente con ondas T muy altas',
          'Elevación convexa del ST únicamente en V1–V2 con onda T negativa',
          'Intervalo PR < 120 ms sin onda Delta',
        ],
        correctIndex: 0,
        explanation:
          'La presencia de onda J marcada (≥ 2 mm) en cara inferior/lateral acompañada de segmento ST horizontal o descendente (en lugar de ascendente) confiere el mayor riesgo de FV idiopática en el síndrome de Haïssaguerre.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Canalopatías y Síndromes de Onda J',
      citations: [
        { sourceId: 'esc_va_2022', chapter: 'Canalopatías: Síndrome de Brugada, QT Largo, QT Corto' },
        { sourceId: 'castellano', chapter: 'Canalopatías, pericarditis, electrolitos y marcapasos' },
      ],
      classification: 'Síndrome de onda J / canalopatía arritmogénica inferolateral',
      definition:
        'Presencia de onda J o elevación del punto J ≥ 1–2 mm en ≥ 2 derivaciones contiguas inferiores y/o laterales (con ST habitualmente horizontal o descendente) en un superviviente de FV idiopática o TV polimórfica inexplicada.',
      electrophysiologicalMechanism:
        'Dispersión eléctrica transmural en fase 1–2 del potencial de acción ventricular inferolateral dependiente de la frecuencia (aumenta con bradicardia o pausas), favoreciendo microreentradas de fase 2.',
      stSegment: 'Horizontal o discretamente descendente desde la cima de la onda J hacia la onda T.',
      tWave: 'Normal o ligeramente aplanada/terminalmente invertida tras el ST horizontal.',
      qtInterval: 'Normal o límite bajo.',
      characteristicMorphology:
        'Muesca J pronunciada al final de R en II, aVF y V4–V6 con meseta ST horizontal/descendente.',
      bestLeads: ['II', 'III', 'aVF', 'V4', 'V5', 'V6'],
      diagnosticCriteria: [
        'Elevación o muesca del punto J ≥ 1–2 mm en ≥ 2 derivaciones contiguas inferiores (II, III, aVF) o laterales (I, aVL, V4–V6).',
        'Morfología de alto riesgo: amplitud de onda J ≥ 2 mm y segmento ST horizontal o descendente.',
        'El diagnóstico de SÍNDROME (y no solo patrón) requiere paro cardíaco recuperado o FV/TV polimórfica idiopática documentada (ESC 2022).',
      ],
      commonCauses: [
        'Predisposición genética en canales iónicos (KCNJ8, CACNA1C, SCN5A)',
        'Agravado dinámicamente por tono vagal intenso, sueño o bradicardia tras pausas',
      ],
      clinicalManifestations: [
        'Síncope arrítmico nocturno o en reposo, palpitaciones, muerte súbita abortada por FV idiopática',
      ],
      severitySigns: [
        'Tormenta eléctrica de FV (en cuyo caso se emplea isoproterenol agudo y quinidina crónica, nunca betabloqueantes que empeoren la bradicardia)',
      ],
      educationalManagement:
        'No implantar DAI en patrones asintomáticos incidentales; en el síndrome confirmado con FV recuperada está indicado DAI y quinidina (isoproterenol en tormenta eléctrica aguda para suprimir la onda J aumentando la frecuencia).',
      commonPitfalls: [
        'Alarma innecesaria en jóvenes deportistas asintomáticos con patrón benigno de ST ascendente, o por el contrario infravalorar una onda J ≥ 2 mm inferolateral con ST horizontal en paciente con síncope inexplicado.',
      ],
      relatedRhythmIds: ['early_repolarization', 'brugada_type1', 'hypothermia', 'vfib'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'kounis_syndrome',
      name: 'Síndrome de Kounis (Infarto / Vasoespasmo Alérgico)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '100 – 135 lpm (taquicardia sinusal anafiláctica frecuente)',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal (< 120 ms)',
      characteristics: [
        'Aparición simultánea de síntomas de reacción alérgica/anafiláctica aguda (urticaria, broncoespasmo, hipotensión) y cambios ECG agudos de síndrome coronario.',
        'Supradesnivel agudo del segmento ST (frecuentemente en derivaciones inferiores II, III, aVF o anteriores) con depresión recíproca en I/aVL.',
        'Causado por degranulación mastocitaria coronaria (histamina, triptasa, leucotrienos) que induce vasoespasmo severo o rotura de placa.',
      ],
      differentialDiagnosis: [
        'IAMCEST aterotrombótico clásico sin desencadenante alérgico',
        'Angina vasospástica de Prinzmetal (en reposo nocturno sin anafilaxia)',
        'Miocarditis aguda por hipersensibilidad (evolución subaguda sin respuesta vasospástica inmediata)',
      ],
      physiologicalExplanation:
        'Los mediadores inflamatorios liberados por mastocitos y basófilos coronarios durante una reacción de hipersensibilidad (fármacos, picaduras, contrastes) provocan constricción potente del músculo liso arterial coronario (Tipo I: arterias sanas), rotura de placa vulnerable (Tipo II) o trombosis intrastent (Tipo III).',
      clinicalRelevance:
        'Exige manejo dual delicado en urgencias: tratar la anafilaxia y el espasmo coronario simultáneamente, recordando que la adrenalina puede agravar el vasoespasmo coronario y los betabloqueadores están contraindicados en anafilaxia aguda.',
      guidelineReference: 'ESC 2023 ACS Guidelines · Kounis Syndrome Consensus',
      defaultParams: makeParams({
        rhythmId: 'kounis_syndrome',
        heartRate: 112,
        prIntervalMs: 150,
        qrsDurationMs: 88,
        stDeviationMv: 0.26,
        tWaveMv: 0.44,
        qtIntervalMs: 345,
        axisDegrees: 58,
      }),
      exercise: {
        question:
          'Un paciente desarrolla urticaria generalizada, disnea e hipotensión tras un contraste yodado, junto con elevación aguda del ST en II, III y aVF en el ECG. ¿Qué síndrome sospechas?',
        options: [
          'Síndrome de Kounis (angina / infarto coronario agudo precipitado por anafilaxia)',
          'Síndrome de Lown-Ganong-Levine',
          'Síndrome de Bayés',
          'Repolarización precoz benigna',
        ],
        correctIndex: 0,
        explanation:
          'El Síndrome de Kounis es la coincidencia de anafilaxia/hipersensibilidad y síndrome coronario agudo (vasoespasmo o rotura de placa por histamina y triptasa mastocitaria).',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Síndromes Coronarios Inmunoalérgicos',
      citations: [
        { sourceId: 'esc_acs_2023', chapter: 'Diagnóstico inicial e interpretación ECG en dolor torácico agudo' },
        { sourceId: 'castellano', chapter: 'Cardiopatía isquémica y síndromes coronarios' },
      ],
      classification: 'Síndrome coronario agudo inducido por hipersensibilidad / anafilaxia',
      definition:
        'Aparición aguda de angina vasospástica o infarto de miocardio concomitante a una reacción alérgica o anafiláctica tras activación de mastocitos y liberación de mediadores vasoactivos.',
      electrophysiologicalMechanism:
        'La histamina, triptasa y tromboxanos inducen vasoconstricción coronaria intensa (receptores H1) o activan plaquetas, produciendo corriente de lesión subepicárdica transmural aguda en el ECG.',
      stSegment: 'Supradesnivel convexo agudo (predominio frecuente en cara inferior II, III, aVF) con depresión recíproca en DI y aVL.',
      tWave: 'Prominente / hiperaguda fusionada con la elevación del ST.',
      qtInterval: 'Normal.',
      characteristicMorphology:
        'Taquicardia sinusal acompañada de elevación aguda del segmento ST en II, III, aVF e infradesnivel recíproco en I y aVL.',
      bestLeads: ['II', 'III', 'aVF', 'aVL', 'I'],
      diagnosticCriteria: [
        'Signos clínicos y bioquímicos de reacción alérgica aguda (urticaria, angioedema, broncoespasmo, elevación de triptasa/histamina).',
        'Cambios isquémicos agudos en el ECG (elevación o descenso transitorio/persistente del ST) con o sin elevación de troponinas.',
        'Subtipos: Tipo I (arterias coronarias sanas con espasmo), Tipo II (placa ateromatosa previa), Tipo III (trombosis de stent).',
      ],
      commonCauses: [
        'Antibióticos (betalactámicos), AINEs, contrastes radiológicos, anestésicos',
        'Picaduras de himenópteros (abeja/avispa) o alimentos altamente alergénicos',
      ],
      clinicalManifestations: [
        'Dolor torácico opresivo simultáneo a prurito, eritema, edema laríngeo, sibilancias o shock distributivo-cardiogénico',
      ],
      severitySigns: [
        'Shock anafiláctico refractario combinado con shock cardiogénico o arritmias ventriculares isquémicas',
      ],
      educationalManagement:
        'Suspender inmediatamente el alérgeno desencadenante; administrar antihistamínicos H1/H2, corticoides y vasodilatadores coronarios (nitratos/calcioantagonistas si TA lo permite); usar adrenalina con extrema precaución si hay anafilaxia vital y activar protocolo coronario en Tipos II–III (evitar betabloqueadores y morfina, que libera más histamina).',
      commonPitfalls: [
        'Administrar betabloqueadores por el SCA durante la anafilaxia (empeoran el broncoespasmo, bloquean la respuesta a adrenalina y potencian el espasmo coronario alfa-mediado).',
        'Administrar dosis excesivas de adrenalina intravenosa ante un dolor torácico alérgico leve sin shock ni compromiso de vía aérea, agravando el vasoespasmo.',
      ],
      relatedRhythmIds: ['prinzmetal_vasospasm', 'stemi_inferior', 'hyperacute_t'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'andersen_tawil',
      name: 'Síndrome de Andersen-Tawil (LQT7)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '60 – 95 lpm (frecuentes extrasístoles / bigeminismo)',
      regularity: 'Irregular (por ectopia ventricular frecuente)',
      pWaves: 'Sinusales normales en los latidos basales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Estrecho en latidos sinusales; extrasístoles ventriculares frecuentes (incluso bidireccionales)',
      characteristics: [
        'Prolongación discreta del QTc junto con prolongación muy marcada del intervalo QU a expensas de una ONDA U GIGANTE (≥ 1.5–2 mm) en precordiales V2–V4.',
        'Alta carga de ectopia ventricular polimórfica, bigeminismo o taquicardia ventricular bidireccional.',
        'Tríada sindrómica clínica: arritmias ventriculares características + parálisis periódica (hipo/normo/hiperkalémica) + rasgos dismórficos (micrognatia, implantación baja auricular, clinodactilia).',
      ],
      differentialDiagnosis: [
        'Hipopotasemia severa (onda U prominente con ST descendido y T aplanada/invertida, sin historia hereditaria)',
        'Síndrome de QT Largo tipos 1–3 (QTc muy prolongado sin onda U gigante característica)',
        'Taquicardia ventricular polimórfica catecolaminérgica (TV bidireccional en esfuerzo sin onda U gigante basal)',
      ],
      physiologicalExplanation:
        'Mutación de pérdida de función en el canal de potasio rectificador entrante Kir2.1 (gen KCNJ2) que reduce la corriente IK1 al final de la fase 3, desestabilizando el potencial de reposo y generando posdespolarizaciones tardías expresadas como ondas U gigantes y ectopia ventricular.',
      clinicalRelevance:
        'A diferencia de otros LQT clásicos, el QTc real suele ser solo límite o levemente largo mientras el intervalo Q-U es enorme; la flecainida y los betabloqueantes ayudan a controlar la ectopia ventricular frecuente.',
      guidelineReference: 'ESC 2022 Ventricular Arrhythmias · Chou · Castellano',
      defaultParams: makeParams({
        rhythmId: 'andersen_tawil',
        heartRate: 68,
        prIntervalMs: 162,
        qrsDurationMs: 90,
        stDeviationMv: 0,
        tWaveMv: 0.24,
        qtIntervalMs: 465,
        axisDegrees: 55,
      }),
      exercise: {
        question:
          '¿Qué combinación electrocardiográfica y sistémica es clásica del Síndrome de Andersen-Tawil (LQT7)?',
        options: [
          'Onda U prominente/gigante (QU largo) con extrasístoles ventriculares frecuentes/TV bidireccional, parálisis periódica y rasgos dismórficos',
          'PR < 120 ms con QRS estrecho sin onda Delta',
          'Onda P bifásica (+/-) en II, III y aVF',
          'Elevación coved del ST en V1–V2 con T negativa',
        ],
        correctIndex: 0,
        explanation:
          'Las mutaciones en KCNJ2 (IK1) producen ondas U prominentes, prolongación QU y ectopia ventricular frecuente/TV bidireccional junto a parálisis periódica y dismorfias.',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Canalopatías Hereditarias',
      citations: [
        { sourceId: 'esc_va_2022', chapter: 'Canalopatías: Síndrome de Brugada, QT Largo, QT Corto' },
        { sourceId: 'chou', chapter: 'Síndromes hereditarios de repolarización y onda U' },
      ],
      classification: 'Canalopatía multisistémica (LQT7 por mutación KCNJ2)',
      definition:
        'Trastorno genético autosómico dominante caracterizado por la tríada de parálisis periódica, dismorfias craneofaciales/esqueléticas y anomalías de repolarización con ondas U prominentes, Q-U prolongado y arritmias ventriculares frecuentes.',
      electrophysiologicalMechanism:
        'Reducción de la corriente IK1 (canal Kir2.1) en miocitos cardíacos y músculo esquelético que prolonga la fase terminal de repolarización y desencadena actividad gatillada por posdespolarizaciones.',
      stSegment: 'Isoeléctrico.',
      tWave: 'Normal o ligeramente ensanchada, fusionada frecuentemente con una gran onda U posterior.',
      qtInterval: 'QTc normal-límite o discretamente largo (450–490 ms) con intervalo Q-U marcadamente prolongado.',
      characteristicMorphology:
        'Onda U gigante en V2–V4 tras la onda T acompañada de extrasístoles ventriculares frecuentes de distinta morfología.',
      bestLeads: ['V2', 'V3', 'V4', 'II'],
      diagnosticCriteria: [
        'Onda U prominente/gigante (amplitud ≥ 1.5 mm o relación U/T elevada) en precordiales anteriores (V2–V4).',
        'Extrasístoles ventriculares frecuentes, dupletas o taquicardia ventricular bidireccional.',
        'Asociación con episodios de debilidad muscular/parálisis periódica y rasgos dismórficos característicos.',
      ],
      commonCauses: [
        'Mutación patogénica en el gen KCNJ2 (aproximadamente 60 % de los casos)',
      ],
      clinicalManifestations: [
        'Palpitaciones crónicas, debilidad muscular episódica tras ejercicio o reposo prolongado, síncope ocasional',
      ],
      severitySigns: [
        'Taquicardia ventricular polimórfica/bidireccional sostenida o síncope arrítmico',
      ],
      educationalManagement:
        'Evitar fármacos prolongadores del QT y corregir potasio con cautela según forma de parálisis; valoración especializada por arritmología (betabloqueantes y/o flecainida reducen eficazmente las EV y TV bidireccional).',
      commonPitfalls: [
        'Incluir erróneamente la onda U gigante dentro de la medición del intervalo QT (sobrestimando un QTc extremo de > 600 ms).',
        'Asumir que toda onda U gigante equivale a hipopotasemia adquirida cuando el K+ sérico es normal.',
      ],
      relatedRhythmIds: ['long_qt', 'hypokalemia', 'bidirectional_vt'],
    }
  ),

  buildRhythmWithSheet(
    {
      id: 'cerebral_t_waves',
      name: 'Síndrome Neurocardíaco (Ondas T Cerebrales)',
      category: 'Otros',
      level: 'Experto',
      rateRange: '42 – 65 lpm (bradicardia sinusal refleja frecuente)',
      regularity: 'Regular',
      pWaves: 'Sinusales normales',
      prInterval: '120 – 200 ms',
      qrsComplex: 'Normal (< 120 ms)',
      characteristics: [
        'Ondas T negativas GIGANTES, muy anchas, bizarras y asimétricas en precordiales (V2–V6) y derivaciones de miembros.',
        'Prolongación extrema del intervalo QT / QTc (> 520–600 ms) acompañada frecuentemente de ondas U prominentes y bradicardia sinusal (reflejo de Cushing).',
        'Clásico de hemorragia subaracnoidea (HSA), hemorragia intracerebral masiva o ictus agudo; puede simular falsamente un infarto agudo o Wellens.',
      ],
      differentialDiagnosis: [
        'Síndrome de Wellens (dolor anginoso reciente, ondas T simétricas en V2–V3 sin QT extremo ni bradicardia neurológica)',
        'Miocardiopatía de Takotsubo (suelen coexistir descargas catecolamínicas; T más simétricas y habitualmente taquicardia)',
        'Isquemia miocárdica severa / SCASEST',
      ],
      physiologicalExplanation:
        'Una lesión aguda del sistema nervioso central (especialmente ínsula, hipotálamo o tronco cerebral) desencadena una descarga simpática masiva y disbalance autonómico directo sobre las terminales miocárdicas, provocando dispersión heterogénea de la repolarización ventricular y necrosis en banda de contracción.',
      clinicalRelevance:
        'Su identificación evita anticoagular o trombolizar erróneamente a un paciente con hemorragia intracraneal aguda confundiéndolo con un síndrome coronario agudo, lo cual sería catastrófico.',
      guidelineReference: 'Chou · Marriott · ESC 2023 ACS Guidelines (diagnóstico diferencial)',
      defaultParams: makeParams({
        rhythmId: 'cerebral_t_waves',
        heartRate: 52,
        prIntervalMs: 170,
        qrsDurationMs: 88,
        stDeviationMv: -0.02,
        tWaveMv: -0.58,
        qtIntervalMs: 545,
        axisDegrees: 45,
      }),
      exercise: {
        question:
          'Un paciente con cefalea súbita en estallido y deterioro neurológico presenta bradicardia de 52 lpm, ondas T negativas gigantes muy anchas en V2–V6 y QTc de 560 ms. ¿Cuál es la causa más probable?',
        options: [
          'Síndrome neurocardíaco / ondas T cerebrales secundarias a hemorragia subaracnoidea o lesión aguda del SNC',
          'Síndrome de QT Corto congénito',
          'Bloqueo completo de rama derecha aislado',
          'Síndrome de Lown-Ganong-Levine',
        ],
        correctIndex: 0,
        explanation:
          'Las hemorragias subaracnoideas y lesiones agudas del SNC inducen tormenta catecolamínica autonómica que genera bradicardia sinusal refleja, ondas T negativas gigantes bizarras y prolongación extrema del QTc ("ondas T cerebrales").',
      },
    },
    {
      megaCategory: 'sindromes_especiales',
      subcategory: 'Síndromes Neurocardíacos',
      citations: [
        { sourceId: 'chou', chapter: 'Enfermedades del sistema nervioso central y ECG' },
        { sourceId: 'marriott', chapter: 'Isquemia miocárdica, lesión y evolución del infarto' },
        { sourceId: 'esc_acs_2023', chapter: 'Diagnóstico diferencial e interpretación ECG en dolor torácico agudo' },
      ],
      classification: 'Alteración neurogénica aguda de la repolarización ventricular',
      definition:
        'Inversión profunda, muy ancha y frecuentemente asimétrica de las ondas T asociada a marcada prolongación del intervalo QTc y bradicardia sinusal en el curso de un evento neurológico intracraneal agudo.',
      electrophysiologicalMechanism:
        'Tormenta autonómica simpático-parasimpática desde centros corticales/hipotalámicos con liberación local intramiocárdica de noradrenalina y heterogeneidad extrema en la duración del potencial de acción.',
      stSegment: 'Isoeléctrico o discretamente descendido antes de caer en una T negativa ancha.',
      tWave: 'Negativa gigante (5–15 mm), muy ancha y de base amplia en V2–V6, I, II y aVL.',
      qtInterval: 'Marcadamente prolongado (QTc habitualmente > 520–600 ms).',
      characteristicMorphology:
        'Bradicardia sinusal con ondas T invertidas gigantes y muy anchas ("ondas T de HSA") fusionadas con ondas U y QT muy prolongado.',
      bestLeads: ['V2', 'V3', 'V4', 'V5', 'V6', 'II'],
      diagnosticCriteria: [
        'Ondas T negativas profundas y notablemente anchas en múltiples derivaciones precordiales y de miembros.',
        'Prolongación severa del intervalo QTc (con frecuencia > 520 ms) y posible aparición de ondas U.',
        'Contexto clínico de lesión neurológica aguda (HSA, ictus hemorrágico/isquémico, hipertensión intracraneal, TCE).',
      ],
      commonCauses: [
        'Hemorragia subaracnoidea (HSA) aneurismática',
        'Hemorragia intracerebral, ictus isquémico insular, traumatismo craneoencefálico grave o hipertensión intracraneal',
      ],
      clinicalManifestations: [
        'Cefalea súbita intensa, déficit focal neurológico, alteración del nivel de conciencia, hipertensión con bradicardia (Cushing)',
      ],
      severitySigns: [
        'Riesgo de Torsades de Pointes por QTc > 550 ms o miocardiopatía neurogénica aturdida (Takotsubo neurogénico)',
      ],
      educationalManagement:
        'Priorizar neuroimagen urgente (TC craneal) antes de cualquier terapia antitrombótica o anticoagulante; monitorización continua de ritmo y electrolitos (K+, Mg2+) para prevenir Torsades de Pointes.',
      commonPitfalls: [
        'Administrar antiagregación doble o anticoagulación pensando en un SCASEST/Wellens en un paciente con hemorragia cerebral no diagnosticada.',
      ],
      relatedRhythmIds: ['takotsubo', 'wellens_type_b', 'long_qt'],
    }
  ),
];
