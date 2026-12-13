import React, { useEffect, useState } from 'react';
import {
  Activity,
  Box,
  Compass,
  Eye,
  EyeOff,
  HeartPulse,
  Maximize2,
  PenTool,
  Ruler,
  Search,
  Stethoscope,
  X,
} from 'lucide-react';
import torsoCleanImg from '../../assets/images/ecg_torso_clean_1796634185360.jpg';
import torsoPosteriorImg from '../../assets/images/ecg_torso_posterior_1797099720045.jpg';
import conductionSystemImg from '../../assets/images/cardiac_conduction_system_1796634056969.jpg';
import {
  DiagramAnnotatorStage,
  DiagramAnnotatorToolbar,
  useDiagramAnnotator,
} from './DiagramAnnotator';
import { EcgWaveMeasurementsCard } from './EcgWaveMeasurementsCard';
import { LazyHeart3DPanel, preloadHeart3D } from './LazyHeart3DPanel';
import { HexaxialAxisCard } from './HexaxialAxisCard';
import { useAppStore } from '../../store/useAppStore';
import { LeadName, RhythmId } from '../../types/ecg';
import { notifySubViewPushed, useBackInterceptor } from '../../utils/backNavigation';
import {
  ensureImageDecoded,
  isImageDecoded,
  markImageElementDecoded,
} from '../../utils/imagePreload';

type AtlasTab = 'electrodes' | 'conduction' | 'measurements' | 'hexaxial' | 'heart3d';
type ColorStandard = 'iec' | 'aha';
type ElectrodeView = 'standard' | 'right' | 'posterior';

interface ElectrodePoint {
  id: string;
  labelIec: string;
  labelAha: string;
  group: 'precordial' | 'right' | 'posterior' | 'limb';
  /** Coordinates in 400x300 SVG space matching the 4:3 torso illustration */
  cx: number;
  cy: number;
  colorIec: string;
  colorAha: string;
  textIec: string;
  textAha: string;
  colorNameIec: string;
  colorNameAha: string;
  landmark: string;
  territory: string;
  tip: string;
  relatedLead?: LeadName;
}

interface ConductionNode {
  id: string;
  index: number;
  name: string;
  shortName: string;
  /** Coordinates in 400x300 SVG space matching the 4:3 cutaway heart */
  cx: number;
  cy: number;
  intrinsicRate: string;
  velocity: string;
  ecgCorrelation: string;
  description: string;
  pathologyNote: string;
  rhythmId: RhythmId;
  rhythmLabel: string;
  accent: string;
}

