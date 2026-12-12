import { Ecg500CategoryMeta } from '../../types/ecg';

export const ECG_500_CATEGORIES: Ecg500CategoryMeta[] = [
  {
    id: 'sinusales',
    code: 1,
    title: 'Categoría 1 · Ritmos Sinusales y Variantes',
    shortTitle: 'Ritmos Sinusales',
    targetCount: 101,
    description:
      'Ritmo sinusal normal, variantes fisiológicas cotidianas (pediátrico, embarazo, obesidad, betabloqueador terapéutico), bradicardia y taquicardia sinusal en distintos rangos, taquicardia sinusal inapropiada, arritmia sinusal respiratoria y no respiratoria, pausas, paro, bloqueos sinoauriculares tipo I y II, síndrome taquicardia-bradicardia, marcapasos migratorio y ritmo auricular ectópico.',
    accentColor: '#38BDF8',
  },
  {
    id: 'supraventriculares',
    code: 2,
    title: 'Categoría 2 · Arritmias Supraventriculares',
    shortTitle: 'Supraventriculares',
    targetCount: 163,
    description:
      'Fibrilación auricular con respuesta controlada, rápida, lenta, preexcitada, pausa post-conversión a sinusal y síndrome de Frederick; flutter típico, variable y atípico; TRNAV, TRAV ortodrómica y antidrómica, taquicardia reciprocante de Coumel (PJRT), doble disparo nodal (DAVNNT), taquicardia ectópica de la unión (JET), TSV paroxística, taquicardia auricular y extrasistolia supraventricular (bigeminismo, trigeminismo, cuadrigeminismo y bloqueadas).',
    accentColor: '#BAE6FD',
  },
  {
    id: 'ventriculares',
    code: 3,
    title: 'Categoría 3 · Arritmias Ventriculares',
    shortTitle: 'Ventriculares',
    targetCount: 145,
    description:
      'Extrasístoles ventriculares unifocales, interpoladas y multifocales, bigeminismo, trigeminismo, cuadrigeminismo, parasistolia ventricular, parejas, fenómeno R-sobre-T, aberrancias de fase 3/4 y Ashman, TV monomórfica, TV fascicular posterior (Belhassen) y anterior, TV del TSVD, TV polimórfica, TV bidireccional, CPVT, Torsades de Pointes, RIVA y escape ventricular.',
    accentColor: '#E34F55',
  },
  {
    id: 'conduccion',
    code: 4,
    title: 'Categoría 4 · Bloqueos y Trastornos de Conducción',
    shortTitle: 'Bloqueos y Conducción',
    targetCount: 117,
    description:
      'Bloqueos AV de 1.º, 2.º grado (Mobitz I, Mobitz II, 2:1, alto grado) y 3.º grado; disociación AV isorrítmica; bloqueos interauriculares parcial y avanzado (Bayés); BRD y BRI completos, incompletos y frecuencia-dependientes; hemibloqueos, bloqueos bifasciculares (BRD+HBAI y BRD+HPI) y trifasciculares avanzados, WPW constante e intermitente, LGL y preexcitación de Mahaim.',
    accentColor: '#E5B85C',
  },
  {
    id: 'isquemia',
    code: 5,
    title: 'Categoría 5 · Isquemia e Infarto',
    shortTitle: 'Isquemia e Infarto',
    targetCount: 213,
    description:
      'Isquemia subendocárdica focal y circunferencial difusa (↑ST aVR), IAMCEST en todos los territorios (incluyendo extensión VD V3R–V4R y posterior V7–V9) con variantes convexas, cóncavas, rectas, de punto J muy ascendido y elevación mínima sutil, SCASEST post-evento, evolución temporal, aneurismas, Dressler, Wellens, De Winter, Aslanger y Sgarbossa.',
    accentColor: '#E87176',
  },
  {
    id: 'electrolitos',
    code: 6,
    title: 'Categoría 6 · Alteraciones Electrolíticas y Metabólicas',
    shortTitle: 'Electrolitos / Fármacos',
    targetCount: 112,
    description:
      'Progresión completa de hiperpotasemia (leve, moderada, grave y sinusoidal), hipopotasemia en todo su espectro (línea plana ST-T, onda T invertida con onda U prominente, moderada y onda U gigante), hipocalcemia e hipercalcemia severas (onda J), hipo/hipermagnesemia, hipotermia, hipotiroidismo, acidosis metabólica, prolongación moderada de QTc por fármacos cotidianos y toxicidad digitálica/BB/CA/Na+.',
    accentColor: '#ECC778',
  },
  {
    id: 'sindromes',
    code: 7,
    title: 'Categoría 7 · Síndromes y Patrones Especiales',
    shortTitle: 'Síndromes Especiales',
    targetCount: 149,
    description:
      'Síndrome y fenocopia de Brugada, memoria cardíaca, QT largo/corto, repolarización precoz, HVI por voltaje aislado o con sobrecarga, crecimientos auriculares (CAD, CAI y biauricular), patrón S1S2S3 y rotación horaria, miocardiopatía hipertrófica septal/apical, Chagas, Ebstein, Katz-Wachtel, S1Q3T3, pericarditis I–IV, Takotsubo, Kounis, ondas T cerebrales y errores técnicos/calibración cotidianos.',
    accentColor: '#2DD4BF',
  },
  {
    id: 'emergencias',
    code: 8,
    title: 'Categoría 8 · Ritmos de Paro y Emergencias',
    shortTitle: 'Paro y Emergencias',
    targetCount: 100,
    description:
      'Fibrilación ventricular fina y gruesa, TV sin pulso, asistolia, AESP, ritmos agónicos, BAV completo y síndrome de Frederick inestable, CPVT, Torsades de Pointes, toxicidades graves, disfunciones críticas de marcapasos (PMT, marcapasos desbocado, fallos de captura/sensado) e inversiones técnicas de electrodos (LA/RA, LA/LL, RA/RL).',
    accentColor: '#F97316',
  },
];

export function getEcg500CategoryMeta(categoryId: string) {
  return ECG_500_CATEGORIES.find((c) => c.id === categoryId);
}
