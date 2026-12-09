import { Ecg500CategoryMeta } from '../../types/ecg';

export const ECG_500_CATEGORIES: Ecg500CategoryMeta[] = [
  {
    id: 'sinusales',
    code: 1,
    title: 'Categoría 1 · Ritmos Sinusales y Variantes',
    shortTitle: 'Ritmos Sinusales',
    targetCount: 60,
    description:
      'Ritmo sinusal normal, bradicardia y taquicardia sinusal en distintos rangos, taquicardia sinusal inapropiada, arritmia sinusal respiratoria y no respiratoria, pausas, paro, bloqueos sinoauriculares, marcapasos migratorio, ritmo auricular ectópico, unión y escape.',
    accentColor: '#20D69A',
  },
  {
    id: 'supraventriculares',
    code: 2,
    title: 'Categoría 2 · Arritmias Supraventriculares',
    shortTitle: 'Supraventriculares',
    targetCount: 105,
    description:
      'Fibrilación auricular con respuesta controlada, rápida, lenta y preexcitada; flutter típico, variable y atípico; TRNAV, TRAV ortodrómica y antidrómica, taquicardia reciprocante de Coumel (PJRT), TSV paroxística, taquicardia auricular focal/multifocal/con bloqueo, extrasístoles, bigeminismo y trigeminismo auricular.',
    accentColor: '#B8F3D9',
  },
  {
    id: 'ventriculares',
    code: 3,
    title: 'Categoría 3 · Arritmias Ventriculares',
    shortTitle: 'Ventriculares',
    targetCount: 100,
    description:
      'Extrasístoles ventriculares unifocales, interpoladas y multifocales, bigeminismo, trigeminismo, parejas, tripletas, fenómeno R-sobre-T, TV monomórfica, TV fascicular idiopática de Belhassen, TV del TSVD, TV polimórfica, TV bidireccional, Torsades de Pointes, fibrilación ventricular, ritmo idioventricular, RIVA y escape ventricular.',
    accentColor: '#E34F55',
  },
  {
    id: 'conduccion',
    code: 4,
    title: 'Categoría 4 · Bloqueos y Trastornos de Conducción',
    shortTitle: 'Bloqueos y Conducción',
    targetCount: 75,
    description:
      'Bloqueos AV de 1.º, 2.º grado (Mobitz I, Mobitz II, 2:1, alto grado) y 3.º grado; disociación AV isorrítmica; bloqueos interauriculares parcial y avanzado (Bayés); BRD completo e incompleto, BRI completo, hemibloqueos, bloqueos bifasciculares y trifasciculares, WPW, LGL y preexcitación de Mahaim.',
    accentColor: '#E5B85C',
  },
  {
    id: 'isquemia',
    code: 5,
    title: 'Categoría 5 · Isquemia e Infarto',
    shortTitle: 'Isquemia e Infarto',
    targetCount: 130,
    description:
      'Isquemia subendocárdica y transmural, IAMCEST en todos los territorios coronarios (septal aislado, anterior, anterior extenso, anterolateral, lateral alto/bajo, inferior, inferolateral, posterior, posterolateral, infarto auricular y VD), evolución temporal del IAM, SCASEST, ondas Q, cambios recíprocos, Wellens, De Winter, Aslanger y Sgarbossa.',
    accentColor: '#E87176',
  },
  {
    id: 'electrolitos',
    code: 6,
    title: 'Categoría 6 · Alteraciones Electrolíticas y Metabólicas',
    shortTitle: 'Electrolitos / Fármacos',
    targetCount: 70,
    description:
      'Progresión completa de hiperpotasemia (leve, moderada, grave y onda sinusoidal), hipopotasemia con onda U, hipocalcemia moderada y severa, hipercalcemia, hipo e hipermagnesemia, hipotermia con onda J de Osborn, acidosis metabólica y toxicidad por digoxina, betabloqueantes, calcioantagonistas y tricíclicos.',
    accentColor: '#ECC778',
  },
  {
    id: 'sindromes',
    code: 7,
    title: 'Categoría 7 · Síndromes y Patrones Especiales',
    shortTitle: 'Síndromes Especiales',
    targetCount: 85,
    description:
      'Síndrome de Brugada, QT largo/corto, repolarización precoz, S1Q3T3, hipertrofias y crecimientos cavitarios, pericarditis aguda en estadios I–IV, miopericarditis, signo del casco prusiano (Spiked Helmet), Takotsubo, síndrome de Kounis, ondas T cerebrales, Andersen-Tawil, derrame/alternancia eléctrica y marcapasos.',
    accentColor: '#2DD4BF',
  },
  {
    id: 'emergencias',
    code: 8,
    title: 'Categoría 8 · Ritmos de Paro y Emergencias',
    shortTitle: 'Paro y Emergencias',
    targetCount: 75,
    description:
      'Fibrilación ventricular fina y gruesa, TV sin pulso, asistolia, actividad eléctrica sin pulso, ritmos agónicos y escapes extremos, BAV completo inestable, Torsades de Pointes, IAM anterior extenso crítico, signo del Casco Prusiano y toxicidades farmacológicas graves.',
    accentColor: '#F97316',
  },
];

export function getEcg500CategoryMeta(categoryId: string) {
  return ECG_500_CATEGORIES.find((c) => c.id === categoryId);
}