const ELECTRODE_POINTS: ElectrodePoint[] = [
  {
    id: 'V1',
    labelIec: 'V1',
    labelAha: 'V1',
    group: 'precordial',
    cx: 184,
    cy: 114,
    colorIec: '#E34F55',
    colorAha: '#E34F55',
    textIec: '#FFFFFF',
    textAha: '#FFFFFF',
    colorNameIec: 'Rojo (C1)',
    colorNameAha: 'Rojo (V1)',
    landmark: '4.° espacio intercostal, borde esternal derecho',
    territory: 'Septo interventricular / Ventrículo derecho',
    tip: 'Ubica el ángulo de Louis (2.ª costilla) y desciende dos espacios pegado al borde derecho del esternón. Colocarlo alto (2.° EIC) simula Brugada o rSr′.',
    relatedLead: 'V1',
  },
  {
    id: 'V2',
    labelIec: 'V2',
    labelAha: 'V2',
    group: 'precordial',
    cx: 216,
    cy: 114,
    colorIec: '#E5B85C',
    colorAha: '#E5B85C',
    textIec: '#080E1A',
    textAha: '#080E1A',
    colorNameIec: 'Amarillo (C2)',
    colorNameAha: 'Amarillo (V2)',
    landmark: '4.° espacio intercostal, borde esternal izquierdo',
    territory: 'Septo interventricular (junto con V1)',
    tip: 'Exactamente simétrico a V1 al otro lado del esternón. Nunca lo coloques sobre el hueso esternal.',
    relatedLead: 'V2',
  },
  {
    id: 'V3',
    labelIec: 'V3',
    labelAha: 'V3',
    group: 'precordial',
    cx: 231,
    cy: 126,
    colorIec: '#20D69A',
    colorAha: '#20D69A',
    textIec: '#080E1A',
    textAha: '#080E1A',
    colorNameIec: 'Verde (C3)',
    colorNameAha: 'Verde (V3)',
    landmark: 'Punto medio exacto entre V2 y V4 (sobre 5.ª costilla)',
    territory: 'Cara anterior del ventrículo izquierdo',
    tip: 'Coloca primero V4 y luego sitúa V3 a mitad de distancia entre V2 y V4. Suele marcar la zona de transición R/S.',
    relatedLead: 'V3',
  },
  {
    id: 'V4',
    labelIec: 'V4',
    labelAha: 'V4',
    group: 'precordial',
    cx: 246,
    cy: 138,
    colorIec: '#9C5B34',
    colorAha: '#3B82F6',
    textIec: '#FFFFFF',
    textAha: '#FFFFFF',
    colorNameIec: 'Marrón (C4)',
    colorNameAha: 'Azul (V4)',
    landmark: '5.° espacio intercostal izquierdo, línea medioclavicular',
    territory: 'Cara anterior / Ápex ventricular izquierdo',
    tip: 'En mujeres se coloca debajo de la mama, respetando el 5.° EIC sobre la línea medioclavicular (no sobre el tejido mamario).',
    relatedLead: 'V4',
  },
  {
    id: 'V5',
    labelIec: 'V5',
    labelAha: 'V5',
    group: 'precordial',
    cx: 263,
    cy: 138,
    colorIec: '#1D2624',
    colorAha: '#F97316',
    textIec: '#F1F6F4',
    textAha: '#080E1A',
    colorNameIec: 'Negro (C5)',
    colorNameAha: 'Naranja (V5)',
    landmark: 'Mismo plano horizontal que V4, línea axilar anterior izquierda',
    territory: 'Cara lateral baja del ventrículo izquierdo',
    tip: 'Mantén la línea horizontal de V4 aunque el espacio intercostal ascienda lateralmente.',
    relatedLead: 'V5',
  },
  {
    id: 'V6',
    labelIec: 'V6',
    labelAha: 'V6',
    group: 'precordial',
    cx: 279,
    cy: 138,
    colorIec: '#8B5CF6',
    colorAha: '#8B5CF6',
    textIec: '#FFFFFF',
    textAha: '#FFFFFF',
    colorNameIec: 'Violeta (C6)',
    colorNameAha: 'Violeta (V6)',
    landmark: 'Mismo plano horizontal que V4–V5, línea axilar media izquierda',
    territory: 'Cara lateral baja del ventrículo izquierdo',
    tip: 'Se ubica directamente en el centro de la axila bajando hasta el nivel de V4. Completa el plano horizontal junto con I y aVL (lateral alta).',
    relatedLead: 'V6',
  },
  {
    id: 'RA',
    labelIec: 'R',
    labelAha: 'RA',
    group: 'limb',
    cx: 82,
    cy: 242,
    colorIec: '#E34F55',
    colorAha: '#F1F5F9',
    textIec: '#FFFFFF',
    textAha: '#080E1A',
    colorNameIec: 'Rojo (R)',
    colorNameAha: 'Blanco (RA)',
    landmark: 'Brazo derecho (muñeca en reposo; zona infraclavicular en Mason-Likar)',
    territory: 'Derivación aVR · Polo negativo de DI y DII',
    tip: 'En ECG estándar de reposo va en la cara interna de la muñeca derecha, evitando prominencias óseas. Su intercambio con LA invierte P-QRS-T en DI.',
    relatedLead: 'aVR',
  },
  {
    id: 'LA',
    labelIec: 'L',
    labelAha: 'LA',
    group: 'limb',
    cx: 318,
    cy: 242,
    colorIec: '#E5B85C',
    colorAha: '#1D2624',
    textIec: '#080E1A',
    textAha: '#F1F6F4',
    colorNameIec: 'Amarillo (L)',
    colorNameAha: 'Negro (LA)',
    landmark: 'Brazo izquierdo (muñeca en reposo; zona infraclavicular en Mason-Likar)',
    territory: 'Derivación aVL · Polo positivo de DI, negativo de DIII',
    tip: 'Regla mnemotécnica IEC (sentido horario desde brazo derecho): Rojo – Amarillo – Verde – Negro ("RANA" / semáforo en izquierdo).',
    relatedLead: 'aVL',
  },
  {
    id: 'RL',
    labelIec: 'N',
    labelAha: 'RL',
    group: 'limb',
    cx: 150,
    cy: 246,
    colorIec: '#1D2624',
    colorAha: '#20D69A',
    textIec: '#F1F6F4',
    textAha: '#080E1A',
    colorNameIec: 'Negro (N)',
    colorNameAha: 'Verde (RL)',
    landmark: 'Pierna derecha — electrodo neutro / tierra (tobillo o fosa ilíaca der.)',
    territory: 'Referencia eléctrica (reduce interferencia de 50/60 Hz)',
    tip: 'No forma parte del triángulo de Einthoven, pero estabiliza la línea isoeléctrica. Su mal contacto provoca ruido de corriente alterna.',
    relatedLead: 'II',
  },
  {
    id: 'LL',
    labelIec: 'F',
    labelAha: 'LL',
    group: 'limb',
    cx: 250,
    cy: 246,
    colorIec: '#20D69A',
    colorAha: '#E34F55',
    textIec: '#080E1A',
    textAha: '#FFFFFF',
    colorNameIec: 'Verde (F)',
    colorNameAha: 'Rojo (LL)',
    landmark: 'Pierna izquierda (tobillo en reposo; fosa ilíaca izq. en Mason-Likar)',
    territory: 'Derivación aVF · Polo positivo de DII y DIII (cara inferior)',
    tip: 'En ECG de reposo colócalo por encima del maléolo interno izquierdo; en prueba de esfuerzo o monitorización se sube a la fosa ilíaca izquierda.',
    relatedLead: 'aVF',
  },
  // Right-sided precordial leads (V3R - V6R)
  {
    id: 'V3R',
    labelIec: 'V3R',
    labelAha: 'V3R',
    group: 'right',
    cx: 169,
    cy: 126,
    colorIec: '#20D69A',
    colorAha: '#20D69A',
    textIec: '#080E1A',
    textAha: '#080E1A',
    colorNameIec: 'Verde (C3 → Hemitórax der.)',
    colorNameAha: 'Verde (V3 → Hemitórax der.)',
    landmark: 'Punto medio entre V1 (4.° EIC der.) y V4R, en hemitórax derecho',
    territory: 'Ventrículo derecho (pared anterior derecha)',
    tip: 'Espejo exacto de V3 en el lado derecho del tórax. Se utiliza junto a V4R para confirmar extensión derecha en el IAM inferior.',
    relatedLead: 'V1',
  },
  {
    id: 'V4R',
    labelIec: 'V4R',
    labelAha: 'V4R',
    group: 'right',
    cx: 154,
    cy: 138,
    colorIec: '#9C5B34',
    colorAha: '#3B82F6',
    textIec: '#FFFFFF',
    textAha: '#FFFFFF',
    colorNameIec: 'Marrón (C4 → Hemitórax der.)',
    colorNameAha: 'Azul (V4 → Hemitórax der.)',
    landmark: '5.° espacio intercostal derecho, línea medioclavicular derecha (LMC der.)',
    territory: 'Ventrículo derecho — derivación de referencia para IAM de VD',
    tip: 'Elevación del ST ≥ 0,5 mm (o ≥ 1 mm en varones < 30 años) en V4R tiene alta sensibilidad y especificidad para infarto de ventrículo derecho (evitar nitratos).',
    relatedLead: 'V1',
  },
  {
    id: 'V5R',
    labelIec: 'V5R',
    labelAha: 'V5R',
    group: 'right',
    cx: 137,
    cy: 138,
    colorIec: '#1D2624',
    colorAha: '#F97316',
    textIec: '#F1F6F4',
    textAha: '#080E1A',
    colorNameIec: 'Negro (C5 → Hemitórax der.)',
    colorNameAha: 'Naranja (V5 → Hemitórax der.)',
    landmark: '5.° espacio intercostal derecho, línea axilar anterior derecha (LAA der.)',
    territory: 'Pared lateral del ventrículo derecho',
    tip: 'Se coloca en el mismo plano horizontal que V4R. Útil en dextrocardia o sospecha de compromiso extenso del ventrículo derecho.',
    relatedLead: 'V1',
  },
  {
    id: 'V6R',
    labelIec: 'V6R',
    labelAha: 'V6R',
    group: 'right',
    cx: 121,
    cy: 138,
    colorIec: '#8B5CF6',
    colorAha: '#8B5CF6',
    textIec: '#FFFFFF',
    textAha: '#FFFFFF',
    colorNameIec: 'Violeta (C6 → Hemitórax der.)',
    colorNameAha: 'Violeta (V6 → Hemitórax der.)',
    landmark: '5.° espacio intercostal derecho, línea axilar media derecha (LAM der.)',
    territory: 'Cara lateral extrema derecha / Dextrocardia',
    tip: 'Completa la serie derecha en espejo a V6. En dextrocardia verdadera muestra ondas R altas progresivas de V1 a V6R.',
    relatedLead: 'V1',
  },
  // Posterior leads (V7 - V9)
  {
    id: 'V7',
    labelIec: 'V7',
    labelAha: 'V7',
    group: 'posterior',
    cx: 124,
    cy: 138,
    colorIec: '#9C5B34',
    colorAha: '#3B82F6',
    textIec: '#FFFFFF',
    textAha: '#FFFFFF',
    colorNameIec: 'Marrón (C4 → Dorso izq.)',
    colorNameAha: 'Azul (V4 → Dorso izq.)',
    landmark: '5.° espacio intercostal izquierdo, línea axilar posterior izquierda (LAP)',
    territory: 'Cara posterior / inferolateral del ventrículo izquierdo',
    tip: 'Sigue la misma línea horizontal de V4–V6 rodeando el tórax hacia la espalda. Solicitar siempre que exista descenso del ST en V1–V3.',
    relatedLead: 'V6',
  },
  {
    id: 'V8',
    labelIec: 'V8',
    labelAha: 'V8',
    group: 'posterior',
    cx: 154,
    cy: 138,
    colorIec: '#1D2624',
    colorAha: '#F97316',
    textIec: '#F1F6F4',
    textAha: '#080E1A',
    colorNameIec: 'Negro (C5 → Dorso izq.)',
    colorNameAha: 'Naranja (V5 → Dorso izq.)',
    landmark: '5.° espacio intercostal izquierdo, línea medioescapular (bajo ángulo inferior de la escápula)',
    territory: 'Cara posterior verdadera del ventrículo izquierdo',
    tip: 'Se alinea justo por debajo de la punta (ángulo inferior) de la escápula izquierda, al mismo nivel horizontal que V7 y V9. Elevación ST ≥ 0,5 mm confirma IAM posterior.',
    relatedLead: 'V6',
  },
  {
    id: 'V9',
    labelIec: 'V9',
    labelAha: 'V9',
    group: 'posterior',
    cx: 184,
    cy: 138,
    colorIec: '#8B5CF6',
    colorAha: '#8B5CF6',
    textIec: '#FFFFFF',
    textAha: '#FFFFFF',
    colorNameIec: 'Violeta (C6 → Dorso izq.)',
    colorNameAha: 'Violeta (V6 → Dorso izq.)',
    landmark: '5.° espacio intercostal izquierdo, línea paravertebral izquierda (LPV)',
    territory: 'Cara posterior basal / paravertebral izquierda',
    tip: 'Colocar pegado al borde izquierdo de la columna torácica al mismo nivel horizontal que V7–V8. Recuerda reetiquetar la tira impresa como V7–V8–V9.',
    relatedLead: 'V6',
  },
];

