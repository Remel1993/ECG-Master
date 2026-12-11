import { Ecg500CategoryMeta } from '../../types/ecg';

export const ECG_500_CATEGORIES: Ecg500CategoryMeta[] = [
  {
    id: 'sinusales',
    code: 1,
    title: 'Categoría 1 · Ritmos Sinusales y Variantes',
    shortTitle: 'Ritmos Sinusales',
    targetCount: 93,
    description:
      'Ritmo sinusal normal, bradicardia y taquicardia sinusal en distintos rangos, taquicardia sinusal inapropiada, arritmia sinusal respiratoria y no respiratoria, pausas, paro, bloqueos sinoauriculares tipo I y II, síndrome taquicardia-bradicardia, marcapasos migratorio, ritmo auricular ectópico, unión y escape.',
    accentColor: '#38BDF8',
  },
  {
    id: 'supraventriculares',
    code: 2,
    title: 'Categoría 2 · Arritmias Supraventriculares',
    shortTitle: 'Supraventriculares',
    targetCount: 158,
    description:
      'Fibrilación auricular con respuesta controlada, rápida, lenta, preexcitada y síndrome de Frederick; flutter típico, variable y atípico; TRNAV, TRAV ortodrómica y antidrómica, taquicardia reciprocante de Coumel (PJRT), doble disparo nodal (DAVNNT), taquicardia ectópica de la unión (JET), TSV paroxística, taquicardia auricular focal/multifocal/con bloqueo y extrasistolia supraventricular.',
    accentColor: '#BAE6FD',
  },
  {
    id: 'ventriculares',
    code: 3,
    title: 'Categoría 3 · Arritmias Ventriculares',
    shortTitle: 'Ventriculares',
    targetCount: 140,
    description:
      'Extrasístoles ventriculares unifocales, interpoladas y multifocales, bigeminismo, trigeminismo, parejas, fenómeno R-sobre-T, aberrancias de fase 3/4 y Ashman, TV monomórfica, TV fascicular posterior (Belhassen) y anterior, TV del TSVD, TV polimórfica, TV bidireccional, CPVT, Torsades de Pointes, RIVA y escape ventricular.',
    accentColor: '#E34F55',
  },
  {
    id: 'conduccion',
    code: 4,
    title: 'Categoría 4 · Bloqueos y Trastornos de Conducción',
    shortTitle: 'Bloqueos y Conducción',
    targetCount: 112,
    description:
      'Bloqueos AV de 1.º, 2.º grado (Mobitz I, Mobitz II, 2:1, alto grado) y 3.º grado; disociación AV isorrítmica; bloqueos interauriculares parcial y avanzado (Bayés); BRD y BRI completos e incompletos, hemibloqueos, bloqueos bifasciculares y trifasciculares avanzados, WPW constante e intermitente, LGL y preexcitación de Mahaim.',
    accentColor: '#E5B85C',
  },
  {
    id: 'isquemia',
    code: 5,
    title: 'Categoría 5 · Isquemia e Infarto',
    shortTitle: 'Isquemia e Infarto',
    targetCount: 210,
    description:
      'Isquemia subendocárdica focal y circunferencial difusa (↑ST aVR), IAMCEST en todos los territorios con variantes convexas, cóncavas, rectas, de punto J muy ascendido (recto, en meseta, cóncavo y convexo) y elevación mínima sutil, evolución temporal, aneurismas, Dressler, Wellens, De Winter, Aslanger y Sgarbossa.',
    accentColor: '#E87176',
  },
  {
    id: 'electrolitos',
    code: 6,
    title: 'Categoría 6 · Alteraciones Electrolíticas y Metabólicas',
    shortTitle: 'Electrolitos / Fármacos',
    targetCount: 108,
    description:
      'Progresión completa de hiperpotasemia (leve, moderada, grave y sinusoidal), hipopotasemia en todo su espectro (línea plana ST-T, onda T invertida con onda U prominente, moderada y onda U gigante), hipocalcemia e hipercalcemia severas (onda J), hipo/hipermagnesemia, hipotermia, hipotiroidismo, acidosis metabólica y toxicidad por digoxina, BB/CA, tricíclicos y bloqueadores de Na+.',
    accentColor: '#ECC778',
  },
  {
    id: 'sindromes',
    code: 7,
    title: 'Categoría 7 · Síndromes y Patrones Especiales',
    shortTitle: 'Síndromes Especiales',
    targetCount: 135,
    description:
      'Síndrome y fenocopia de Brugada, memoria cardíaca de Chatterjee, QT largo/corto, repolarización precoz, miocardiopatía hipertrófica septal y apical, Chagas, anomalía de Ebstein, signo de Katz-Wachtel, S1Q3T3, pericarditis I–IV, miopericarditis, casco prusiano (Spiked Helmet), Takotsubo, Kounis, ondas T cerebrales y Andersen-Tawil.',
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
