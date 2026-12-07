import { Ecg500CategoryMeta } from '../../types/ecg';

export const ECG_500_CATEGORIES: Ecg500CategoryMeta[] = [
  {
    id: 'sinusales',
    code: 1,
    title: 'Categoría 1 · Ritmos Sinusales y Variantes',
    shortTitle: 'Ritmos Sinusales',
    targetCount: 45,
    description:
      'Ritmo sinusal normal, bradicardia y taquicardia sinusal en distintos rangos, arritmia sinusal respiratoria y no respiratoria, pausas, paro, bloqueos sinoauriculares, marcapasos migratorio, ritmo auricular ectópico, unión y escape.',
    accentColor: '#20D69A',
  },
  {
    id: 'supraventriculares',
    code: 2,
    title: 'Categoría 2 · Arritmias Supraventriculares',
    shortTitle: 'Supraventriculares',
    targetCount: 75,
    description:
      'Fibrilación auricular con respuesta controlada, rápida, lenta y preexcitada; flutter típico y atípico con distintos grados de conducción AV; TRNAV, TRAV, TSV paroxística, taquicardia auricular focal/multifocal/con bloqueo, extrasístoles, bigeminismo y trigeminismo auricular.',
    accentColor: '#B8F3D9',
  },
  {
    id: 'ventriculares',
    code: 3,
    title: 'Categoría 3 · Arritmias Ventriculares',
    shortTitle: 'Ventriculares',
    targetCount: 75,
    description:
      'Extrasístoles ventriculares unifocales y multifocales, bigeminismo, trigeminismo, parejas, tripletas, fenómeno R-sobre-T, TV monomórfica sostenida y no sostenida, TV polimórfica, Torsades de Pointes, fibrilación ventricular, ritmo idioventricular, RIVA y escape ventricular.',
    accentColor: '#E34F55',
  },
  {
    id: 'conduccion',
    code: 4,
    title: 'Categoría 4 · Bloqueos y Trastornos de Conducción',
    shortTitle: 'Bloqueos y Conducción',
    targetCount: 55,
    description:
      'Bloqueos AV de 1.º, 2.º grado (Mobitz I, Mobitz II, 2:1, alto grado) y 3.º grado; disociación AV; BRD completo e incompleto, BRI completo, hemibloqueos anterior y posterior, bloqueos bifasciculares y trifasciculares, retrasos intraventriculares y síndrome de WPW.',
    accentColor: '#E5B85C',
  },
  {
    id: 'isquemia',
    code: 5,
    title: 'Categoría 5 · Isquemia e Infarto',
    shortTitle: 'Isquemia e Infarto',
    targetCount: 90,
    description:
      'Isquemia subendocárdica y transmural, IAMCEST en todos los territorios coronarios (septal, anterior, anterolateral, lateral alto/bajo, inferior, inferolateral, posterior y VD), evolución temporal del IAM, SCASEST, ondas Q, cambios recíprocos, Wellens, De Winter y pseudonormalización.',
    accentColor: '#E87176',
  },
  {
    id: 'electrolitos',
    code: 6,
    title: 'Categoría 6 · Alteraciones Electrolíticas y Metabólicas',
    shortTitle: 'Electrolitos / Fármacos',
    targetCount: 45,
    description:
      'Progresión de hiperpotasemia (leve, moderada, grave y onda sinusoidal), hipopotasemia con onda U, hipo e hipercalcemia, hipomagnesemia, alteraciones del QT, hipotermia con onda J de Osborn, efectos metabólicos y toxicidad farmacológica.',
    accentColor: '#ECC778',
  },
  {
    id: 'sindromes',
    code: 7,
    title: 'Categoría 7 · Síndromes y Patrones Especiales',
    shortTitle: 'Síndromes Especiales',
    targetCount: 55,
    description:
      'Síndrome de Brugada tipos 1, 2 y 3, QT largo y corto, repolarización precoz, S1Q3T3, hipertrofias y crecimientos cavitarios, pericarditis aguda, derrame y bajo voltaje, miocarditis, miocardiopatía hipertrófica y dilatada, alternancia eléctrica, dextrocardia y marcapasos.',
    accentColor: '#2DD4BF',
  },
  {
    id: 'emergencias',
    code: 8,
    title: 'Categoría 8 · Ritmos de Paro y Emergencias',
    shortTitle: 'Paro y Emergencias',
    targetCount: 60,
    description:
      'Fibrilación ventricular fina y gruesa, TV sin pulso, asistolia, actividad eléctrica sin pulso, ritmos agónicos y escapes extremos, bradicardia extrema, BAV completo inestable, Torsades de Pointes y taquiarritmias de complejo ancho/estrecho inestables.',
    accentColor: '#F97316',
  },
];

export function getEcg500CategoryMeta(categoryId: string) {
  return ECG_500_CATEGORIES.find((c) => c.id === categoryId);
}