const CONDUCTION_NODES: ConductionNode[] = [
  {
    id: 'sa',
    index: 1,
    name: 'Nodo Sinoauricular (SA)',
    shortName: 'Nodo SA',
    cx: 114,
    cy: 103,
    intrinsicRate: '60 – 100 lpm',
    velocity: '0,05 m/s',
    ecgCorrelation: 'Disparo previo a la Onda P (no visible directamente)',
    description:
      'Marcapasos fisiológico principal, situado en la unión de la vena cava superior con la aurícula derecha. Su fase 4 espontánea (canales If) dicta el ritmo sinusal.',
    pathologyNote:
      'Su disfunción origina bradicardia sinusal, pausas sinusales o síndrome del seno enfermo.',
    rhythmId: 'nsr',
    rhythmLabel: 'Ritmo Sinusal Normal',
    accent: '#38BDF8',
  },
  {
    id: 'internodal',
    index: 2,
    name: 'Vías Internodales y Haz de Bachmann',
    shortName: 'Vías Internodales',
    cx: 138,
    cy: 114,
    intrinsicRate: 'Conducción auricular',
    velocity: '0,8 – 1,0 m/s',
    ecgCorrelation: 'Onda P (duración normal < 120 ms)',
    description:
      'Tractos anterior, medio (Wenckebach) y posterior (Thorel) que conducen el impulso desde el nodo SA hacia el nodo AV, mientras Bachmann activa la aurícula izquierda.',
    pathologyNote:
      'Alteraciones de conducción generan ondas P bimodales, dilatación auricular o circuitos de fibrilación/flutter.',
    rhythmId: 'afib',
    rhythmLabel: 'Fibrilación Auricular',
    accent: '#38BDF8',
  },
  {
    id: 'av',
    index: 3,
    name: 'Nodo Auriculoventricular (AV)',
    shortName: 'Nodo AV',
    cx: 149,
    cy: 136,
    intrinsicRate: '40 – 60 lpm',
    velocity: '0,02 – 0,05 m/s',
    ecgCorrelation: 'Intervalo PR (120 – 200 ms) · Retraso fisiológico',
    description:
      'Ubicado en el triángulo de Koch (septo interauricular inferior). Retrasa el impulso para permitir el llenado ventricular completo y filtra frecuencias auriculares rápidas.',
    pathologyNote:
      'Su enlentecimiento causa bloqueo AV de 1.er grado o 2.° grado Mobitz I (Wenckebach).',
    rhythmId: 'avb_1',
    rhythmLabel: 'Bloqueo AV 1.er Grado',
    accent: '#E5B85C',
  },
  {
    id: 'his',
    index: 4,
    name: 'Haz de His',
    shortName: 'Haz de His',
    cx: 186,
    cy: 141,
    intrinsicRate: '40 – 55 lpm',
    velocity: '1,2 – 2,0 m/s',
    ecgCorrelation: 'Final del segmento PR (inicio de activación septal)',
    description:
      'Única vía eléctrica normal que atraviesa el esqueleto fibroso del corazón para conectar eléctricamente las aurículas con los ventrículos.',
    pathologyNote:
      'Las lesiones infrahisianas producen bloqueos AV de alto grado (Mobitz II o completo con QRS ancho).',
    rhythmId: 'avb_3',
    rhythmLabel: 'Bloqueo AV Completo',
    accent: '#38BDF8',
  },
  {
    id: 'rbb',
    index: 5,
    name: 'Rama Derecha del Haz de His',
    shortName: 'Rama Derecha',
    cx: 221,
    cy: 189,
    intrinsicRate: '20 – 40 lpm',
    velocity: '2,0 – 3,0 m/s',
    ecgCorrelation: 'Despolarización del ventrículo derecho (QRS)',
    description:
      'Cordón delgado y largo que desciende por la cara derecha del tabique interventricular hasta la banda moderadora y el ápex del ventrículo derecho.',
    pathologyNote:
      'Su bloqueo (BRDHH) ensancha el QRS (≥ 120 ms) con patrón rSR′ en V1 y onda S empastada en V6 y DI.',
    rhythmId: 'rbbb',
    rhythmLabel: 'Bloqueo Rama Derecha',
    accent: '#38BDF8',
  },
  {
    id: 'lbb',
    index: 6,
    name: 'Rama Izquierda (Fascículos Ant. y Post.)',
    shortName: 'Rama Izquierda',
    cx: 237,
    cy: 171,
    intrinsicRate: '20 – 40 lpm',
    velocity: '2,0 – 3,0 m/s',
    ecgCorrelation: 'Activación septal inicial (izq→der) y VI (QRS)',
    description:
      'Tronco ancho que se divide en fascículo anterior izquierdo y fascículo posterior izquierdo, asegurando la activación rápida y sincrónica del ventrículo izquierdo.',
    pathologyNote:
      'Su bloqueo (BRIHH) produce QRS ≥ 120 ms, ondas R anchas/melladas en DI, aVL, V5–V6 y S profunda en V1.',
    rhythmId: 'lbbb',
    rhythmLabel: 'Bloqueo Rama Izquierda',
    accent: '#E5B85C',
  },
  {
    id: 'purkinje',
    index: 7,
    name: 'Red de Fibras de Purkinje',
    shortName: 'Fibras de Purkinje',
    cx: 304,
    cy: 200,
    intrinsicRate: '20 – 40 lpm',
    velocity: '3,0 – 4,0 m/s',
    ecgCorrelation: 'Complejo QRS normal estrecho (< 120 ms)',
    description:
      'Red subendocárdica de conducción ultrarrápida que propaga el impulso de endocardio a epicardio y del ápex a la base para una contracción ventricular coordinada.',
    pathologyNote:
      'Actúa como marcapasos de rescate final (ritmo idioventricular de QRS ancho) si fallan los nodos superiores.',
    rhythmId: 'idioventricular',
    rhythmLabel: 'Ritmo Idioventricular',
    accent: '#E5B85C',
  },
];

