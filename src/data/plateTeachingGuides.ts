export type LectureStepTone = 'emerald' | 'amber' | 'rose' | 'sky';

export interface LectureEcgStep {
  id: string;
  /** Short clinical heading for this teaching step */
  title: string;
  /** Rich multi-sentence masterclass paragraph correlating anatomy & plate visuals to ECG */
  detail: string;
  /** Exact ECG waveform / lead correlate */
  ecgLink: string;
  tone: LectureStepTone;
}

export interface PlateMasterclass {
  /** Concise professor-style opening thesis for cards and previews */
  openingConcept: string;
  /** Multi-paragraph clinical framing and plate orientation */
  introParagraphs: string[];
  /** Multi-paragraph pathophysiological and electrophysiological core */
  mechanismParagraphs: string[];
  /** Sequential step-by-step anatomical & ECG correlation */
  steps: LectureEcgStep[];
  /** Detailed ECG inspection sequence, quantitative thresholds, and evolutionary stages */
  ecgAnalysisParagraphs: string[];
  /** Bedside differential diagnosis and common false-positive/false-negative traps */
  differentialParagraphs: string[];
  /** Key leads to examine first */
  keyLeads: string;
  /** Multi-paragraph practical clinical conduct: stabilization, therapies, and contraindications */
  clinicalConductParagraphs: string[];
  /** High-yield bedside pearl */
  clinicalPearl: string;
  /** Self-check masterclass question & detailed teaching answer */
  checkQuestion: string;
  checkAnswer: string;
}

/**
 * Full masterclass-style clinical lectures for all 24 medical plates.
 * Strictly free of binary/image imports so Node unit tests remain lightweight.
 */