interface ClinicalAnatomyAtlasProps {
  initialTab?: AtlasTab;
  compact?: boolean;
}

export const ClinicalAnatomyAtlas: React.FC<ClinicalAnatomyAtlasProps> = ({
  initialTab = 'electrodes',
  compact = false,
}) => {
  const [tab, setTab] = useState<AtlasTab>(initialTab);
  const [standard, setStandard] = useState<ColorStandard>('iec');
  const [electrodeView, setElectrodeView] = useState<ElectrodeView>('standard');
  const [showMarkers, setShowMarkers] = useState<boolean>(true);
  const [selectedElectrodeId, setSelectedElectrodeId] = useState<string>('V1');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('sa');
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const [posteriorReady, setPosteriorReady] = useState<boolean>(() =>
    isImageDecoded(torsoPosteriorImg)
  );

  const annotator = useDiagramAnnotator({
    persistKey: compact ? undefined : `clinical-atlas-${tab}`,
  });

  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const setActiveModule = useAppStore((s) => s.setActiveModule);

  const selectedElectrode =
    ELECTRODE_POINTS.find((e) => e.id === selectedElectrodeId) ?? ELECTRODE_POINTS[0];
  const selectedNode =
    CONDUCTION_NODES.find((n) => n.id === selectedNodeId) ?? CONDUCTION_NODES[0];

  const handleSelectElectrode = (pt: ElectrodePoint) => {
    setSelectedElectrodeId(pt.id);
    if (pt.group === 'right') {
      setElectrodeView('right');
    } else if (pt.group === 'posterior') {
      setElectrodeView('posterior');
    } else {
      setElectrodeView('standard');
    }
  };

  const handleSwitchElectrodeView = (nextView: ElectrodeView) => {
    setElectrodeView(nextView);
    if (nextView === 'right' && selectedElectrode.group !== 'right') {
      setSelectedElectrodeId('V4R');
    } else if (nextView === 'posterior' && selectedElectrode.group !== 'posterior') {
      setSelectedElectrodeId('V8');
    } else if (
      nextView === 'standard' &&
      selectedElectrode.group !== 'precordial' &&
      selectedElectrode.group !== 'limb'
    ) {
      setSelectedElectrodeId('V1');
    }
  };

  useEffect(() => {
    if (tab !== 'electrodes') return;
    ensureImageDecoded(torsoCleanImg);
    if (isImageDecoded(torsoPosteriorImg)) {
      setPosteriorReady(true);
      return;
    }
    let active = true;
    ensureImageDecoded(torsoPosteriorImg).then((ok) => {
      if (active && ok) setPosteriorReady(true);
    });
    return () => {
      active = false;
    };
  }, [tab]);

  useEffect(() => {
    if (fullscreen) {
      notifySubViewPushed();
    }
  }, [fullscreen]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  useBackInterceptor(() => {
    if (fullscreen) {
      setFullscreen(false);
      return true;
    }
    return false;
  });

  const renderIllustrationStage = (isModal: boolean) => {
    if (tab === 'electrodes') {
      const visibleElectrodes = ELECTRODE_POINTS.filter((pt) => {
        if (electrodeView === 'standard') {
          return pt.group === 'precordial' || pt.group === 'limb';
        }
        if (electrodeView === 'right') {
          return pt.group === 'right' || pt.id === 'V1' || pt.id === 'V2';
        }
        return pt.group === 'posterior';
      });

      const isPosteriorView = electrodeView === 'posterior';
      const markersSyncedReady = !isPosteriorView || posteriorReady;

      const content = (
        <>
          <img
            src={torsoCleanImg}
            alt={
              electrodeView === 'right'
                ? 'Ilustración anatómica anterior del tórax para colocación de derivaciones derechas V3R a V6R'
                : 'Ilustración anatómica de tórax y extremidades para colocación de electrodos de ECG de 12 derivaciones'
            }
            decoding="sync"
            loading="eager"
            aria-hidden={isPosteriorView}
            className={`w-full h-full object-cover block ${
              isPosteriorView ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
            draggable={false}
            referrerPolicy="no-referrer"
          />
          <img
            src={torsoPosteriorImg}
            alt="Ilustración anatómica posterior del tórax para colocación de derivaciones V7, V8 y V9"
            decoding="sync"
            loading="eager"
            aria-hidden={!isPosteriorView}
            onLoad={(e) => {
              if (!posteriorReady) {
                markImageElementDecoded(torsoPosteriorImg, e.currentTarget).then((ok) => {
                  if (ok) setPosteriorReady(true);
                });
              }
            }}
            className={`absolute inset-0 w-full h-full object-cover block ${
              isPosteriorView && posteriorReady
                ? 'opacity-100'
                : 'opacity-0 pointer-events-none'
            }`}
            draggable={false}
            referrerPolicy="no-referrer"
          />
          {showMarkers && markersSyncedReady && (
            <svg
              viewBox="0 0 400 300"
              className="absolute inset-0 w-full h-full"
              role="group"
              aria-label={
                electrodeView === 'posterior'
                  ? 'Marcadores interactivos de derivaciones posteriores V7, V8 y V9'
                  : electrodeView === 'right'
                    ? 'Marcadores interactivos de derivaciones derechas V3R a V6R'
                    : 'Marcadores interactivos de electrodos de 12 derivaciones'
              }
            >
              {electrodeView === 'standard' && (
                <>
                  {/* Subtle anatomical vertical reference lines (patient's left chest) */}
                  <g stroke="#BAE6FD" strokeOpacity="0.4" strokeWidth="0.7" strokeDasharray="3 2.5">
                    <line x1="246" y1="54" x2="246" y2="178" />
                    <line x1="263" y1="78" x2="263" y2="178" />
                    <line x1="279" y1="90" x2="279" y2="178" />
                  </g>
                  {/* Horizontal 4th & 5th ICS guide hints */}
                  <g stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="0.6" strokeDasharray="2 2">
                    <line x1="170" y1="114" x2="229" y2="114" />
                    <line x1="234" y1="138" x2="290" y2="138" />
                  </g>
                  {/* Tiny clinical line abbreviations */}
                  <g fill="#BAE6FD" fillOpacity="0.82" fontSize="5.2" fontFamily="monospace" textAnchor="middle">
                    <text x="246" y="185">LMC</text>
                    <text x="263" y="185">LAA</text>
                    <text x="279" y="185">LAM</text>
                  </g>
                  {/* Soft curved connector between V1-V6 */}
                  <polyline
                    points="184,114 216,114 231,126 246,138 263,138 279,138"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.32"
                    strokeWidth="0.9"
                  />
                </>
              )}

              {electrodeView === 'right' && (
                <>
                  {/* Subtle anatomical vertical reference lines (patient's right chest) */}
                  <g stroke="#BAE6FD" strokeOpacity="0.42" strokeWidth="0.7" strokeDasharray="3 2.5">
                    <line x1="154" y1="54" x2="154" y2="178" />
                    <line x1="137" y1="78" x2="137" y2="178" />
                    <line x1="121" y1="90" x2="121" y2="178" />
                  </g>
                  {/* Horizontal 4th & 5th ICS guide hints */}
                  <g stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="0.6" strokeDasharray="2 2">
                    <line x1="170" y1="114" x2="229" y2="114" />
                    <line x1="110" y1="138" x2="168" y2="138" />
                  </g>
                  <g fill="#BAE6FD" fillOpacity="0.85" fontSize="5.2" fontFamily="monospace" textAnchor="middle">
                    <text x="154" y="185">LMC der</text>
                    <text x="137" y="185">LAA der</text>
                    <text x="121" y="185">LAM der</text>
                  </g>
                  {/* Curved connector from V1 through V3R-V6R */}
                  <polyline
                    points="184,114 169,126 154,138 137,138 121,138"
                    fill="none"
                    stroke="#38BDF8"
                    strokeOpacity="0.55"
                    strokeWidth="1.05"
                  />
                </>
              )}

              {electrodeView === 'posterior' && (
                <>
                  {/* Posterior anatomical vertical lines (LAP, LME, LPV) */}
                  <g stroke="#BAE6FD" strokeOpacity="0.42" strokeWidth="0.7" strokeDasharray="3 2.5">
                    <line x1="124" y1="88" x2="124" y2="178" />
                    <line x1="154" y1="68" x2="154" y2="178" />
                    <line x1="184" y1="58" x2="184" y2="178" />
                  </g>
                  {/* 5th ICS posterior horizontal continuation */}
                  <g stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="0.7" strokeDasharray="2 2">
                    <line x1="110" y1="138" x2="196" y2="138" />
                  </g>
                  <g fill="#BAE6FD" fillOpacity="0.85" fontSize="5.2" fontFamily="monospace" textAnchor="middle">
                    <text x="124" y="185">LAP</text>
                    <text x="154" y="185">LME</text>
                    <text x="184" y="185">LPV</text>
                  </g>
                  <text
                    x="154"
                    y="124"
                    fill="#E5B85C"
                    fillOpacity="0.82"
                    fontSize="4.6"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    ÁNG. ESCAPULAR
                  </text>
                  <polyline
                    points="124,138 154,138 184,138"
                    fill="none"
                    stroke="#E5B85C"
                    strokeOpacity="0.58"
                    strokeWidth="1.05"
                  />
                </>
              )}

              {/* Left / Right patient orientation indicator */}
              <g fill="#CBD9EC" fillOpacity="0.75" fontSize="6" fontFamily="monospace">
                <text x="14" y="18">
                  {electrodeView === 'posterior' ? 'IZQ. PACIENTE (DORSO)' : 'DER. PACIENTE'}
                </text>
                <text x="386" y="18" textAnchor="end">
                  {electrodeView === 'posterior' ? 'DER. PACIENTE (DORSO)' : 'IZQ. PACIENTE'}
                </text>
              </g>

              {/* Electrode discs */}
              {visibleElectrodes.map((pt) => {
                const active = pt.id === selectedElectrode.id;
                const isSternalRef = electrodeView === 'right' && (pt.id === 'V1' || pt.id === 'V2');
                const fill = standard === 'iec' ? pt.colorIec : pt.colorAha;
                const textFill = standard === 'iec' ? pt.textIec : pt.textAha;
                const label = standard === 'iec' ? pt.labelIec : pt.labelAha;
                const baseR =
                  pt.group === 'limb'
                    ? 8.5
                    : pt.group === 'right' || pt.group === 'posterior'
                      ? 7.4
                      : isSternalRef
                        ? 5.8
                        : 6.8;
                const r = active ? baseR + 1.6 : baseR;

                return (
                  <g
                    key={pt.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${label}: ${pt.landmark}`}
                    className="cursor-pointer focus:outline-none"
                    opacity={isSternalRef && !active ? 0.68 : 1}
                    onClick={() => handleSelectElectrode(pt)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectElectrode(pt);
                      }
                    }}
                  >
                    {/* Generous invisible hit area for touch screens */}
                    <circle cx={pt.cx} cy={pt.cy} r={14} fill="transparent" />
                    {/* Outer selection pulse ring */}
                    {active && (
                      <circle
                        cx={pt.cx}
                        cy={pt.cy}
                        r={r + 4.2}
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="1.6"
                        strokeOpacity="0.95"
                      />
                    )}
                    {/* Subtle drop shadow ring */}
                    <circle
                      cx={pt.cx}
                      cy={pt.cy}
                      r={r + 1.2}
                      fill="#060B0A"
                      fillOpacity="0.65"
                    />
                    {/* Electrode colored circle */}
                    <circle
                      cx={pt.cx}
                      cy={pt.cy}
                      r={r}
                      fill={fill}
                      stroke={active ? '#FFFFFF' : '#E2EEE8'}
                      strokeWidth={active ? '1.6' : '0.95'}
                    />
                    {/* Label inside disc */}
                    <text
                      x={pt.cx}
                      y={pt.cy + 0.4}
                      fill={textFill}
                      fontSize={
                        pt.group === 'limb'
                          ? '6.6'
                          : label.length >= 3
                            ? '4.8'
                            : '5.4'
                      }
                      fontWeight="700"
                      fontFamily="monospace"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </>
      );

      return (
        <div
          className={`relative w-full aspect-[4/3] bg-[#080E1A] overflow-hidden select-none ${
            isModal ? 'max-h-[82dvh] mx-auto' : 'border border-[#24344D]'
          }`}
        >
          {compact ? (
            content
          ) : (
            <DiagramAnnotatorStage
              controller={annotator}
              coordW={400}
              coordH={300}
              className="w-full h-full"
            >
              {content}
            </DiagramAnnotatorStage>
          )}
        </div>
      );
    }

    const conductionContent = (
      <>
        <img
          src={conductionSystemImg}
          alt="Ilustración anatómica del sistema de conducción eléctrico cardíaco"
          className="w-full h-full object-cover block"
          draggable={false}
        />
        {showMarkers && (
          <svg
            viewBox="0 0 400 300"
            className="absolute inset-0 w-full h-full"
            role="group"
            aria-label="Marcadores interactivos del sistema de conducción cardíaco"
          >
            {CONDUCTION_NODES.map((node) => {
              const active = node.id === selectedNode.id;
              const r = active ? 10 : 8;
              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.index}. ${node.name}`}
                  className="cursor-pointer focus:outline-none"
                  onClick={() => setSelectedNodeId(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedNodeId(node.id);
                    }
                  }}
                >
                  <circle cx={node.cx} cy={node.cy} r={16} fill="transparent" />
                  {active && (
                    <circle
                      cx={node.cx}
                      cy={node.cy}
                      r={r + 4.5}
                      fill="none"
                      stroke={node.accent}
                      strokeWidth="1.7"
                      strokeOpacity="0.95"
                    />
                  )}
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={r + 1.4}
                    fill="#060B0A"
                    fillOpacity="0.72"
                  />
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={r}
                    fill={active ? node.accent : '#0C182B'}
                    stroke={active ? '#FFFFFF' : node.accent}
                    strokeWidth={active ? '1.6' : '1.3'}
                  />
                  <text
                    x={node.cx}
                    y={node.cy + 0.4}
                    fill={active ? '#080E1A' : '#EDF4FC'}
                    fontSize="7.4"
                    fontWeight="700"
                    fontFamily="monospace"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {node.index}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </>
    );

    return (
      <div
        className={`relative w-full aspect-[4/3] bg-[#080E1A] overflow-hidden select-none ${
          isModal ? 'max-h-[82dvh] mx-auto' : 'border border-[#24344D]'
        }`}
      >
        {compact ? (
          conductionContent
        ) : (
          <DiagramAnnotatorStage
            controller={annotator}
            coordW={400}
            coordH={300}
            className="w-full h-full"
          >
            {conductionContent}
          </DiagramAnnotatorStage>
        )}
      </div>
    );
  };

  return (
    <section className="border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
      {/* Header & Utility Controls */}
      <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-semibold text-[#EDF4FC]">
            Atlas Anatómico Interactivo ECG
          </h3>
          <p className="text-xs text-[#889DBB]">
            Láminas didácticas de alta precisión con marcadores táctiles para repaso clínico y enseñanza.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            onClick={() => setActiveModule('fundamentos')}
            className="min-h-[34px] px-2.5 py-1.5 border border-[#38BDF8]/45 bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 text-[11px] font-semibold text-[#38BDF8] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Ver los 20 Atlas
          </button>

          {(tab === 'electrodes' || tab === 'conduction') && (
            <>
              {/* IEC / AHA standard toggle (only for electrodes) */}
              {tab === 'electrodes' && (
                <div className="flex items-center border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
                  <button
                    type="button"
                    onClick={() => setStandard('iec')}
                    className={`min-h-[34px] px-2.5 py-1 text-[11px] font-mono-tabular font-semibold transition-colors ${
                      standard === 'iec'
                        ? 'bg-[#1B2942] text-[#BAE6FD]'
                        : 'text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    IEC
                  </button>
                  <button
                    type="button"
                    onClick={() => setStandard('aha')}
                    className={`min-h-[34px] px-2.5 py-1 text-[11px] font-mono-tabular font-semibold transition-colors ${
                      standard === 'aha'
                        ? 'bg-[#1B2942] text-[#BAE6FD]'
                        : 'text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    AHA
                  </button>
                </div>
              )}

              {/* Clean artwork toggle */}
              <button
                type="button"
                onClick={() => setShowMarkers((v) => !v)}
                className="min-h-[34px] px-2.5 py-1.5 border border-[#24344D] bg-[#0B1220] hover:bg-[#1B2942] text-[11px] font-medium text-[#CBD9EC] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                {showMarkers ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-[#889DBB] shrink-0" aria-hidden="true" />
                    Ocultar marcas
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                    Mostrar marcas
                  </>
                )}
              </button>

              {!compact && (
                <>
                  <button
                    type="button"
                    onClick={() => annotator.selectTool('loupe')}
                    aria-pressed={annotator.tool === 'loupe'}
                    title="Inspeccionar con lupa óptica"
                    className={`min-h-[34px] px-2.5 py-1.5 border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      annotator.tool === 'loupe'
                        ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-semibold'
                        : 'border-[#24344D] bg-[#0B1220] hover:bg-[#1B2942] text-[#CBD9EC]'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Lupa
                  </button>

                  <button
                    type="button"
                    onClick={annotator.toggleToolbar}
                    aria-pressed={annotator.toolsOpen}
                    title="Herramientas de pizarra: lápiz, resaltar, flecha, texto, regla y láser"
                    className={`min-h-[34px] px-2.5 py-1.5 border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      annotator.toolsOpen
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                        : 'border-[#24344D] bg-[#0B1220] hover:bg-[#1B2942] text-[#CBD9EC]'
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Pizarra
                    {annotator.annotations.length > 0 && (
                      <span className="font-mono-tabular text-[10px] px-1 bg-[#38BDF8] text-[#061221] font-bold">
                        {annotator.annotations.length}
                      </span>
                    )}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setFullscreen(true)}
                aria-label={
                  tab === 'electrodes'
                    ? 'Ampliar ilustración de electrodos'
                    : 'Ampliar ilustración del sistema de conducción'
                }
                className="min-h-[34px] px-2.5 py-1.5 border border-[#24344D] bg-[#0B1220] hover:bg-[#1B2942] text-[11px] font-medium text-[#EDF4FC] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                Ampliar
              </button>
            </>
          )}
        </div>
      </div>

      {/* Responsive 2-col (mobile) / 5-column (desktop) Atlas Tab Bar */}
      <div
        role="tablist"
        aria-label="Láminas del Atlas Anatómico"
        className="grid grid-cols-2 sm:grid-cols-5 bg-[#0F172A]"
      >
        {(
          [
            {
              id: 'electrodes' as const,
              fullLabel: 'Electrodos (12+ Deriv.)',
              icon: Stethoscope,
            },
            {
              id: 'conduction' as const,
              fullLabel: 'Sistema de Conducción',
              icon: HeartPulse,
            },
            {
              id: 'heart3d' as const,
              fullLabel: 'Corazón 3D · Territorios',
              icon: Box,
            },
            {
              id: 'measurements' as const,
              fullLabel: 'Medidas P–QRS–T',
              icon: Ruler,
            },
            {
              id: 'hexaxial' as const,
              fullLabel: 'Sistema Hexaxial',
              icon: Compass,
            },
          ]
        ).map((item, idx) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const borderClasses = [
            idx % 2 === 0 ? 'border-r border-[#24344D] sm:border-r-0' : '',
            idx < 4 ? 'border-b border-[#24344D] sm:border-b-0 sm:border-r sm:border-[#24344D]' : '',
            idx === 4 ? 'col-span-2 sm:col-span-1' : '',
          ].join(' ');
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onPointerDown={item.id === 'heart3d' ? preloadHeart3D : undefined}
              onTouchStart={item.id === 'heart3d' ? preloadHeart3D : undefined}
              onMouseEnter={item.id === 'heart3d' ? preloadHeart3D : undefined}
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-2 sm:px-2.5 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 text-center touch-manipulation transition-colors min-w-0 ${borderClasses} ${
                active
                  ? 'bg-[#1B2942] text-[#38BDF8] shadow-[inset_0_-2px_0_0_#38BDF8]'
                  : 'text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#131E33]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="leading-tight">{item.fullLabel}</span>
            </button>
          );
        })}
      </div>

      {tab === 'heart3d' ? (
        <LazyHeart3DPanel compact={compact} />
      ) : tab === 'measurements' ? (
        <EcgWaveMeasurementsCard compact={compact} />
      ) : tab === 'hexaxial' ? (
        <HexaxialAxisCard compact={compact} />
      ) : (
      /* Main Split Stage */
      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-[#24344D]">
        {/* Illustration Frame */}
        <div className="xl:col-span-7 p-3 sm:p-4 bg-[#0F172A] space-y-2.5">
          {tab === 'electrodes' && (
            <div
              role="group"
              aria-label="Vista anatómica de electrodos"
              className="grid grid-cols-3 border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]"
            >
              {(
                [
                  { id: 'standard' as const, label: 'Estándar (12)' },
                  { id: 'right' as const, label: 'Derechas (V3R–V6R)' },
                  { id: 'posterior' as const, label: 'Posteriores (V7–V9)' },
                ]
              ).map((v) => {
                const active = electrodeView === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSwitchElectrodeView(v.id)}
                    aria-pressed={active}
                    className={`min-h-[34px] px-2 py-1 text-[11px] font-semibold touch-manipulation transition-colors ${
                      active
                        ? 'bg-[#1B2942] text-[#38BDF8] shadow-[inset_0_-2px_0_0_#38BDF8]'
                        : 'text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#131E33]'
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          )}
          {!compact && <DiagramAnnotatorToolbar controller={annotator} />}
          {renderIllustrationStage(false)}
          <p className="mt-2 text-[11px] text-[#889DBB] leading-relaxed">
            {tab === 'electrodes'
              ? electrodeView === 'right'
                ? `Derivaciones derechas (${standard.toUpperCase()}): espejan V3–V6 sobre el hemitórax derecho (5.° EIC LMC/LAA/LAM derechas). Clave en IAM inferior para descartar infarto del VD.`
                : electrodeView === 'posterior'
                  ? `Derivaciones posteriores (${standard.toUpperCase()}): V7 (LAP), V8 (medioescapular bajo la punta de la escápula) y V9 (paravertebral izq.) en el 5.° EIC posterior. Clave si hay descenso del ST en V1–V3.`
                  : `Código ${standard.toUpperCase()} (${standard === 'iec' ? 'Europa / Internacional' : 'AHA / América'}). En ECG estándar de reposo los electrodos periféricos van en muñecas y tobillos (referencia distal mostrada para visualización completa).`
              : 'Representación anatómica del impulso eléctrico: nodo SA → vías internodales → nodo AV → haz de His → ramas derecha e izquierda → red de Purkinje.'}
          </p>
        </div>

        {/* Inspector Panel */}
        <div className="xl:col-span-5 p-3.5 sm:p-4 flex flex-col justify-between gap-4 bg-[#131E33]">
          {tab === 'electrodes' ? (
            <>
              <div className="space-y-3">
                {/* Active Electrode Detail */}
                <div className="border border-[#24344D] bg-[#0B1220] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center min-w-[2rem] h-8 px-1 border border-[#334A6D] bg-[#131E33] text-xs font-mono-tabular font-bold text-[#38BDF8]">
                        {standard === 'iec' ? selectedElectrode.labelIec : selectedElectrode.labelAha}
                      </span>
                      <div>
                        <div className="text-xs font-semibold text-[#EDF4FC]">
                          {selectedElectrode.group === 'precordial'
                            ? `Derivación Precordial ${selectedElectrode.id}`
                            : selectedElectrode.group === 'right'
                              ? `Derivación Derecha ${selectedElectrode.id}`
                              : selectedElectrode.group === 'posterior'
                                ? `Derivación Posterior ${selectedElectrode.id}`
                                : `Electrodo Periférico ${selectedElectrode.id}`}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                          {standard === 'iec'
                            ? `IEC: ${selectedElectrode.colorNameIec}`
                            : `AHA: ${selectedElectrode.colorNameAha}`}
                        </div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-tabular px-2 py-0.5 border border-[#24344D] bg-[#0F172A] text-[#BAE6FD]">
                      {selectedElectrode.group === 'precordial'
                        ? 'PLANO HORIZONTAL'
                        : selectedElectrode.group === 'right'
                          ? 'TÓRAX DERECHO'
                          : selectedElectrode.group === 'posterior'
                            ? 'CARA POSTERIOR'
                            : 'PLANO FRONTAL'}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs pt-1 border-t border-[#24344D]">
                    <div>
                      <span className="text-[#889DBB] font-medium">Ubicación exacta: </span>
                      <span className="text-[#EDF4FC] font-semibold">{selectedElectrode.landmark}</span>
                    </div>
                    <div>
                      <span className="text-[#889DBB] font-medium">Territorio / Cara: </span>
                      <span className="text-[#38BDF8]">{selectedElectrode.territory}</span>
                    </div>
                    <p className="text-[11px] text-[#CBD9EC] leading-relaxed pt-1">
                      {selectedElectrode.tip}
                    </p>
                  </div>
                </div>

                {/* Quick selector grids */}
                <div className="space-y-2">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#889DBB]">
                    Precordiales estándar (V1 – V6)
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {ELECTRODE_POINTS.filter((e) => e.group === 'precordial').map((pt) => {
                      const active = pt.id === selectedElectrode.id;
                      const label = standard === 'iec' ? pt.labelIec : pt.labelAha;
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => handleSelectElectrode(pt)}
                          className={`min-h-[36px] text-xs font-mono-tabular font-semibold border transition-colors ${
                            active
                              ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                              : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:bg-[#1B2942]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#889DBB]">
                      Derechas (V3R – V6R)
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {ELECTRODE_POINTS.filter((e) => e.group === 'right').map((pt) => {
                        const active = pt.id === selectedElectrode.id;
                        return (
                          <button
                            key={pt.id}
                            type="button"
                            onClick={() => handleSelectElectrode(pt)}
                            className={`min-h-[34px] text-[11px] font-mono-tabular font-semibold border transition-colors ${
                              active
                                ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                                : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:bg-[#1B2942]'
                            }`}
                          >
                            {pt.id}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#889DBB]">
                      Posteriores (V7 – V9)
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {ELECTRODE_POINTS.filter((e) => e.group === 'posterior').map((pt) => {
                        const active = pt.id === selectedElectrode.id;
                        return (
                          <button
                            key={pt.id}
                            type="button"
                            onClick={() => handleSelectElectrode(pt)}
                            className={`min-h-[34px] text-[11px] font-mono-tabular font-semibold border transition-colors ${
                              active
                                ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                                : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:bg-[#1B2942]'
                            }`}
                          >
                            {pt.id}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#889DBB]">
                    Extremidades ({standard === 'iec' ? 'R · L · N · F' : 'RA · LA · RL · LL'})
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ELECTRODE_POINTS.filter((e) => e.group === 'limb').map((pt) => {
                      const active = pt.id === selectedElectrode.id;
                      const label = standard === 'iec' ? pt.labelIec : pt.labelAha;
                      return (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => handleSelectElectrode(pt)}
                          className={`min-h-[36px] px-2 text-xs font-mono-tabular font-semibold border transition-colors ${
                            active
                              ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                              : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:bg-[#1B2942]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Quick reference cheat row */}
              <div className="border-t border-[#24344D] pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#889DBB]">
                <span>
                  LMC: Medioclavicular · LAA/LAP: Axilar ant./post. · LME: Medioescapular · LPV: Paravertebral
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3">
                {/* Active Conduction Node Detail */}
                <div className="border border-[#24344D] bg-[#0B1220] p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center w-8 h-8 border border-[#38BDF8] bg-[#38BDF8]/15 text-xs font-mono-tabular font-bold text-[#38BDF8] shrink-0">
                        {selectedNode.index}
                      </span>
                      <div>
                        <div className="text-xs sm:text-sm font-semibold text-[#EDF4FC]">
                          {selectedNode.name}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#BAE6FD]">
                          {selectedNode.ecgCorrelation}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="border border-[#24344D] bg-[#0F172A] px-2.5 py-1.5">
                      <div className="text-[10px] font-mono-tabular text-[#889DBB]">
                        FRECUENCIA INTRÍNSECA
                      </div>
                      <div className="text-xs font-mono-tabular font-semibold text-[#38BDF8]">
                        {selectedNode.intrinsicRate}
                      </div>
                    </div>
                    <div className="border border-[#24344D] bg-[#0F172A] px-2.5 py-1.5">
                      <div className="text-[10px] font-mono-tabular text-[#889DBB]">
                        VELOCIDAD CONDUCCIÓN
                      </div>
                      <div className="text-xs font-mono-tabular font-semibold text-[#E5B85C]">
                        {selectedNode.velocity}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#CBD9EC] leading-relaxed">
                    {selectedNode.description}
                  </p>
                  <p className="text-[11px] text-[#889DBB] leading-relaxed border-t border-[#24344D] pt-2">
                    <span className="text-[#E5B85C] font-semibold">Correlación clínica: </span>
                    {selectedNode.pathologyNote}
                  </p>

                  <button
                    type="button"
                    onClick={() => loadRhythmInSimulator(selectedNode.rhythmId)}
                    className="w-full min-h-[38px] px-3 py-2 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#080E1A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 text-center leading-snug transition-colors"
                  >
                    <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Abrir ejemplo en Simulador: {selectedNode.rhythmLabel}</span>
                  </button>
                </div>

                {/* Node List Selector */}
                <div className="divide-y divide-[#24344D] border border-[#24344D] bg-[#0B1220]">
                  {CONDUCTION_NODES.map((node) => {
                    const active = node.id === selectedNode.id;
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-[#1B2942] text-[#38BDF8]'
                            : 'text-[#CBD9EC] hover:bg-[#131E33]'
                        }`}
                      >
                        <span className="text-xs font-medium leading-snug">
                          <span className="font-mono-tabular mr-2 opacity-80">{node.index}.</span>
                          {node.shortName}
                        </span>
                        <span className="text-[10px] font-mono-tabular text-[#889DBB] shrink-0">
                          {node.intrinsicRate}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      )}

      {/* Fullscreen Zoom View (Edge-to-edge full width) */}
      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vista ampliada del atlas anatómico"
          className="fixed inset-0 z-50 bg-[#0F172A] w-full h-[100dvh] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] flex flex-col overflow-hidden"
        >
          <div className="w-full h-full flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#24344D] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="text-xs sm:text-sm font-semibold text-[#EDF4FC] leading-snug min-w-0 flex-1 break-words">
                {tab === 'electrodes'
                  ? `Colocación de Electrodos (${
                      electrodeView === 'right'
                        ? 'Derechas V3R–V6R'
                        : electrodeView === 'posterior'
                          ? 'Posteriores V7–V9'
                          : '12 Derivaciones'
                    } · ${standard.toUpperCase()})`
                  : 'Sistema de Conducción Eléctrico Cardíaco'}
              </div>
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                {tab === 'electrodes' && (
                  <div className="flex items-center border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
                    {(
                      [
                        { id: 'standard' as const, label: 'Estándar' },
                        { id: 'right' as const, label: 'Derechas' },
                        { id: 'posterior' as const, label: 'Posteriores' },
                      ]
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSwitchElectrodeView(v.id)}
                        className={`min-h-[32px] px-2 py-1 text-[11px] font-semibold transition-colors ${
                          electrodeView === v.id
                            ? 'bg-[#1B2942] text-[#38BDF8]'
                            : 'text-[#889DBB] hover:text-[#EDF4FC]'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                )}
                {!compact && (
                  <>
                    <button
                      type="button"
                      onClick={() => annotator.selectTool('loupe')}
                      aria-pressed={annotator.tool === 'loupe'}
                      className={`min-h-[32px] px-2.5 py-1 border text-[11px] inline-flex items-center gap-1 ${
                        annotator.tool === 'loupe'
                          ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-semibold'
                          : 'border-[#24344D] bg-[#0B1220] text-[#CBD9EC]'
                      }`}
                    >
                      <Search className="w-3.5 h-3.5" aria-hidden="true" />
                      Lupa
                    </button>
                    <button
                      type="button"
                      onClick={annotator.toggleToolbar}
                      aria-pressed={annotator.toolsOpen}
                      className={`min-h-[32px] px-2.5 py-1 border text-[11px] inline-flex items-center gap-1 ${
                        annotator.toolsOpen
                          ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                          : 'border-[#24344D] bg-[#0B1220] text-[#CBD9EC]'
                      }`}
                    >
                      <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                      Pizarra
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowMarkers((v) => !v)}
                  className="min-h-[32px] px-2.5 py-1 border border-[#24344D] bg-[#0B1220] text-[11px] text-[#CBD9EC] inline-flex items-center gap-1"
                >
                  {showMarkers ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      Limpia
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      Marcas
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreen(false)}
                  aria-label="Cerrar vista ampliada"
                  className="min-h-[32px] px-2.5 py-1 border border-[#334A6D] bg-[#131E33] hover:bg-[#1B2942] text-xs text-[#EDF4FC] inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  Cerrar
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {!compact && <DiagramAnnotatorToolbar controller={annotator} />}
              {renderIllustrationStage(true)}
              <div className="px-3.5 py-2 border-t border-[#24344D] bg-[#0B1220] text-xs text-[#CBD9EC] flex flex-wrap items-center justify-between gap-2">
                {tab === 'electrodes' ? (
                  <>
                    <span className="break-words min-w-0">
                      <strong className="text-[#38BDF8] font-mono-tabular">
                        {standard === 'iec' ? selectedElectrode.labelIec : selectedElectrode.labelAha}
                      </strong>{' '}
                      — {selectedElectrode.landmark}
                    </span>
                    <span className="text-[11px] text-[#889DBB] break-words">{selectedElectrode.territory}</span>
                  </>
                ) : (
                  <>
                    <span className="break-words min-w-0">
                      <strong className="text-[#38BDF8] font-mono-tabular">
                        {selectedNode.index}. {selectedNode.name}
                      </strong>{' '}
                      — {selectedNode.ecgCorrelation}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-[#E5B85C] break-words">
                      {selectedNode.intrinsicRate} · {selectedNode.velocity}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