export const PLATE_MASTERCLASSES: Record<string, PlateMasterclass> = {
  path_pericarditis_effusion: {
    openingConcept:
      'La pericarditis aguda es la gran simuladora del infarto con elevación del ST. Comprender que la inflamación envuelve todo el epicardio —sin respetar una sola arteria coronaria— es la clave para distinguirla en segundos.',
    introParagraphs: [
      'Cuando te enfrentas a un paciente joven o de mediana edad con dolor torácico pleurítico que empeora al acostarse y mejora al inclinarse hacia adelante, el electrocardiograma de 12 derivaciones suele convertirse en la primera encrucijada diagnóstica de urgencias. Como ilustra esta lámina anatómica, la inflamación aguda del saco pericárdico afecta prácticamente toda la superficie externa del corazón de manera envolvente y no segmentaria.',
      'Esa diferencia geométrica explica casi todo lo que verás en el trazado. Mientras un infarto agudo por oclusión coronaria lesiona un territorio vascular preciso y produce cambios recíprocos en la pared opuesta, la pericarditis genera una corriente de lesión superficial global. Además, si el proceso evoluciona hacia un derrame pericárdico a tensión, la física mecánica del líquido interpuesto transforma el trazado eléctrico y anuncia el riesgo de taponamiento cardíaco.',
    ],
    mechanismParagraphs: [
      'Desde el punto de vista electrofisiológico, el pericardio parietal carece de actividad eléctrica propia, pero su inflamación irrita directamente las capas más externas del miocardio ventricular y auricular (miopericarditis superficial o lesión subepicárdica difusa). Durante la fase de reposo diastólico y en el inicio de la repolarización, las células epicárdicas lesionadas presentan un potencial de membrana alterado que genera un vector eléctrico neto dirigido hacia el ápex y la cara lateral izquierda del tórax.',
      'De forma paralela, la acumulación progresiva de exudado o sangre dentro de la cavidad pericárdica inextensible eleva de manera exponencial la presión intrapericárdica. Como la aurícula derecha y el ventrículo derecho trabajan con presiones basales bajas, son las primeras cavidades en colapsarse durante la diástole, reduciendo el llenado cardíaco y el volumen sistólico. Al quedar suspendido dentro de un saco lleno de líquido, el corazón pierde anclaje estable y comienza a balancearse de un latido a otro en un movimiento pendular característico.',
    ],
    keyLeads: 'DI, DII, aVF y V2–V6 para buscar elevación cóncava difusa; aVR y V1 para verificar cambios recíprocos.',
    ecgAnalysisParagraphs: [
      'En el estadio I clásico —presente durante las primeras horas o días— observarás una elevación del segmento ST de morfología cóncava hacia arriba ("en silla de montar" o en guirnalda) distribuida en la mayoría de derivaciones, típicamente DI, DII, aVL, aVF y V2–V6. Las únicas derivaciones que suelen mostrar un descenso especular son aVR y, ocasionalmente, V1, porque miran la cavidad ventricular desde el hombro derecho, exactamente en sentido opuesto al vector apical izquierdo.',
      'Un hallazgo de altísimo valor confirmatorio que a menudo pasa desapercibido es la alteración del segmento PR. Al inflamarse también el epicardio auricular, la onda de repolarización auricular (onda Ta) se desplaza y deprime el segmento PR en las derivaciones inferiores y laterales, mientras lo eleva ligeramente en aVR. Conforme avanza la enfermedad hacia los estadios II, III y IV, el segmento ST regresa primero a la línea isoeléctrica, las ondas T se aplanan y luego se invierten de manera difusa sin llegar a desarrollar ondas Q patológicas de necrosis.',
    ],
    differentialParagraphs: [
      'El diagnóstico diferencial más crítico es el infarto agudo de miocardio con elevación del ST (IAMCEST). En el IAMCEST, la elevación del ST suele ser convexa hacia arriba o rectificada, respeta un territorio arterial concreto (por ejemplo, II, III y aVF en la coronaria derecha, o V1–V4 en la descendente anterior) y se acompaña de un descenso recíproco del ST en la cara opuesta. La aparición de ondas Q nuevas o la pérdida rápida de voltaje de onda R orientan claramente hacia isquemia transmural y no hacia pericarditis.',
      'El segundo gran diagnóstico diferencial es la repolarización precoz benigna, muy frecuente en jóvenes atletas con tono vagal elevado. Aunque ambos cuadros comparten elevación cóncava del punto J y del ST en precordiales, la repolarización precoz permanece estable en ECG seriados, suele mostrar una muesca o empastamiento al final del QRS ("fish-hook") en V4, carece de descenso difuso del PR y mantiene una relación entre la altura del ST y la altura de la onda T en V6 inferior a 0.25.',
    ],
    clinicalConductParagraphs: [
      'La prioridad inmediata ante todo paciente con sospecha de pericarditis aguda es descartar compromiso hemodinámico por taponamiento cardíaco e impedir errores terapéuticos graves. Si confundes una pericarditis con un IAMCEST y administras fibrinólisis o anticoagulación plena, puedes desencadenar un hemopericardio masivo potencialmente fatal. Un ecocardiograma transtorácico rápido a pie de cama confirma la magnitud del derrame, verifica si existe colapso diastólico de cavidades derechas y evalúa la función sistólica para descartar miopericarditis asociada.',
      'En ausencia de datos de alto riesgo (fiebre > 38 °C, curso subagudo, derrame grave > 20 mm, taponamiento, inmunosupresión o elevación marcada de troponina), el tratamiento de primera línea se basa en antiinflamatorios no esteroideos a dosis plenas combinados con colchicina durante tres meses para reducir drásticamente las recurrencias. Ante signos de taponamiento —hipotensión, ingurgitación yugular, ruidos cardíacos apagados y pulso paradójico— la pericardiocentesis urgente guiada por ecografía es la medida salvadora.',
    ],
    clinicalPearl:
      'La tríada electrocardiográfica de taquicardia sinusal sostenida, complejos QRS de bajo voltaje (< 5 mm en derivaciones de extremidades) y alternancia eléctrica de los complejos QRS anuncia un derrame pericárdico masivo con taponamiento cardíaco inminente.',
    checkQuestion:
      '¿Qué dato del segmento PR y de la derivación aVR ayuda a confirmar una pericarditis aguda frente a una repolarización precoz benigna o un infarto localizado?',
    checkAnswer:
      'El descenso difuso del segmento PR en las derivaciones inferiores y precordiales laterales (junto con un segmento TP descendente, conocido como signo de Spodick), acompañado de una elevación recíproca del PR y descenso del ST únicamente en aVR (y a veces V1), refleja lesión epicárdica auricular difusa y respalda fuertemente el diagnóstico de pericarditis aguda.',
    steps: [
      {
        id: 'peri_1',
        title: 'Inflamación epicárdica difusa y corriente de lesión global',
        detail:
          'A diferencia de la oclusión de una arteria coronaria, el proceso inflamatorio rodea casi toda la superficie externa ventricular como una envoltura continua. El vector eléctrico resultante apunta hacia abajo e izquierda, generando una elevación del segmento ST de concavidad superior ("en silla de montar") en múltiples territorios a la vez sin respetar fronteras vasculares.',
        ecgLink: '↑ST cóncavo difuso en DI, DII, aVF y V2–V6 (sin recíprocos salvo aVR/V1)',
        tone: 'rose',
      },
      {
        id: 'peri_2',
        title: 'Irritación del epicardio auricular y desvío del PR (Estadio I)',
        detail:
          'El saco pericárdico también recubre la mayor parte de la pared auricular. Su inflamación altera la repolarización de las aurículas y desplaza hacia abajo el segmento comprendido entre el final de la onda P y el inicio del complejo QRS, creando además una pendiente descendente desde el final de la T hasta la siguiente P conocida como signo de Spodick.',
        ecgLink: '↓PR en DII, aVF y V4–V6 · ↑PR especular en aVR · Signo de Spodick',
        tone: 'amber',
      },
      {
        id: 'peri_3',
        title: 'Derrame pericárdico a tensión y oscilación pendular ("swinging heart")',
        detail:
          'Cuando se acumula abundante líquido alrededor del corazón, la conductividad eléctrica hacia la pared torácica disminuye y la amplitud del QRS cae de forma marcada. Si el volumen alcanza umbral crítico, el corazón pivota rítmicamente dentro del líquido en cada contracción, acercándose y alejándose de los electrodos torácicos y produciendo complejos altos y bajos alternantes.',
        ecgLink: 'Bajo voltaje (< 5 mm extremidades / < 10 mm precordiales) · Alternancia eléctrica',
        tone: 'sky',
      },
    ],
  },

  path_pulmonary_embolism: {
    openingConcept:
      'El ECG en el tromboembolismo pulmonar (TEP) no sirve para descartar la enfermedad, pero cuando revela sobrecarga aguda del ventrículo derecho se convierte en un marcador pronóstico de alto riesgo y en una alerta clínica inmediata.',
    introParagraphs: [
      'En la práctica clínica de urgencias y terapia intensiva, el tromboembolismo pulmonar es uno de los diagnósticos más esquivos porque puede presentarse con disnea súbita aislada, síncope inexplicado o dolor torácico indistinguible de un síndrome coronario agudo. La lámina anatómica muestra exactamente la cascada hemodinámica que desencadena un coágulo impactado en la bifurcación o ramas principales de la arteria pulmonar.',
      'A diferencia del ventrículo izquierdo —musculoso y habituado a bombear contra resistencias sistémicas elevadas—, el ventrículo derecho posee una pared delgada diseñada para un circuito pulmonar de baja presión y alta capacitancia. Cuando la resistencia vascular pulmonar sube de golpe, el ventrículo derecho fracasa mecánicamente, se dilata, abomba el septo hacia el lado izquierdo y deja su firma en las derivaciones que lo observan directamente.',
    ],
    mechanismParagraphs: [
      'La oclusión mecánica del lecho arterial pulmonar, sumada a la liberación de mediadores vasoconstrictores como el tromboxano A2 y la serotonina, provoca un aumento súbito de la poscarga ventricular derecha. El ventrículo derecho se distiende de forma aguda, incrementa su tensión parietal y reduce drásticamente el volumen que logra enviar a través de los pulmones hacia la aurícula izquierda, provocando hipotensión arterial y taquicardia refleja.',
      'Simultáneamente, la presión elevada dentro de la cavidad derecha comprime las arteriolas coronarias intramurales del propio ventrículo derecho y compromete la perfusión subendocárdica justo cuando su consumo de oxígeno se dispara. Además, el abombamiento del septo interventricular hacia el ventrículo izquierdo distorsiona el llenado diastólico izquierdo y estira las fibras de la rama derecha del haz de His, originando alteraciones agudas de conducción y repolarización.',
    ],
    keyLeads: 'V1–V4 (sobrecarga e inversión T derecha), DI y DIII (patrón S1Q3T3 y eje eléctrico).',
    ecgAnalysisParagraphs: [
      'El hallazgo más frecuente en el tromboembolismo pulmonar es, con diferencia, la taquicardia sinusal (> 100 lpm), aunque un porcentaje no despreciable de pacientes puede tener incluso un ECG completamente normal. Cuando la hipertensión pulmonar aguda alcanza suficiente gravedad, aparece el clásico patrón de McGinn-White o S1Q3T3: una onda S profunda en DI (por rotación horaria del eje hacia la derecha), acompañada de onda Q y onda T negativa en DIII.',
      'Sin embargo, el signo más valioso por su alta especificidad y valor pronóstico en el TEP masivo o submasivo es la inversión simétrica y simultánea de las ondas T en las derivaciones precordiales derechas (V1–V4) junto con la cara inferior (especialmente DIII). Con frecuencia se suman bloqueo de rama derecha nuevo o incompleto, desviación del eje QRS hacia la derecha o la aparición aguda de fibrilación auricular por distensión de la aurícula derecha.',
    ],
    differentialParagraphs: [
      'La presencia de ondas T invertidas en V1–V4 hace que muchos clínicos diagnostiquen erróneamente un síndrome coronario agudo de la arteria descendente anterior (como el síndrome de Wellens) e inicien tratamiento antiagregante intenso sin buscar embolia pulmonar. La pista anatómica clave es mirar la cara inferior: si las ondas T están invertidas al mismo tiempo en V1–V3 y en DIII, el diagnóstico apunta fuertemente hacia sobrecarga derecha aguda por TEP en lugar de isquemia anterior pura.',
      'También es fundamental diferenciar la sobrecarga derecha aguda del TEP de la hipertensión pulmonar crónica o el cor pulmonale del paciente con EPOC avanzado. En la patología crónica suelen observarse ondas P pulmonares muy picudas en DII y criterios establecidos de hipertrofia ventricular derecha con R alta en V1, mientras que en el TEP agudo los cambios suelen ser dinámicos y aparecen junto con hipoxemia brusca y un ECG basal previo normal.',
    ],
    clinicalConductParagraphs: [
      'Un trazado con signos de sobrecarga derecha aguda nunca debe interpretarse de forma aislada; debe integrarse inmediatamente con la probabilidad clínica (escalas de Wells o Ginebra), la saturación de oxígeno y pruebas confirmatorias rápidas como la angio-TC pulmonar o el ecocardiograma a pie de cama si el paciente está inestable para trasladarse. La ausencia de signos clásicos en el ECG jamás descarta un TEP cuando la sospecha clínica es alta.',
      'Cuando el ECG muestra S1Q3T3, bloqueo de rama derecha nuevo o inversión de T en V1–V4, el paciente tiene mayor riesgo de disfunción ventricular derecha y mortalidad precoz. Por ello conviene solicitar troponina, péptidos natriuréticos y ecocardiograma urgente para estratificar el riesgo, iniciar anticoagulación inmediata si no hay contraindicación y valorar trombólisis sistémica o trombectomía en caso de choque o hipotensión sostenida.',
    ],
    clinicalPearl:
      'La inversión simultánea de ondas T en precordiales derechas (V1–V4) y en la cara inferior (DIII) tiene una especificidad superior al 90% para sobrecarga aguda del ventrículo derecho por TEP frente a un síndrome coronario agudo anterior aislado.',
    checkQuestion:
      '¿Cuál es realmente la alteración electrocardiográfica más frecuente en el TEP y qué valor tiene el famoso patrón S1Q3T3?',
    checkAnswer:
      'El hallazgo más frecuente es la taquicardia sinusal (> 100 lpm), presente en casi la mitad de los pacientes. El patrón S1Q3T3 es muy característico de sobrecarga derecha aguda, pero es poco sensible (aparece en menos del 20% de los casos), por lo que su ausencia nunca debe descartar el diagnóstico.',
    steps: [
      {
        id: 'tep_1',
        title: 'Obstrucción vascular pulmonar y descarga adrenérgica refleja',
        detail:
          'Al quedar bloqueado un segmento importante del árbol arterial pulmonar, el retorno sanguíneo hacia el corazón izquierdo cae de inmediato y se produce desajuste ventilación-perfusión con hipoxemia. El sistema nervioso simpático responde elevando la frecuencia sinusal para intentar preservar el gasto cardíaco y la presión arterial media.',
        ecgLink: 'Taquicardia sinusal (> 100 lpm) · Arritmias auriculares agudas (FA/flutter)',
        tone: 'rose',
      },
      {
        id: 'tep_2',
        title: 'Dilatación aguda y rotación eléctrica del ventrículo derecho',
        detail:
          'El aumento repentino de presión en la cámara derecha desplaza el eje eléctrico del QRS hacia la derecha y hacia atrás, mientras el estiramiento mecánico enlentece la conducción de la rama derecha. Esto explica la aparición súbita de una onda S profunda en DI, una Q en DIII y complejos rSr’ en V1.',
        ecgLink: 'Patrón McGinn-White (S1Q3T3) · BRDHH agudo completo o incompleto',
        tone: 'amber',
      },
      {
        id: 'tep_3',
        title: 'Isquemia subendocárdica derecha por tensión parietal elevada',
        detail:
          'La presión intracavitaria disparada del VD dificulta el flujo coronario durante todo el ciclo cardíaco y genera sufrimiento subendocárdico difuso de la pared anterior derecha y del septo. En el registro de superficie se traduce en ondas T negativas simétricas que abarcan al mismo tiempo precordiales derechas y cara inferior.',
        ecgLink: 'Ondas T invertidas simultáneas en V1–V4 y DIII',
        tone: 'emerald',
      },
    ],
  },

  path_wpw_accessory: {
    openingConcept:
      'En el síndrome de Wolff-Parkinson-White existe una vía eléctrica anómala (haz de Kent) que conecta directamente aurícula y ventrículo saltándose el filtro del nodo AV. En reposo parece un detalle sutil, pero ante una fibrilación auricular puede desencadenar muerte súbita.',
    introParagraphs: [
      'En condiciones normales, el esqueleto fibroso de las válvulas cardíacas aísla completamente las aurículas de los ventrículos, obligando a que toda señal eléctrica atraviese un único puente: el nodo auriculoventricular y el haz de His. Como muestra esta lámina anatómica, los pacientes con preexcitación tipo Wolff-Parkinson-White nacen con un pequeño fascículo muscular accesorio que perfora ese anillo aislante y comunica ambas cámaras sin freno fisiológico.',
      'Mientras el paciente permanece en ritmo sinusal a frecuencias normales, esta "autopista paralela" solo produce una curiosa deformidad al inicio del complejo QRS. Sin embargo, su verdadero peligro reside en que permite circuitos de reentrada muy rápidos y, sobre todo, en que carece de la propiedad de conducción decremental protectora frente a frecuencias auriculares caóticas como la fibrilación auricular.',
    ],
    mechanismParagraphs: [
      'Durante el ritmo sinusal, el impulso nace en el nodo sinoauricular, despolariza las aurículas y llega al mismo tiempo al nodo AV y al haz accesorio. Mientras el nodo AV retiene fisiológicamente la señal unos 60–100 milisegundos para permitir el llenado ventricular óptimo, el haz de Kent conduce de inmediato el estímulo hacia el borde basal del ventrículo correspondiente.',
      'Como ese tejido accesorio desemboca en miocardio ventricular común y no en las fibras ultrarrápidas de Purkinje, el frente precoz avanza lentamente célula a célula creando un empastamiento inicial (onda delta). Milisegundos después, el impulso que sí esperó en el nodo AV desciende a gran velocidad por el sistema His-Purkinje y captura el resto de la masa ventricular; por eso todo complejo QRS preexcitado es en realidad un latido de fusión entre dos frentes eléctricos.',
    ],
    keyLeads: 'DII y V1–V6 para medir PR corto, detectar el empastamiento inicial (onda delta) y verificar el ancho total del QRS.',
    ecgAnalysisParagraphs: [
      'El diagnóstico electrocardiográfico clásico en ritmo sinusal exige identificar la tríada completa de preexcitación ventricular: intervalo PR corto (< 120 ms, menor a tres cuadros pequeños), presencia de onda delta (una rampa inicial lenta que borra la limpieza del inicio del QRS) y complejo QRS ensanchado (≥ 120 ms), acompañado frecuentemente de cambios secundarios discordantes en el segmento ST y la onda T.',
      'Además, la polaridad de la onda delta en V1 y en la cara inferior permite orientar la localización anatómica del haz accesorio (izquierdo, derecho o posteroseptal). Durante las crisis arrítmicas, el patrón cambia radicalmente: en la taquicardia por reentrada AV ortodrómica (90% de los casos) el impulso baja por el nodo AV y sube por la vía accesoria, produciendo QRS estrecho sin onda delta; en la antidrómica (10%) baja por el haz de Kent y da QRS ancho muy parecido a una taquicardia ventricular.',
    ],
    differentialParagraphs: [
      'Un error clásico y muy frecuente en la guardia es confundir una onda delta negativa en derivaciones inferiores (DII, DIII y aVF) o en V1–V2 con ondas Q patológicas de un infarto antiguo, o interpretar la onda delta positiva alta en V1 como hipertrofia ventricular derecha o bloqueo de rama derecha. Revisar siempre si el intervalo PR está acortado por debajo de 120 ms evita diagnósticos erróneos de cardiopatía isquémica.',
      'El segundo gran riesgo diagnóstico ocurre cuando el paciente con WPW desarrolla fibrilación auricular. La FA preexcitada se presenta como una taquicardia irregularmente irregular, con frecuencias extremadamente rápidas (> 200–250 lpm) y complejos QRS anchos cuya anchura y morfología cambian latido a latido según el grado de fusión entre el nodo AV y el haz de Kent. Nunca debe confundirse con una FA simple con bloqueo de rama estable.',
    ],
    clinicalConductParagraphs: [
      'El manejo agudo depende completamente del tipo de taquicardia. Si se trata de una taquicardia ortodrómica regular de QRS estrecho y el paciente está estable, las maniobras vagales y la adenosina intravenosa rápida suelen interrumpir el circuito con gran eficacia al bloquear transitoriamente el nodo AV. Ante cualquier signo de inestabilidad hemodinámica, el tratamiento inmediato es la cardioversión eléctrica sincronizada.',
      'Por el contrario, ante una fibrilación auricular preexcitada (taquicardia irregular de QRS ancho cambiante y muy rápida), están absolutamente contraindicados todos los fármacos frenadores del nodo AV: adenosina, verapamilo, diltiazem, betabloqueadores, amiodarona IV y digoxina. Bloquear el nodo AV elimina la competencia fisiológica y desvía toda la descarga auricular sin freno directo por el haz de Kent hacia el ventrículo, pudiendo precipitar fibrilación ventricular; debe utilizarse cardioversión eléctrica o procainamida/ibutilida intravenosa.',
    ],
    clinicalPearl:
      'Un intervalo PR corto aislado sin onda delta ni QRS ensanchado (preexcitación tipo Lown-Ganong-Levine o conducción nodal acelerada) NO constituye un patrón de Wolff-Parkinson-White verdadero; el WPW exige la tríada completa de PR < 120 ms, onda delta y QRS ≥ 120 ms.',
    checkQuestion:
      '¿Por qué administrar verapamilo, adenosina o digoxina puede resultar letal en un paciente con WPW que entra en fibrilación auricular?',
    checkAnswer:
      'Porque al frenar o bloquear el nodo auriculoventricular se elimina el filtro protector y se suprime la penetración oculta en los ventrículos, permitiendo que los 300 a 500 impulsos auriculares caóticos por minuto desciendan sin ningún obstáculo a través del haz accesorio hacia el miocardio ventricular, desencadenando taquicardia ventricular polimórfica o fibrilación ventricular.',
    steps: [
      {
        id: 'wpw_1',
        title: 'Puente anómalo a través del anillo fibroso aislante',
        detail:
          'Al existir un haz muscular accesorio que comunica directamente aurícula y ventrículo por fuera del nodo AV, el estímulo eléctrico comienza a despolarizar el borde ventricular justo al terminar la activación auricular, sin esperar la pausa fisiológica de llenado de 60–100 ms.',
        ecgLink: 'Intervalo PR acortado (< 120 ms / < 3 cuadros pequeños)',
        tone: 'rose',
      },
      {
        id: 'wpw_2',
        title: 'Activación temprana lenta célula a célula (onda delta)',
        detail:
          'Como el impulso que cruza el haz de Kent desemboca en miocardio ventricular ordinario (velocidad ~0.3–0.5 m/s en lugar de 3–4 m/s), el frente de onda inicial avanza de forma torpe y empastada, dibujando una rampa inclinada en el arranque del complejo QRS.',
        ecgLink: 'Empastamiento inicial del QRS = Onda Delta (δ)',
        tone: 'amber',
      },
      {
        id: 'wpw_3',
        title: 'Fusión tardía con la vía normal His-Purkinje',
        detail:
          'Una fracción de segundo después, la señal que sí atravesó el nodo AV desciende rápidamente por las ramas del haz de His y completa la despolarización del resto de ambos ventrículos. La suma de ambos frentes ensancha el QRS total y altera de forma secundaria la dirección del segmento ST y la onda T.',
        ecgLink: 'QRS ancho (≥ 120 ms) por fusión + alteración secundaria ST-T',
        tone: 'sky',
      },
    ],
  },

  path_bundle_branch_block: {
    openingConcept:
      'Un bloqueo de rama no es simplemente un "QRS ancho": es la huella eléctrica de la asincronía ventricular. Un ventrículo se activa rápido por la autopista de Purkinje, mientras el otro recibe la señal tarde cruzando el septo a pie.',
    introParagraphs: [
      'Cuando el impulso eléctrico supera el nodo AV y alcanza el tronco común del haz de His, se bifurca inmediatamente en dos grandes carreteras especializadas de conducción ultrarrápida: la rama derecha y la rama izquierda (dividida a su vez en fascículos anterior y posterior). Como muestra esta lámina anatómica comparativa, la interrupción orgánica o funcional de una de estas ramas rompe la sincronía perfecta de contracción entre ambos ventrículos.',
      'Comprender la secuencia de activación tridimensional —y no memorizar dibujos aislados— te permitirá reconocer de inmediato si el retraso ocurre en el lado derecho o izquierdo, identificar cómo debe verse normalmente la repolarización en cada bloqueo y detectar cuándo un infarto agudo se esconde detrás de un complejo QRS previamente ancho.',
    ],
    mechanismParagraphs: [
      'En el bloqueo de rama derecha (BRDHH), el septo interventricular sigue despolarizándose normalmente de izquierda a derecha gracias a que la rama izquierda está intacta. El ventrículo izquierdo se activa en el tiempo fisiológico habitual, de modo que la parte inicial del complejo QRS no cambia. Solo en los últimos milisegundos la onda eléctrica cruza lentamente el espesor septal de izquierda a derecha y activa de forma tardía al ventrículo derecho.',
      'En el bloqueo de rama izquierda (BRIHH), la alteración comienza desde el primer milisegundo porque el septo depende normalmente de la rama izquierda para su activación inicial. Al faltar esa vía, el impulso desciende primero por la rama derecha, cruza lentamente el septo en sentido inverso (de derecha a izquierda) y se propaga célula a célula por toda la gran masa del ventrículo izquierdo, retrasando toda la despolarización y provocando asincronía mecánica severa.',
    ],
    keyLeads: 'V1–V2 (frente al ventrículo derecho y septo) y DI, aVL, V5–V6 (frente a la pared lateral del ventrículo izquierdo).',
    ecgAnalysisParagraphs: [
      'El requisito común de todo bloqueo completo de rama es una duración del complejo QRS ≥ 120 ms (≥ 3 cuadros pequeños a 25 mm/s) precedida de activación supraventricular. En el BRDHH observarás un patrón trifásico tipo rSR’ ("orejas de conejo" con la segunda R más alta) en V1–V2, acompañado de una onda S empastada y ancha (> 40 ms) en las derivaciones laterales DI, aVL, V5 y V6.',
      'En el BRIHH desaparecen las pequeñas ondas q septales fisiológicas en las derivaciones laterales (DI, aVL, V5–V6) y en su lugar aparece una onda R monofásica ancha, alta y frecuentemente mellada o en meseta ("forma de M"). En V1 y V2 predomina una deflexión negativa profunda y ancha (patrón QS o rS con r mínima). Tanto en BRDHH como en BRIHH, la regla fisiológica de la repolarización es la discordancia adecuada: el segmento ST y la onda T deben apuntar en dirección opuesta al componente terminal del QRS.',
    ],
    differentialParagraphs: [
      'Existen múltiples causas de QRS ancho que imitan un bloqueo de rama y deben descartarse sistemáticamente. Un marcapasos con electrodo en el ápex del ventrículo derecho produce un patrón muy similar al BRIHH, pero precedido de una espícula fina de estimulación. Asimismo, una hiperkalemia grave o la intoxicación por bloqueadores de canales de sodio (como los antidepresivos tricíclicos) ensanchan difusamente el QRS sin respetar la morfología típica de una sola rama.',
      'El reto clínico más importante consiste en identificar una oclusión coronaria aguda oculta bajo un BRIHH, ya que la discordancia basal del bloqueo suele generar una elevación leve del ST en V1–V3 y un descenso leve en V5–V6 incluso sin isquemia. Para evitar falsos negativos y positivos se aplican los criterios de Sgarbossa modificados por Smith: elevación concordante del ST ≥ 1 mm en cualquier derivación con QRS positivo, descenso concordante ≥ 1 mm en V1–V3, o elevación discordante excesiva con relación ST/S ≤ −0.25.',
    ],
    clinicalConductParagraphs: [
      'Un bloqueo de rama derecha aislado en un paciente joven y asintomático suele ser un hallazgo benigno y rara vez requiere intervención; sin embargo, si aparece de novo en contexto de disnea o dolor torácico debe hacer sospechar tromboembolismo pulmonar agudo o isquemia proximal de la arteria descendente anterior (cuya rama septal irriga el haz derecho).',
      'Por el contrario, un bloqueo de rama izquierda casi siempre indica cardiopatía estructural subyacente (cardiopatía isquémica, hipertensión crónica severa, valvulopatía aórtica o miocardiopatía dilatada) y exige valoración ecocardiográfica. Si el paciente presenta síndrome coronario clínico junto con BRIHH nuevo o antiguo y cumple algún criterio de Sgarbossa-Smith, debe activarse estrategia de reperfusión coronaria urgente exactamente igual que un IAMCEST clásico.',
    ],
    clinicalPearl:
      'Regla mnemotécnica "WiLLiaM – MaRRoW": en el BRIHH (LBBB) la morfología en V1 recuerda a una W y en V6 a una M; en el BRDHH (RBBB) V1 tiene forma de M (rSR’) y V6 muestra una S profunda empastada que dibuja una W.',
    checkQuestion:
      '¿Qué significa la "regla de la discordancia adecuada" del segmento ST-T en un bloqueo de rama y qué implica encontrar concordancia?',
    checkAnswer:
      'En un bloqueo de rama no complicado, la repolarización se altera secundariamente en sentido opuesto a la fuerza terminal del QRS (por ejemplo, ST-T negativo donde la R es alta en V5–V6 en BRIHH, o T invertida en V1–V2 en BRDHH). Encontrar elevación o descenso del ST en la misma dirección que el QRS (concordancia ≥ 1 mm) es altamente específico de lesión miocárdica isquémica aguda superpuesta.',
    steps: [
      {
        id: 'bbb_1',
        title: 'Pérdida de conducción rápida His-Purkinje (QRS ≥ 120 ms)',
        detail:
          'Al interrumpirse una de las dos ramas principales, el ventrículo ipsilateral queda desconectado de la red subendocárdica de Purkinje. La onda eléctrica debe viajar de un cardiomiocito a otro atravesando uniones comunicantes mucho más lentas, duplicando el tiempo total de despolarización ventricular por encima de 120 milisegundos.',
        ecgLink: 'Duración total del complejo QRS ≥ 120 ms (≥ 3 cuadros pequeños)',
        tone: 'sky',
      },
      {
        id: 'bbb_2',
        title: 'Bloqueo de rama derecha (activación tardía derecha)',
        detail:
          'El septo y el ventrículo izquierdo se activan primero con normalidad. Luego el vector eléctrico da la vuelta tardíamente hacia adelante y a la derecha para despolarizar el ventrículo derecho, produciendo un segundo pico positivo en V1–V2 (R’) y una onda S ancha y empastada que se aleja de las derivaciones izquierdas.',
        ecgLink: 'rSR’ en V1–V2 ("orejas de conejo") · S empastada > 40 ms en DI, V5–V6',
        tone: 'emerald',
      },
      {
        id: 'bbb_3',
        title: 'Bloqueo de rama izquierda (inversión septal y vector tardío izquierdo)',
        detail:
          'Al fallar la rama izquierda, el septo se activa de derecha a izquierda (borrando la q septal en V5–V6) y toda la gran pared libre izquierda se despolariza tardía y lentamente en bloque. Eso genera ondas R anchas, melladas y monofásicas en derivaciones laterales junto con complejos QS o rS profundos en V1–V2.',
        ecgLink: 'R ancha/mellada sin q en DI, aVL, V5–V6 · QS o rS ancho en V1–V2',
        tone: 'rose',
      },
    ],
  },

  path_av_block_dissociation: {
    openingConcept:
      'El bloqueo auriculoventricular de tercer grado es un divorcio eléctrico completo: aurículas y ventrículos laten de forma totalmente independiente y la supervivencia inmediata depende de dónde nazca el marcapasos de rescate.',
    introParagraphs: [
      'El sistema de conducción del corazón está diseñado con una jerarquía redundante de seguridad para evitar que una obstrucción eléctrica detenga la circulación. En el bloqueo AV completo o de tercer grado, ningún impulso auricular logra cruzar la barrera entre el nodo AV y la bifurcación del haz de His, rompiendo de forma absoluta la coordinación mecánica entre la contracción auricular y la sístole ventricular.',
      'Esta lámina ilustra con claridad cómo coexisten dos relojes independientes dentro del mismo corazón: en la parte superior, el nodo sinoauricular continúa marcando un ritmo regular sobre las aurículas; debajo de la lesión, un marcapasos subsidiario de rescate emerge para sostener el gasto cardíaco ventricular, generando un patrón electrocardiográfico inconfundible cuando se analiza con compás.',
    ],
    mechanismParagraphs: [
      'El nivel anatómico donde se produce la lesión determina por completo el comportamiento eléctrico y la estabilidad del paciente. Si el bloqueo asienta arriba del haz de His (bloqueo nodal o supra-His, típico del infarto inferior, hipertono vagal o toxicidad por fármacos frenadores), la propia unión AV toma el mando a 40–60 lpm enviando impulsos por vías normales y manteniendo complejos QRS estrechos.',
      'En cambio, si el daño ocurre por debajo del haz de His o afecta simultáneamente a ambas ramas (bloqueo infra-His, frecuente en fibrosis degenerativa de Lev/Lenègre o en infartos anteriores extensos), el único rescate proviene de las fibras distales de Purkinje o del miocardio ventricular. Este marcapasos de último recurso descarga con mucha lentitud (20–40 lpm), origina complejos QRS anchos y tiene alto riesgo de sufrir pausas súbitas en asistolia.',
    ],
    keyLeads: 'Tira de ritmo larga en DII y V1 utilizando siempre un compás caliper para medir intervalos P–P y R–R.',
    ecgAnalysisParagraphs: [
      'Para diagnosticar con rigor un bloqueo AV completo debes demostrar tres elementos sobre la tira de ritmo: primero, las aurículas mantienen un intervalo P–P constante y más rápido que el ritmo ventricular; segundo, los ventrículos mantienen un intervalo R–R regular (salvo fallo inminente del foco de escape); y tercero, el intervalo PR varía de manera caótica e impredecible latido a latido sin ningún patrón de conducción.',
      'Un detalle técnico fundamental es que muchas ondas P quedan ocultas parcialmente dentro de los complejos QRS, del segmento ST o deformando la cúspide de las ondas T, haciéndolas parecer picudas o bífidas de forma intermitente. Por ello, marcar dos ondas P consecutivas visibles con el compás y caminar esa misma distancia por toda la tira revela todas las ondas P escondidas y confirma la disociación completa.',
    ],
    differentialParagraphs: [
      'El primer diagnóstico diferencial es el bloqueo AV de segundo grado avanzado (3:1, 4:1 o Mobitz II intermitente), en el que muchas ondas P no conducen pero aquellas que sí lo hacen conservan exactamente el mismo intervalo PR constante antes del QRS. En el bloqueo de tercer grado ninguna onda P conduce al ventrículo, por más oportuno que parezca el momento en que cae.',
      'El segundo diferencial importante es la disociación auriculoventricular isorrítmica o por aceleración de un foco inferior (como en un ritmo de la unión acelerado o una taquicardia ventricular lenta). La diferencia fisiológica es determinante: en el bloqueo AV completo la frecuencia auricular es claramente superior a la ventricular (Frecuencia P > Frecuencia QRS), mientras que en la disociación por interferencia suele ser igual o inferior (Frecuencia QRS ≥ Frecuencia P).',
    ],
    clinicalConductParagraphs: [
      'La evaluación inicial busca causas potencialmente reversibles mientras se asegura la perfusión cerebral y coronaria: descartar infarto agudo de miocardio, suspender fármacos bradicardizantes (betabloqueadores, calcioantagonistas no dihidropiridínicos, digoxina, amiodarona) y corregir de inmediato una hiperkalemia o hipotiroidismo grave. La atropina intravenosa puede mejorar temporalmente los bloqueos nodales supra-His, pero suele ser ineficaz e incluso paradójicamente perjudicial en los bloqueos infra-His de QRS ancho.',
      'Si el paciente presenta signos de inestabilidad (síncope, hipotensión, insuficiencia cardíaca aguda, angina o bajo gasto) o si el escape es lento con QRS ancho, debe colocarse de inmediato estimulación cardíaca transcutánea mientras se prepara un marcapasos temporal transvenoso o definitivo. Todo bloqueo AV completo sintomático o infra-His irreversible tiene indicación firme de implante de marcapasos definitivo.',
    ],
    clinicalPearl:
      'Nunca confíes a simple vista en que "faltan ondas P" o "solo hay algunas": fija tu compás de marcha en dos ondas P seguidas y recórrelo sobre toda la tira; verás emerger las ondas P ocultas montadas sobre las ondas T.',
    checkQuestion:
      '¿Cómo puedes predecir en el ECG si un bloqueo AV completo tiene escape relativamente estable (supra-His) o alto riesgo de asistolia súbita (infra-His)?',
    checkAnswer:
      'Observando la anchura del QRS y la frecuencia del escape: un QRS estrecho (< 120 ms) con frecuencia regular entre 40 y 60 lpm indica un marcapasos de rescate en la unión AV (bloqueo nodal más estable y sensible a atropina); un QRS ancho (≥ 120 ms) a 20–40 lpm indica un escape ventricular distal infra-His muy inestable que requiere marcapasos urgente.',
    steps: [
      {
        id: 'bav_1',
        title: 'Marcapasos auricular autónomo (ritmo P–P constante)',
        detail:
          'El nodo sinoauricular conserva su irrigación e integridad fisiológica y continúa despolarizando las aurículas con regularidad, habitualmente entre 60 y 100 lpm o ligeramente acelerado debido al reflejo simpático secundario al bajo volumen minuto.',
        ecgLink: 'Intervalos P–P regulares · Frecuencia auricular > Frecuencia ventricular',
        tone: 'emerald',
      },
      {
        id: 'bav_2',
        title: 'Barrera AV absoluta y desfile independiente (PR errático)',
        detail:
          'Ninguno de esos impulsos auriculares consigue atravesar la lesión del sistema de conducción hacia los ventrículos. Como ambos ritmos no guardan relación causal, las ondas P parecen "caminar" progresivamente a través del QRS, del segmento ST y de la onda T sin mantener un PR fijo.',
        ecgLink: 'Intervalo PR completamente variable y sin relación fija con el QRS',
        tone: 'rose',
      },
      {
        id: 'bav_3',
        title: 'Activación del marcapasos de rescate (escape de la unión o ventricular)',
        detail:
          'Para evitar la asistolia prolongada, un grupo de células automáticas por debajo del nivel de bloqueo asume el control generando latidos regulares propios. Su frecuencia y morfología (estrecho en unión AV vs ancho en Purkinje/ventrículo) revelan de inmediato la altura anatómica de la lesión y la urgencia terapéutica.',
        ecgLink: 'Intervalos R–R regulares lentos (40–60 estrecho o 20–40 ancho)',
        tone: 'amber',
      },
    ],
  },

  path_takotsubo_apical: {
    openingConcept:
      'La miocardiopatía de Takotsubo ("síndrome del corazón roto") demuestra el poder biológico del eje cerebro-corazón: una descarga extrema de catecolaminas paraliza el ápex ventricular e imita casi a la perfección un infarto anterior agudo con coronarias limpias.',
    introParagraphs: [
      'Descrita inicialmente en Japón por la semejanza de la silueta ventricular izquierda en la ventriculografía con las vasijas de cuello estrecho y fondo redondeado empleadas para atrapar pulpos ("tako-tsubo"), la miocardiopatía por estrés representa alrededor del 2% de todos los cuadros que ingresan con sospecha de síndrome coronario agudo con elevación del ST, siendo especialmente frecuente en mujeres posmenopáusicas tras un estrés emocional o físico intenso.',
      'Esta lámina médica contrasta la geometría mecánica tan particular de esta entidad frente al árbol coronario epicárdico sano: mientras los segmentos basales del ventrículo izquierdo se contraen con fuerza exagerada alrededor del tracto de salida aórtico, toda la región media y apical queda acinética y abombada en sístole, creando un patrón electrocardiográfico que evoluciona de forma dramática en las primeras 72 horas.',
    ],
    mechanismParagraphs: [
      'El desencadenante fisiopatológico central es una tormenta catecolaminérgica masiva que expone al miocardio a concentraciones suprafisiológicas de adrenalina y noradrenalina. El ápex del ventrículo izquierdo posee una densidad mayor de receptores beta-adrenérgicos y una inervación simpática distinta a la base; ante niveles extremos de adrenalina, los receptores beta-2 cambian su señalización intracelular de vía estimuladora (Gs) a vía inhibidora (Gi), aturdiendo temporalmente la contractilidad apical como mecanismo protector frente a la sobrecarga de calcio y la necrosis.',
      'A este aturdimiento neurohormonal directo se suman espasmo y disfunción microvascular difusa junto con edema miocárdico transmural en toda la circunferencia del ápex. Dado que la alteración abarca múltiples territorios vasculares apicales sin obstrucción fija epicárdica, el corazón suele recuperar por completo su fracción de eyección en cuestión de semanas una vez superada la fase crítica aguda.',
    ],
    keyLeads: 'V2–V6, DI, aVL y −aVR para valorar elevación difusa del ST, ausencia de cambios recíprocos inferiores y prolongación del QTc.',
    ecgAnalysisParagraphs: [
      'En las primeras 12 a 24 horas (fase hiperaguda y aguda), el electrocardiograma muestra elevación del segmento ST en precordiales anteriores y laterales (típicamente V2–V6, DI y aVL) junto con un hallazgo sutil pero orientador: la ausencia habitual de descenso especular del ST en las derivaciones inferiores (DII, DIII, aVF) y elevación concomitante en la derivación −aVR, lo que refleja un vector de lesión global dirigido directamente hacia el ápex.',
      'Entre las 24 y 72 horas siguientes se consolida la segunda fase evolutiva: desaparece la elevación del ST, rara vez se desarrollan ondas Q permanentes y emergen ondas T negativas gigantes, profundas y notablemente simétricas en casi todas las precordiales y derivaciones laterales, acompañadas de una prolongación extrema del intervalo QT corregido (frecuentemente QTc > 500 ms) secundaria al edema miocárdico heterogéneo.',
    ],
    differentialParagraphs: [
      'El diagnóstico diferencial absoluto en la fase aguda es el infarto agudo de miocardio anterior por oclusión de la arteria descendente anterior (especialmente una DA larga que envuelve el ápex). La regla de oro clínica es categórica: ningún criterio electrocardiográfico ni biomarcador tiene la suficiente precisión para descartar con seguridad una oclusión coronaria en urgencias, por lo que la coronariografía precoz sigue siendo indispensable para demostrar ausencia de obstrucción coronaria culpable.',
      'En la fase subaguda de ondas T negativas gigantes también debe distinguirse de la isquemia anterior evolucionada (síndrome de Wellens), de la miopericarditis aguda, de la miocardiopatía hipertrófica apical (síndrome de Yamaguchi) y de los cambios neurogénicos centrales secundarios a hemorragia subaracnoidea o ictus grave, que comparten mecanismos catecolaminérgicos y prolongación marcada del QTc.',
    ],
    clinicalConductParagraphs: [
      'Mientras no se haya demostrado mediante coronariografía o angio-TC coronaria que las arterias epicárdicas están permeables, todo paciente debe recibir manejo inicial estándar de síndrome coronario agudo. Una vez confirmado el Takotsubo, la prioridad pasa por el soporte hemodinámico cuidadoso y la vigilancia eléctrica continua durante las primeras 48 a 72 horas.',
      'Un error terapéutico grave es administrar inotrópicos catecolaminérgicos (como dobutamina, dopamina o adrenalina) ante hipotensión sin hacer antes un ecocardiograma: la hipercontractilidad basal puede estar generando una obstrucción dinámica grave del tracto de salida del ventrículo izquierdo con movimiento sistólico anterior mitral, que empeora drásticamente con inotrópicos y mejora con líquidos cuidadosos o betabloqueadores de acción corta. Asimismo, debido al QTc muy prolongado, deben retirarse de inmediato fármacos que alargan el QT y mantenerse niveles óptimos de potasio y magnesio para prevenir Torsades de Pointes.',
    ],
    clinicalPearl:
      'La ausencia de descenso recíproco del ST en DII, DIII y aVF durante la elevación anterior inicial, seguida a las 24–72 horas de ondas T negativas gigantes simétricas con QTc > 500 ms, dibuja la evolución eléctrica característica del síndrome de Takotsubo.',
    checkQuestion:
      '¿Qué arritmia potencialmente letal debes vigilar estrechamente en la fase subaguda del Takotsubo y qué error farmacológico empeora su choque cardiogénico?',
    checkAnswer:
      'En la fase subaguda (24–72 h) el edema apical dispara el intervalo QTc por encima de 500 ms, predisponiendo a Torsades de Pointes (TV polimórfica). Por otra parte, administrar catecolaminas exógenas ante hipotensión cuando existe obstrucción dinámica del TSVI por hipercontractilidad basal agrava el gradiente y profundiza el choque.',
    steps: [
      {
        id: 'tako_1',
        title: 'Hipercontractilidad compensadora basal (silueta de trampa japonesa)',
        detail:
          'Mientras la mitad distal del ventrículo izquierdo queda paralizada, los segmentos basales cercanos a la válvula aórtica incrementan su acortamiento sistólico para intentar sostener el volumen latido. Esta geometría mecánica puede estrechar el tracto de salida del VI y generar gradiente dinámico, mientras el vector de lesión global evita los descensos especulares clásicos inferiores.',
        ecgLink: '↑ST anterior/lateral sin ↓ST recíproco habitual en II, III y aVF',
        tone: 'sky',
      },
      {
        id: 'tako_2',
        title: 'Compromiso circunferencial apical con coronarias epicárdicas permeables',
        detail:
          'El aturdimiento por exceso de catecolaminas y disfunción microvascular no sigue el territorio anatómico de un único vaso sino la geometría circunferencial del ápex y región medioventricular. Por eso los cambios eléctricos suelen extenderse ampliamente más allá de V2–V4 abarcando DI, aVL, V5–V6 y la derivación frontal opuesta −aVR.',
        ecgLink: 'Cambios eléctricos difusos en V2–V6, DI, aVL y −aVR',
        tone: 'emerald',
      },
      {
        id: 'tako_3',
        title: 'Edema miocárdico subagudo y dispersión de repolarización',
        detail:
          'Entre el segundo y tercer día la elevación del ST cede paso a una inversión profunda y simétrica de las ondas T junto con alargamiento pronunciado de la duración de los potenciales de acción en las zonas edematosas. Aunque el miocardio recupera su contracción en semanas, la marcada heterogeneidad eléctrica eleva el QTc y abre la ventana de riesgo para Torsades de Pointes.',
        ecgLink: 'Fase 1: ↑ST → Fase 2: Ondas T (−) gigantes + QTc > 500 ms',
        tone: 'rose',
      },
    ],
  },

  path_svg_hyperkalemia_stages: {
    openingConcept:
      'La hiperkalemia es la gran simuladora metabólica del electrocardiograma: puede imitar infartos, bloqueos de rama, Brugada o bradicardias graves, y saltar de un signo sutil al paro cardíaco en cuestión de minutos.',
    introParagraphs: [
      'El potasio extracelular es el principal determinante del potencial eléctrico de reposo de todas las células cardíacas. Cuando la concentración sérica supera los 5.5 mEq/L —por insuficiencia renal aguda o crónica, rabdomiólisis, acidosis severa o combinación de fármacos inhibidores del eje renina-angiotensina con diuréticos ahorradores de potasio— el corazón comienza a expresar en el ECG una secuencia ordenada y progresiva de toxicidad eléctrica.',
      'Esta lámina docente resume los cuatro estadios evolutivos correlacionando la morfología real del trazado con la concentración sérica aproximada de potasio. Sin embargo, el clínico prudente recuerda siempre que la velocidad de ascenso es tan determinante como la cifra absoluta: una hiperkalemia aguda puede desencadenar fibrilación ventricular o asistolia con cifras más bajas que una insuficiencia renal crónica compensada.',
    ],
    mechanismParagraphs: [
      'Al elevarse el potasio en el espacio extracelular disminuye el gradiente químico a través de la membrana celular, desplazando el potencial de reposo hacia valores menos negativos (por ejemplo, de −90 mV hacia −70 mV). Paradójicamente, al principio la membrana más cercana al umbral aumenta la conductancia de los canales rectificadores de potasio (IKr) durante la fase 3, acelerando la repolarización y afilando la onda T.',
      'A medida que la despolarización basal se vuelve más intensa, ocurre el fenómeno decisivo: los canales rápidos de sodio dependientes de voltaje (Nav1.5) quedan parcialmente inactivados y no logran abrirse en número suficiente durante la fase 0. Como resultado cae bruscamente la pendiente y velocidad de conducción en aurículas, nodo AV, sistema His-Purkinje y miocardio ventricular, primero desapareciendo la onda P (el miocardio auricular es el más sensible al potasio) y finalmente ensanchándose el QRS hasta fundirse en una onda sinusoidal pre-terminal.',
    ],
    keyLeads: 'V2–V4 (donde mejor se aprecian las ondas T picudas estrechas) y DII (para vigilar progresión de onda P, PR y QRS).',
    ecgAnalysisParagraphs: [
      'En el estadio 1 (5.5–6.5 mEq/L) aparecen ondas T altas, estrechas, simétricas y de base angosta ("en tienda de campaña" o en torre Eiffel) en precordiales anteriores, a menudo acompañadas de acortamiento del QT. En el estadio 2 (6.5–7.5 mEq/L) las aurículas comienzan a paralizarse: la onda P se aplana, se ensancha hasta hacerse imperceptible y el intervalo PR se prolonga por encima de 200 ms, iniciándose un ensanchamiento progresivo del complejo QRS.',
      'En el estadio 3 (7.5–8.0 mEq/L) desaparece por completo la onda P visible en el trazado —el impulso sigue saliendo del nodo sinusal y viaja por tractos internodales hacia los ventrículos sin despolarizar la masa auricular, fenómeno llamado ritmo sinoventricular— mientras el QRS adquiere morfología bizarra muy ancha (> 140 ms). Finalmente, por encima de 8.0–8.5 mEq/L (estadio 4), el QRS se fusiona con el segmento ST y la onda T formando una onda sinusoidal continua que precede en minutos a la fibrilación ventricular o la asistolia.',
    ],
    differentialParagraphs: [
      'El error diagnóstico más habitual es confundir las ondas T picudas del estadio inicial con las ondas T hiperagudas de un infarto coronario naciente, o confundir la elevación pseudoinfarcto del ST y ensanchamiento del QRS del estadio 3 con un síndrome de Brugada (fenocopia de Brugada por hiperkalemia) o un bloqueo de rama clásico.',
      'La clave morfológica está en la geometría de la onda T: la onda T de la hiperkalemia tiene base estrecha, pendiente simétrica y vértice muy agudo como una aguja; la onda T hiperaguda isquémica es ancha, voluminosa, de base amplia y asimétrica. Asimismo, los retrasos de conducción de la hiperkalemia son difusos y bizarros, sin respetar las características típicas de una sola rama derecha o izquierda.',
    ],
    clinicalConductParagraphs: [
      'Cuando un paciente presenta cambios electrocardiográficos atribuibles a hiperkalemia —especialmente si existe prolongación del PR, aplanamiento de la onda P o ensanchamiento del QRS— el tratamiento es una emergencia médica inmediata que NO puede esperar a la repetición de la analítica de laboratorio. El orden fisiológico de actuación comprende tres pilares secuenciales: proteger, redistribuir y eliminar.',
      'El primer paso salvador es administrar gluconato de calcio al 10% (o cloruro cálcico) por vía intravenosa lenta bajo monitorización continua: el calcio NO reduce el potasio sérico, pero restaura en 1 a 3 minutos la diferencia entre potencial de reposo y potencial umbral, estabilizando la membrana ventricular. Inmediatamente después se redistribuye el potasio hacia el interior celular (insulina regular con dextrosa IV, salbutamol nebulizado y bicarbonato si existe acidosis metabólica) y se organiza su eliminación definitiva del organismo mediante diuréticos de asa, resinas captadoras modernas o hemodiálisis urgente.',
    ],
    clinicalPearl:
      'El gluconato de calcio intravenoso no modifica ni un decimal el potasio de la sangre, pero estabiliza la excitabilidad de la membrana cardíaca en menos de tres minutos y compra el tiempo vital necesario para que la insulina y la diálisis actúen.',
    checkQuestion:
      '¿Cómo distingues visualmente una onda T de hiperkalemia de una onda T hiperaguda de isquemia miocárdica y qué ocurre con el ritmo en el "ritmo sinoventricular"?',
    checkAnswer:
      'La onda T de hiperkalemia es alta, estrecha, simétrica y de base angosta (como una tienda de campaña puntiaguda), mientras la T hiperaguda isquémica es ancha y voluminosa en toda su base. En el ritmo sinoventricular, el miocardio auricular queda eléctricamente paralizado por el exceso de potasio y la onda P desaparece del ECG, aunque el nodo sinusal sigue disparando por las vías internodales resistentes hasta alcanzar el nodo AV.',
    steps: [
      {
        id: 'hk_1',
        title: 'Estadio 1 (5.5–6.5 mEq/L): Repolarización rápida y ondas T en tienda',
        detail:
          'El aumento moderado de potasio extracelular incrementa la permeabilidad de los canales de potasio en la fase 3 del potencial de acción. Como la célula repolariza de manera más veloz y sincronizada, la onda T se vuelve alta, estrecha, simétrica y puntiaguda en precordiales V2–V4, acortándose ligeramente el intervalo QT.',
        ecgLink: 'Ondas T picudas, estrechas y simétricas (base angosta) en V2–V4',
        tone: 'emerald',
      },
      {
        id: 'hk_2',
        title: 'Estadio 2 (6.5–7.5 mEq/L): Parálisis auricular y bloqueo de conducción',
        detail:
          'Al perder voltaje el potencial de reposo, las aurículas —más sensibles al potasio que los ventrículos— pierden amplitud eléctrica y el nodo AV enlentece su conducción. En el trazado verás cómo la onda P se aplana hasta casi borrarse, el segmento PR se estira más allá de 200 ms y el QRS empieza a ensancharse.',
        ecgLink: 'Onda P aplanada o ausente · PR prolongado > 200 ms · Inicio de QRS ancho',
        tone: 'amber',
      },
      {
        id: 'hk_3',
        title: 'Estadios 3–4 (> 7.5–8.5 mEq/L): Ritmo sinoventricular y onda sinusoidal',
        detail:
          'La inactivación masiva de los canales rápidos de sodio Nav1.5 vuelve extremadamente lenta la conducción intraventricular. El QRS adopta formas bizarras que sobrepasan los 140–160 ms y termina fusionándose con el segmento ST y la onda T en una onda sinusoidal continua que anuncia fibrilación ventricular o asistolia inminente.',
        ecgLink: 'P ausente + QRS bizarro → Patrón sinusoidal pre-paro',
        tone: 'rose',
      },
    ],
  },

  path_svg_brugada_phenotypes: {
    openingConcept:
      'El síndrome de Brugada es una canalopatía hereditaria capaz de causar muerte súbita en personas jóvenes con corazón estructuralmente sano, típicamente durante el sueño o cuadros febriles. Diferenciar el Tipo 1 diagnóstico del Tipo 2 y saber subir V1–V2 salva vidas.',
    introParagraphs: [
      'Descrito por los hermanos Pedro y Josep Brugada, este síndrome arritmogénico primario afecta habitualmente a adultos jóvenes (con predominio masculino) portadores de un corazón macroscópicamente normal en el ecocardiograma. Su importancia médica radica en que el primer síntoma puede ser un síncope vagal-like nocturno, respiración agónica durante el descanso o directamente una fibrilación ventricular letal.',
      'Esta lámina clínica contrasta de manera visual los dos fenotipos electrocardiográficos principales según el consenso internacional vigente e ilustra una maniobra técnica sencilla pero decisiva en la práctica clínica: el desplazamiento cefálico de los electrodos V1 y V2 al segundo y tercer espacio intercostal para alinear el registro directamente sobre el tracto de salida del ventrículo derecho.',
    ],
    mechanismParagraphs: [
      'A nivel molecular, la causa genética identificada con mayor frecuencia (aproximadamente 20–30% de los casos) son mutaciones de pérdida de función en el gen SCN5A, que codifica la subunidad alfa del canal cardíaco rápido de sodio Nav1.5. Esta deficiencia disminuye la corriente de entrada de sodio en la fase 0 y deja sin oposición a la corriente transitoria de salida de potasio (Ito) durante la fase 1 del potencial de acción.',
      'Como la expresión de canales Ito es mucho más abundante en el epicardio que en el endocardio del tracto de salida del ventrículo derecho (TSVD), se crea un marcado gradiente eléctrico transmural: las células epicárdicas sufren una muesca profunda o pérdida completa de la meseta en la fase 2 mientras el endocardio mantiene su potencial positivo. Esta diferencia de voltaje eleva el punto J en V1–V2, invierte la onda T y permite micro-reentradas en fase 2 que disparan extrasístoles ventriculares muy precoces y fibrilación ventricular.',
    ],
    keyLeads: 'V1 y V2 colocadas tanto en el 4.º espacio intercostal estándar como en posiciones altas (2.º y 3.er EIC paraesternal).',
    ecgAnalysisParagraphs: [
      'Según las guías europeas y consensos de electrofisiología actuales, el único patrón estrictamente diagnóstico por sí solo es el Tipo 1 ("coved" o en aleta de tiburón): requiere observar una elevación convexa o rectificada del punto J y del segmento ST ≥ 2 mm (0.2 mV) en al menos una derivación precordial derecha (V1 o V2, ya sea en 4.º EIC o en derivaciones altas 2.º/3.er EIC), que desciende de forma gradual directamente hacia una onda T negativa simétrica.',
      'El patrón Tipo 2 ("en silla de montar") NO establece el diagnóstico definitivo por sí mismo, sino una sospecha que exige investigación: muestra una onda r’ de base ancha (ángulo beta ≥ 58° entre el ascenso y descenso de r’) con elevación del punto J, un descenso hacia un segmento ST elevado (≥ 0.5–1 mm) de forma cóncava y una onda T positiva o bifásica. Como el patrón Tipo 1 puede ocultarse y aparecer solo intermitentemente ante fiebre, tono vagal elevado o fármacos bloqueadores de sodio, registrar V1–V2 un o dos espacios arriba multiplica el rendimiento diagnóstico.',
    ],
    differentialParagraphs: [
      'Es indispensable distinguir el síndrome de Brugada real de las llamadas "fenocopias de Brugada" y de otros cuadros frecuentes que elevan el punto J en V1–V2. Entre las causas estructurales o metabólicas que imitan un patrón coved se encuentran la hiperkalemia grave, la isquemia aguda del ventrículo derecho o de la arteria del cono, el tromboembolismo pulmonar, la pericarditis aguda, el pectus excavatum y la hipotermia.',
      'Frente al bloqueo de rama derecha incompleto de un joven atleta o de un paciente sano, recuerda observar la forma de la onda r’ y el triángulo que forma con su rama descendente: en el BRDHH benigno la onda r’ es estrecha y puntiaguda (ángulo estrecho), sin elevación cóncava/convexa significativa del ST ni T invertida simétrica profunda en V1–V2. También debe descartarse la miocardiopatía arritmogénica del VD buscando ondas épsilon y disfunción en imagen cardíaca.',
    ],
    clinicalConductParagraphs: [
      'Ante el hallazgo de un patrón de Brugada Tipo 1 (espontáneo o inducido durante un episodio febril), la primera medida de seguridad absoluta es tratar la fiebre de forma agresiva con antipiréticos, ya que la hipertermia inactiva aún más los canales Nav1.5 mutados y puede precipitar tormenta eléctrica en cuestión de horas. Además, debe entregarse al paciente la lista oficial de fármacos estrictamente prohibidos (bloqueadores de canales de sodio como flecainida, propafenona o ajmalina, ciertos antidepresivos tricíclicos, litio, anestésicos locales como bupivacaína y consumo excesivo de alcohol o cocaína).',
      'La estratificación de riesgo y decisión terapéutica la realiza electrofisiología: todo superviviente de muerte súbita o paciente con patrón Tipo 1 y síncope de probable origen arrítmico tiene indicación firme de desfibrilador automático implantable (DAI). En portadores asintomáticos con patrón Tipo 1 espontáneo se evalúan marcadores adicionales de riesgo y estudio familiar genético/electrocardiográfico en cascada.',
    ],
    clinicalPearl:
      'El patrón de Brugada es caprichoso y dinámico: un paciente puede tener un ECG normal hoy y un Tipo 1 evidente mañana si tiene fiebre. Colocar V1 y V2 en el 2.º y 3.er espacio intercostal alinea los electrodos justo frente al tracto de salida del VD y multiplica la sensibilidad diagnóstica.',
    checkQuestion:
      '¿Qué diferencia electrocardiográfica separa al patrón Brugada Tipo 1 del Tipo 2 y por qué la fiebre es tan peligrosa en estos pacientes?',
    checkAnswer:
      'Solo el Tipo 1 es diagnóstico por sí mismo: presenta elevación convexa en "aleta de tiburón" ≥ 2 mm del punto J y ST seguida de onda T negativa en V1–V2; el Tipo 2 muestra aspecto cóncavo "en silla de montar" con onda T positiva o bifásica y solo es sospechoso. La fiebre acelera la inactivación de los canales mutados de sodio Nav1.5, desenmascarando el Tipo 1 y precipitando fibrilación ventricular.',
    steps: [
      {
        id: 'brug_1',
        title: 'Patrón Tipo 1 diagnóstico ("Coved" o aleta de tiburón)',
        detail:
          'La pérdida marcada de la meseta en el epicardio del tracto de salida derecho eleva el punto J ≥ 2 mm (0.2 mV) con una caída convexa o rectilínea hacia una onda T negativa y simétrica. Basta su presencia espontánea en al menos una derivación derecha (V1 o V2) para confirmar el patrón diagnóstico.',
        ecgLink: '↑ST convexo ≥ 2 mm + onda T invertida simétrica en V1–V2',
        tone: 'rose',
      },
      {
        id: 'brug_2',
        title: 'Patrón Tipo 2 sospechoso ("Silla de montar")',
        detail:
          'Presenta un despegue alto del punto J con una deflexión r’ ancha (ángulo beta ≥ 58°), seguida de un descenso cóncavo hacia un segmento ST todavía elevado ≥ 0.5–1 mm que termina en una onda T positiva o bifásica. Nunca basta por sí solo para diagnosticar síndrome de Brugada; obliga a repetir en derivaciones altas y descartar fenocopias.',
        ecgLink: 'r’ ancha + ↑ST cóncavo en silla de montar + T positiva/bifásica',
        tone: 'amber',
      },
      {
        id: 'brug_3',
        title: 'Exploración anatómica en precordiales altas (2.º y 3.er EIC)',
        detail:
          'El tracto de salida del ventrículo derecho ocupa una posición variable bajo el esternón y frecuentemente se sitúa por encima del 4.º espacio intercostal convencional. Subir los electrodos V1 y V2 al 2.º y 3.er EIC acerca el punto de registro directamente al epicardio afectado y saca a la luz patrones Tipo 1 ocultos.',
        ecgLink: 'Registro V1–V2 en 2.º y 3.er EIC para localizar el TSVD',
        tone: 'sky',
      },
    ],
  },

  path_svg_omi_equivalents: {
    openingConcept:
      'El paradigma moderno OMI (Infarto de Miocardio por Oclusión) demuestra que entre un 25% y un 30% de las arterias coronarias agudamente ocluidas no cumplen los criterios clásicos de elevación del ST. Reconocer estos cuatro equivalentes evita retrasos fatales en la reperfusión.',
    introParagraphs: [
      'Durante décadas, la medicina de urgencias dividió dicotómicamente el infarto agudo en IAMCEST (merecedor de cateterismo inmediato) e IAMSEST (tratamiento médico inicial y cateterismo diferido). Sin embargo, grandes registros angiográficos revelaron una verdad incómoda: casi un tercio de los pacientes clasificados como IAMSEST por no tener elevación clásica del ST presentaban en realidad una arteria coronaria completamente cerrada con necrosis miocárdica en marcha.',
      'De esa necesidad clínica nació el paradigma OMI (Occlusion Myocardial Infarction). Esta lámina reúne los cuatro equivalentes electrocardiográficos de oclusión coronaria aguda que todo médico de urgencias, internista o cardiólogo debe dominar para activar hemodinamia de inmediato aunque no exista la clásica "bandera roja" del IAMCEST convencional.',
    ],
    mechanismParagraphs: [
      '¿Por qué una arteria ocluida puede no elevar de manera convencional el segmento ST? Existen varios mecanismos anatómicos y dinámicos: primero, la lesión puede reperfundirse espontáneamente minutos antes del registro (síndrome de Wellens), dejando memoria eléctrica de edema e isquemia profunda sin elevación activa; segundo, la oclusión aguda de la descendente anterior proximal puede bloquear la corriente de lesión subendocárdica en dirección opuesta al electrodo, originando el patrón de De Winter.',
      'En otras ocasiones, el paciente sufre enfermedad coronaria grave multivaso acompañada de oclusión de la arteria coronaria derecha (patrón de Aslanger), de manera que el vector de isquemia subendocárdica global cancela la elevación inferior en DII y aVF y solo la deja visible en DIII. Finalmente, un bloqueo de rama izquierda previo o un ritmo de marcapasos enmascaran la repolarización habitual, obligando a aplicar proporciones matemáticas exactas (criterios de Sgarbossa-Smith).',
    ],
    keyLeads: 'V2–V3 (Wellens), V1–V6 + aVR (De Winter), DIII + V4–V6 + V1>V2 (Aslanger) y comparación ST/S en BRIHH (Smith).',
    ecgAnalysisParagraphs: [
      'En el síndrome de Wellens el paciente ya está sin dolor tras haber sufrido angina, y en V2–V3 aparece una onda T bifásica positivo-negativa (Tipo A, 25%) o invertida profunda y simétrica (Tipo B, 75%) sin ondas Q ni pérdida de R. En el patrón de De Winter, las derivaciones V1–V6 exhiben un descenso ascendente del punto J de 1–3 mm que desemboca directamente en ondas T altas, picudas y simétricas, frecuentemente acompañado de una elevación discreta (0.5–1 mm) del ST en aVR.',
      'El patrón de Aslanger exige tres condiciones simultáneas: elevación del ST aislada en DIII (sin elevación en DII ni aVF), descenso del ST en V4–V6 con onda T positiva terminal y elevación del ST mayor en V1 que en V2. Por último, en presencia de BRIHH o marcapasos, los criterios de Sgarbossa modificados por Smith son positivos si hay ↑ST concordante ≥ 1 mm, ↓ST concordante ≥ 1 mm en V1–V3, o ↑ST discordante cuya amplitud supera el 25% de la onda S precedente (relación ST/S ≤ −0.25).',
    ],
    differentialParagraphs: [
      'Un error peligroso frente al síndrome de Wellens es interpretar la desaparición del dolor torácico junto con las ondas T negativas en V2–V3 como una "angina estable resuelta" o un cambio crónico inespecífico, enviando al paciente a casa o programando una prueba de esfuerzo. Someter a ejercicio a un paciente con estenosis crítica proximal de la arteria descendente anterior puede desencadenar un infarto anterior masivo o muerte súbita durante la ergometría.',
      'Igualmente, el patrón de De Winter debe distinguirse de las ondas T picudas de la hiperkalemia o la hipertrofia ventricular izquierda: en la hiperkalemia el QT tiende a acortarse y falta el descenso ascendente del punto J en V1–V6 junto con el cuadro anginoso agudo; en la HVI la repolarización es asimétrica y estable respecto a trazados anteriores.',
    ],
    clinicalConductParagraphs: [
      'El patrón de De Winter, el patrón de Aslanger y un criterio de Sgarbossa-Smith positivo representan oclusión coronaria aguda en curso exactamente igual que un IAMCEST tradicional: requieren doble antiagregación, anticoagulación según protocolo y activación inmediata de hemodinamia para angioplastia primaria sin esperar resultados tardíos de troponina.',
      'Por su parte, el paciente con patrón de Wellens suele encontrarse asintomático al momento del ECG porque su trombo se lisó parcialmente de forma espontánea; sin embargo, la arteria descendente anterior proximal sigue críticamente estenosada e inestable. Debe ingresar monitorizado con tratamiento antitrombótico completo para coronariografía urgente-preferente, prohibiendo terminantemente cualquier prueba de provocación de isquemia con esfuerzo físico o estrés farmacológico.',
    ],
    clinicalPearl:
      'El paciente con síndrome de Wellens llega tranquilo y "ya sin dolor" tras una crisis anginosa en casa; su placa en la DA proximal está a punto de re-ocluirse por completo. Nunca lo mandes a prueba de esfuerzo: necesita cateterismo.',
    checkQuestion:
      '¿Qué hallazgos definen al patrón de De Winter y qué criterio proporcional introdujo Smith en los criterios de Sgarbossa para BRIHH?',
    checkAnswer:
      'El patrón de De Winter se caracteriza por descenso del punto J y segmento ST de 1–3 mm con pendiente ascendente que continúa en ondas T altas, picudas y simétricas en V1–V6 (a menudo con discreto ↑ST en aVR). El criterio de Smith sustituyó la regla rígida de ≥ 5 mm por la proporcionalidad ST/S ≤ −0.25: una elevación discordante del ST que alcance al menos el 25% de la profundidad de la onda S indica oclusión coronaria aguda.',
    steps: [
      {
        id: 'omi_1',
        title: 'Síndrome de Wellens (Tipos A y B en V2–V3)',
        detail:
          'Se registra cuando el dolor torácico ya cedió y traduce reperfusión espontánea temporal tras una suboclusión crítica de la arteria descendente anterior proximal. El Tipo A (25%) muestra ondas T bifásicas con deflexión inicial positiva y final negativa; el Tipo B (75%) exhibe ondas T invertidas profundas y simétricas sin ondas Q.',
        ecgLink: 'T bifásica (+/−) o T (−) profunda en V2–V3 · Contraindicada ergometría',
        tone: 'amber',
      },
      {
        id: 'omi_2',
        title: 'Patrón de De Winter (oclusión proximal aguda de DA)',
        detail:
          'Presente en alrededor del 2% de las oclusiones proximales de la descendente anterior, a menudo permanece estático sin evolucionar rápido a elevación clásica del ST. Combina depresión ascendente del ST de 1 a 3 mm desde el punto J con ondas T gigantes simétricas en precordiales y ligera elevación del ST en aVR.',
        ecgLink: '↓ST ascendente 1–3 mm + T picuda simétrica V1–V6 (+ ↑ST aVR)',
        tone: 'rose',
      },
      {
        id: 'omi_3',
        title: 'Patrón de Aslanger y criterios de Sgarbossa-Smith',
        detail:
          'Aslanger delata una oclusión coronaria derecha inferior combinada con enfermedad crítica multivaso mediante ↑ST limitado a DIII, ↓ST en V4–V6 con T positiva y ST en V1 > V2. Sgarbossa-Smith desenmascara oclusión bajo BRIHH o marcapasos usando concordancia ≥ 1 mm o relación ↑ST/S ≤ −0.25.',
        ecgLink: 'Aslanger (↑ST DIII + ↓ST V4–V6) · Smith (ST/S ≤ −0.25)',
        tone: 'emerald',
      },
    ],
  },

  path_svg_vt_vs_svt_brugada: {
    openingConcept:
      'Ante toda taquicardia regular de complejo QRS ancho, la regla de seguridad clínica es clara: no intentes adivinar si podría ser supraventricular; aplica el algoritmo de Brugada de 4 pasos para demostrar si es taquicardia ventricular.',
    introParagraphs: [
      'Una taquicardia regular con complejos QRS ≥ 120 ms representa una de las decisiones más tensas en la sala de emergencias, ya que alrededor del 80% de todos los casos en población general —y más del 90% cuando existe antecedente de infarto previo o miocardiopatía estructural— corresponden a taquicardia ventricular (TV).',
      'Tratar erróneamente una TV pensando que se trata de una taquicardia supraventricular conducida con aberrancia puede llevar al colapso hemodinámico inmediato si se administran fármacos vasodilatadores o bloqueadores nodales como el verapamilo. Esta lámina presenta de manera visual el clásico algoritmo secuencial de Brugada en cuatro pasos sobre las precordiales V1–V6.',
    ],
    mechanismParagraphs: [
      'Cuando una taquicardia nace por encima de los ventrículos (TSV) y desciende con bloqueo de rama preexistente o aberrancia funcional, el impulso utiliza al menos parcialmente la vía rápida del sistema His-Purkinje en el ventrículo no bloqueado. Por ello, la primera porción del complejo QRS conserva una inscripción rápida y limpia desde el inicio de la onda R hasta el fondo de la S.',
      'Por el contrario, la taquicardia ventricular se origina en circuitos de reentrada dentro de una cicatriz isquémica o miocardio ventricular enfermo, completamente al margen de la red de Purkinje. La onda eléctrica tiene que abrirse camino lentamente célula a célula durante los primeros milisegundos, ensanchando el tramo inicial del QRS (> 100 ms), orientando el vector de despolarización en direcciones inhabituales (concordancia total) y latiendo de forma divorciada de las aurículas.',
    ],
    keyLeads: 'Las seis derivaciones precordiales V1 a V6 evaluadas de forma secuencial estricta del Paso 1 al Paso 4.',
    ecgAnalysisParagraphs: [
      'El algoritmo de Brugada funciona como un filtro en cascada de alta sensibilidad (~99%): en cuanto un paso resulta positivo se detiene la evaluación y se diagnostica taquicardia ventricular. En el Paso 1 se revisan V1–V6 buscando complejos bifásicos RS; si NO existe ningún complejo RS en todas las precordiales (es decir, concordancia totalmente positiva R o totalmente negativa QS), el diagnóstico es TV. Si hay al menos un RS, se avanza al Paso 2 midiendo desde el inicio de la onda R hasta el punto más bajo (nadir) de la onda S: si en cualquier precordial supera 100 ms (> 2.5 cuadros pequeños), es TV.',
      'Si el intervalo R–S es ≤ 100 ms, en el Paso 3 se busca disociación auriculoventricular: ondas P independientes marchando más lentas que los QRS, latidos de captura (un impulso sinusal logra colarse y produce un QRS estrecho precoz) o latidos de fusión (morfología híbrida). Finalmente, si persiste la duda, el Paso 4 analiza la morfología clásica en V1–V2 y V6 según imite bloqueo de rama derecha o izquierda.',
    ],
    differentialParagraphs: [
      'El diagnóstico diferencial principal abarca cuatro grandes grupos: taquicardia ventricular monomorfa sostenida, taquicardia supraventricular con bloqueo de rama previo o aberrancia dependiente de frecuencia (fenómeno de Ashman o fase 3), taquicardia antidrómica mediada por una vía accesoria WPW (indistinguible morfológicamente de una TV en muchos trazados) y taquiarritmias asociadas a hiperkalemia severa o toxicidad farmacológica por bloqueadores de sodio.',
      'En el Paso 4, cuando la taquicardia tiene complejo predominantemente positivo en V1 (patrón tipo BRDHH), una pista visual infalible es el signo de las "orejas de conejo": si el primer pico es más alto que el segundo (R > r’, oreja izquierda más alta) o es monofásico en V1 junto con QS o relación R/S < 1 en V6, corresponde a TV. En cambio, una segunda oreja más alta (rSR’, oreja derecha más alta) con R > S en V6 apunta a TSV con aberrancia tipo BRDHH.',
    ],
    clinicalConductParagraphs: [
      'La prioridad absoluta ante cualquier taquicardia de QRS ancho no es la elegancia diagnóstica sino la estabilidad hemodinámica del paciente. Si existen signos de choque, hipotensión, dolor anginoso agudo, edema pulmonar o deterioro del estado de alerta, el tratamiento inmediato es la cardioversión eléctrica sincronizada previa sedoanalgesia breve.',
      'En el paciente estable debe realizarse un ECG completo de 12 derivaciones antes de intervenir y consultar trazados basales previos si existen. Si el algoritmo confirma TV o persiste duda razonable tras los cuatro pasos, trátala siempre como TV (amiodarona o procainamida IV según función ventricular y guías), evitando categóricamente el verapamilo o diltiazem empíricos; solo en ausencia de cardiopatía estructural y con diagnóstico seguro de TSV podría emplearse bloqueo nodal prudente.',
    ],
    clinicalPearl:
      'La presencia de un único latido de captura (QRS estrecho solitario que interrumpe la serie ancha) o de un latido de fusión confirma disociación AV y establece el diagnóstico de taquicardia ventricular con una especificidad prácticamente del 100%.',
    checkQuestion:
      'Si durante el Paso 4 del algoritmo de Brugada observas una morfología de "orejas de conejo" en V1, ¿cuál oreja más alta señala TV y cuál sugiere TSV aberrada?',
    checkAnswer:
      'Cuando la oreja izquierda (primer pico positivo, R > r’) es más alta que la derecha —y especialmente si V6 presenta patrón QS o relación R/S < 1— el diagnóstico es Taquicardia Ventricular. Si la oreja derecha es la más alta (rSR’ clásica) y V6 conserva R > S, sugiere TSV conducida con aberrancia tipo bloqueo de rama derecha.',
    steps: [
      {
        id: 'vt_1',
        title: 'Pasos 1 y 2: Ausencia de RS en V1–V6 e intervalo R–S > 100 ms',
        detail:
          'Primero verifica si todas las derivaciones precordiales tienen complejos puramente positivos (concordancia positiva R) o puramente negativos (concordancia negativa QS); la ausencia total de complejos RS diagnostica TV. Si existen complejos RS, mide desde el comienzo de la onda R hasta el fondo de la S: más de 100 ms (> 2.5 mm) demuestra propagación lenta fuera de Purkinje y confirma TV.',
        ecgLink: 'Sin RS en V1–V6 o intervalo inicio R → nadir S > 100 ms = TV',
        tone: 'rose',
      },
      {
        id: 'vt_2',
        title: 'Paso 3: Búsqueda activa de disociación auriculoventricular',
        detail:
          'Observa atentamente la tira de ritmo buscando muescas rítmicas (ondas P independientes) que deforman de manera irregular distintos puntos del ST o la onda T, a menor frecuencia que los ventrículos. Un latido aislado estrecho (captura sinusal) o híbrido (fusión) prueba de forma irrefutable que el foco ventricular es independiente de las aurículas.',
        ecgLink: 'Ondas P disociadas, capturas o fusiones = TV (~100% especificidad)',
        tone: 'amber',
      },
      {
        id: 'vt_3',
        title: 'Paso 4: Criterios morfológicos comparativos en V1 y V6',
        detail:
          'Si los tres primeros pasos fueron negativos, compara los extremos V1 y V6. En patrón tipo BRDHH favorece TV ver R monofásica o R > r’ en V1 junto con QS o R/S < 1 en V6; en patrón tipo BRIHH favorece TV una onda r inicial > 30 ms o muesca descendente en la S de V1 (> 60 ms al nadir) junto con qR o QS en V6.',
        ecgLink: 'Criterios morfológicos positivos en V1 y V6 → TV; si no → TSV aberrada',
        tone: 'emerald',
      },
    ],
  },

  arrhythmia_reentry: {
    openingConcept:
      'Casi todas las taquiarritmias paroxísticas de urgencias —fibrilación auricular, flutter auricular, taquicardia intranodal y circuitos por vías accesorias— no nacen de un foco celular que dispara rápido, sino de un cortocircuito eléctrico circulante llamado reentrada.',
    introParagraphs: [
      'Para comprender las arritmias rápidas más allá de memorizar trazados, resulta indispensable distinguir los dos grandes mecanismos que las generan: el automatismo anormal o actividad desencadenada (donde un grupo de células descarga impulsos de manera creciente como una fogata que se enciende) frente a la reentrada, donde una única onda eléctrica queda atrapada dando vueltas sin fin dentro de un circuito cerrado anatómico o funcional.',
      'Esta lámina comparativa ilustra las tres arquitecturas reentrantes más frecuentes de la práctica cardiológica diaria: las micro-reentradas múltiples y desorganizadas de la fibrilación auricular alrededor de las venas pulmonares, el gran bucle macro-reentrante del flutter auricular típico girando por el istmo cavotricuspídeo derecho y el microcircuito intranodal de doble vía en la taquicardia por reentrada nodal AV.',
    ],
    mechanismParagraphs: [
      'A diferencia de un impulso normal que nace en el nodo sinusal, despolariza todo el corazón y se extingue al encontrar tejido refractario detrás de sí, un circuito de reentrada perpetuo exige tres condiciones electrofisiológicas simultáneas. Primero, deben existir dos vías conectadas en sus extremos formando un asa cerrada con propiedades diferentes de velocidad y período refractario; segundo, un latido prematuro debe encontrar bloqueada temporalmente una de las vías (bloqueo unidireccional) y bajar solo por la otra.',
      'La tercera condición es crítica: la conducción a lo largo de la vía permeable debe ser suficientemente lenta como para dar tiempo a que la primera vía salga de su período refractario absoluto. Cuando el impulso da la vuelta y regresa por la rama inicialmente bloqueada, la encuentra nuevamente excitable, completa el círculo e inicia un bucle de alta frecuencia que se autoperpetúa de forma súbita hasta que un fármaco o una descarga rompen el circuito.',
    ],
    keyLeads: 'DII, DIII, aVF (para detectar ondas F en dientes de sierra) y V1 (mejor ventana para observar la actividad auricular y pseudo-r’).',
    ecgAnalysisParagraphs: [
      'Cada arquitectura de reentrada deja una firma precisa en el ECG. En la fibrilación auricular desaparecen por completo las ondas P coordinadas, la línea basal muestra una ondulación irregular continua de alta frecuencia (ondas f) y los complejos QRS se suceden con intervalos R–R totalmente irregulares e impredecibles debido al bombardeo errático sobre el nodo AV.',
      'En el flutter auricular típico, un solo circuito macro-reentrante gira a ~300 latidos por minuto alrededor del anillo tricuspídeo, dibujando ondas F uniformes y continuas "en dientes de sierra" en II, III y aVF sin línea isoeléctrica plana entre ellas; el nodo AV deja pasar habitualmente uno de cada dos impulsos (conducción 2:1 → frecuencia ventricular de ~150 lpm). En la taquicardia intranodal común (TRNAV), el circuito ocurre dentro del propio nodo AV: aurículas y ventrículos se activan casi simultáneamente, ocultando la onda P retrógrada al final del QRS como una pequeña pseudo-r’ en V1 o pseudo-S en cara inferior.',
    ],
    differentialParagraphs: [
      'El primer diagnóstico diferencial ante una taquicardia regular de QRS estrecho a ~150 lpm es distinguir entre taquicardia sinusal reactiva (fiebre, dolor, hipovolemia, TEP), taquicardia intranodal y un flutter auricular con bloqueo 2:1 en el que una de cada dos ondas F queda escondida dentro del complejo QRS o de la onda T.',
      'Una pista clínica muy valiosa es la forma de inicio y terminación: las arritmias por reentrada comienzan y terminan de manera abrupta (de un latido a otro, con sensación de golpe en el pecho o cuello), mientras que la taquicardia sinusal o las taquicardias automáticas muestran un fenómeno paulatino de aceleración ("calentamiento") y desaceleración progresiva según la causa subyacente.',
    ],
    clinicalConductParagraphs: [
      'El abordaje clínico sigue siempre una secuencia clara: primero evaluar estabilidad hemodinámica (cardioversión eléctrica sincronizada inmediata si hay choque, edema pulmonar, angina o síncope); segundo comprobar el ancho y regularidad del QRS. En taquicardias regulares de QRS estrecho estables, las maniobras vagales bien ejecutadas (Valsalva modificado) y la adenosina IV en bolo rápido interrumpen de golpe más del 90% de las TRNAV y TRAV.',
      'En el flutter auricular o la taquicardia auricular, la adenosina NO suele revertir la arritmia porque el circuito no depende del nodo AV, pero al frenar transitoriamente la conducción nodal desenmascara con claridad meridiana las ondas F en dientes de sierra durante unos segundos. En la fibrilación auricular y el flutter se prioriza además el control de frecuencia, la valoración del riesgo tromboembólico (CHA₂DS₂-VASc) antes de cardiovertir si lleva > 48 horas, y el tratamiento definitivo curativo mediante ablación por catéter del istmo cavotricuspídeo o aislamiento de venas pulmonares.',
    ],
    clinicalPearl:
      'Regla de oro del 150: toda taquicardia regular de complejo QRS estrecho con frecuencia ventricular clavada alrededor de 150 latidos por minuto debe considerarse un flutter auricular 2:1 (300 ÷ 2) hasta demostrar lo contrario mediante freno vagal o adenosina.',
    checkQuestion:
      '¿Qué tres ingredientes electrofisiológicos necesita un circuito de reentrada y qué diferencia a la respuesta a adenosina de una TRNAV frente a un flutter auricular?',
    checkAnswer:
      'Todo circuito de reentrada requiere: 1) dos vías conectadas con distinta refractariedad, 2) bloqueo unidireccional en una de ellas, y 3) conducción suficientemente lenta en la vía alterna para permitir la recuperación de la primera. Al administrar adenosina, la TRNAV suele cortarse y volver a ritmo sinusal porque el nodo AV forma parte del circuito; en el flutter auricular, en cambio, el nodo AV solo actúa como puente hacia los ventrículos, por lo que la adenosina frena el QRS unos segundos y revela limpiamente las ondas F en dientes de sierra.',
    steps: [
      {
        id: 'ree_1',
        title: 'Micro-reentradas caóticas múltiples (Fibrilación Auricular)',
        detail:
          'Múltiples frentes eléctricos desorganizados, disparados frecuentemente desde manguitos musculares en la desembocadura de las venas pulmonares, fragmentan la activación auricular en centenares de impulsos por minuto. El nodo AV filtra de forma aleatoria esa tormenta, produciendo latidos ventriculares completamente irregulares.',
        ecgLink: 'Ausencia de ondas P · Línea basal vibrátil (f) · R–R irregularmente irregular',
        tone: 'rose',
      },
      {
        id: 'ree_2',
        title: 'Macro-reentrada anatómica del istmo cavotricuspídeo (Flutter Auricular)',
        detail:
          'Un gran frente circular único gira de forma continua en sentido antihorario por la aurícula derecha entre la válvula tricúspide y las venas cavas a una frecuencia aproximada de 300 ciclos por minuto. Como las aurículas están despolarizándose sin pausa, la cara inferior dibuja dientes de sierra continuos sin línea plana.',
        ecgLink: 'Ondas F en dientes de sierra a ~300 lpm en II, III, aVF (frec. QRS ~150 lpm en 2:1)',
        tone: 'amber',
      },
      {
        id: 'ree_3',
        title: 'Reentrada intranodal de doble vía (TRNAV común)',
        detail:
          'El paciente posee dentro del mismo nodo AV una vía rápida y una vía lenta. Una extrasístole bloquea la vía rápida, baja lentamente por la vía lenta y asciende por la vía rápida activando aurículas y ventrículos casi simultáneamente, lo que oculta la onda P retrógrada pegada al final del QRS.',
        ecgLink: 'Taquicardia regular de QRS estrecho · Pseudo-r’ en V1 o pseudo-S inferior (RP < 70 ms)',
        tone: 'emerald',
      },
    ],
  },

  ischemia_coronary_occl: {
    openingConcept:
      'En el síndrome coronario agudo el tiempo es miocardio viable. El ECG de 12 derivaciones no solo confirma la oclusión arterial: narra en tiempo real la cronología del infarto desde el minuto cero y señala la arteria culpable.',
    introParagraphs: [
      'Cada minuto que una arteria coronaria epicárdica permanece ocluida por un trombo sobre una placa ateroesclerótica fisurada, una oleada progresiva de necrosis avanza desde el subendocardio —la capa más vulnerable por soportar mayor compresión sistólica y recibir la irrigación terminal— hacia el subepicardio, en el llamado fenómeno de frente de onda.',
      'Esta lámina médica integra la anatomía de la oclusión coronaria trombótica con la secuencia exacta de cambios eléctricos sobre el ECG: desde la aparición fugaz de ondas T hiperagudas en los primeros minutos, pasando por el ascenso convexo del segmento ST cuando la lesión alcanza todo el espesor parietal, hasta la consolidación de ondas Q patológicas si no se logra abrir a tiempo el vaso.',
    ],
    mechanismParagraphs: [
      'La falta súbita de oxígeno agota rápidamente las reservas intracelulares de ATP en los cardiomiocitos isquémicos, paralizando la bomba Na⁺/K⁺-ATPasa y activando canales de potasio sensibles a ATP (IK-ATP). El potasio se acumula fuera de la célula, el potencial de membrana en reposo se vuelve menos negativo que en el tejido vecino sano y se acorta la duración del potencial de acción.',
      'Esta diferencia de voltaje entre la zona sana y la zona isquémica crea "corrientes de lesión" continuas durante la diástole y durante la fase de meseta sistólica. Cuando la isquemia es transmural (afecta todo el grosor hasta el epicardio), el vector de lesión resultante apunta hacia el epicardio isquémico y hacia el electrodo colocado encima, elevando el segmento ST en las derivaciones que miran esa cara y deprimiéndolo de forma especular en la cara opuesta.',
    ],
    keyLeads: 'Evaluar ≥ 2 derivaciones anatómicas contiguas más las derivaciones opuestas para confirmar imagen recíproca en espejo.',
    ecgAnalysisParagraphs: [
      'El criterio clásico de IAMCEST exige elevación nueva del segmento ST en el punto J en al menos dos derivaciones anatómicamente contiguas (≥ 1 mm en todas las derivaciones salvo V2–V3, donde el umbral es ≥ 2 mm en hombres ≥ 40 años, ≥ 2.5 mm en hombres < 40 años y ≥ 1.5 mm en mujeres). La morfología suele ser convexa hacia arriba o rectificada, fusionándose en los casos graves con la onda T en forma de "lápida".',
      'La agrupación de derivaciones señala con gran precisión el territorio y arteria culpable: V1–V4 apunta a la descendente anterior (anterior/septal), DI, aVL y V5–V6 a la circunfleja o diagonal (lateral), y DII, DIII, aVF a la coronaria derecha o circunfleja dominante (inferior). Al mismo tiempo, observar el descenso del ST en la pared contraria (por ejemplo, descenso en DI y aVL durante un IAM inferior, o descenso inferior durante un IAM lateral/anterior) confirma el origen isquémico transmural.',
    ],
    differentialParagraphs: [
      'El error más grave es retrasar la reperfusión ante un trazado inicial que solo muestra ondas T hiperagudas antes de que suba el ST, o pasar por alto un infarto de la pared inferobasal ("posterior") que en las 12 derivaciones estándar se manifiesta únicamente como descenso del ST en V1–V3 con ondas R altas.',
      'Por otro lado, para evitar trombólisis o cateterismos innecesarios es vital comparar siempre con ECG previos y distinguir el IAMCEST de sus cuatro grandes simuladores: pericarditis aguda (elevación cóncava difusa con descenso del PR sin imagen recíproca), miocardiopatía de Takotsubo, aneurisma ventricular crónico tras infarto antiguo (elevación persistente del ST acompañada de Q profundas establecidas) y vasoespasmo coronario de Prinzmetal.',
    ],
    clinicalConductParagraphs: [
      'Toda persona con dolor torácico o equivalente anginoso debe tener un ECG de 12 derivaciones interpretado en menos de 10 minutos desde el primer contacto médico. Si el primer ECG no es concluyente pero persiste la sospecha clínica o el dolor continúa, deben repetirse trazados seriados cada 15–30 minutos para cazar la evolución dinámica de la lesión.',
      'Dos reglas técnicas cambian de inmediato la conducta en urgencias: primero, ante todo IAM inferior deben registrarse derivaciones derechas (V3R–V4R) antes de administrar nitratos o morfina, pues la extensión al ventrículo derecho vuelve al paciente dependiente de precarga y los nitratos pueden causar hipotensión severa; segundo, ante un descenso del ST en V1–V3 debe solicitarse V7–V9 en la espalda para confirmar oclusión posterior oculta. La apertura mecánica urgente (angioplastia primaria o fibrinólisis según ventana de tiempo) sigue siendo la medida con mayor impacto en la supervivencia.',
    ],
    clinicalPearl:
      'El descenso recíproco del segmento ST ("imagen en espejo") en las derivaciones opuestas es la huella dactilar que confirma oclusión coronaria transmural aguda y descarta casi por completo una pericarditis o repolarización precoz.',
    checkQuestion:
      '¿Cuál es la secuencia evolutiva clásica del infarto transmural desde el minuto cero y qué derivaciones ampliadas son obligatorias ante un IAM inferior o ante descenso del ST en V1–V3?',
    checkAnswer:
      'La cronología típica avanza de ondas T hiperagudas anchas y voluminosas (primeros minutos) a elevación convexa del ST (lesión transmural), seguida de aparición de ondas Q patológicas e inversión simétrica de ondas T (necrosis y evolución). En todo IAM inferior hay que registrar V3R–V4R para descartar compromiso del VD; ante descenso ST en V1–V3 deben registrarse V7–V9 para detectar un infarto posterior.',
    steps: [
      {
        id: 'isc_1',
        title: 'Trombo coronario agudo y mapeo anatómico del territorio culpable',
        detail:
          'La rotura de placa ocluye el flujo distal e interrumpe la nutrición celular en la región irrigada por ese vaso. Cada grupo de derivaciones funciona como una ventana directa sobre esa pared, permitiendo localizar la arteria responsable (DA, Cx o CD) y comprobar la presencia de descenso especular en la cara opuesta.',
        ecgLink: '↑ST en ≥ 2 derivaciones contiguas + ↓ST recíproco en pared opuesta',
        tone: 'rose',
      },
      {
        id: 'isc_2',
        title: 'De la onda T hiperaguda a la elevación convexa del ST',
        detail:
          'En los primeros minutos tras la oclusión, el acortamiento del potencial de acción subendocárdico genera ondas T altas, anchas y voluminosas. Poco después, el daño alcanza todo el grosor miocárdico y la corriente de lesión eleva el punto J y el segmento ST por encima de la línea isoeléctrica.',
        ecgLink: 'Ondas T hiperagudas de base ancha → ↑ST convexo en territorio culpable',
        tone: 'amber',
      },
      {
        id: 'isc_3',
        title: 'Consolidación de necrosis eléctrica y ondas Q patológicas',
        detail:
          'Si la arteria no se reperfunde a tiempo, los cardiomiocitos pierden excitabilidad y se vuelven eléctricamente silenciosos. El electrodo situado frente a la escara registra entonces a través de una "ventana eléctrica" los vectores que se alejan hacia la pared sana opuesta, inscribiendo una onda Q profunda y ancha junto con inversión de la onda T.',
        ecgLink: 'Ondas Q patológicas (≥ 40 ms o ≥ 25% de R) + inversión simétrica de T',
        tone: 'sky',
      },
    ],
  },

  pacemaker_leads: {
    openingConcept:
      'Leer un ECG con marcapasos se reduce a verificar tres funciones esenciales en cada latido: si el dispositivo estimula cuando debe, si esa descarga logra capturar al miocardio y si escucha correctamente los latidos propios del paciente.',
    introParagraphs: [
      'Muchos estudiantes e incluso clínicos experimentados sienten respeto frente a un trazado con espículas de marcapasos, cuando en realidad obedece a reglas mecánicas y eléctricas muy lógicas. Esta lámina muestra el trayecto anatómico de los electrodos endocavitarios desde el generador subcutáneo hasta las cámaras cardíacas y explica el contraste clave entre la estimulación univentricular tradicional y la terapia de resincronización biventricular.',
      'Identificar la posición anatómica de los cables a través de la morfología del complejo QRS permite detectar en segundos si el dispositivo funciona en modo normal (AAI, VVI o DDD), si existe una complicación mecánica como desplazamiento o perforación de un cable, o si el paciente está sufriendo un fallo potencialmente mortal de captura o sensado.',
    ],
    mechanismParagraphs: [
      'Un marcapasos moderno monitorea de forma continua el electrocardiograma intracavitario mediante el mismo electrodo que estimula. Mientras el corazón propio del paciente late por encima de la frecuencia mínima programada, el generador permanece inhibido para ahorrar batería y respetar la fisiología natural. Cuando vence el intervalo de escape sin detectar actividad intrínseca, descarga un pulso eléctrico de pocos milisegundos (espícula).',
      'Cuando el cable ventricular se aloja en la posición clásica del ápex del ventrículo derecho, la señal nace en el extremo derecho inferior y viaja lentamente célula a célula hacia el ventrículo izquierdo y hacia arriba, dibujando un patrón idéntico al de un bloqueo de rama izquierda (negativo en V1 e inferior). En cambio, en la resincronización biventricular (TRC) o en la estimulación moderna del área de la rama izquierda, el ventrículo izquierdo se activa directamente a la vez que el derecho, estrechando el QRS y corrigiendo la asincronía mecánica.',
    ],
    keyLeads: 'DII y tira de ritmo (para visualizar mejor espículas bipolares pequeñas) y V1–V6 (para determinar el sitio anatómico de captura).',
    ecgAnalysisParagraphs: [
      'Para evaluar sistemáticamente un marcapasos aplica la regla de las tres letras del código NBG (cámara estimulada, cámara sensada, respuesta) y revisa tres parámetros. Primero, la estimulación: observa si cada espícula auricular va seguida de una onda P (estimulación auricular) y si cada espícula ventricular precede de inmediato a un complejo QRS ancho (captura ventricular). Ten en cuenta que los cables bipolares modernos emiten espículas muy finas y pequeñas que a veces apenas se ven en algunas derivaciones.',
      'Segundo, verifica el sensado: tras un latido propio del paciente, el marcapasos debe resetear su reloj interno y esperar un nuevo ciclo completo sin descargar encima del QRS ni durante el período vulnerable de la onda T (lo cual sería un fallo de infrasensado peligroso por riesgo de fenómeno R sobre T). Tercero, observa la polaridad en V1: un cable en ápex de VD da QRS predominantemente negativo en V1; una resincronización biventricular exitosa produce típicamente una onda R dominante positiva en V1 y un QRS notablemente más estrecho.',
    ],
    differentialParagraphs: [
      'Las disfunciones del marcapasos se agrupan en tres patrones bien diferenciados. El fallo de captura aparece como una espícula nítida seguida de una línea isoeléctrica plana sin onda P ni complejo QRS detrás (por desplazamiento del cable, umbral elevado tras isquemia, hiperkalemia grave o agotamiento de batería). El fallo de salida ocurre cuando la frecuencia del paciente cae por debajo del límite programado y ni siquiera aparece espícula (por fractura de cable, desconexión o sobresensado de miopotenciales).',
      'Además, un reto clásico en urgencias es el paciente portador de marcapasos que consulta por dolor torácico. Dado que la estimulación desde el ápex del VD reproduce la discordancia secundaria de un bloqueo de rama izquierda, no se pueden aplicar los criterios simples de IAMCEST: deben usarse los criterios de Sgarbossa modificados por Smith (concordancia del ST ≥ 1 mm o proporción discordante ST/S ≤ −0.25).',
    ],
    clinicalConductParagraphs: [
      'Ante un fallo de captura o de salida en un paciente dependiente de marcapasos con bradicardia extrema o síncope, debe iniciarse de inmediato estimulación transcutánea de respaldo, corregir causas metabólicas rápidas (como una hiperkalemia que eleva el umbral de captura) o fármacos antiarrítmicos clase I, y contactar con electrofisiología para reprogramación o recolocación urgente del electrodo.',
      'La aparición súbita de estimulación positiva en V1 (patrón de BRDHH) en un paciente que antes tenía estimulación negativa en ápex de VD —cuando no es portador de resincronizador ni de cable en rama izquierda— es una bandera roja clínica: obliga a realizar radiografía de tórax y ecocardiograma urgente para descartar perforación del septo interventricular o de la pared libre del VD con migración del electrodo hacia cavidades izquierdas o pericardio.',
    ],
    clinicalPearl:
      'Un cable en el ápex del ventrículo derecho siempre aleja la electricidad de V1 generando un QRS negativo (patrón tipo BRIHH). Si ves un QRS estimulado positivo en V1 (tipo BRDHH) en un marcapasos monocameral o bicameral convencional, sospecha estimulación del VI por perforación septal o colocación accidental en seno coronario.',
    checkQuestion:
      '¿Qué significa encontrar en el ECG una espícula ventricular seguida inmediatamente de línea plana sin QRS y qué diferencia en V1 muestra la terapia de resincronización (TRC)?',
    checkAnswer:
      'Una espícula sin onda detrás indica fallo de captura ventricular (el pulso eléctrico se emitió, pero el miocardio no respondió debido a desplazamiento del cable, fibrosis, isquemia local, hiperkalemia o batería baja). En la TRC, la activación simultánea desde el seno coronario hacia el ventrículo izquierdo genera una onda R positiva prominente en V1 y un complejo QRS más estrecho que en la estimulación aislada del ápex del VD.',
    steps: [
      {
        id: 'pm_1',
        title: 'Estimulación auricular derecha (preservación de la sincronía AV)',
        detail:
          'Cuando el problema principal radica en el nodo sinoauricular con conducción AV intacta, el electrodo alojado en la orejuela derecha dispara una pequeña espícula seguida de una onda P de morfología estimulada, permitiendo que la contracción auricular llene eficazmente el ventrículo antes de la sístole.',
        ecgLink: 'Espícula seguida de onda P + QRS propio estrecho (modos AAI / DDD)',
        tone: 'sky',
      },
      {
        id: 'pm_2',
        title: 'Estimulación convencional del ápex del ventrículo derecho',
        detail:
          'El cable ventricular anclado en el ápex del VD despolariza primero la pared derecha e inferior y luego cruza lentamente hacia el ventrículo izquierdo y hacia la base. Por eso el vector principal se aleja de V1 y de la cara inferior, inscribiendo complejos QRS anchos negativos en V1 y en DII, DIII, aVF.',
        ecgLink: 'Espícula + QRS ancho negativo en V1 (patrón tipo BRIHH) y cara inferior',
        tone: 'emerald',
      },
      {
        id: 'pm_3',
        title: 'Resincronización biventricular (TRC) mediante tercer cable lateral',
        detail:
          'En pacientes con insuficiencia cardíaca y asincronía ventricular severa se añade un electrodo a través del seno coronario sobre la pared lateral del VI. Al estimular ambos ventrículos en paralelo, la despolarización se acorta y el vector desde la pared lateral hacia delante produce una onda R inicial clara en V1.',
        ecgLink: 'QRS más estrecho · Onda R prominente en V1 · Mejoría mecánica',
        tone: 'amber',
      },
    ],
  },

  channelopathies_ion: {
    openingConcept:
      'Las canalopatías cardíacas demuestran que un corazón anatómica y ecocardiográficamente perfecto puede generar arritmias letales por una mutación microscópica en un solo poro proteico de su membrana celular.',
    introParagraphs: [
      'Ante la muerte súbita inexplicada de un joven atleta o de un adulto sin enfermedad coronaria ni cardiopatía estructural aparente, la autopsia macroscópica convencional resulta con frecuencia normal ("autopsia blanca"). La causa reside a escala nanométrica en las proteínas transmembrana que regulan el paso milimétrico de iones sodio, potasio y calcio en cada latido.',
      'Esta lámina médica integra la biología molecular de la membrana del cardiomiocito con la expresión clínica en el electrocardiograma de superficie de las principales canalopatías hereditarias: el síndrome de QT largo (SQTL), el síndrome de Brugada, el síndrome de QT corto y la taquicardia ventricular polimórfica catecolaminérgica (CPVT).',
    ],
    mechanismParagraphs: [
      'Cada onda del ECG es la resultante de un delicado relevo entre corrientes iónicas despolarizantes (entrada de Na⁺ y Ca²⁺) y repolarizantes (salida de K⁺). En el síndrome de QT largo tipos 1 y 2, la pérdida de función en los canales de potasio IKs o IKr retrasa la fase 3 de repolarización; esa meseta prolongada permite que los canales de calcio tipo L se reactiven antes de tiempo y disparen posdespolarizaciones precoces capaces de iniciar Torsades de Pointes.',
      'Por el contrario, en el gen SCN5A del canal de sodio Nav1.5, distintas mutaciones provocan consecuencias opuestas: si la proteína falla y entra poco sodio aparece el síndrome de Brugada (gradiente en el tracto de salida derecho), mientras que si el canal no logra cerrarse del todo entra una corriente tardía continua de sodio que alarga el segmento ST y origina SQTL tipo 3. Finalmente, las mutaciones en los receptores de rianodina (RyR2) del retículo sarcoplásmico provocan fugas diastólicas de calcio bajo estrés adrenérgico, disparando posdespolarizaciones tardías en la CPVT.',
    ],
    keyLeads: 'DII y V5 (derivaciones estándar para medir con rigor el intervalo QT/QTc) junto con V1–V2 (fenotipo de Brugada).',
    ecgAnalysisParagraphs: [
      'La medición precisa del intervalo QT corregido (QTc) es el pilar diagnóstico más importante y donde más errores se cometen por lecturas automáticas imprecisas. Mide siempre desde el inicio del complejo QRS hasta el final real de la onda T en DII o V5 (usando el método de la tangente sobre la pendiente descendente máxima para no incluir ondas U pequeñas por error) y corrige para la frecuencia cardíaca; recuerda que por encima de 100 lpm la fórmula de Bazett sobreestima el QTc, siendo preferible Fridericia.',
      'Valores de QTc ≥ 480 ms en ausencia de causas secundarias establecen alta sospecha de SQTL (riesgo muy elevado de Torsades de Pointes por encima de 500 ms). Cada subtipo suele dejar además su propia huella morfológica: onda T ancha de inicio precoz en LQT1, onda T bífida o muescada de baja amplitud en LQT2, y un segmento ST largo y recto seguido de onda T tardía en LQT3. En cambio, un paciente con CPVT suele tener un ECG basal completamente normal en reposo que solo revela extrasístoles y TV bidireccional durante la ergometría.',
    ],
    differentialParagraphs: [
      'Antes de etiquetar una canalopatía hereditaria primaria es obligatorio descartar causas adquiridas y reversibles, mucho más frecuentes en la práctica hospitalaria. Decenas de fármacos de uso cotidiano (antiarrítmicos clases IA y III, macrólidos, fluoroquinolonas, antipsicóticos como haloperidol, antieméticos como ondansetrón y metadona) bloquean el canal IKr (hERG) e inducen un SQTL adquirido indistinguible del congénito, especialmente cuando se asocian a hipokalemia, hipomagnesemia o bradicardia.',
      'También debe recordarse que muchos síncopes en jóvenes con canalopatías son mal diagnosticados inicialmente como "epilepsia refractaria" o síncopes vasovagales benignos, porque la pausa circulatoria de una Torsades autolimitada provoca hipoxia cerebral transitoria con mioclonías convulsivas. Todo síncope desencadenado por natación, ejercicio físico intenso o ruidos súbitos (despertador) exige descartar inmediatamente LQT1, LQT2 o CPVT.',
    ],
    clinicalConductParagraphs: [
      'El manejo agudo de la Torsades de Pointes secundaria a QT largo consiste en administrar sulfato de magnesio intravenoso (2 g IV en bolo lento incluso con magnesemia normal, ya que estabiliza las corrientes de calcio y suprime las posdespolarizaciones precoces), corregir de inmediato el potasio sérico hacia el rango alto normal (4.5–5.0 mEq/L), retirar cualquier medicamento sospechoso y acelerar la frecuencia cardíaca mediante isoproterenol o sobreestimulación con marcapasos temporal si es bradicardia-dependiente en formas adquiridas.',
      'A largo plazo, el pilar farmacológico en SQTL (especialmente LQT1 y LQT2) y en la CPVT son los betabloqueadores no selectivos (nadolol o propranolol), junto con la evitación estricta de fármacos prohibidos (consulta sistemática en CredibleMeds o BrugadaDrugs), restricción competitiva individualizada según guías, estudio genético en cascada de familiares de primer grado e implante de DAI en supervivientes de paro o alto riesgo refractario.',
    ],
    clinicalPearl:
      'Cuando la frecuencia cardíaca supera los 100 lpm o baja de 60 lpm, la fórmula clásica de Bazett distorsiona la realidad (sobreestima el QTc en taquicardia y lo infraestima en bradicardia); usa la fórmula de Fridericia y traza la tangente al final de la onda T en DII o V5.',
    checkQuestion:
      '¿Qué canales están implicados en la mayoría de los síndromes de QT largo frente al síndrome de Brugada y cuál es la arritmia ventricular característica del SQTL?',
    checkAnswer:
      'Los tipos más frecuentes de SQTL (LQT1 y LQT2) se deben a pérdida de función en canales repolarizantes de potasio (IKs/IKr), mientras que el síndrome de Brugada y el LQT3 implican alteraciones opuestas en el canal de sodio Nav1.5 (SCN5A). La arritmia característica del QT largo es la Torsades de Pointes: una taquicardia ventricular polimórfica cuyos complejos QRS parecen girar helicoidalmente alrededor de la línea base y que suele desencadenarse tras una pausa larga seguida de un latido corto.',
    steps: [
      {
        id: 'ion_1',
        title: 'Canal rápido de sodio (Nav1.5 / gen SCN5A)',
        detail:
          'Gobierna la entrada masiva de sodio durante la fase 0. Si la mutación reduce su corriente aparece el síndrome de Brugada (gradiente en el TSVD); si impide su cierre completo persiste una corriente tardía de entrada de Na⁺ que prolonga el segmento ST generando SQTL tipo 3, con eventos arrítmicos típicos durante el sueño.',
        ecgLink: 'Brugada Tipo 1 en V1–V2 (pérdida) · ST largo con T tardía en LQT3 (ganancia)',
        tone: 'rose',
      },
      {
        id: 'ion_2',
        title: 'Canales de potasio repolarizantes (IKs y IKr / hERG)',
        detail:
          'La salida de potasio durante la fase 3 devuelve la membrana al reposo. Su bloqueo genético o farmacológico alarga la duración del potencial de acción, prolonga el intervalo QTc y predispone a reactivación de canales de calcio con posdespolarizaciones precoces que disparan Torsades de Pointes tras estrés físico (LQT1) o estímulos auditivos bruscos (LQT2).',
        ecgLink: 'QTc ≥ 480–500 ms · T ancha (LQT1) o bífida/muescada (LQT2)',
        tone: 'amber',
      },
      {
        id: 'ion_3',
        title: 'Canales de liberación de calcio (RyR2 y calsecuestrina)',
        detail:
          'Durante la descarga adrenérgica del ejercicio o la emoción intensa, los receptores de rianodina mutados dejan escapar calcio diastólico desde el retículo sarcoplásmico, activando el intercambiador Na⁺/Ca²⁺ y desencadenando extrasístoles ventriculares polimórficas progresivas o TV bidireccional con ECG basal completamente normal en reposo.',
        ecgLink: 'ECG basal normal · TV bidireccional o polimórfica durante ejercicio (CPVT)',
        tone: 'sky',
      },
    ],
  },

  acls_defibrillation: {
    openingConcept:
      'La desfibrilación eléctrica no "arranca" un corazón inmóvil: detiene simultáneamente durante un instante todo el caos eléctrico de la fibrilación ventricular para apagar las reentradas y permitir que el nodo sinusal recupere el mando.',
    introParagraphs: [
      'En el paro cardiorrespiratorio extrahospitalario e intrahospitalario, la diferencia entre la vida y el daño neurológico irreversible se mide en segundos. Reconocer inmediatamente sobre el monitor si el ritmo observado pertenece al grupo de ritmos desfibrilables (fibrilación ventricular y taquicardia ventricular sin pulso) o no desfibrilables (asistolia y actividad eléctrica sin pulso) define todo el algoritmo de soporte vital avanzado.',
      'Esta lámina clínica ilustra la anatomía vectorial correcta para colocar los parches de desfibrilación —maximizar el flujo de corriente eléctrica a través de la mayor masa ventricular posible— y explica por qué la tecnología de onda bifásica combinada con compresiones torácicas casi continuas ha revolucionado las tasas de retorno de la circulación espontánea.',
    ],
    mechanismParagraphs: [
      'Durante una fibrilación ventricular coexisten decenas de frentes de onda reentrantes desorganizados girando a gran velocidad en distintas regiones del miocardio, impidiendo cualquier contracción coordinada y reduciendo el gasto cardíaco a cero. Para extinguir esa tormenta, una descarga bifásica hace circular corriente eléctrica entre ambos electrodos en dos fases secuenciales de polaridad invertida (habitualmente 120–200 J según fabricante), logrando alta eficacia con menor daño térmico miocárdico que las antiguas ondas monofásicas.',
      'El objetivo electrofisiológico es despolarizar de forma simultánea al menos al 75–90% de las fibras ventriculares, forzándolas a entrar todas al mismo tiempo en período refractario absoluto. Al desaparecer el tejido excitable donde propagarse, los circuitos de reentrada se apagan de golpe y, si el miocardio conserva suficiente energía ATP gracias a la RCP previa, el marcapasos natural más rápido (idealmente el nodo sinoauricular) reanuda el ritmo organizado.',
    ],
    keyLeads: 'Derivación rápida en monitor o palas acompañada SIEMPRE de comprobación de ausencia de pulso central en ≤ 10 segundos.',
    ecgAnalysisParagraphs: [
      'La fibrilación ventricular se presenta como un trazado totalmente caótico, sin ondas P, sin complejos QRS distinguibles ni ondas T definidas; según el estado energético del miocardio puede verse como oscilaciones amplias (FV gruesa, muy susceptible de responder a la descarga) o pequeñas vibraciones de baja amplitud (FV fina, que puede simular asistolia si la ganancia es baja). La TV sin pulso muestra complejos anchos rápidos organizados en paciente inconsciente y sin pulso.',
      'Por el contrario, la asistolia es una línea isoeléctrica plana continua (que obliga a verificar cables conectados, aumentar la ganancia y cambiar de derivación para descartar una FV fina oculta), mientras que la actividad eléctrica sin pulso (AESP) muestra cualquier ritmo organizado en pantalla que no genera contracción efectiva ni pulso palpable (causada por hipovolemia, hipoxia, neumotórax a tensión, taponamiento, tromboembolia o hiperkalemia).',
    ],
    differentialParagraphs: [
      'El falso positivo más frecuente en hospitalización es el artefacto de movimiento o temblor muscular (escalofríos intensos, enfermedad de Parkinson, cepillado de dientes o maniobras de fisioterapia torácica) que imita sobre la pantalla de telemetría una fibrilación o taquicardia ventricular alarmante. La regla de oro absoluta en reanimación es "tratar al paciente, nunca solo al monitor": si el paciente está despierto y hablando contigo, jamás se desfibrila.',
      'Asimismo, nunca debe confundirse una descarga no sincronizada (desfibrilación pura, reservada para FV, TV sin pulso y TV polimórfica inestable sin complejos claros) con la cardioversión sincronizada, donde el aparato espera detectar la cúspide de la onda R para evitar descargar durante el período vulnerable de la onda T e inducir accidentalmente una fibrilación ventricular iatrogénica.',
    ],
    clinicalConductParagraphs: [
      'Ante un paro cardíaco presenciado con FV o TV sin pulso, cada minuto de retraso en administrar el primer choque disminuye la probabilidad de supervivencia entre un 7% y un 10% si no se realiza RCP. Mientras el desfibrilador se carga deben mantenerse las compresiones torácicas continuas para preservar la presión de perfusión coronaria; una vez despejado el equipo y entregada la descarga, NO se pierde tiempo palpando el pulso ni mirando el monitor: se reanudan de inmediato las compresiones torácicas de alta calidad durante dos minutos completos.',
      'En caso de FV o TV sin pulso refractaria tras tres descargas, se administra adrenalina cada 3–5 minutos y amiodarona (o lidocaína) mientras se investigan agresivamente las causas reversibles (las 5 H y 5 T). En ritmos no desfibrilables (asistolia o AESP), la desfibrilación está contraindicada porque no existe caos reentrante que apagar y solo interrumpe las compresiones; el enfoque se centra en RCP de calidad, adrenalina precoz y reversión inmediata de la causa desencadenante.',
    ],
    clinicalPearl:
      'Nunca desfibriles una asistolia ni un monitor sin tocar al paciente primero: si los electrodos están sueltos o el paciente tiembla consciente, una descarga innecesaria causa daño grave; y tras cada choque real, reinicia compresiones al instante sin detenerte a buscar pulso.',
    checkQuestion:
      '¿Por qué tras entregar una descarga en FV debes reiniciar compresiones torácicas de inmediato antes de revisar el pulso y dónde se colocan los parches antero-laterales?',
    checkAnswer:
      'Aunque la descarga apague con éxito la fibrilación ventricular, el miocardio suele quedar temporalmente aturdido ("stunning" eléctrico-mecánico) y tarda varias decenas de segundos en generar presión arterial suficiente para palparse un pulso; reanudar la RCP 2 minutos perfunde las coronarias y consolida el ritmo. Los parches antero-laterales se colocan bajo la clavícula derecha (borde esternal) y en el 5.º–6.º espacio intercostal izquierdo sobre la línea axilar media.',
    steps: [
      {
        id: 'acls_1',
        title: 'Posición vectorial antero-lateral o antero-posterior óptima',
        detail:
          'El vector de corriente debe atravesar la mayor proporción posible de masa ventricular izquierda. En posición antero-lateral estándar, el parche derecho se coloca infraclavicular derecho junto al esternón y el izquierdo en la línea axilar media izquierda (5.º–6.º EIC, por debajo del pezón). En pacientes con dispositivos implantados debe respetarse al menos 8 cm de distancia del generador o usar posición antero-posterior.',
        ecgLink: 'Eje de corriente oblicuo desde base derecha hacia ápex ventricular izquierdo',
        tone: 'sky',
      },
      {
        id: 'acls_2',
        title: 'Descarga bifásica controlada y protocolo de seguridad',
        detail:
          'La corriente bifásica invierte su polaridad a mitad del pulso (típicamente 120–200 J según fabricante), logrando despolarizar eficazmente el miocardio con menor impedancia y menos necrosis térmica. Antes de descargar es obligatorio secar la piel húmeda, retirar parches transdérmicos de nitroglicerina y comprobar visualmente que ningún miembro del equipo ni fuente de oxígeno libre tocan al paciente.',
        ecgLink: 'Onda bifásica 120–200 J · Confirmar ritmo desfibrilable (FV / TVsp)',
        tone: 'rose',
      },
      {
        id: 'acls_3',
        title: 'Reseteo refractario global y reanudación inmediata de RCP',
        detail:
          'El choque coloca de manera sincrónica a casi todos los cardiomiocitos en período refractario absoluto, extinguiendo los circuitos de reentrada caóticos. Inmediatamente después, las compresiones torácicas continuas durante 2 minutos aportan el oxígeno y presión coronaria indispensables para que el corazón aturdido recupere contracción efectiva.',
        ecgLink: 'Extinción de FV/TVsp → RCP inmediata 2 min → Retorno de circulación espontánea',
        tone: 'emerald',
      },
    ],
  },

  electrophysiology_atlas: {
    openingConcept:
      'Antes de nombrar una sola arritmia o sospechar un infarto, el clínico experimentado mira siempre la esquina del papel electrocardiográfico: si la velocidad o el voltaje están alterados, un corazón sano puede parecer una emergencia mortal.',
    introParagraphs: [
      'El electrocardiograma estándar no es un dibujo artístico arbitrario, sino un registro gráfico milimétrico calibrado con precisión matemática internacional para que cualquier médico en el mundo mida exactamente los mismos milisegundos de tiempo y los mismos milivoltios de amplitud.',
      'Esta lámina docente sintetiza el vocabulario técnico fundamental del papel milimetrado, la interpretación del sello de calibración, los rangos normales de cada onda, segmento e intervalo en el adulto y el principio espacial de los dos planos ortogonales que permiten reconstruir en 3D la electricidad cardíaca a partir de 12 derivaciones.',
    ],
    mechanismParagraphs: [
      'El papel avanza horizontalmente a una velocidad estándar internacional de 25 milímetros por segundo. Como la cuadrícula está dividida en cuadros pequeños de 1 mm agrupados de cinco en cinco dentro de cuadros grandes de 5 mm, cada milímetro horizontal equivale exactamente a 40 milisegundos (0.04 segundos) y cada cuadro grande representa 200 milisegundos (0.20 segundos), de modo que cinco cuadros grandes suman un segundo completo.',
      'En el eje vertical se representa el voltaje eléctrico con una calibración estándar de 10 milímetros por cada milivoltio (10 mm/mV). Bajo esta ganancia normal, cada milímetro hacia arriba o hacia abajo traduce 0.1 mV, por lo que dos cuadros grandes completos equivalen exactamente a 1 milivoltio. Comprender ambas escalas transforma cualquier trazado en un instrumento cuantitativo exacto.',
    ],
    keyLeads: 'Sello de calibración al inicio o final de cada tira (rectángulo de 10 mm de alto × 5 mm de ancho a 25 mm/s y 10 mm/mV).',
    ecgAnalysisParagraphs: [
      'La lectura metódica profesional comienza siempre comprobando el sello de calibración antes de analizar las ondas. Si un técnico registró el trazado a 50 mm/s (el doble de velocidad), todos los intervalos se verán estirados al doble: un ritmo normal a 75 lpm parecerá una bradicardia a 37 lpm y un QRS fino de 80 ms aparentará un bloqueo de rama de 160 ms. Si la ganancia se redujo a la mitad (5 mm/mV, sello de solo 5 mm de altura), complejos normales simularán un bajo voltaje pericárdico.',
      'Una vez confirmada la calibración estándar, se miden los intervalos básicos con el compás caliper: onda P (< 120 ms de duración y < 2.5 mm de altura en DII), intervalo PR (120–200 ms, de 3 a 5 cuadros pequeños), complejo QRS (< 120 ms, habitualmente 70–100 ms), y el intervalo QT desde el inicio del QRS hasta el final de la T (QTc normal generalmente < 450 ms en hombres y < 460 ms en mujeres).',
    ],
    differentialParagraphs: [
      'Muchas confusiones en la interpretación rápida nacen de no diferenciar correctamente los términos "segmento" e "intervalo". Un segmento es una porción de línea entre dos ondas que NO incluye ninguna onda (como el segmento PR o el segmento ST, cuya desviación respecto al segmento TP basal define la lesión miocárdica); un intervalo incluye necesariamente al menos una onda completa junto con su segmento (como el intervalo PR, QRS o QT).',
      'Igualmente importante es verificar la línea isoeléctrica verdadera del trazado. Nunca tomes como referencia el segmento PR si sospechas pericarditis o taquicardia auricular (donde el PR puede estar deprimido por la onda Ta); el nivel cero real de referencia eléctrica del corazón en reposo es el segmento TP, entre el final de una onda T y el inicio de la siguiente onda P.',
    ],
    clinicalConductParagraphs: [
      'Integrar una lectura sistemática fija (Frecuencia → Ritmo → Eje → Ondas P / PR → QRS → Segmento ST / Onda T → QT) evita caer en el síndrome de "satisfacción de la búsqueda", donde tras detectar una extrasístole llamativa el clínico pasa por alto un QT peligrosamente prolongado o una elevación sutil del ST en aVL.',
      'En esta plataforma puedes reforzar esa disciplina usando el compás caliper digital directamente sobre las tiras de la Pizarra / Live para comprobar la regularidad milimétrica P–P y R–R, medir con precisión de milisegundos el intervalo PR o QRS y verificar criterios de elevación del ST con total rigor docente.',
    ],
    clinicalPearl:
      'Si miras el rectángulo de calibración y mide solo 5 mm de altura (mitad de ganancia) o si ves el texto "50 mm/s" impreso al pie, detente y corrige mentalmente las medidas antes de diagnosticar bajo voltaje, bradicardia o bloqueo de rama.',
    checkQuestion:
      'A calibración estándar (25 mm/s y 10 mm/mV), ¿qué representa exactamente un cuadro pequeño (1 mm) y un cuadro grande (5 mm) tanto en tiempo como en voltaje?',
    checkAnswer:
      'Horizontalmente (tiempo): 1 cuadro pequeño = 40 ms (0.04 s) y 1 cuadro grande = 200 ms (0.20 s), de modo que 5 cuadros grandes equivalen a 1 segundo (300 cuadros grandes = 1 minuto). Verticalmente (voltaje): 1 cuadro pequeño = 0.1 mV y 1 cuadro grande = 0.5 mV (10 mm = 1.0 mV).',
    steps: [
      {
        id: 'ep_1',
        title: 'Eje horizontal: tiempo, velocidad y cálculo de frecuencia',
        detail:
          'A velocidad estándar de 25 mm/s, cada segundo consume 25 cuadros pequeños (5 cuadros grandes) y un minuto completo abarca 1500 mm (300 cuadros grandes). De esa geometría nace la regla clásica para ritmos regulares: dividir 300 entre el número de cuadros grandes entre dos ondas R consecutivas, o 1500 entre los milímetros exactos.',
        ecgLink: '1 mm = 40 ms · 5 mm = 200 ms · PR 120–200 ms · QRS < 120 ms',
        tone: 'emerald',
      },
      {
        id: 'ep_2',
        title: 'Eje vertical: ganancia, amplitud y criterios de voltaje',
        detail:
          'A ganancia normal de 10 mm/mV, cada milímetro vertical representa 0.1 mV de potencial registrado en la superficie corporal. Esta escala estandarizada permite cuantificar con exactitud si una elevación del ST supera el umbral diagnóstico de 1–2 mm, si existe hipertrofia ventricular por criterios de Sokolow-Lyon o si la amplitud global cumple criterios de bajo voltaje.',
        ecgLink: '10 mm verticales = 1.0 mV · 1 mm = 0.1 mV · Verificar sello inicial',
        tone: 'amber',
      },
      {
        id: 'ep_3',
        title: 'Lectura vectorial espacial en dos planos ortogonales',
        detail:
          'Las 12 derivaciones observan un mismo evento eléctrico tridimensional desde dos planos perpendiculares: el plano frontal mediante las 6 derivaciones de extremidades (DI, DII, DIII, aVR, aVL, aVF) y el plano horizontal transversal mediante las 6 precordiales (V1–V6). Toda onda se inscribe positiva cuando el vector se acerca a la cámara positiva y negativa cuando se aleja.',
        ecgLink: 'Plano frontal (superior/inferior/izq/der) + Plano horizontal (ant/post)',
        tone: 'sky',
      },
    ],
  },

  conduction_system: {
    openingConcept:
      'El sistema específico de conducción es la orquesta eléctrica del corazón: garantiza que las aurículas se contraigan primero, introduce una pausa precisa para optimizar el llenado ventricular y dispara ambos ventrículos casi al unísono.',
    introParagraphs: [
      'A diferencia del músculo cardíaco ordinario cuya función primordial es generar fuerza mecánica contráctil, el tejido específico de conducción está altamente especializado en generar y propagar impulsos eléctricos a velocidades calibradas con precisión anatómica. Esta lámina recorre todo el circuito desde la aurícula derecha superior hasta las arborizaciones subendocárdicas del ápex ventricular.',
      'Entender la anatomía funcional de cada estación de este sistema —nodo sinoauricular, tractos internodales, nodo auriculoventricular, haz de His, ramas derecha e izquierda con sus fascículos y red de Purkinje— permite deducir por simple lógica fisiológica tanto el origen de cualquier ritmo sinusal o ectópico como la gravedad de los bloqueos a distintos niveles.',
    ],
    mechanismParagraphs: [
      'El marcapasos fisiológico dominante es el nodo sinoauricular (SA), situado en la desembocadura de la vena cava superior en la aurícula derecha. Sus células P poseen la pendiente de despolarización espontánea diastólica (fase 4) más rápida de todo el corazón (60–100 impulsos/min en reposo), lo que suprime por sobreestimulación ("overdrive suppression") a los marcapasos subsidiarios más lentos situados más abajo.',
      'Tras extenderse rápidamente por ambas aurículas a través de los fascículos internodales y del haz de Bachmann hacia la aurícula izquierda, la onda eléctrica queda obligada a cruzar un único estrecho puente a través del anillo fibroso: el nodo AV. Allí la velocidad se frena drásticamente (~0.05 m/s) por conducción lenta dependiente de calcio, dando tiempo a que la patada auricular llene los ventrículos. Inmediatamente al salir hacia el haz de His y las fibras de Purkinje, la velocidad se dispara a 2–4 m/s para activar simultáneamente ambos ventrículos de endocardio a epicardio.',
    ],
    keyLeads: 'DII y aVR (para comprobar la polaridad del eje de la onda P sinusal) junto con V1–V6 (progresión normal de activación ventricular).',
    ecgAnalysisParagraphs: [
      'Reconocer que un ritmo es verdaderamente sinusal exige dos comprobaciones visuales más allá de ver "una onda P antes de cada QRS": debido a que el nodo SA está arriba y a la derecha y el impulso baja hacia la izquierda y adelante, la onda P sinusal debe ser obligatoriamente positiva en DI, DII y aVF, y negativa (invertida) en la derivación del hombro derecho, aVR.',
      'Seguidamente, el intervalo PR constante entre 120 y 200 ms refleja el tiempo combinado de activación auricular más el retraso fisiológico en el nodo AV y el paso inicial por el sistema His-Purkinje. Finalmente, un complejo QRS estrecho (< 120 ms) y uniforme demuestra que el impulso bajó íntegro por el tronco común del haz de His y ambas ramas simultáneamente sin bloqueos periféricos.',
    ],
    differentialParagraphs: [
      'Si observas ondas P antes de cada QRS con frecuencia normal, pero la onda P resulta negativa en DII, DIII y aVF (o positiva en aVR), NO se trata de ritmo sinusal: el impulso está naciendo de un marcapasos ectópico auricular bajo o de la vecindad del seno coronario que despolariza las aurículas de abajo hacia arriba.',
      'Otro concepto fundamental es la jerarquía de rescate del automatismo cardíaco: si el nodo SA se detiene o se bloquea, las células de la unión AV asumen el mando a 40–60 lpm con QRS estrecho; si también falla la unión o existe bloqueo infra-His, solo quedan las fibras de Purkinje ventriculares disparando a 20–40 lpm con QRS ancho. Cuanto más abajo en la lámina nace el ritmo, menor es su frecuencia y menor su estabilidad eléctrica.',
    ],
    clinicalConductParagraphs: [
      'Distinguir el sitio anatómico del fallo eléctrico orienta inmediatamente el manejo clínico. Un paciente joven atleta en reposo puede presentar bradicardia sinusal fisiológica o bloqueo AV de primer grado / Wenckebach nocturno por hipertono vagal benigno sobre el nodo AV, sin necesitar más intervención que tranquilidad clínica.',
      'En contraste, un trastorno degenerativo o isquémico que lesiona las porciones distales del sistema (bloqueo bifascicular progresivo o bloqueo AV de segundo grado Mobitz II a nivel del haz de His y ramas) conlleva riesgo inminente de progresión súbita a bloqueo AV completo con asistolia ventricular, por lo que requiere vigilancia estrecha y frecuentemente implante de marcapasos definitivo aunque el paciente aún haya tenido síntomas breves.',
    ],
    clinicalPearl:
      'Comprueba siempre dos derivaciones en 2 segundos antes de escribir "ritmo sinusal": la onda P debe ser positiva en DII y negativa en aVR. Una P positiva en aVR indica ritmo auricular ectópico o inversión de cables.',
    checkQuestion:
      '¿Qué doble función fisiológica vital cumple el retraso de conducción en el nodo auriculoventricular y qué frecuencias intrínsecas tienen las tres estaciones de marcapasos?',
    checkAnswer:
      'El retraso fisiológico en el nodo AV permite: 1) sincronía mecánica para que las aurículas completen la sístole y llenen los ventrículos antes de que estos se contraigan, y 2) conducción decremental protectora que impide que frecuencias auriculares caóticas de 300–500 lpm (como en la FA) pasen directamente a los ventrículos. Las frecuencias de escape decrecen en escalera: nodo SA 60–100 lpm, unión AV 40–60 lpm y red de Purkinje ventricular 20–40 lpm.',
    steps: [
      {
        id: 'cond_1',
        title: 'Nodo sinoauricular y propagación auricular',
        detail:
          'Alojado en el techo lateral de la aurícula derecha, el nodo SA inicia cada latido espontáneamente y envía el frente de onda hacia abajo, izquierda y adelante activando primero la aurícula derecha y enseguida la izquierda vía haz de Bachmann.',
        ecgLink: 'Onda P sinusal positiva en DI, DII, aVF y negativa en aVR (< 120 ms)',
        tone: 'emerald',
      },
      {
        id: 'cond_2',
        title: 'Nodo auriculoventricular y tronco del haz de His',
        detail:
          'Constituye la única puerta fisiológica de cruce a través del esqueleto fibroso aislante. Su conducción lenta dependiente de calcio genera el segmento isoeléctrico del PR mientras se vacían las aurículas, y frena ritmos rápidos peligrosos gracias a su propiedad decremental.',
        ecgLink: 'Intervalo PR normal: 120 a 200 ms (3 a 5 cuadros pequeños)',
        tone: 'amber',
      },
      {
        id: 'cond_3',
        title: 'Ramas derecha/izquierda, fascículos y red de Purkinje',
        detail:
          'Desde el septo superior el impulso acelera hasta 2–4 m/s distribuyéndose por la rama derecha, los fascículos anterior y posterior izquierdos y la malla subendocárdica de Purkinje, despolarizando casi de golpe toda la masa muscular ventricular.',
        ecgLink: 'Complejo QRS estrecho y sincrónico (< 120 ms)',
        tone: 'sky',
      },
    ],
  },

  cardiac_vectors: {
    openingConcept:
      'Memorizar formas de onda en cada una de las 12 derivaciones falla ante el primer caso complejo; si entiendes la dirección espacial de los vectores eléctricos, puedes deducir cómo se verá cualquier derivación sin memorizar.',
    introParagraphs: [
      'En cada milisegundo del ciclo cardíaco, millones de pequeñas cargas positivas y negativas avanzan simultáneamente por las distintas paredes del corazón. La suma física instantánea de todas esas corrientes constituye un vector eléctrico resultante que tiene magnitud (voltaje en milivoltios) y dirección en el espacio tridimensional.',
      'Esta lámina conecta la fisiología de los dipolos con el famoso sistema hexaxial de Bailey en el plano frontal: las seis derivaciones de extremidades (DI a 0°, DII a +60°, aVF a +90°, DIII a +120°, aVR a −150° y aVL a −30°) actúan como seis cámaras fotográficas separadas cada 30 grados mirando exactamente el mismo fenómeno eléctrico.',
    ],
    mechanismParagraphs: [
      'La regla fundamental de la electrocardiografía vectorial es universal: cuando una onda de despolarización se acerca al polo positivo de una derivación, el registro dibuja una deflexión hacia arriba (positiva); cuando se aleja del polo positivo, inscribe una deflexión hacia abajo (negativa); y cuando avanza exactamente perpendicular (90°) al eje de esa derivación, dibuja una onda isodifásica donde la R y la S miden casi lo mismo.',
      'La despolarización ventricular normal se comprende con enorme claridad dividiéndola en dos grandes vectores consecutivos. El primero es un vector pequeño y breve (primeros 10–20 ms) que nace en el lado izquierdo del septo interventricular y cruza hacia la derecha y adelante. Inmediatamente después, el vector 2 domina ampliamente todo el registro: refleja la activación simultánea de ambas paredes libres, pero como el ventrículo izquierdo tiene casi el triple de masa muscular que el derecho, el vector apunta intensamente hacia abajo, la izquierda y ligeramente atrás.',
    ],
    keyLeads: 'DI (0°) y aVF (+90°) para ubicar el cuadrante en dos segundos; DII (+60°) para confirmar entre −30° y 0°.',
    ecgAnalysisParagraphs: [
      'El eje eléctrico medio del QRS en el plano frontal del adulto sano oscila entre −30° y +90°. Para calcularlo a pie de cama sin calculadora en menos de cinco segundos utiliza el método de los cuadrantes: mira primero DI y aVF. Si ambos son predominantemente positivos, el eje está en el cuadrante normal (0° a +90°). Si DI es positivo y aVF es negativo, el vector apunta arriba e izquierda: entonces desempatas mirando DII (que apunta a +60°, perpendicular a −30°); si DII es positivo el eje está aún en rango fisiológico (0° a −30°), pero si DII es negativo existe desviación patológica a la izquierda (< −30°).',
      'Si DI es negativo y aVF positivo, el eje está desviado a la derecha (+90° a +180°); y si ambos son negativos, existe desviación extrema ("en tierra de nadie", −90° a ±180°, muy típica de la taquicardia ventricular). Para mayor exactitud, busca entre las seis derivaciones de extremidades la que sea más isodifásica (R ≈ S): el eje eléctrico apunta exactamente perpendicular (±90°) a esa derivación hacia el lado de las derivaciones más positivas.',
    ],
    differentialParagraphs: [
      'Una desviación del eje a la izquierda (< −30°) obliga a pensar en hemibloqueo anterior izquierdo (causa más frecuente, típicamente < −45° con patrón rS en II, III, aVF y qR en I, aVL), hipertrofia ventricular izquierda severa, infarto inferior antiguo (que deja sin fuerzas inferiores al vector y lo empuja arriba) o bloqueo de rama izquierda.',
      'Por su parte, una desviación del eje a la derecha (> +90°) orienta a hipertrofia ventricular derecha, sobrecarga pulmonar aguda o crónica (TEP, EPOC), hemibloqueo posterior izquierdo, infarto lateral antiguo o simplemente un niño/adulto muy delgado con corazón vertical. Antes de diagnosticar patología ante un eje derecho brusco en un adulto, verifica siempre en DI que la onda P no esté también invertida por inversión de cables de brazo derecho e izquierdo.',
    ],
    clinicalConductParagraphs: [
      'El cálculo sistemático del eje permite detectar trastornos de conducción fascicular ocultos tras un QRS todavía estrecho (< 120 ms). Así, descubrir un hemibloqueo anterior izquierdo nuevo junto con un bloqueo de rama derecha (bloqueo bifascicular) en un paciente con síncope eleva inmediatamente la sospecha de enfermedad avanzada del sistema His-Purkinje.',
      'Igualmente, durante la evaluación de una taquicardia de QRS ancho, verificar un eje eléctrico extremo en el cuadrante superior derecho (DI negativo y aVF negativo, llamado eje "noroeste" o de tierra de nadie) proporciona un argumento de peso extraordinario a favor de taquicardia ventricular, pues ninguna conducción normal o aberrada desde el nodo AV despolariza los ventrículos de ápex a base derecha.',
    ],
    clinicalPearl:
      'Cuando DI sea positivo y aVF sea negativo, la derivación DII actúa como el juez definitivo de la normalidad: si DII es positiva el eje está entre 0° y −30° (todavía normal); si DII es predominantemente negativa (patrón rS), el eje ya cruzó −30° y hay desviación patológica a la izquierda.',
    checkQuestion:
      '¿Qué representa el vector 1 septal en el plano horizontal (V1 vs V5–V6) y cómo calculas rápido el eje si DI es negativo y aVF positivo?',
    checkAnswer:
      'El vector 1 corresponde a la despolarización inicial del septo interventricular de izquierda a derecha y hacia adelante, generando la pequeña onda r inicial en V1–V2 y la fina onda q septal fisiológica en DI, aVL, V5–V6. Si DI es negativo y aVF positivo, el eje eléctrico está desviado a la derecha (+90° a +180°), debiendo comprobar primero la polaridad de la onda P en DI para descartar cables invertidos en los brazos.',
    steps: [
      {
        id: 'vec_1',
        title: 'Vector 1: despolarización inicial del septo interventricular',
        detail:
          'En los primeros 10 a 20 milisegundos de la activación ventricular, los primeros fascículos de la rama izquierda activan el tercio medio izquierdo del septo. La electricidad cruza hacia el lado derecho y hacia adelante, acercándose levemente a V1 y alejándose brevemente de V5–V6.',
        ecgLink: 'Pequeña onda r inicial en V1 · Onda q septal fina (< 40 ms) en DI, V5–V6',
        tone: 'sky',
      },
      {
        id: 'vec_2',
        title: 'Vector 2: masa dominante del ventrículo izquierdo',
        detail:
          'Inmediatamente después se despolarizan las paredes libres de ambos ventrículos. Al poseer el ventrículo izquierdo una pared tres veces más gruesa que el derecho, su enorme suma de dipolos dirige el vector principal hacia abajo, izquierda y atrás, dibujando grandes ondas R laterales y profundas ondas S en precordiales derechas.',
        ecgLink: 'Onda R alta dominante en DI, DII, V5–V6 · Onda S profunda en V1–V2',
        tone: 'emerald',
      },
      {
        id: 'vec_3',
        title: 'Proyección hexaxial y detección de hemibloqueos',
        detail:
          'Proyectar el vector resultante sobre el círculo de 360° de Bailey revela trastornos segmentarios incluso antes de que el QRS se ensanche. La interrupción del fascículo anterior izquierdo desvía bruscamente el eje por encima de −45° (HBAI), mientras que el fallo del fascículo posterior lo empuja más allá de +90° a +120° (HBPI).',
        ecgLink: 'Eje QRS normal: −30° a +90° · HBAI < −45° · HBPI > +90°',
        tone: 'amber',
      },
    ],
  },

  coronary_arteries: {
    openingConcept:
      'Cada derivación del ECG funciona como una ventana anatómica enfocada sobre una arteria coronaria específica. Correlacionar territorio eléctrico con el vaso culpable permite anticipar complicaciones mecánicas y bloqueos antes de llegar a la sala de hemodinamia.',
    introParagraphs: [
      'Aprender de memoria listas aisladas de derivaciones ("V1–V4 anterior, II–III–aVF inferior") resulta frágil cuando aparece un infarto combinado o una variante anatómica. Esta lámina tridimensional sobre la anatomía arterial cardíaca resuelve el problema mostrando exactamente por dónde descienden los tres grandes troncos epicárdicos —arteria descendente anterior, arteria circunfleja y arteria coronaria derecha— y qué pared miocárdica nutre cada uno.',
      'Conocer esta topografía vascular te permite algo mucho más valioso que localizar una lesión en un examen: te permite predecir al instante si un paciente tiene riesgo de choque cardiogénico extenso, de fallo agudo del ventrículo derecho sensible a la precarga, de bloqueo AV súbito o de insuficiencia mitral isquémica aguda.',
    ],
    mechanismParagraphs: [
      'El tronco común izquierdo se bifurca en la arteria descendente anterior (DA), que recorre el surco interventricular anterior irrigando los dos tercios anteriores del septo, la cara anterior y el ápex (aproximadamente 45–50% de toda la masa del ventrículo izquierdo), y la arteria circunfleja (Cx), que rodea el surco auriculoventricular izquierdo nutriendo la pared lateral alta y baja y, según dominancia, la cara inferobasal ("posterior").',
      'Por el lado opuesto, la arteria coronaria derecha (CD) nace del seno aórtico derecho, irriga todo el ventrículo derecho a través de ramas marginales agudas, nutre el nodo sinoauricular en el 60% de las personas y, en el 85% de la población (dominancia derecha), da origen a la arteria descendente posterior que irriga la cara inferior del VI y la arteria del nodo AV. Esa distribución vascular explica por qué los infartos inferiores se asocian tan a menudo a bradicardia vagal y bloqueos AV nodales transitorios.',
    ],
    keyLeads: 'V1–V4 (DA), DI/aVL/V5–V6 (Cx/Diagonal), II/III/aVF (CD o Cx dominante) más aVR y derivaciones ampliadas V3R–V4R y V7–V9.',
    ecgAnalysisParagraphs: [
      'En el territorio de la descendente anterior (V1–V4), la altura de los cambios aporta precisión anatómica: una oclusión proximal a la primera rama septal y primera diagonal produce elevación del ST extensa en V1–V6, DI y aVL (a menudo acompañada de descenso recíproco en II, III, aVF y bloqueo de rama derecha nuevo), mientras una lesión distal respeta V1 y aVL. En la cara inferior (DII, DIII, aVF), comparar DIII frente a DII revela el vaso culpable: si ↑ST en DIII > DII (con ↓ST en DI/aVL), señala coronaria derecha con alta probabilidad; si ↑ST en DII ≥ DIII (a menudo con elevación en V5–V6 o I/aVL), apunta a circunfleja.',
      'Recuerda dos zonas "eléctricamente silenciosas o engañosas" en las 12 derivaciones convencionales: la cara posterior/inferobasal irrigada por la circunfleja o CD distal (que se ve como un descenso especular del ST en V1–V3 con R alta, confirmado registrando V7–V9 en la espalda) y la isquemia crítica del tronco común izquierdo o enfermedad trivaso grave, donde aparece descenso difuso del ST en ≥ 6 derivaciones acompañado de elevación del ST en aVR (aVR > V1).',
    ],
    differentialParagraphs: [
      'Uno de los errores más frecuentes consiste en olvidar la existencia de dominancia coronaria izquierda (~10–15% de la población) o codominancia, donde la arteria circunfleja es la que da la descendente posterior e irriga la cara inferior. Asimismo, una DA muy larga que envuelve el ápex puede irrigar parte de la cara inferior distal y elevar simultáneamente el ST en V2–V4 y en DII, DIII, aVF.',
      'También debe recordarse que la derivación aVL mira muy alto hacia el territorio de la primera rama diagonal de la DA: ante un infarto inferior por coronaria derecha, un descenso sutil del ST en aVL suele ser el primer signo recíproco visible incluso antes de que la elevación en DIII sea evidente; inversamente, una elevación aislada en aVL y DI (infarto lateral alto) puede tener cambios recíprocos muy llamativos en DIII.',
    ],
    clinicalConductParagraphs: [
      'Identificar la arteria culpable en el primer ECG guía de inmediato la seguridad farmacológica a pie de cama. Ante cualquier IAM inferior —especialmente si la elevación del ST es mayor en DIII que en DII o si hay elevación concomitante en V1— debes sospechar oclusión proximal de la coronaria derecha con extensión al ventrículo derecho y solicitar derivaciones precordiales derechas (V3R–V4R).',
      'Si V4R muestra elevación del ST ≥ 1 mm, el ventrículo derecho está aturdido y depende críticamente de una presión de llenado alta para bombear hacia los pulmones: están contraindicados los nitratos y los diuréticos porque pueden precipitar hipotensión refractaria súbita, debiendo manejarse la hipotensión con bolos cuidadosos de cristaloides y reperfusión urgente. En el IAM anterior extenso por DA proximal, vigila estrechamente la aparición de bloqueos fasciculares/de rama y edema pulmonar agudo.',
    ],
    clinicalPearl:
      'En todo infarto inferior, mira a la vez DIII, DII y V4R: si el ST sube más en DIII que en DII (y baja en DI), la culpable es la coronaria derecha y debes registrar V4R antes de administrar un solo miligramo de nitroglicerina.',
    checkQuestion:
      '¿Qué patrón en las 12 derivaciones sugiere obstrucción del tronco común izquierdo (o equivalente grave) y cómo diferencias en el IAM inferior si la arteria culpable es CD o Cx?',
    checkAnswer:
      'La combinación de descenso horizontal/descendente del ST en ≥ 6–8 derivaciones (especialmente V4–V6, I, II) acompañada de elevación del ST ≥ 1 mm en aVR (con ↑ST aVR ≥ V1) sugiere isquemia subendocárdica crítica por tronco común izquierdo, DA proximal o enfermedad trivaso. En el IAM inferior, ↑ST en DIII > DII con ↓ST en DI/aVL señala coronaria derecha, mientras que ↑ST en DII ≥ DIII con compromiso lateral en V5–V6/DI/aVL favorece arteria circunfleja.',
    steps: [
      {
        id: 'cor_1',
        title: 'Arteria descendente anterior (DA) y ramas septales/diagonales',
        detail:
          'Recorre la cara anterior irrigando el septo anterior, pared anterior libre, ápex y parte derecha del haz de His. Su oclusión proximal amenaza casi la mitad de la masa ventricular izquierda, generando alto riesgo de choque cardiogénico, bloqueo de rama derecha nuevo o aneurisma apical.',
        ecgLink: 'V1–V2 (septal) · V3–V4 (anterior) · DI/aVL (diagonal) · V1–V6 (extenso)',
        tone: 'rose',
      },
      {
        id: 'cor_2',
        title: 'Arteria circunfleja (Cx) y territorio lateral / inferobasal',
        detail:
          'Rodea el borde izquierdo del corazón nutriendo la pared lateral y, en muchas anatomías, la cara posterior (inferobasal). Como ninguna de las 12 derivaciones estándar está colocada directamente en la espalda, la oclusión de la circunfleja es la causa principal de falsos negativos o de descenso aislado del ST en V1–V3.',
        ecgLink: 'DI, aVL, V5–V6 · ↓ST especular en V1–V3 (confirmar en V7–V9)',
        tone: 'amber',
      },
      {
        id: 'cor_3',
        title: 'Arteria coronaria derecha (CD), ventrículo derecho y nodo AV',
        detail:
          'Riega la aurícula derecha, el ventrículo derecho y en el 85% de los individuos origina la arteria descendente posterior para la cara inferior y la rama del nodo AV. Su oclusión proximal asocia infarto inferior con compromiso hemodinámico del VD y bradicardia o bloqueos AV.',
        ecgLink: 'DII, DIII, aVF (típicamente DIII > DII) · V3R–V4R si hay extensión al VD',
        tone: 'emerald',
      },
    ],
  },

  hypertrophy_chambers: {
    openingConcept:
      'Cuando un ventrículo bombea durante años contra hipertensión arterial, estenosis aórtica o presenta una miocardiopatía hipertrófica genética, engrosa sus paredes: en el ECG no solo aumentan los voltajes del QRS, sino que la repolarización muestra señales de sobrecarga ("strain").',
    introParagraphs: [
      'El electrocardiograma refleja de manera directa los cambios geométricos y el remodelado muscular del corazón frente a las sobrecargas crónicas de presión o volumen. Como contrasta esta lámina anatómica entre un corazón sano y las distintas formas de hipertrofia parietal, aumentar el grosor del miocardio altera tanto el tamaño de las fuerzas eléctricas como la velocidad a la que el frente de onda logra atravesar las capas subepicárdicas.',
      'Distinguir cuándo un voltaje alto responde a un tórax delgado juvenil frente a una verdadera hipertrofia patológica con sobrecarga sistólica —y diferenciar ese patrón de sobrecarga de un síndrome coronario agudo en evolución— es una de las habilidades más útiles de la consulta cardiológica y las guardias hospitalarias.',
    ],
    mechanismParagraphs: [
      'El engrosamiento de los cardiomiocitos en la hipertrofia ventricular izquierda (HVI) multiplica el número de dipolos eléctricos orientados hacia la izquierda y hacia atrás, incrementando la altura de la onda R en derivaciones laterales (I, aVL, V5, V6) y profundizando la onda S en precordiales derechas (V1, V2). Además, el trayecto eléctrico más largo desde el endocardio hasta el epicardio retrasa ligeramente el pico de la R (tiempo de deflexión intrinsecoide > 50 ms).',
      'Cuando la hipertrofia progresa, los vasos coronarios epicárdicos no crecen al mismo ritmo que la masa muscular y la presión diastólica elevada comprime el subendocardio. Esta isquemia relativa crónica retrasa la repolarización subendocárdica hasta invertir la dirección habitual entre endocardio y epicardio, generando el patrón de sobrecarga sistólica ("strain"): descenso asimétrico del ST con convexidad superior leve e inversión asimétrica de la onda T en derivaciones laterales.',
    ],
    keyLeads: 'V1, V2, V5, V6, DI, aVL y DIII para aplicar criterios de voltaje (Sokolow-Lyon / Cornell) y evaluar sobrecarga ST-T.',
    ecgAnalysisParagraphs: [
      'Para la hipertrofia ventricular izquierda se utilizan criterios de voltaje combinados con signos de repolarización (como la escala de Romhilt-Estes). Los dos índices de cabecera son Sokolow-Lyon (suma de S en V1 más la R más alta de V5 o V6 ≥ 35 mm, o R en aVL ≥ 11 mm) y el criterio de Cornell ajustado por sexo (R en aVL + S en V3 > 28 mm en hombres o > 20 mm en mujeres), que posee mayor sensibilidad en pacientes obesos.',
      'En la hipertrofia ventricular derecha (HVD), la gran masa del VI normalmente oculta al VD; por eso para diagnosticar HVD las fuerzas derechas deben volverse dominantes: relación R/S > 1 en V1 (o R ≥ 7 mm en V1), onda S profunda en V5–V6, desviación del eje eléctrico a la derecha (> +90° a +110°) y patrón de sobrecarga derecha (↓ST e inversión de T en V1–V3), habitualmente acompañado de crecimiento auricular derecho.',
    ],
    differentialParagraphs: [
      'El diagnóstico diferencial más crítico a pie de cama consiste en distinguir el patrón "strain" de la HVI frente a una isquemia miocárdica aguda en IAMSEST. El patrón de sobrecarga crónica es clásicamente asimétrico: el segmento ST desciende con pendiente suave y algo convexa hacia abajo hasta el vértice de una onda T invertida, que sube de manera rápida y abrupta hasta la línea basal. La isquemia aguda, en cambio, suele mostrar ondas T simétricas dinámicas que cambian con el dolor.',
      'En jóvenes deportistas y personas muy delgadas pueden aparecer criterios positivos de voltaje de Sokolow-Lyon por pura proximidad del corazón a la pared torácica sin hipertrofia patológica ni patrón strain. Por otro lado, ante ondas q muy profundas pero estrechas (< 40 ms, llamadas "en daga") en I, aVL y V5–V6, o ante ondas T negativas gigantes (> 10 mm) en V3–V6 en un joven o adulto con ECG sin HTA grave, sospecha siempre miocardiopatía hipertrófica septal asimétrica o apical (Yamaguchi).',
    ],
    clinicalConductParagraphs: [
      'Es indispensable recordar las limitaciones de sensibilidad del electrocardiograma: un ECG normal nunca descarta hipertrofia ventricular en pacientes con obesidad, EPOC o derrame pericárdico, ya que el tejido adiposo o el aire interponen resistencia eléctrica. Por tanto, la sospecha clínica o electrocardiográfica de hipertrofia obliga a confirmarla y cuantificarla con un ecocardiograma transtorácico para medir grosores parietales, función diastólica y descartar valvulopatía aórtica o miocardiopatía hipertrófica.',
      'Cuando un paciente con HVI conocida y patrón strain basal acude por dolor torácico agudo, el paso decisivo es conseguir un ECG previo para comparar la profundidad del ST y de la T: cualquier cambio dinámico respecto a su trazado basal, aparición de pseudonormalización de T o clínica anginosa activa debe manejarse como síndrome coronario agudo.',
    ],
    clinicalPearl:
      'En la hipertrofia ventricular izquierda, la presencia de patrón "strain" lateral (↓ST con T invertida asimétrica de descenso lento y ascenso brusco en V5–V6 y aVL) multiplica la especificidad diagnóstica por encima del 90% y se asocia a mayor riesgo cardiovascular.',
    checkQuestion:
      '¿Cómo diferencias el patrón "strain" de HVI de una onda T isquémica y qué significado tienen las ondas "q en daga" en derivaciones laterales?',
    checkAnswer:
      'El patrón strain de HVI muestra un descenso asimétrico (bajada gradual desde el punto J seguida de un ascenso rápido hacia la línea base) y permanece estable en el tiempo; las ondas T isquémicas suelen ser simétricas y cambian dinámicamente. Las ondas q estrechas (< 40 ms) y profundas "en daga" en DI, aVL, V5–V6 son características de la miocardiopatía hipertrófica septal asimétrica (por hipertrofia exagerada del vector septal inicial), no de necrosis.',
    steps: [
      {
        id: 'hyp_1',
        title: 'Hipertrofia ventricular izquierda (HVI) y sobrecarga sistólica ("strain")',
        detail:
          'El aumento concéntrico de la pared del VI potencia las fuerzas eléctricas hacia izquierda y atrás, elevando la amplitud en derivaciones laterales y profundizando la S en V1–V2. Cuando aparece isquemia relativa subendocárdica crónica, la repolarización se invierte de manera asimétrica en V5–V6, DI y aVL.',
        ecgLink: 'Sokolow-Lyon ≥ 35 mm · Cornell (>28 H / >20 M) · Strain en V5–V6 y aVL',
        tone: 'rose',
      },
      {
        id: 'hyp_2',
        title: 'Miocardiopatía hipertrófica septal y apical',
        detail:
          'El engrosamiento desproporcionado del septo interventricular potencia el vector septal inicial hacia la derecha, inscribiendo ondas q estrechas y muy profundas en las derivaciones laterales que imitan un infarto antiguo sin ser necrosis. La variante apical de Yamaguchi genera ondas T negativas gigantes simétricas en precordiales medias y laterales.',
        ecgLink: 'Ondas q estrechas "en daga" en DI, aVL, V5–V6 · T gigantes (−) en V3–V6',
        tone: 'amber',
      },
      {
        id: 'hyp_3',
        title: 'Hipertrofia ventricular derecha (HVD) por sobrecarga pulmonar o valvular',
        detail:
          'Para alterar el ECG de superficie, la presión crónica del ventrículo derecho (estenosis pulmonar, cardiopatías congénitas, hipertensión pulmonar grave) debe igualar o superar las fuerzas izquierdas. El vector global rota hacia delante y la derecha, invirtiendo la relación R/S en V1 y desviando el eje frontal más allá de +90°.',
        ecgLink: 'R/S > 1 en V1 (R ≥ 7 mm) · S profunda V5–V6 · Eje derecho > +90°',
        tone: 'sky',
      },
    ],
  },

  action_potential: {
    openingConcept:
      'El electrocardiograma de superficie es la sombra macroscópica de millones de potenciales de acción celulares ocurriendo simultáneamente. Unir las fases 0 a 4 con las ondas QRS, ST y T permite deducir al instante el efecto de cualquier electrolito o fármaco.',
    introParagraphs: [
      'A menudo se enseña la fisiología celular del potencial de acción cardíaco como un capítulo teórico desconectado de la lectura práctica de tiras en urgencias. Sin embargo, como demuestra gráficamente esta lámina paralela entre la curva milivoltio-tiempo de un cardiomiocito ventricular (arriba) y el complejo P-QRS-T simultáneo (abajo), cada tramo del electrocardiograma está gobernado por un canal iónico concreto.',
      'Cuando incorporas este mapa celular a tu razonamiento clínico, dejas de memorizar listas interminables de alteraciones electrolíticas y efectos de antiarrítmicos: simplemente piensas qué ion y qué fase se alteran para predecir en segundos qué ocurrirá con el QRS, el segmento ST, la onda T y el intervalo QT.',
    ],
    mechanismParagraphs: [
      'En reposo (fase 4), la célula ventricular mantiene un potencial cercano a −90 mV gracias a la alta permeabilidad basal al potasio (IK1) y al trabajo continuo de la bomba Na⁺/K⁺. Cuando llega el estímulo de la célula vecina y cruza el umbral, se abren de forma explosiva los canales rápidos de sodio Nav1.5 (fase 0), haciendo subir el voltaje hasta +20 mV en menos de dos milisegundos; la suma sincrónica de todas las fases 0 ventriculares construye el complejo QRS.',
      'Tras una breve muesca inicial por salida transitoria de potasio (fase 1, correspondiente al punto J), la célula entra en la fase 2 o meseta: durante unos 200 ms, la entrada lenta de calcio (canales tipo L) equilibra exactamente la salida de potasio. Como casi todo el ventrículo está en meseta al mismo voltaje sin gradientes internos, el ECG registra el segmento ST plano. Por último, se inactiva el calcio y aumenta masivamente la salida de potasio por canales IKr e IKs (fase 3), devolviendo la célula al reposo y dibujando la onda T.',
    ],
    keyLeads: 'Correlación global: QRS (Na⁺ fase 0), punto J (Ito fase 1), segmento ST (Ca²⁺ fase 2) y onda T / QT (K⁺ fase 3).',
    ecgAnalysisParagraphs: [
      'Observar qué segmento concreto del intervalo QT cambia revela de inmediato el trastorno iónico oculto. Cuando el calcio sérico baja (hipocalcemia), disminuye la entrada de Ca²⁺ en la fase 2, alargando la duración de la meseta sin tocar la velocidad de la fase 3: en el ECG aparece un intervalo QT largo a expensas de un segmento ST plano muy estirado seguido de una onda T normal. Exactamente al revés ocurre en la hipercalcemia, donde el segmento ST prácticamente desaparece y la onda T despega pegada al final del QRS (QTc corto).',
      'En cambio, cuando el problema está en el potasio bajo (hipokalemia), se inhibe la corriente IKr en fase 3: la onda T se aplana o se invierte, desciende ligeramente el segmento ST y emerge una prominente onda U positiva detrás de la T (a veces fusionándose con ella en un pseudolongamiento QT llamado intervalo QU). Y si una toxina o fármaco clase IC o antidepresivo tricíclico bloquea la fase 0 de sodio, el signo eléctrico dominante es el ensanchamiento progresivo del complejo QRS.',
    ],
    differentialParagraphs: [
      'Un error habitual es confundir una hipokalemia grave con un síndrome de QT largo puro cuando la onda T aplanada se fusiona con una onda U gigante simulando una T ancha tardía; verificar la presencia de descenso difuso del ST y ondas U prominentes en V2–V3 aclara el origen metabólico y previene Torsades de Pointes.',
      'Igualmente, el efecto digitálico terapéutico (la clásica "cubeta digitálica" con descenso cóncavo del ST en cuchara) refleja la inhibición parcial de la bomba Na⁺/K⁺-ATPasa que acorta la fase 2 y reduce la duración del QT, diferenciándose de una lesión isquémica por su concavidad característica y su presencia difusa sin dolor coronario.',
    ],
    clinicalConductParagraphs: [
      'Leer el ECG en clave celular acelera decisiones de rescate en toxicología y medicina crítica. Si un paciente intoxicado con antidepresivos tricíclicos presenta un QRS > 100–120 ms o una onda R alta terminal en aVR (> 3 mm), sabemos que la fase 0 de sodio está gravemente bloqueada: el tratamiento inmediato es alcalinización con bicarbonato sódico IV para desplazar el fármaco del canal Nav1.5 y corregir la acidosis.',
      'De forma análoga, ante pacientes con QT prolongado por hipokalemia e hipomagnesemia que desarrollan salvas de Torsades de Pointes, la reposición combinada de sulfato de magnesio IV y cloruro potásico corrige directamente el sustrato de la fase 3 y suprime las posdespolarizaciones precoces antes de que degeneren en fibrilación ventricular.',
    ],
    clinicalPearl:
      'Regla visual instantánea: la hipocalcemia estira la línea plana del segmento ST manteniendo una onda T normal (fase 2); la hipokalemia aplana la onda T, deprime el ST y hace crecer una onda U detrás (fase 3).',
    checkQuestion:
      '¿Qué fase del potencial de acción ventricular origina el segmento ST y por qué se ve isoeléctrico en el corazón sano?',
    checkAnswer:
      'La fase 2 (meseta contráctil), sostenida por el equilibrio eléctrico entre la entrada lenta de calcio (Ca²⁺) y la salida de potasio (K⁺). Se ve como una línea plana isoeléctrica porque durante esos milisegundos prácticamente todas las células ventriculares están despolarizadas al mismo potencial eléctrico (~0 mV), sin existir diferencias de voltaje significativas entre regiones.',
    steps: [
      {
        id: 'ap_1',
        title: 'Fase 0: Apertura rápida de canales de sodio (Nav1.5)',
        detail:
          'Al alcanzarse el potencial umbral (~−70 mV), los canales rápidos de Na⁺ se abren masivamente en menos de un milisegundo invirtiendo la polaridad interna de la membrana. Toda alteración que bloquee esta fase (hiperkalemia moderada-grave, flecainida, tricíclicos) enlentece la conducción ventricular y ensancha directamente el QRS.',
        ecgLink: 'Origina el complejo QRS · Bloqueo de Na⁺ = ensanchamiento del QRS',
        tone: 'emerald',
      },
      {
        id: 'ap_2',
        title: 'Fase 2: Meseta contráctil de calcio (equilibrio Ca²⁺ / K⁺)',
        detail:
          'Los canales de calcio tipo L mantienen abierta la entrada de Ca²⁺ para acoplar la excitación eléctrica con la contracción de actina y miosina. Variaciones del calcio sérico acortan (hipercalcemia) o estiran notablemente (hipocalcemia) este tramo plano antes de que arranque la onda T.',
        ecgLink: 'Origina el segmento ST · Hipocalcemia alarga ST · Hipercalcemia lo borra',
        tone: 'sky',
      },
      {
        id: 'ap_3',
        title: 'Fase 3: Repolarización rápida por salida de potasio (IKr / IKs)',
        detail:
          'Al cerrarse los canales de calcio predomina la salida rápida de potasio, restableciendo la negatividad interior de −90 mV. Debido a que el epicardio repolariza antes que el endocardio, se crea un vector que inscribe una onda T normalmente positiva en la misma dirección que el QRS.',
        ecgLink: 'Origina la onda T y fija el fin del intervalo QT (afectado por K⁺ y fármacos)',
        tone: 'amber',
      },
    ],
  },

  anatomy_valves: {
    openingConcept:
      'El esqueleto fibroso donde se anclan las cuatro válvulas cardíacas no es solo un soporte mecánico: es el muro aislante eléctrico que separa aurículas y ventrículos, mientras las valvulopatías crónicas dejan su huella en la forma de la onda P.',
    introParagraphs: [
      'A primera vista, las válvulas mitral, tricúspide, aórtica y pulmonar parecen estructuras puramente hemodinámicas encargadas de asegurar el flujo sanguíneo en un solo sentido. Sin embargo, como muestra esta lámina anatómica del plano valvular visto desde la base cardíaca, los cuatro anillos valvares están fusionados por un armazón denso de colágeno llamado esqueleto fibroso del corazón.',
      'Ese tejido fibroso desempeña un doble papel decisivo en electrocardiografía: por un lado actúa como aislante eléctrico perfecto que obliga a toda señal auricular a pasar por el nodo AV; por otro lado, cualquier estenosis o insuficiencia valvular crónica aumenta primero la presión y el tamaño de la aurícula situada detrás de la válvula enferma, deformando la primera y la segunda mitad de la onda P.',
    ],
    mechanismParagraphs: [
      'Porque la aurícula derecha contiene al nodo sinoauricular, cada despolarización auricular normal comienza primero en la aurícula derecha (primeros 40–50 ms de la onda P) y alcanza poco después a la aurícula izquierda a través del haz de Bachmann (últimos 40–50 ms). La onda P que vemos en el electrocardiograma es, por tanto, la superposición de dos pequeñas ondas consecutivas correspondientes a cada aurícula.',
      'Si una enfermedad pulmonar crónica o una valvulopatía tricuspídea hipertrofia o dilata la aurícula derecha, la primera mitad de la onda P crece en voltaje y se vuelve alta y picuda sin alargar apenas su duración total, porque sigue terminando antes o a la vez que la izquierda. A la inversa, si una estenosis mitral o hipertensión crónica dilata la aurícula izquierda o retrasa la conducción interauricular, la segunda mitad tarda más en terminar, separando ambos picos y estirando la onda P en anchura y en componente negativo terminal.',
    ],
    keyLeads: 'DII (para medir la altura y duración total de la onda P) y V1 (para evaluar la deflexión inicial positiva y terminal negativa bifásica).',
    ecgAnalysisParagraphs: [
      'El crecimiento o sobrecarga auricular derecha (clásicamente llamada "P pulmonale") se diagnostica cuando la amplitud de la onda P alcanza o supera 2.5 mm en las derivaciones inferiores (DII, DIII, aVF), manteniendo una duración normal menor de 120 ms; en V1 puede aparecer una porción positiva inicial picuda > 1.5 mm.',
      'El crecimiento o sobrecarga auricular izquierda ("P mitrale") se expresa como una onda P prolongada ≥ 120 ms (≥ 3 cuadros pequeños) en DII con doble muesca en forma de "M" (separación entre picos ≥ 40 ms), acompañada en V1 de un componente negativo terminal ancho y profundo: si la parte negativa mide al menos 1 mm de ancho por 1 mm de profundidad (índice de Morris positivo), la especificidad para anomalía auricular izquierda supera el 90%.',
    ],
    differentialParagraphs: [
      'Un hallazgo muy relacionado con la P mitrale pero con significado propio es el bloqueo interauricular avanzado (síndrome de Bayés): por fibrosis del haz de Bachmann, el impulso sube primero por la aurícula derecha y solo consigue entrar en la aurícula izquierda de forma retrógrada desde abajo, dando ondas P ≥ 120 ms con morfología bifásica (+/−) en DII, DIII y aVF. Este patrón conlleva un altísimo riesgo de desarrollar fibrilación o flutter auricular y embolia cerebral.',
      'También es importante no diagnosticar crecimiento auricular derecho por una simple P ligeramente alta en DII durante una taquicardia sinusal adrenérgica (las catecolaminas sincronizan y elevan transitoriamente la onda P en los llamados "cambios pseudo-P pulmonale" que desaparecen al bajar la frecuencia cardíaca).',
    ],
    clinicalConductParagraphs: [
      'Detectar signos claros de sobrecarga auricular izquierda (índice de Morris positivo o P mitrale) en un paciente con disnea de esfuerzo, intolerancia al decúbito o palpitaciones obliga a explorar cuidadosamente un soplo diastólico de estenosis mitral o sistólico de insuficiencia mitral y solicitar ecocardiograma transtorácico para medir el volumen auricular indexado y la función valvular.',
      'Además, la dilatación auricular izquierda crónica remodela eléctricamente el tejido favoreciendo micro-reentradas alrededor de las venas pulmonares: si un paciente con P mitrale o síndrome de Bayés presenta palpitaciones intermitentes o ha sufrido un ictus criptogénico, debe realizarse búsqueda activa de fibrilación auricular paroxística mediante Holter prolongado.',
    ],
    clinicalPearl:
      'Recuerda la anatomía de la onda P en DII y V1 como dos mitades pegadas: el primer tramo pertenece a la aurícula derecha (crece en altura → P pulmonale ≥ 2.5 mm); el segundo tramo pertenece a la aurícula izquierda (crece en anchura y profundidad final negativa en V1 → P mitrale ≥ 120 ms).',
    checkQuestion:
      '¿Qué es el índice de Morris en la derivación V1 y por qué puede formarse una vía accesoria de WPW a través del plano valvular?',
    checkAnswer:
      'El índice de Morris evalúa la segunda porción (negativa) de la onda P bifásica en V1, que representa la activación posterior de la aurícula izquierda: es positivo si dura ≥ 40 ms (1 mm) y tiene profundidad ≥ 1 mm, indicando crecimiento/sobrecarga auricular izquierda. Si durante el desarrollo embrionario persiste un puentecillo muscular sin aislarse en el anillo fibroso de la válvula mitral o tricúspide, surge un haz accesorio (haz de Kent) capaz de producir preexcitación WPW.',
    steps: [
      {
        id: 'val_1',
        title: 'Sobrecarga auricular derecha (P pulmonale)',
        detail:
          'Al dilatarse o hipertrofiarse la aurícula derecha por hipertensión pulmonar, EPOC o valvulopatía tricuspídea, su componente inicial aumenta de amplitud vertical y se suma con el inicio del vector izquierdo formando una onda alta y puntiaguda sin ensanchar el total de la onda P.',
        ecgLink: 'Onda P picuda ≥ 2.5 mm en DII, DIII, aVF (duración < 120 ms)',
        tone: 'sky',
      },
      {
        id: 'val_2',
        title: 'Sobrecarga auricular izquierda (P mitrale e índice de Morris)',
        detail:
          'El aumento de presión transmitido desde la válvula mitral o un VI rígido dilata la aurícula izquierda, ubicada en posición posterior e izquierda. La segunda mitad de la onda P se retrasa generando una muesca en DII (≥ 120 ms) y se aleja de la cara anterior torácica produciendo un componente terminal negativo profundo en V1.',
        ecgLink: 'Onda P mellada ≥ 120 ms en DII · Terminal (−) ≥ 1×1 mm en V1',
        tone: 'amber',
      },
      {
        id: 'val_3',
        title: 'Función aislante del esqueleto fibroso y sus brechas anómalas',
        detail:
          'Los anillos de colágeno de las cuatro válvulas bloquean completamente el paso eléctrico fuera del haz de His para asegurar el retraso fisiológico en el nodo AV. Cuando quedan fibras musculares residuales cruzando alguno de estos anillos aparece una vía accesoria capaz de provocar preexcitación y taquicardias reentrantes.',
        ecgLink: 'Aislamiento normal = PR 120–200 ms · Brecha anómala = Onda delta / WPW',
        tone: 'emerald',
      },
    ],
  },

  cardiac_cycle: {
    openingConcept:
      'El ECG muestra actividad eléctrica, pero nunca garantiza contracción mecánica efectiva. Integrar cada onda eléctrica con la apertura y cierre valvular, los ruidos cardíacos y el flujo coronario explica por qué un monitor "bonito" puede coexistir con paro cardíaco (AESP).',
    introParagraphs: [
      'Un error clásico al comenzar a interpretar monitores en urgencias o terapia intensiva es asumir que la presencia de complejos QRS organizados en pantalla significa que el corazón está bombeando sangre al cerebro y a las coronarias. Esta lámina clásica estilo diagrama de Wiggers sincroniza en la misma línea temporal el trazado ECG con las curvas de presión ventricular, el volumen sanguíneo y los ruidos auscultatorios R1 y R2.',
      'Comprender exactamente qué evento mecánico ocurre milisegundos después de cada deflexión eléctrica permite entender por qué la fibrilación auricular descompensa gravemente la estenosis aórtica, por qué la taquicardia extrema induce isquemia miocárdica sin obstrucción coronaria y por qué el segmento TP es clave tanto para la perfusión del corazón como para medir correctamente el ST.',
    ],
    mechanismParagraphs: [
      'Gracias al acoplamiento excitación-contracción mediado por la entrada de calcio en la fase 2, todo fenómeno eléctrico precede en 20 a 50 milisegundos al fenómeno mecánico correspondiente. La onda P inicia la sístole auricular ("patada atrial"), responsable de aportar el último 20–25% del volumen telediastólico al ventrículo justo antes de cerrarse las válvulas mitral y tricúspide.',
      'El inicio del complejo QRS dispara la contracción ventricular: apenas la presión dentro del ventrículo supera a la auricular, se cierran bruscamente las válvulas mitral y tricúspide produciendo el primer ruido (R1), seguido de la fase de contracción isovolumétrica y la apertura aórtica/pulmonar para la eyección sistólica. Al llegar a la segunda mitad de la onda T, el ventrículo se relaja, cae la presión por debajo de la aorta y se cierran las válvulas sigmoideas generando el segundo ruido (R2) y dando paso a la diástole.',
    ],
    keyLeads: 'DII en monitor sincronizado con palpación de pulso arterial, oximetría plestimográfica y auscultación de R1 y R2.',
    ecgAnalysisParagraphs: [
      'Relacionar la línea del ECG con la mecánica explica la anatomía de los dos grandes tiempos del ciclo. La sístole mecánica ventricular abarca prácticamente desde el pico de la onda R (cierre AV = R1) hasta el final de la onda T (cierre aórtico y pulmonar = R2), coincidiendo temporalmente con la duración del intervalo QT eléctrico. Durante esa sístole el miocardio izquierdo se comprime con tanta fuerza que oblitera sus propias arterias intramurales.',
      'Por esa razón mecánica, el segmento TP —la diástole eléctrica y mecánica— adquiere un protagonismo vital doble: en primer lugar representa el período en que la musculatura izquierda relajada permite que la presión diastólica aórtica perfunda las arterias coronarias izquierdas; en segundo lugar funciona en el papel del ECG como la única línea isoeléctrica verdaderamente neutra para juzgar si el segmento ST está elevado o deprimido.',
    ],
    differentialParagraphs: [
      'La disociación más dramática entre electricidad y mecánica es la Actividad Eléctrica Sin Pulso (AESP): el ECG puede mostrar un ritmo sinusal casi normal o una bradicardia ordenada, pero el paciente está inconsciente y sin pulso carotídeo porque falta sangre (hemorragia masiva), falta llenado (taponamiento cardíaco o neumotórax a tensión), hay obstrucción mecánica (TEP masivo) o fallo contráctil metabólico extremo.',
      'De igual modo, en un paciente con estenosis aórtica severa o hipertrofia ventricular izquierda rígida que pierde repentinamente la onda P por entrada en fibrilación auricular, el fallo hemodinámico inmediato no se debe solo a la frecuencia alta sino a la pérdida súbita de la "patada auricular" al final de la diástole.',
    ],
    clinicalConductParagraphs: [
      'El conocimiento de esta curva de Wiggers tiene consecuencias directas en el control de la frecuencia cardíaca en urgencias: cuando un corazón se acelera a 160–180 lpm, el tiempo de sístole eléctrica (QT) apenas logra acortarse un poco, por lo que casi todo el recorte temporal recae sobre la diástole. Al desaparecer el tiempo diastólico, caen a la vez el llenado ventricular y el flujo coronario izquierdo, provocando angina e hipotensión.',
      'Asimismo, cuando auscultas un soplo y necesitas saber si es sistólico o diastólico sin confundir R1 con R2 en una taquicardia, palpar el pulso carotídeo o mirar el trazado ECG en el monitor resuelve el dilema al instante: el soplo que ocurre entre el QRS (R1) y el final de la onda T (R2) es sistólico; el que aparece tras la T hasta el siguiente QRS es diastólico.',
    ],
    clinicalPearl:
      'La sístole ventricular apenas cambia su duración con la frecuencia cardíaca; cuando un paciente entra en taquicardia extrema lo que desaparece es la diástole, dejando simultáneamente al ventrículo sin tiempo de llenado y a la arteria coronaria izquierda sin perfusión.',
    checkQuestion:
      '¿Con qué ondas del ECG coinciden los ruidos R1 y R2 y por qué las taquicardias muy rápidas precipitan isquemia subendocárdica aunque las coronarias estén sanas?',
    checkAnswer:
      'El primer ruido (R1, cierre mitral y tricuspídeo) coincide con el final del complejo QRS, y el segundo ruido (R2, cierre aórtico y pulmonar) coincide con el final de la onda T. Las taquicardias rápidas acortan desproporcionadamente la diástole (segmento TP), que es el momento principal en que se perfunden las arterias coronarias izquierdas, disparando a la vez el consumo de oxígeno y cortando el tiempo de aporte sanguíneo.',
    steps: [
      {
        id: 'cyc_1',
        title: 'Contribución auricular activa ("patada atrial" tras la onda P)',
        detail:
          'Justo al terminar la despolarización auricular (onda P), la contracción de ambas aurículas impulsa el 20–25% final del volumen hacia los ventrículos ya relajados. Es crítica en ventrículos rígidos por hipertensión, estenosis aórtica o miocardiopatía hipertrófica.',
        ecgLink: 'Ocurre durante el segmento PR, inmediatamente después de la onda P',
        tone: 'sky',
      },
      {
        id: 'cyc_2',
        title: 'Sístole ventricular y eyección arterial (QRS hasta final de T)',
        detail:
          'El complejo QRS inicia la contracción isovolumétrica cerrando las válvulas AV (R1), eleva la presión hasta abrir las válvulas aórtica y pulmonar y eyecta la sangre hasta que la repolarización (fin de T) inicia la relajación y cierra las sigmoideas (R2).',
        ecgLink: 'Abarca del final del QRS (R1) al término de la onda T (R2)',
        tone: 'emerald',
      },
      {
        id: 'cyc_3',
        title: 'Diástole ventricular, relajación y perfusión coronaria izquierda',
        detail:
          'Una vez cerradas las válvulas semilunares, las presiones ventriculares caen por debajo de las auriculares y ocurre el llenado rápido pasivo. Al relajarse el músculo izquierdo, la sangre fluye libremente por el árbol coronario izquierdo mientras el trazado dibuja la línea isoeléctrica basal.',
        ecgLink: 'Corresponde al segmento TP (perfusión coronaria + referencia ST)',
        tone: 'amber',
      },
    ],
  },

  ecg_torso: {
    openingConcept:
      'Una colocación incorrecta de los electrodos sobre el tórax puede engañar incluso al cardiólogo más experimentado, fabricando falsos infartos septales, falsos síndromes de Brugada y falsas dextrocardias en cuestión de segundos.',
    introParagraphs: [
      'A menudo se delega por completo la toma del electrocardiograma sin revisar la técnica anatómica, asumiendo que cualquier registro obtenido automáticamente es fiable. Sin embargo, estudios hospitalarios demuestran que hasta un tercio de los trazados presentan desplazamientos de varios centímetros en las precordiales o errores en los cables de extremidades que alteran el diagnóstico clínico.',
      'Esta lámina anatómica sobre la caja torácica señala los puntos óseos y líneas anatómicas exactas para colocar los seis electrodos precordiales V1 a V6 y las derivaciones de miembros, enseñando a detectar en cinco segundos cuándo un ECG está mal tomado antes de emitir un diagnóstico erróneo.',
    ],
    mechanismParagraphs: [
      'Las seis derivaciones precordiales registran la actividad eléctrica en el plano horizontal (transversal) desde ángulos específicos respecto al septo y la pared libre del ventrículo izquierdo. V1 y V2 deben situarse estrictamente en el cuarto espacio intercostal a ambos lados del esternón porque esa ventana mira de frente al ventrículo derecho y la cara anterior del septo.',
      'Si un operador coloca V1 y V2 demasiado altos (en el 2.º o 3.er espacio intercostal sin buscar intencionadamente un síndrome de Brugada), el electrodo queda por encima del plano auriculoventricular mirando hacia la base auricular y el tracto de salida derecho: eso invierte artificialmente la onda P en V1–V2, crea falsas ondas r’ simulando bloqueo de rama derecha incompleto e incluso eleva ligeramente el punto J fabricando un falso Brugada.',
    ],
    keyLeads: 'DI y aVR (comprobación instantánea de cables de brazos) y progresión continua de la onda R desde V1 hasta V6.',
    ecgAnalysisParagraphs: [
      'En una colocación correcta, las precordiales deben mostrar una progresión armoniosa de la onda R desde V1 hasta V5–V6: V1 presenta una r pequeña y una S profunda (patrón rS), la onda R crece gradualmente en V2 y V3, iguala en tamaño a la S en la llamada zona de transición (habitualmente entre V3 y V4) y pasa a dominar claramente en V5 y V6 (patrón qR).',
      'Para identificar un error técnico de registro en menos de 5 segundos revisa dos pistas clave: primero, si P, QRS y T son todos negativos en DI y positivos en aVR, casi con seguridad se cruzaron el cable del brazo derecho (RA) y el brazo izquierdo (LA). Segundo, si ves una onda P negativa aislada en V1–V2 con rSr’ en un paciente joven sano, comprueba si los parches V1–V2 quedaron pegados demasiado arriba cerca de las clavículas.',
    ],
    differentialParagraphs: [
      'El diferencial clásico por excelencia es distinguir una inversión simple de cables brazo derecho–brazo izquierdo de una verdadera dextrocardia (situs inversus totalis). En ambos casos, las derivaciones de extremidades muestran exactamente lo mismo: ondas P, QRS y T invertidas en DI, un complejo positivo en aVR e intercambio visual entre aVL y aVR.',
      '¿Cómo se resuelven en un segundo sin hacer radiografía? Mirando la tira de precordiales V1 a V6: en la inversión de cables de brazos la progresión de R en V1–V6 es completamente normal (porque los electrodos del pecho están bien puestos sobre el lado izquierdo); en la dextrocardia verdadera el corazón está en el hemitórax derecho, por lo que la onda R disminuye progresivamente desde V1 hacia V6 volviéndose mínima o ausente en las derivaciones izquierdas.',
    ],
    clinicalConductParagraphs: [
      'Para localizar con certeza anatómica el 4.º espacio intercostal y evitar errores, palpa primero la escotadura supraesternal y desciende dos centímetros por el esternón hasta notar la cresta horizontal saliente del ángulo de Louis (unión del manubrio con el cuerpo esternal): el espacio inmediatamente lateral e inferior a ese ángulo es siempre el 2.º espacio intercostal. Cuenta hacia abajo 3.º y 4.º espacio para fijar V1 (borde esternal derecho) y V2 (borde esternal izquierdo).',
      'Un segundo error anatómico frecuente es bajar V5 y V6 siguiendo la curva inclinada de la quinta costilla o pegarlos sobre tejido mamario desplazado hacia abajo en mujeres: V4 se ubica en el 5.º espacio intercostal línea medioclavicular, V3 justo en el punto medio entre V2 y V4, y V5 y V6 deben colocarse exactamente al mismo nivel horizontal que V4 (línea axilar anterior y axilar media), no siguiendo el trayecto oblicuo costal. En personas con extremidades temblorosas o amputadas, los electrodos de miembros pueden colocarse en hombros y crestas ilíacas dejando constancia en el registro porque modifica levemente el eje frontal.',
    ],
    clinicalPearl:
      'Palpa el ángulo de Louis (siempre marca el 2.º espacio intercostal) para contar hasta el 4.º espacio antes de pegar V1–V2; y si alguna vez ves todo negativo en DI (P, QRS y T), revisa los cables de los brazos antes de sospechar dextrocardia.',
    checkQuestion:
      '¿Cómo distingues en el mismo ECG de 12 derivaciones una inversión de cables brazo derecho/izquierdo de una dextrocardia real y cuál es el error más común al colocar V5–V6?',
    checkAnswer:
      'Ambas producen ondas P, QRS y T negativas en DI y positivas en aVR, pero en la inversión de cables RA–LA las precordiales V1–V6 muestran una progresión normal de onda R creciente; en la dextrocardia real, en cambio, la onda R decrece progresivamente desde V1 hacia V6 porque el corazón apunta hacia la derecha. El error típico en V5–V6 es seguir la curva descendente de la costilla o colocarlos demasiado anteriores en lugar de mantener el mismo plano horizontal que V4 sobre las líneas axilares anterior y media.',
    steps: [
      {
        id: 'tor_1',
        title: 'V1 y V2 en el 4.º espacio intercostal paraesternal',
        detail:
          'Partiendo del ángulo de Louis (2.º EIC) cuenta hacia abajo hasta el 4.º EIC en ambos bordes esternales. Pegarlos demasiado arriba (2.º–3.er EIC) proyecta el registro sobre la base cardíaca y el tracto de salida del VD, fabricando ondas P negativas, falsos bloqueos incompletos de rama derecha y falsos patrones tipo Brugada.',
        ecgLink: 'Morfología rS normal en V1–V2 (no colocar en 2.º–3.er EIC salvo protocolo Brugada)',
        tone: 'rose',
      },
      {
        id: 'tor_2',
        title: 'V4 en línea medioclavicular (5.º EIC) y V3 equidistante',
        detail:
          'V4 se fija en el cruce del 5.º espacio intercostal con la línea vertical medioclavicular, y V3 exactamente a mitad de camino entre V2 y V4. Esta zona marca normalmente la transición eléctrica donde el vector principal del VI iguala y luego supera las fuerzas derechas.',
        ecgLink: 'Transición normal (amplitud R ≈ S) habitualmente entre V3 y V4',
        tone: 'emerald',
      },
      {
        id: 'tor_3',
        title: 'V5 y V6 estrictamente en el mismo plano horizontal que V4',
        detail:
          'V5 se coloca en la línea axilar anterior y V6 en la línea axilar media manteniendo exactamente la misma línea horizontal transversal de V4 (y nunca ascendiendo ni descendiendo siguiendo la inclinación costal). Desde allí miran de frente la pared lateral baja del ventrículo izquierdo.',
        ecgLink: 'Morfología qR fisiológica con R dominante en V5–V6',
        tone: 'sky',
      },
    ],
  },
};

export function getPlateMasterclass(plateKey: string): PlateMasterclass | undefined {
  return PLATE_MASTERCLASSES[plateKey];
}
