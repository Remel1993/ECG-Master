import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import conductionImg from '../../assets/images/cardiac_conduction_system_1796634056969.jpg';
import torsoElectrodesImg from '../../assets/images/ecg_torso_clean_1796634185360.jpg';
import cardiacAnatomyImg from '../../assets/images/atlas_cardiac_anatomy_valves_1796671384241.jpg';
import coronaryArteriesImg from '../../assets/images/atlas_coronary_arteries_heart_1796671386755.jpg';
import cardiacVectorsImg from '../../assets/images/atlas_cardiac_vectors_torso_1796671386190.jpg';
import actionPotentialImg from '../../assets/images/atlas_action_potential_membrane_1796671386842.jpg';
import cardiacCycleImg from '../../assets/images/atlas_cardiac_cycle_systole_1796671386435.jpg';
import hypertrophyImg from '../../assets/images/atlas_hypertrophy_chambers_1796671387349.jpg';
import {
  AtlasDiagramKind,
  AtlasHotspot,
  AtlasImageKey,
  VisualAtlasItem,
} from '../../data/visualAtlases';

const IMAGE_MAP: Record<AtlasImageKey, string> = {
  conduction: conductionImg,
  anatomy: cardiacAnatomyImg,
  action_potential: actionPotentialImg,
  vectors: cardiacVectorsImg,
  electrodes: torsoElectrodesImg,
  cardiac_cycle: cardiacCycleImg,
  coronary: coronaryArteriesImg,
  hypertrophy: hypertrophyImg,
};

const FONT_SANS = "'IBM Plex Sans', system-ui, -apple-system, sans-serif";
const FONT_MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace";

const AUTO_PLAY_KINDS = new Set<AtlasDiagramKind>([
  'conduction_plate',
  'anatomy_plate',
  'action_potential_hybrid',
  'vectors_plate',
  'waves_intervals_svg',
  'cardiac_cycle_hybrid',
  'coronary_plate',
  'atrial_depolarization_svg',
  'ventricular_depolarization_svg',
  'ventricular_repolarization_svg',
  'normal_abnormal_conduction_svg',
]);

/** Samples an (x, y) position along a multi-point pathway for t in [0, 1] */
function samplePolyline(
  pts: Array<{ x: number; y: number }>,
  t: number
): { x: number; y: number } {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];
  const clamped = Math.max(0, Math.min(1, t));
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1].x - pts[i].x;
    const dy = pts[i + 1].y - pts[i].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }
  if (total <= 0.001) return pts[0];
  let dist = clamped * total;
  for (let i = 0; i < segLengths.length; i++) {
    const seg = segLengths[i];
    if (dist <= seg || i === segLengths.length - 1) {
      const ratio = seg > 0 ? dist / seg : 0;
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * ratio,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * ratio,
      };
    }
    dist -= seg;
  }
  return pts[pts.length - 1];
}

/** Renders a glowing electrical spark traveling along a pathway */
const ElectricSpark: React.FC<{
  x: number;
  y: number;
  color?: string;
  radius?: number;
}> = ({ x, y, color = '#20D69A', radius = 9 }) => (
  <g pointerEvents="none">
    <circle cx={x} cy={y} r={radius * 2.1} fill={color} fillOpacity="0.24" />
    <circle cx={x} cy={y} r={radius * 1.35} fill={color} fillOpacity="0.55" />
    <circle cx={x} cy={y} r={radius * 0.72} fill="#FFFFFF" />
  </g>
);

interface VisualAtlasStageProps {
  atlas: VisualAtlasItem;
  compact?: boolean;
  selectedHotspotId?: string;
  onSelectHotspot?: (hotspot: AtlasHotspot) => void;
  exerciseActive?: boolean;
  onExerciseHotspotPick?: (hotspotId: string) => void;
}

export const VisualAtlasStage: React.FC<VisualAtlasStageProps> = ({
  atlas,
  compact = false,
  selectedHotspotId,
  onSelectHotspot,
  exerciseActive = false,
  onExerciseHotspotPick,
}) => {
  const [internalHotspotId, setInternalHotspotId] = useState<string>(
    atlas.hotspots[0]?.id ?? ''
  );
  const [showMarkers, setShowMarkers] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(() =>
    AUTO_PLAY_KINDS.has(atlas.diagramKind)
  );
  const [animStepIdx, setAnimStepIdx] = useState<number>(0);
  const [animTick, setAnimTick] = useState<number>(0);
  const [hybridView, setHybridView] = useState<'diagram' | 'plate'>('diagram');
  const [fullscreen, setFullscreen] = useState<boolean>(false);

  // Reset state & auto-enable electrical flow animation on propagation atlases
  useEffect(() => {
    setInternalHotspotId(atlas.hotspots[0]?.id ?? '');
    setAnimStepIdx(0);
    setAnimTick(0);
    setIsPlaying(AUTO_PLAY_KINDS.has(atlas.diagramKind));
    setHybridView(
      atlas.diagramKind === 'action_potential_hybrid' ||
        atlas.diagramKind === 'cardiac_cycle_hybrid' ||
        atlas.diagramKind === 'hypertrophy_hybrid'
        ? 'diagram'
        : 'plate'
    );
  }, [atlas.id, atlas.diagramKind, atlas.hotspots]);

  // Smooth 24fps clock for continuous electrical conduction & physiological phase stepping
  useEffect(() => {
    if (!isPlaying) return;
    const tickTimer = window.setInterval(() => {
      setAnimTick((t) => (t + 1) % 120);
    }, 45);
    const stepTimer = window.setInterval(() => {
      setAnimStepIdx((idx) => (idx + 1) % Math.max(1, atlas.animationSteps.length));
    }, 2600);
    return () => {
      window.clearInterval(tickTimer);
      window.clearInterval(stepTimer);
    };
  }, [isPlaying, atlas.animationSteps.length]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  const activeHotspotId = selectedHotspotId ?? internalHotspotId;
  const activeHotspot = useMemo(
    () => atlas.hotspots.find((h) => h.id === activeHotspotId) ?? atlas.hotspots[0],
    [atlas.hotspots, activeHotspotId]
  );

  const currentStep =
    atlas.animationSteps[animStepIdx % Math.max(1, atlas.animationSteps.length)] ??
    atlas.animationSteps[0];

  const handleHotspotClick = (hs: AtlasHotspot) => {
    setInternalHotspotId(hs.id);
    onSelectHotspot?.(hs);
    if (exerciseActive) {
      onExerciseHotspotPick?.(hs.id);
    }
  };

  const isHybridDiagram =
    atlas.diagramKind === 'action_potential_hybrid' ||
    atlas.diagramKind === 'cardiac_cycle_hybrid' ||
    atlas.diagramKind === 'hypertrophy_hybrid';

  const hasPhotoPlate = Boolean(atlas.imageKey);
  const showPhotoBackground =
    hasPhotoPlate && (!isHybridDiagram || hybridView === 'plate');

  const phaseProgress = (animTick % 120) / 120;

  /**
   * 800x600 precision schematics scaled into 400x300 viewBox.
   * Concise labels (>= 18-22px in 800x600) & zero overlaps with hotspots.
   */
  const renderCustomSvgDiagram = () => {
    const kind = atlas.diagramKind;

    // 1. Conduction plate: Live electricity flowing SA -> AV -> His -> RBB/LBB -> Purkinje
    if (kind === 'conduction_plate') {
      const t = isPlaying ? phaseProgress : (animStepIdx + 0.35) / 4;
      const trunkPts = [
        { x: 228, y: 206 },
        { x: 276, y: 228 },
        { x: 298, y: 272 },
        { x: 372, y: 282 },
      ];
      const bachmannPts = [
        { x: 228, y: 206 },
        { x: 324, y: 184 },
        { x: 438, y: 214 },
      ];
      const rbbPts = [
        { x: 372, y: 282 },
        { x: 442, y: 378 },
        { x: 472, y: 422 },
      ];
      const lbbPts = [
        { x: 372, y: 282 },
        { x: 474, y: 342 },
        { x: 608, y: 400 },
      ];

      // Physiological timing: 0..0.42 atria + AV delay, 0.42..1.0 His-Purkinje
      const trunkSpark = samplePolyline(trunkPts, Math.min(1, t / 0.5));
      const bachSpark = samplePolyline(bachmannPts, Math.min(1, t / 0.34));
      const rbbSpark = samplePolyline(rbbPts, Math.max(0, (t - 0.45) / 0.55));
      const lbbSpark = samplePolyline(lbbPts, Math.max(0, (t - 0.45) / 0.55));
      const flowOffset = -phaseProgress * 44;

      return (
        <g transform="scale(0.5)" pointerEvents="none">
          {/* Base luminous conduction tracks */}
          <polyline
            points="228,206 276,228 298,272 372,282"
            fill="none"
            stroke="#20D69A"
            strokeOpacity="0.72"
            strokeWidth="5"
            strokeDasharray="10 6"
            strokeDashoffset={isPlaying ? flowOffset : 0}
          />
          <polyline
            points="228,206 324,184 438,214"
            fill="none"
            stroke="#38BDF8"
            strokeOpacity="0.65"
            strokeWidth="4"
            strokeDasharray="8 6"
            strokeDashoffset={isPlaying ? flowOffset : 0}
          />
          <polyline
            points="372,282 442,378 472,422"
            fill="none"
            stroke="#20D69A"
            strokeOpacity="0.72"
            strokeWidth="5"
            strokeDasharray="10 6"
            strokeDashoffset={isPlaying ? flowOffset : 0}
          />
          <polyline
            points="372,282 474,342 608,400"
            fill="none"
            stroke="#E5B85C"
            strokeOpacity="0.82"
            strokeWidth="5"
            strokeDasharray="10 6"
            strokeDashoffset={isPlaying ? flowOffset : 0}
          />

          {/* Live moving electrical sparks */}
          {t < 0.36 && <ElectricSpark x={bachSpark.x} y={bachSpark.y} color="#38BDF8" radius={8} />}
          {t < 0.52 && <ElectricSpark x={trunkSpark.x} y={trunkSpark.y} color="#20D69A" radius={10} />}
          {t >= 0.45 && (
            <>
              <ElectricSpark x={rbbSpark.x} y={rbbSpark.y} color="#20D69A" radius={9} />
              <ElectricSpark x={lbbSpark.x} y={lbbSpark.y} color="#E5B85C" radius={10} />
            </>
          )}

          {/* Crisp 1-line summary */}
          <rect x="16" y="14" width="510" height="42" rx="5" fill="#07110F" fillOpacity="0.94" stroke="#20D69A" strokeWidth="1.8" />
          <text x="30" y="41" fill="#FFFFFF" fontSize="19" fontWeight="700" fontFamily={FONT_MONO}>
            SA → AV (0,05 m/s) → His → Purkinje (4 m/s)
          </text>
        </g>
      );
    }

    // 2. Anatomy plate: Propagating atrial -> ventricular activation + crisp tag
    if (kind === 'anatomy_plate') {
      const isAtrial = isPlaying ? phaseProgress < 0.42 : animStepIdx <= 1;
      const pulseR = 24 + (phaseProgress % 0.5) * 32;
      return (
        <g transform="scale(0.5)" pointerEvents="none">
          {isPlaying && (
            <>
              <circle
                cx={isAtrial ? 276 : 370}
                cy={isAtrial ? 296 : 444}
                r={pulseR}
                fill="none"
                stroke="#38BDF8"
                strokeOpacity="0.85"
                strokeWidth="4.2"
              />
              <circle
                cx={isAtrial ? 496 : 512}
                cy={isAtrial ? 236 : 430}
                r={pulseR}
                fill="none"
                stroke="#FB7185"
                strokeOpacity="0.85"
                strokeWidth="4.2"
              />
            </>
          )}
          <rect x="16" y="14" width="490" height="42" rx="5" fill="#07110F" fillOpacity="0.94" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="30" y="41" fill="#FFFFFF" fontSize="19" fontWeight="700" fontFamily={FONT_MONO}>
            Anillo AV aislante · VD 25/4 · VI 120/8 mmHg
          </text>
        </g>
      );
    }

    // 3. Action Potential (Clean non-overlapping layout + animated AP & ECG electrical sparks)
    if (kind === 'action_potential_hybrid' && hybridView === 'diagram') {
      const t = isPlaying ? phaseProgress : [0.09, 0.34, 0.58, 0.8][animStepIdx % 4];
      const apPts = [
        { x: 102, y: 344 },
        { x: 146, y: 344 },
        { x: 158, y: 108 },
        { x: 180, y: 132 },
        { x: 300, y: 138 },
        { x: 400, y: 160 },
        { x: 465, y: 265 },
        { x: 525, y: 344 },
        { x: 754, y: 344 },
      ];
      const ecgPts = [
        { x: 102, y: 516 },
        { x: 146, y: 516 },
        { x: 158, y: 450 },
        { x: 174, y: 540 },
        { x: 184, y: 516 },
        { x: 390, y: 516 },
        { x: 472, y: 462 },
        { x: 525, y: 516 },
        { x: 754, y: 516 },
      ];
      const apSpark = samplePolyline(apPts, t);
      const ecgSpark = samplePolyline(ecgPts, t);

      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          {[108, 168, 228, 288, 344].map((y) => (
            <line key={y} x1="92" y1={y} x2="770" y2={y} stroke="#152822" strokeWidth="1.2" />
          ))}

          {/* Top Title */}
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            POTENCIAL DE ACCIÓN · FASES 0–4
          </text>

          {/* Refractory bars cleanly above curves */}
          <rect x="148" y="48" width="234" height="28" rx="4" fill="#E34F55" fillOpacity="0.22" stroke="#E34F55" strokeWidth="1.5" />
          <text x="265" y="68" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            PRE (Absoluto)
          </text>
          <rect x="390" y="48" width="122" height="28" rx="4" fill="#E5B85C" fillOpacity="0.22" stroke="#E5B85C" strokeWidth="1.5" />
          <text x="451" y="68" fill="#FDE68A" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            PRR
          </text>

          {/* Compact Legend Top-Right */}
          <rect x="530" y="44" width="250" height="58" rx="5" fill="#0B1613" stroke="#263B35" strokeWidth="1.4" />
          <line x1="542" y1="63" x2="574" y2="63" stroke="#20D69A" strokeWidth="4" />
          <text x="582" y="69" fill="#FFFFFF" fontSize="16" fontWeight="600" fontFamily={FONT_SANS}>Ventricular (Na⁺)</text>
          <line x1="542" y1="86" x2="574" y2="86" stroke="#E5B85C" strokeWidth="3.2" strokeDasharray="6 4" />
          <text x="582" y="92" fill="#FDE68A" fontSize="16" fontWeight="600" fontFamily={FONT_SANS}>Nodal (Ca²⁺ · If)</text>

          {/* Axes */}
          <line x1="92" y1="82" x2="92" y2="366" stroke="#94B3A8" strokeWidth="2.2" />
          <line x1="92" y1="366" x2="770" y2="366" stroke="#94B3A8" strokeWidth="2.2" />
          <g fill="#FFFFFF" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="end">
            <text x="84" y="114">+20</text>
            <text x="84" y="164">0 mV</text>
            <text x="84" y="256">−55</text>
            <text x="84" y="348">−90</text>
          </g>
          <line x1="92" y1="158" x2="770" y2="158" stroke="#345149" strokeDasharray="6 6" strokeWidth="1.4" />

          {/* Ventricular curve */}
          <path
            d="M 102 344 L 146 344 L 158 108 L 180 132 C 266 132, 354 140, 402 162 C 450 202, 488 320, 526 344 L 754 344"
            fill="none"
            stroke="#20D69A"
            strokeWidth="5"
            strokeLinejoin="round"
          />

          {/* Nodal slow-response curve */}
          <path
            d="M 102 282 C 142 268, 174 240, 198 182 C 228 158, 260 176, 304 226 C 344 270, 380 282, 428 282 C 474 264, 514 234, 540 168 C 574 176, 620 282, 754 282"
            fill="none"
            stroke="#E5B85C"
            strokeWidth="3.2"
            strokeDasharray="8 5"
          />

          {/* 5 Concise Phase Pills (clear of hotspots 190,330 / 412,280 / 630,260 / 596,470) */}
          <g fontFamily={FONT_MONO} fontSize="17" fontWeight="700">
            <rect x="98" y="198" width="114" height="30" rx="4" fill="#091311" stroke="#20D69A" strokeWidth="1.5" />
            <text x="155" y="218" fill="#7EF5C8" textAnchor="middle">F0: Na⁺ ↑</text>

            <rect x="206" y="92" width="102" height="28" rx="4" fill="#091311" stroke="#B8F3D9" strokeWidth="1.3" />
            <text x="257" y="111" fill="#B8F3D9" textAnchor="middle">F1: Ito</text>

            <rect x="322" y="92" width="168" height="28" rx="4" fill="#091311" stroke="#E5B85C" strokeWidth="1.5" />
            <text x="406" y="111" fill="#FDE68A" textAnchor="middle">F2: Ca²⁺ ↔ K⁺</text>

            <rect x="498" y="182" width="124" height="30" rx="4" fill="#091311" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="560" y="202" fill="#7DD3FC" textAnchor="middle">F3: K⁺ ↓</text>

            <rect x="626" y="304" width="136" height="30" rx="4" fill="#091311" stroke="#94B3A8" strokeWidth="1.4" />
            <text x="694" y="324" fill="#FFFFFF" textAnchor="middle">F4: −90 mV</text>
          </g>

          {/* Bottom Synchronized ECG Strip */}
          <rect x="92" y="394" width="678" height="184" rx="6" fill="#091210" stroke="#263B35" strokeWidth="1.6" />
          <text x="110" y="424" fill="#7EF5C8" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>
            ECG SINCRONIZADO: QRS = F0 · ST = F2 · T = F3
          </text>
          <line x1="102" y1="516" x2="754" y2="516" stroke="#263B35" strokeDasharray="5 5" strokeWidth="1.4" />
          <path
            d="M 102 516 L 146 516 L 158 446 L 174 542 L 184 516 L 390 516 C 424 516, 456 462, 480 462 C 502 462, 514 516, 530 516 L 754 516"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="4.6"
          />
          <text x="166" y="566" fill="#FCA5A5" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">QRS</text>
          <text x="290" y="566" fill="#FDE68A" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">ST (Meseta)</text>
          <text x="480" y="566" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">Onda T</text>

          {/* Sync cursor & glowing sparks */}
          <line x1={apSpark.x} y1="82" x2={apSpark.x} y2="578" stroke="#E34F55" strokeOpacity="0.65" strokeWidth="2.4" strokeDasharray="6 4" />
          <ElectricSpark x={apSpark.x} y={apSpark.y} color="#20D69A" radius={9} />
          <ElectricSpark x={ecgSpark.x} y={ecgSpark.y} color="#38BDF8" radius={8} />
        </g>
      );
    }

    // 4. Vectors plate: Traveling electrical dipole arrow
    if (kind === 'vectors_plate') {
      const prog = isPlaying ? phaseProgress : 0.75;
      const x1 = 370;
      const y1 = 280;
      const x2 = 370 + 132 * (0.25 + 0.75 * prog);
      const y2 = 280 + 114 * (0.25 + 0.75 * prog);
      return (
        <g transform="scale(0.5)" pointerEvents="none">
          <defs>
            <marker id="vecArrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#20D69A" />
            </marker>
          </defs>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#20D69A" strokeWidth="6" markerEnd="url(#vecArrow)" />
          <ElectricSpark x={x2} y={y2} color="#20D69A" radius={8} />
          <rect x="16" y="14" width="465" height="42" rx="5" fill="#07110F" fillOpacity="0.94" stroke="#20D69A" strokeWidth="1.8" />
          <text x="30" y="41" fill="#FFFFFF" fontSize="19" fontWeight="700" fontFamily={FONT_MONO}>
            Dipolo (+): Se acerca → R (+) · Se aleja → S (−)
          </text>
        </g>
      );
    }

    // 5. Waves, segments & intervals SVG (Spacious, legible, animated electrical trace dot)
    if (kind === 'waves_intervals_svg') {
      const wavePts = [
        { x: 40, y: 310 },
        { x: 156, y: 310 },
        { x: 204, y: 262 },
        { x: 248, y: 310 },
        { x: 282, y: 310 },
        { x: 294, y: 334 },
        { x: 316, y: 146 },
        { x: 338, y: 364 },
        { x: 352, y: 310 },
        { x: 422, y: 310 },
        { x: 476, y: 220 },
        { x: 526, y: 310 },
        { x: 558, y: 310 },
        { x: 584, y: 284 },
        { x: 612, y: 310 },
        { x: 760, y: 310 },
      ];
      const spark = samplePolyline(wavePts, phaseProgress);

      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          {Array.from({ length: 20 }).map((_, idx) => (
            <line key={`gx-${idx}`} x1={idx * 40} y1="0" x2={idx * 40} y2="600" stroke="#132621" strokeWidth="1.1" />
          ))}
          {Array.from({ length: 15 }).map((_, idx) => (
            <line key={`gy-${idx}`} x1="0" y1={idx * 40} x2="800" y2={idx * 40} stroke="#132621" strokeWidth="1.1" />
          ))}

          <text x="22" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            ONDAS, SEGMENTOS E INTERVALOS DEL ECG
          </text>

          {/* Baseline */}
          <line x1="28" y1="310" x2="772" y2="310" stroke="#4D7569" strokeWidth="1.8" strokeDasharray="7 5" />
          <text x="768" y="294" fill="#CFE0D9" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="end">
            Línea isoeléctrica
          </text>

          {/* Main P-QRS-T-U Trace */}
          <path
            d="M 40 310 L 156 310 C 174 310, 184 262, 204 262 C 224 262, 234 310, 248 310 L 282 310 L 294 334 L 316 146 L 338 364 L 352 310 L 422 310 C 446 310, 460 220, 476 220 C 492 220, 506 310, 526 310 L 558 310 C 568 310, 574 284, 584 284 C 594 284, 602 310, 612 310 L 760 310"
            fill="none"
            stroke="#20D69A"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Point J callout placed cleanly above seg-st hotspot (384,296) */}
          <line x1="352" y1="310" x2="394" y2="226" stroke="#E5B85C" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="352" cy="310" r="7" fill="#E5B85C" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="358" y="192" width="98" height="30" rx="4" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.5" />
          <text x="407" y="213" fill="#FDE68A" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            Punto J
          </text>

          {/* Wave letters well spaced from hotspots */}
          <g fontFamily={FONT_MONO} fontSize="22" fontWeight="700" textAnchor="middle">
            <text x="204" y="218" fill="#FFFFFF">P</text>
            <text x="288" y="366" fill="#FCA5A5">Q</text>
            <text x="316" y="122" fill="#FB7185" fontSize="24">R</text>
            <text x="344" y="394" fill="#FCA5A5">S</text>
            <text x="476" y="182" fill="#7EF5C8">T</text>
            <text x="584" y="244" fill="#7DD3FC">U</text>
          </g>

          {/* QRS Top-Left Box */}
          <rect x="24" y="64" width="212" height="36" rx="4" fill="#180B0D" stroke="#E34F55" strokeWidth="1.5" />
          <text x="130" y="88" fill="#FCA5A5" fontSize="18" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            QRS &lt; 120 ms
          </text>

          {/* Top-Right Compact Summary */}
          <rect x="506" y="64" width="272" height="36" rx="4" fill="#0B1613" stroke="#263B35" strokeWidth="1.5" />
          <text x="642" y="88" fill="#FFFFFF" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            Seg. PR: pausa nodal AV
          </text>

          {/* PR Interval Bracket (cleanly below interval-pr@252,410) */}
          <g fontFamily={FONT_MONO} fontSize="18" fontWeight="700" textAnchor="middle">
            <line x1="156" y1="438" x2="282" y2="438" stroke="#38BDF8" strokeWidth="3.2" />
            <line x1="156" y1="426" x2="156" y2="450" stroke="#38BDF8" strokeWidth="2.8" />
            <line x1="282" y1="426" x2="282" y2="450" stroke="#38BDF8" strokeWidth="2.8" />
            <rect x="86" y="456" width="240" height="34" rx="4" fill="#091418" stroke="#38BDF8" strokeWidth="1.6" />
            <text x="206" y="479" fill="#7DD3FC">PR: 120–200 ms</text>

            {/* QT / QTc Bracket (cleanly below interval-qt@400,476) */}
            <line x1="292" y1="514" x2="526" y2="514" stroke="#F472B6" strokeWidth="3.2" />
            <line x1="292" y1="502" x2="292" y2="526" stroke="#F472B6" strokeWidth="2.8" />
            <line x1="526" y1="502" x2="526" y2="526" stroke="#F472B6" strokeWidth="2.8" />
            <rect x="274" y="534" width="320" height="34" rx="4" fill="#180D15" stroke="#F472B6" strokeWidth="1.6" />
            <text x="434" y="557" fill="#F9A8D4">QT / QTc ≤ 450–460 ms</text>
          </g>

          {isPlaying && <ElectricSpark x={spark.x} y={spark.y} color="#20D69A" radius={9} />}
        </g>
      );
    }

    // 6. Millimeter paper & calibration SVG (Zero overlap, large readable rules)
    if (kind === 'millimeter_grid_svg') {
      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#FFF7F7" />
          <defs>
            <pattern id="atlasSmallGrid800" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(220,38,38,0.22)" strokeWidth="1.1" />
            </pattern>
            <pattern id="atlasBigGrid800" width="80" height="80" patternUnits="userSpaceOnUse">
              <rect width="80" height="80" fill="url(#atlasSmallGrid800)" />
              <path d="M 80 0 L 0 0 0 80" fill="none" stroke="rgba(185,28,28,0.55)" strokeWidth="2" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="800" height="600" fill="url(#atlasBigGrid800)" />

          {/* Calibration pulse + 2 beats */}
          <path
            d="M 28 320 L 72 320 L 72 160 L 152 160 L 152 320 L 220 320 C 232 320, 238 292, 246 292 C 254 292, 260 320, 272 320 L 292 320 L 300 334 L 312 184 L 324 348 L 332 320 L 368 320 C 388 320, 400 268, 412 268 C 424 268, 432 320, 444 320 L 548 320 C 560 320, 566 292, 574 292 C 582 292, 588 320, 600 320 L 616 320 L 624 334 L 636 184 L 648 348 L 656 320 L 768 320"
            fill="none"
            stroke="#0F172A"
            strokeWidth="4.6"
            strokeLinejoin="round"
          />

          {/* Sequence Rule Badges */}
          {[
            { x: 392, lbl: '300' },
            { x: 472, lbl: '150' },
            { x: 552, lbl: '100' },
            { x: 632, lbl: '75' },
          ].map((m) => (
            <g key={m.lbl}>
              <line x1={m.x} y1="128" x2={m.x} y2="320" stroke="#047857" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="5 4" />
              <rect x={m.x - 28} y="102" width="56" height="28" rx="4" fill="#064E3B" />
              <text x={m.x} y="122" fill="#FFFFFF" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
                {m.lbl}
              </text>
            </g>
          ))}

          {/* Top Calibration Cards */}
          <rect x="20" y="18" width="318" height="44" rx="5" fill="#0F172A" />
          <text x="179" y="46" fill="#FFFFFF" fontSize="19" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            25 mm/s · 10 mm/mV
          </text>

          <rect x="356" y="18" width="424" height="44" rx="5" fill="#064E3B" />
          <text x="568" y="46" fill="#FFFFFF" fontSize="19" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            4 cuadros = 800 ms (75 lpm)
          </text>

          <rect x="32" y="114" width="146" height="34" rx="4" fill="#7F1D1D" />
          <text x="105" y="137" fill="#FFFFFF" fontSize="18" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            10 mm = 1 mV
          </text>

          <rect x="32" y="338" width="166" height="34" rx="4" fill="#7F1D1D" />
          <text x="115" y="361" fill="#FFFFFF" fontSize="18" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            5 mm = 200 ms
          </text>

          {/* Bottom banner placed below one-second hotspot (636,484) */}
          <rect x="20" y="516" width="760" height="66" rx="6" fill="#0F172A" fillOpacity="0.95" stroke="#059669" strokeWidth="1.8" />
          <text x="400" y="544" fill="#6EE7B7" fontSize="18" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            1 mm = 40 ms × 0,1 mV   |   5 mm = 200 ms × 0,5 mV
          </text>
          <text x="400" y="569" fill="#FDE68A" fontSize="16" fontWeight="600" fontFamily={FONT_SANS} textAnchor="middle">
            5 cuadros grandes horizontales = 1 segundo (5 × 200 ms)
          </text>

          {isPlaying && (
            <rect
              x={312 + Math.floor(phaseProgress * 4) * 80}
              y="170"
              width="80"
              height="220"
              fill="#10B981"
              fillOpacity="0.2"
              stroke="#047857"
              strokeWidth="2.4"
            />
          )}
        </g>
      );
    }

    // 7. Electrodes plate overlay
    if (kind === 'electrodes_plate') {
      return (
        <g transform="scale(0.5)" pointerEvents="none">
          <polyline
            points="368,228 432,228 462,252 492,276 526,276 558,276"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="2.6"
            strokeDasharray="6 4"
          />
          {isPlaying && (
            <circle
              cx={animStepIdx === 0 ? 164 : animStepIdx === 1 ? 462 : 368}
              cy={animStepIdx === 0 ? 484 : animStepIdx === 1 ? 252 : 228}
              r={24 + phaseProgress * 22}
              fill="none"
              stroke="#20D69A"
              strokeOpacity={1 - phaseProgress}
              strokeWidth="4"
            />
          )}
          <rect x="16" y="14" width="524" height="42" rx="5" fill="#07110F" fillOpacity="0.94" stroke="#20D69A" strokeWidth="1.8" />
          <text x="30" y="41" fill="#FFFFFF" fontSize="19" fontWeight="700" fontFamily={FONT_MONO}>
            V1–V2 (4.° EIC) · V4 (5.° EIC LMC) · V7–V9 / V4R
          </text>
        </g>
      );
    }

    // 8. Hexaxial & 10. Electric Axis (Labels placed at r=146 inside rim so zero overlap with 240px hotspots or corners!)
    if (kind === 'hexaxial_svg' || kind === 'electric_axis_svg') {
      const cx = 400;
      const cy = 304;
      const r = 192;
      const sweepDeg =
        kind === 'electric_axis_svg'
          ? isPlaying
            ? [-60, 60, 120, -135][animStepIdx % 4]
            : [60, -60, 120, -135][animStepIdx % 4]
          : 60;
      const rad = (sweepDeg * Math.PI) / 180;
      const ax = cx + (r - 20) * Math.cos(rad);
      const ay = cy + (r - 20) * Math.sin(rad);

      const leads = [
        { id: 'I', deg: 0 },
        { id: 'II', deg: 60 },
        { id: 'aVF', deg: 90 },
        { id: 'III', deg: 120 },
        { id: 'aVR', deg: -150 },
        { id: 'aVL', deg: -30 },
      ];

      const axisClass =
        sweepDeg >= -30 && sweepDeg <= 90
          ? { lbl: 'NORMAL', col: '#20D69A', qrs: 'I(+) II(+) aVF(+)' }
          : sweepDeg < -30 && sweepDeg >= -90
            ? { lbl: 'DESV. IZQ', col: '#E5B85C', qrs: 'I(+) II(−) aVF(−)' }
            : sweepDeg > 90 && sweepDeg <= 180
              ? { lbl: 'DESV. DER', col: '#38BDF8', qrs: 'I(−) II(+) aVF(+)' }
              : { lbl: 'EXTREMO', col: '#E34F55', qrs: 'I(−) aVF(−) aVR(+)' };

      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          {/* Quadrant fills */}
          <path d={`M ${cx} ${cy} L ${cx + r * Math.cos((-30 * Math.PI) / 180)} ${cy + r * Math.sin((-30 * Math.PI) / 180)} A ${r} ${r} 0 0 1 ${cx} ${cy + r} Z`} fill="#20D69A" fillOpacity="0.16" />
          <path d={`M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx + r * Math.cos((-30 * Math.PI) / 180)} ${cy + r * Math.sin((-30 * Math.PI) / 180)} Z`} fill="#E5B85C" fillOpacity="0.16" />
          <path d={`M ${cx} ${cy} L ${cx} ${cy + r} A ${r} ${r} 0 0 1 ${cx - r} ${cy} Z`} fill="#38BDF8" fillOpacity="0.16" />
          <path d={`M ${cx} ${cy} L ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx} ${cy - r} Z`} fill="#E34F55" fillOpacity="0.16" />

          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#345149" strokeWidth="2.4" />
          <circle cx={cx} cy={cy} r={r * 0.55} fill="none" stroke="#263B35" strokeWidth="1.4" />

          {leads.map((l) => {
            const lr = (l.deg * Math.PI) / 180;
            const px = cx + r * Math.cos(lr);
            const py = cy + r * Math.sin(lr);
            const nx = cx - r * Math.cos(lr);
            const ny = cy - r * Math.sin(lr);
            // Put text badges cleanly at r=136 inside circle (completely separate from 240px hotspots!)
            const lx = cx + 136 * Math.cos(lr);
            const ly = cy + 136 * Math.sin(lr);
            return (
              <g key={l.id}>
                <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#6D857C" strokeOpacity="0.35" strokeDasharray="6 5" strokeWidth="1.4" />
                <line x1={cx} y1={cy} x2={px} y2={py} stroke="#B8F3D9" strokeOpacity="0.82" strokeWidth="2.4" />
                <rect x={lx - 48} y={ly - 15} width="96" height="30" rx="4" fill="#091311" stroke="#20D69A" strokeWidth="1.2" />
                <text x={lx} y={ly + 1} fill="#FFFFFF" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle" dominantBaseline="central">
                  {l.id} {l.deg > 0 ? `+${l.deg}°` : `${l.deg}°`}
                </text>
              </g>
            );
          })}

          {/* Axis Vector */}
          <line x1={cx} y1={cy} x2={ax} y2={ay} stroke={axisClass.col} strokeWidth="6.5" strokeLinecap="round" />
          <ElectricSpark x={ax} y={ay} color={axisClass.col} radius={8} />
          <circle cx={cx} cy={cy} r="7" fill="#FFFFFF" />

          {/* Clean Corner Labels (short, large, zero overlap with hotspots or circle) */}
          <g fontFamily={FONT_MONO} fontSize="16" fontWeight="700">
            <rect x="14" y="14" width="212" height="50" rx="5" fill="#0B1412" stroke="#E34F55" strokeWidth="1.5" />
            <text x="26" y="36" fill="#FCA5A5">EXTREMO (−90°/±180°)</text>
            <text x="26" y="56" fill="#FFFFFF" fontSize="14" fontFamily={FONT_SANS}>TV · HiperK</text>

            <rect x="574" y="14" width="212" height="50" rx="5" fill="#0B1412" stroke="#E5B85C" strokeWidth="1.5" />
            <text x="774" y="36" fill="#FDE68A" textAnchor="end">DESV. IZQ (−30°/−90°)</text>
            <text x="774" y="56" fill="#FFFFFF" fontSize="14" fontFamily={FONT_SANS} textAnchor="end">HBAI · BRIHH</text>

            <rect x="14" y="536" width="212" height="50" rx="5" fill="#0B1412" stroke="#38BDF8" strokeWidth="1.5" />
            <text x="26" y="558" fill="#7DD3FC">DESV. DER (+90°/+180°)</text>
            <text x="26" y="578" fill="#FFFFFF" fontSize="14" fontFamily={FONT_SANS}>HVD · HBPI · TEP</text>

            <rect x="574" y="536" width="212" height="50" rx="5" fill="#0B1412" stroke="#20D69A" strokeWidth="1.5" />
            <text x="774" y="558" fill="#7EF5C8" textAnchor="end">NORMAL (−30°/+90°)</text>
            <text x="774" y="578" fill="#FFFFFF" fontSize="14" fontFamily={FONT_SANS} textAnchor="end">{axisClass.qrs}</text>
          </g>

          {/* Center-Top Readout */}
          <rect x="264" y="14" width="272" height="44" rx="5" fill="#0B1613" stroke={axisClass.col} strokeWidth="1.8" />
          <text x="400" y="34" fill={axisClass.col} fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            EJE {axisClass.lbl}: {sweepDeg > 0 ? `+${sweepDeg}°` : `${sweepDeg}°`}
          </text>
          <text x="400" y="52" fill="#FFFFFF" fontSize="14" fontFamily={FONT_MONO} textAnchor="middle">
            {axisClass.qrs}
          </text>
        </g>
      );
    }

    // 9. Territories SVG (Clean non-overlapping walls & concise coronary/reciprocal callouts)
    if (kind === 'territories_svg') {
      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            TERRITORIOS DEL MIOCARDIO Y CORONARIAS
          </text>

          {/* Anatomical Heart Silhouette */}
          <path
            d="M 380 108 C 266 112, 186 212, 206 336 C 226 456, 332 528, 424 532 C 532 528, 608 436, 612 308 C 616 196, 516 108, 380 108 Z"
            fill="#12211D"
            stroke="#345149"
            strokeWidth="3.2"
          />

          {/* Regions */}
          <path d="M 214 308 C 214 396, 266 468, 330 500 L 336 280 Z" fill="#B8F3D9" fillOpacity={activeHotspot?.id === 'ter-rv' ? 0.42 : 0.16} stroke="#B8F3D9" strokeWidth="2.4" />
          <path d="M 332 214 L 388 214 L 388 456 L 332 456 Z" fill="#E34F55" fillOpacity={activeHotspot?.id === 'ter-septal' ? 0.44 : 0.2} stroke="#E34F55" strokeWidth="2.4" />
          <path d="M 388 250 L 504 250 L 492 420 L 388 420 Z" fill="#E5B85C" fillOpacity={activeHotspot?.id === 'ter-anterior' ? 0.44 : 0.2} stroke="#E5B85C" strokeWidth="2.4" />
          <path d="M 504 216 C 576 240, 604 304, 584 392 L 496 392 Z" fill="#38BDF8" fillOpacity={activeHotspot?.id === 'ter-lateral' ? 0.44 : 0.2} stroke="#38BDF8" strokeWidth="2.4" />
          <path d="M 332 424 L 532 424 C 508 496, 448 528, 392 528 C 352 520, 332 488, 332 424 Z" fill="#20D69A" fillOpacity={activeHotspot?.id === 'ter-inferior' ? 0.44 : 0.2} stroke="#20D69A" strokeWidth="2.4" />

          {/* Short legible labels placed away from hotspot pins */}
          <g fontFamily={FONT_MONO} fontSize="18" fontWeight="700" textAnchor="middle">
            <text x="278" y="432" fill="#B8F3D9">VD</text>
            <text x="360" y="346" fill="#FCA5A5">V1–V2</text>
            <text x="444" y="396" fill="#FDE68A">V3–V4</text>
            <text x="548" y="352" fill="#7DD3FC">I,aVL,V5–V6</text>
            <text x="424" y="506" fill="#7EF5C8">II, III, aVF</text>
          </g>

          {/* Left Summary Card (concise, zero overlap) */}
          <rect x="16" y="64" width="186" height="176" rx="6" fill="#0B1613" stroke="#263B35" strokeWidth="1.6" />
          <text x="28" y="92" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO}>ARTERIAS</text>
          <text x="28" y="122" fill="#FCA5A5" fontSize="16" fontFamily={FONT_SANS}>Septal/Ant: DA</text>
          <text x="28" y="150" fill="#7DD3FC" fontSize="16" fontFamily={FONT_SANS}>Lateral: Cx</text>
          <text x="28" y="178" fill="#7EF5C8" fontSize="16" fontFamily={FONT_SANS}>Inferior: ACD</text>
          <text x="28" y="206" fill="#B8F3D9" fontSize="16" fontFamily={FONT_SANS}>VD: ACD prox.</text>

          {/* Top-Right Reciprocal Card */}
          <rect x="598" y="64" width="186" height="114" rx="6" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.6" />
          <text x="610" y="92" fill="#FDE68A" fontSize="17" fontWeight="700" fontFamily={FONT_MONO}>RECÍPROCO</text>
          <text x="610" y="122" fill="#FFFFFF" fontSize="15.5" fontFamily={FONT_SANS}>↑ST II,III,aVF</text>
          <text x="610" y="148" fill="#7DD3FC" fontSize="15.5" fontFamily={FONT_SANS}>→ ↓ST en aVL</text>

          {/* Posterior Callout (leaves ter-posterior@650,384 clear at top!) */}
          <rect x="610" y="330" width="174" height="148" rx="6" fill="#130D14" stroke="#F472B6" strokeWidth="1.8" strokeDasharray="6 4" />
          <text x="697" y="356" fill="#F9A8D4" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            POSTERIOR
          </text>
          <text x="697" y="428" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="middle">↑ST V7–V9</text>
          <text x="697" y="456" fill="#FDE68A" fontSize="16" fontFamily={FONT_MONO} textAnchor="middle">↓ST V1–V3</text>
        </g>
      );
    }

    // 11. Wiggers Cardiac Cycle (Clean non-overlapping labels + synchronized electrical cursor)
    if (kind === 'cardiac_cycle_hybrid' && hybridView === 'diagram') {
      const t = isPlaying ? phaseProgress : (animStepIdx + 0.35) / 4;
      const cx = 98 + t * 630;
      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            CICLO CARDÍACO (WIGGERS) Y ECG
          </text>

          <rect x="272" y="50" width="52" height="486" fill="#E5B85C" fillOpacity="0.09" />
          <rect x="324" y="50" width="166" height="486" fill="#E34F55" fillOpacity="0.09" />
          <rect x="490" y="50" width="54" height="486" fill="#38BDF8" fillOpacity="0.09" />
          <text x="298" y="68" fill="#FDE68A" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">CIV</text>
          <text x="407" y="68" fill="#FCA5A5" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">EYECCIÓN</text>
          <text x="517" y="68" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">RIV</text>

          <line x1="86" y1="54" x2="86" y2="254" stroke="#94B3A8" strokeWidth="1.8" />
          <line x1="86" y1="254" x2="762" y2="254" stroke="#263B35" strokeWidth="1.6" />
          <text x="78" y="92" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="end">120</text>
          <text x="78" y="156" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="end">80</text>
          <text x="78" y="248" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="end">0</text>

          {/* Aorta, LV, LA pressures */}
          <path d="M 94 142 L 310 162 C 334 162, 368 82, 412 82 C 454 82, 474 114, 490 128 L 504 118 L 748 158" fill="none" stroke="#E34F55" strokeWidth="3.8" strokeDasharray="8 4" />
          <path d="M 94 244 L 200 244 C 222 232, 238 244, 260 244 L 306 154 C 340 78, 448 78, 490 128 L 534 244 L 748 244" fill="none" stroke="#E5B85C" strokeWidth="4.6" />
          <path d="M 94 236 L 180 236 C 194 218, 210 218, 224 236 L 280 236 C 292 222, 304 222, 314 236 L 430 232 C 468 228, 490 214, 506 214 C 520 214, 536 236, 560 236 L 748 236" fill="none" stroke="#B8F3D9" strokeWidth="2.4" />

          <rect x="544" y="54" width="234" height="74" rx="5" fill="#0B1613" stroke="#263B35" strokeWidth="1.4" />
          <text x="556" y="78" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>— P. Aorta (Dícrota)</text>
          <text x="556" y="100" fill="#FDE68A" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>— P. Ventrículo Izq.</text>
          <text x="556" y="122" fill="#B8F3D9" fontSize="15" fontFamily={FONT_MONO}>— P. AI (ondas a, c, v)</text>

          {/* LV Volume */}
          <line x1="86" y1="366" x2="762" y2="366" stroke="#263B35" strokeWidth="1.6" />
          <path d="M 94 294 L 190 290 L 244 276 L 314 276 C 370 350, 444 352, 494 356 L 536 356 C 566 306, 616 294, 748 290" fill="none" stroke="#38BDF8" strokeWidth="4.4" />
          <text x="104" y="346" fill="#7DD3FC" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>
            Vol. VI (120 → 50 ml)
          </text>

          {/* ECG strip */}
          <line x1="86" y1="478" x2="762" y2="478" stroke="#263B35" strokeWidth="1.6" />
          <path d="M 94 472 L 164 472 C 180 472, 188 444, 204 444 C 220 444, 228 472, 244 472 L 278 472 L 288 482 L 298 400 L 308 494 L 318 472 L 398 472 C 426 472, 448 432, 468 432 C 488 432, 500 472, 516 472 L 748 472" fill="none" stroke="#20D69A" strokeWidth="4.6" />

          <rect x="234" y="498" width="136" height="32" rx="4" fill="#0B1613" stroke="#20D69A" strokeWidth="1.4" />
          <text x="302" y="520" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">S1 (AV)</text>

          <rect x="434" y="498" width="166" height="32" rx="4" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.4" />
          <text x="517" y="520" fill="#FDE68A" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">S2 (Ao/Pulm)</text>

          <rect x="86" y="542" width="676" height="40" rx="5" fill="#0B1613" stroke="#263B35" strokeWidth="1.4" />
          <text x="424" y="568" fill="#FFFFFF" fontSize="17" fontWeight="600" fontFamily={FONT_SANS} textAnchor="middle">
            Sístole = QT · Diástole = Llenado + 80% flujo coronario VI
          </text>

          <line x1={cx} y1="48" x2={cx} y2="536" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="2.8" strokeDasharray="6 4" />
          <ElectricSpark x={cx} y={472} color="#20D69A" radius={7} />
        </g>
      );
    }

    // 12. Coronary plate: Animated arterial flow pulses + TCI fix
    if (kind === 'coronary_plate') {
      const ladFlow = samplePolyline(
        [
          { x: 232, y: 244 },
          { x: 266, y: 318 },
          { x: 280, y: 370 },
          { x: 294, y: 446 },
        ],
        phaseProgress
      );
      const rcaFlow = samplePolyline(
        [
          { x: 472, y: 248 },
          { x: 504, y: 310 },
          { x: 586, y: 392 },
          { x: 684, y: 440 },
        ],
        phaseProgress
      );
      return (
        <g transform="scale(0.5)" pointerEvents="none">
          <rect x="224" y="216" width="124" height="36" rx="4" fill="#091210" stroke="#E34F55" strokeWidth="2" />
          <text x="286" y="240" fill="#FFFFFF" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            TCI / LMCA
          </text>
          {isPlaying && (
            <>
              <ElectricSpark x={ladFlow.x} y={ladFlow.y} color="#E34F55" radius={8} />
              <ElectricSpark x={rcaFlow.x} y={rcaFlow.y} color="#E5B85C" radius={8} />
            </>
          )}
          <rect x="16" y="14" width="530" height="42" rx="5" fill="#07110F" fillOpacity="0.94" stroke="#E34F55" strokeWidth="1.8" />
          <text x="30" y="41" fill="#FFFFFF" fontSize="19" fontWeight="700" fontFamily={FONT_MONO}>
            DA (V1–V4) · Cx (I,aVL,V5–6) · ACD (II,III,aVF + AV)
          </text>
        </g>
      );
    }

    // 13. Anatomic Correlation 3D (Clear of corr-base/septum/trans/apex hotspots)
    if (kind === 'anatomic_correlation_svg') {
      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            PLANO AXIAL · PROGRESIÓN R/S (V1 → V6)
          </text>

          <ellipse cx="350" cy="316" rx="242" ry="180" fill="#101E1A" stroke="#345149" strokeWidth="2.8" />
          <circle cx="350" cy="482" r="18" fill="#263B35" stroke="#6D857C" strokeWidth="2" />
          <text x="350" y="532" fill="#CFE0D9" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            COLUMNA (POSTERIOR)
          </text>
          <rect x="322" y="128" width="56" height="16" rx="3" fill="#CFE0D9" />
          <text x="350" y="108" fill="#CFE0D9" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            ESTERNÓN (ANTERIOR)
          </text>

          <ellipse cx="378" cy="306" rx="102" ry="64" transform="rotate(26 378 306)" fill="#1A2E28" stroke="#20D69A" strokeWidth="3.4" />
          <text x="342" y="290" fill="#7DD3FC" fontSize="17" fontWeight="700" fontFamily={FONT_MONO}>VD</text>
          <text x="412" y="330" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO}>VI</text>

          <defs>
            <marker id="corrArrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#E5B85C" />
            </marker>
          </defs>
          <line x1="378" y1="306" x2="514" y2="384" stroke="#E5B85C" strokeWidth="5" markerEnd="url(#corrArrow)" />

          {[
            { l: 'V1', x: 300, y: 158, qrs: 'rS' },
            { l: 'V2', x: 392, y: 158, qrs: 'rS' },
            { l: 'V3', x: 462, y: 196, qrs: 'RS' },
            { l: 'V4', x: 518, y: 256, qrs: 'Rs' },
            { l: 'V5', x: 560, y: 330, qrs: 'qR' },
            { l: 'V6', x: 584, y: 404, qrs: 'qRs' },
          ].map((v, idx) => {
            const lit = isPlaying && animStepIdx % 3 === Math.floor(idx / 2);
            return (
              <g key={v.l}>
                <circle cx={v.x} cy={v.y} r="18" fill={lit ? '#20D69A' : '#0B1613'} stroke="#20D69A" strokeWidth="2.4" />
                <text x={v.x} y={v.y + 1} fill={lit ? '#07100E' : '#FFFFFF'} fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle" dominantBaseline="central">
                  {v.l}
                </text>
                <rect x={v.x + 24} y={v.y - 14} width="64" height="28" rx="4" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.2" />
                <text x={v.x + 56} y={v.y + 5} fill="#FDE68A" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
                  {v.qrs}
                </text>
              </g>
            );
          })}

          <rect x="18" y="346" width="194" height="96" rx="6" fill="#0B1613" stroke="#263B35" strokeWidth="1.5" />
          <text x="30" y="376" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO}>PROGRESIÓN</text>
          <text x="30" y="404" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>R crece V1 → V5</text>
          <text x="30" y="428" fill="#FDE68A" fontSize="16" fontFamily={FONT_SANS}>Transición: V3–V4</text>
        </g>
      );
    }

    // 14. Atrial Depolarization (Live electrical wave SA -> AD + Bachmann -> AI + synced P waves)
    if (kind === 'atrial_depolarization_svg') {
      const t = phaseProgress;
      const raWave = samplePolyline(
        [
          { x: 210, y: 192 },
          { x: 248, y: 248 },
          { x: 274, y: 332 },
        ],
        Math.min(1, t / 0.65)
      );
      const bachWave = samplePolyline(
        [
          { x: 210, y: 192 },
          { x: 320, y: 184 },
          { x: 392, y: 216 },
          { x: 486, y: 256 },
          { x: 532, y: 296 },
        ],
        t
      );
      const pDiiWave = samplePolyline(
        [
          { x: 42, y: 522 },
          { x: 94, y: 522 },
          { x: 140, y: 472 },
          { x: 186, y: 522 },
          { x: 240, y: 522 },
        ],
        t
      );
      const pV1Wave = samplePolyline(
        [
          { x: 298, y: 512 },
          { x: 348, y: 512 },
          { x: 384, y: 482 },
          { x: 424, y: 544 },
          { x: 462, y: 512 },
          { x: 502, y: 512 },
        ],
        t
      );
      const flowOffset = -phaseProgress * 40;

      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            DESPOLARIZACIÓN AURICULAR · ONDA P
          </text>

          {/* Right & Left Atria */}
          <ellipse cx="264" cy="276" rx="94" ry="110" fill="#12211D" stroke="#38BDF8" strokeWidth="3.2" />
          <ellipse cx="516" cy="268" rx="106" ry="94" fill="#12211D" stroke="#E34F55" strokeWidth="3.2" />

          {/* Glowing electrical pathways */}
          <path d="M 210 192 C 242 232, 260 278, 274 332" fill="none" stroke="#38BDF8" strokeWidth="4.6" strokeDasharray="8 5" strokeDashoffset={isPlaying ? flowOffset : 0} />
          <path d="M 210 192 C 304 176, 404 198, 532 296" fill="none" stroke="#E5B85C" strokeWidth="5" strokeDasharray="9 5" strokeDashoffset={isPlaying ? flowOffset : 0} />

          {isPlaying && (
            <>
              <ElectricSpark x={raWave.x} y={raWave.y} color="#38BDF8" radius={9} />
              <ElectricSpark x={bachWave.x} y={bachWave.y} color="#E5B85C" radius={10} />
            </>
          )}

          {/* Labels positioned cleanly above hotspots 264,316 and 532,296 */}
          <text x="264" y="254" fill="#7DD3FC" fontSize="19" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            AD (1.ª mitad)
          </text>
          <text x="516" y="242" fill="#FCA5A5" fontSize="19" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            AI (2.ª mitad)
          </text>

          <rect x="292" y="114" width="212" height="34" rx="4" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.5" />
          <text x="398" y="137" fill="#FDE68A" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            Haz de Bachmann
          </text>

          {/* Bottom 3 P-wave panels */}
          <rect x="20" y="422" width="242" height="156" rx="6" fill="#0B1613" stroke="#20D69A" strokeWidth="1.8" />
          <text x="141" y="450" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            DII Normal (&lt;120 ms)
          </text>
          <path d="M 42 522 L 94 522 C 110 522, 122 472, 140 472 C 158 472, 170 522, 186 522 L 240 522" fill="none" stroke="#20D69A" strokeWidth="4.6" />
          {isPlaying && <ElectricSpark x={pDiiWave.x} y={pDiiWave.y} color="#20D69A" radius={7} />}

          <rect x="278" y="422" width="244" height="156" rx="6" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.8" />
          <text x="400" y="450" fill="#FDE68A" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            V1 (+AD / −AI)
          </text>
          <path d="M 298 512 L 348 512 C 362 512, 370 482, 384 482 C 396 482, 408 544, 424 544 C 440 544, 448 512, 462 512 L 502 512" fill="none" stroke="#E5B85C" strokeWidth="4.6" />
          {isPlaying && <ElectricSpark x={pV1Wave.x} y={pV1Wave.y} color="#E5B85C" radius={7} />}

          <rect x="538" y="422" width="242" height="156" rx="6" fill="#0B1613" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="659" y="450" fill="#7DD3FC" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            CAD vs CAI
          </text>
          <path d="M 556 526 L 590 526 L 610 470 L 630 526 L 656 526 C 668 484, 682 484, 692 504 C 702 484, 716 484, 728 526 L 762 526" fill="none" stroke="#38BDF8" strokeWidth="4.2" />
          <text x="659" y="562" fill="#FFFFFF" fontSize="15" fontFamily={FONT_SANS} textAnchor="middle">Picuda ≥2,5 mm · Bimodal</text>
        </g>
      );
    }

    // 15. Ventricular Depolarization 3 Vectors (Sequential live electricity firing V1->V2->V3)
    if (kind === 'ventricular_depolarization_svg') {
      const t = phaseProgress;
      const v1Pt = samplePolyline([{ x: 364, y: 280 }, { x: 438, y: 306 }], Math.min(1, t / 0.34));
      const v2Pt = samplePolyline([{ x: 420, y: 322 }, { x: 546, y: 412 }], Math.max(0, Math.min(1, (t - 0.32) / 0.38)));
      const v3Pt = samplePolyline([{ x: 392, y: 242 }, { x: 322, y: 188 }], Math.max(0, (t - 0.68) / 0.32));

      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            ACTIVACIÓN VENTRICULAR · 3 VECTORES DEL QRS
          </text>

          <defs>
            <marker id="v1Arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#E5B85C" />
            </marker>
            <marker id="v2Arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#20D69A" />
            </marker>
            <marker id="v3Arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#38BDF8" />
            </marker>
          </defs>

          <path d="M 244 166 C 218 298, 288 446, 450 486 C 552 466, 610 356, 570 172 L 490 172 C 516 298, 476 394, 430 404 C 370 388, 330 294, 330 172 Z" fill="#12211D" stroke="#345149" strokeWidth="3.4" />
          <path d="M 384 186 L 408 404" stroke="#2D4A42" strokeWidth="18" strokeLinecap="round" />

          <line x1="364" y1="280" x2="438" y2="306" stroke="#E5B85C" strokeWidth={animStepIdx === 0 ? 7.5 : 5} markerEnd="url(#v1Arr)" />
          <line x1="420" y1="322" x2="546" y2="412" stroke="#20D69A" strokeWidth={animStepIdx === 1 ? 8.5 : 5.5} markerEnd="url(#v2Arr)" />
          <line x1="392" y1="242" x2="322" y2="188" stroke="#38BDF8" strokeWidth={animStepIdx === 2 ? 7.5 : 5} markerEnd="url(#v3Arr)" />

          {isPlaying && (
            <>
              {t < 0.36 && <ElectricSpark x={v1Pt.x} y={v1Pt.y} color="#E5B85C" radius={9} />}
              {t >= 0.32 && t < 0.72 && <ElectricSpark x={v2Pt.x} y={v2Pt.y} color="#20D69A" radius={10} />}
              {t >= 0.68 && <ElectricSpark x={v3Pt.x} y={v3Pt.y} color="#38BDF8" radius={9} />}
            </>
          )}

          {/* Concise Top Cards */}
          <rect x="20" y="60" width="244" height="90" rx="5" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.5" />
          <text x="32" y="88" fill="#FDE68A" fontSize="17" fontWeight="700" fontFamily={FONT_MONO}>1. SEPTAL (0–20 ms)</text>
          <text x="32" y="114" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>Izq → Der · r en V1 · q en V6</text>

          <rect x="536" y="60" width="244" height="90" rx="5" fill="#0B1613" stroke="#20D69A" strokeWidth="1.5" />
          <text x="548" y="88" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO}>2. VI + 3. BASAL</text>
          <text x="548" y="114" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>Dominante VI → S V1 / R V6</text>

          {/* V1 & V6 Morphologies */}
          <rect x="20" y="388" width="204" height="186" rx="6" fill="#0B1613" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="36" y="420" fill="#7DD3FC" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>V1 (rS)</text>
          <path d="M 38 480 L 76 480 L 88 454 L 104 544 L 120 480 L 198 480" fill="none" stroke="#38BDF8" strokeWidth="4.6" />
          <text x="122" y="562" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="middle">r (1) · S (2)</text>

          <rect x="576" y="388" width="204" height="186" rx="6" fill="#0B1613" stroke="#20D69A" strokeWidth="1.8" />
          <text x="592" y="420" fill="#7EF5C8" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>V6 (qRs)</text>
          <path d="M 594 498 L 632 498 L 642 516 L 658 424 L 672 514 L 682 498 L 754 498" fill="none" stroke="#20D69A" strokeWidth="4.6" />
          <text x="678" y="562" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="middle">q (1) · R (2) · s (3)</text>
        </g>
      );
    }

    // 16. Ventricular Repolarization (Animated Epi -> Endo wave, zero hotspot overlap)
    if (kind === 'ventricular_repolarization_svg') {
      const waveX = 610 - phaseProgress * 390;
      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            REPOLARIZACIÓN TRANSMURAL Y ONDA T
          </text>

          <rect x="60" y="64" width="224" height="278" fill="#E5B85C" fillOpacity="0.14" stroke="#E5B85C" strokeWidth="2" />
          <rect x="284" y="64" width="232" height="278" fill="#132520" stroke="#345149" strokeWidth="2" />
          <rect x="516" y="64" width="224" height="278" fill="#20D69A" fillOpacity="0.14" stroke="#20D69A" strokeWidth="2" />

          <g fontFamily={FONT_MONO} fontSize="18" fontWeight="700" textAnchor="middle">
            <text x="172" y="96" fill="#FDE68A">ENDOCARDIO</text>
            <text x="172" y="120" fill="#FFFFFF" fontSize="15" fontFamily={FONT_SANS}>APD largo (último)</text>

            <text x="400" y="96" fill="#CFE0D9">CÉLULAS M</text>
            <text x="400" y="120" fill="#94B3A8" fontSize="15" fontFamily={FONT_SANS}>APD máximo</text>

            <text x="628" y="96" fill="#7EF5C8">EPICARDIO</text>
            <text x="628" y="120" fill="#B8F3D9" fontSize="15" fontFamily={FONT_SANS}>1.° en repolarizar</text>
          </g>

          {/* Compact banner cleanly centered at y=148..198 (far above rep-endo@260,324!) */}
          <rect x="220" y="148" width="360" height="54" rx="5" fill="#0B1613" stroke="#38BDF8" strokeWidth="1.5" />
          <text x="400" y="172" fill="#7DD3FC" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            Frente (−): Epicardio → Endocardio
          </text>
          <text x="400" y="193" fill="#7EF5C8" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            Vector (+): apunta a V5/DII → T (+)
          </text>

          <defs>
            <marker id="repArrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#38BDF8" />
            </marker>
          </defs>
          <line x1="610" y1="244" x2="210" y2="244" stroke="#38BDF8" strokeWidth="5" markerEnd="url(#repArrow)" />
          {isPlaying && <ElectricSpark x={waveX} y={244} color="#38BDF8" radius={9} />}

          {/* Bottom 3 T-wave cards (cleanly spaced from rep-twave@490,444) */}
          <rect x="20" y="384" width="240" height="194" rx="6" fill="#0B1613" stroke="#20D69A" strokeWidth="1.8" />
          <text x="140" y="414" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">T Normal (Asim.)</text>
          <path d="M 42 526 L 88 526 C 122 526, 152 456, 170 456 C 184 456, 196 526, 212 526 L 242 526" fill="none" stroke="#20D69A" strokeWidth="4.6" />

          <rect x="280" y="384" width="240" height="194" rx="6" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.8" />
          <text x="400" y="414" fill="#FDE68A" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">HiperK (Picuda)</text>
          <path d="M 304 542 L 356 542 L 394 468 L 406 468 L 444 542 L 496 542" fill="none" stroke="#E5B85C" strokeWidth="4.6" />

          <rect x="540" y="384" width="240" height="194" rx="6" fill="#0B1613" stroke="#E34F55" strokeWidth="1.8" />
          <text x="660" y="414" fill="#FCA5A5" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">Isquemia (T− Sim.)</text>
          <path d="M 558 466 L 604 466 C 626 466, 644 536, 662 536 C 680 536, 698 466, 720 466 L 760 466" fill="none" stroke="#E34F55" strokeWidth="4.6" />
        </g>
      );
    }

    // 17. Normal vs Abnormal Conduction (Live animated electricity flowing SA -> AV -> His -> RBB & LBB)
    if (kind === 'normal_abnormal_conduction_svg') {
      const t = phaseProgress;
      const trunkSpark = samplePolyline(
        [
          { x: 316, y: 128 },
          { x: 316, y: 224 },
          { x: 392, y: 296 },
        ],
        Math.min(1, t / 0.5)
      );
      const rbbSpark = samplePolyline([{ x: 392, y: 296 }, { x: 296, y: 474 }], Math.max(0, (t - 0.45) / 0.55));
      const lbbSpark = samplePolyline([{ x: 392, y: 296 }, { x: 530, y: 444 }], Math.max(0, (t - 0.45) / 0.55));
      const flowOffset = -phaseProgress * 40;

      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            CONDUCCIÓN NORMAL Y BLOQUEOS AV / DE RAMA
          </text>

          {/* Animated glowing conduction paths */}
          <line x1="316" y1="128" x2="316" y2="224" stroke="#20D69A" strokeWidth="5" strokeDasharray="8 5" strokeDashoffset={isPlaying ? flowOffset : 0} />
          <line x1="316" y1="224" x2="392" y2="296" stroke="#E5B85C" strokeWidth="5" strokeDasharray="8 5" strokeDashoffset={isPlaying ? flowOffset : 0} />
          <path d="M 392 296 L 296 474" fill="none" stroke="#38BDF8" strokeWidth="5.5" strokeDasharray="8 5" strokeDashoffset={isPlaying ? flowOffset : 0} />
          <path d="M 392 296 L 530 444" fill="none" stroke="#20D69A" strokeWidth="5.5" strokeDasharray="8 5" strokeDashoffset={isPlaying ? flowOffset : 0} />

          <circle cx="316" cy="128" r="28" fill="#132520" stroke="#20D69A" strokeWidth="3.2" />
          <text x="316" y="135" fill="#7EF5C8" fontSize="19" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">SA</text>

          <circle cx="316" cy="224" r="28" fill="#132520" stroke="#E5B85C" strokeWidth="3.2" />
          <text x="316" y="231" fill="#FDE68A" fontSize="19" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">AV</text>

          <circle cx="392" cy="296" r="24" fill="#132520" stroke="#E34F55" strokeWidth="3.2" />
          <text x="392" y="303" fill="#FCA5A5" fontSize="18" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">HIS</text>

          {isPlaying && (
            <>
              {t < 0.52 && <ElectricSpark x={trunkSpark.x} y={trunkSpark.y} color="#20D69A" radius={9} />}
              {t >= 0.45 && (
                <>
                  <ElectricSpark x={rbbSpark.x} y={rbbSpark.y} color="#38BDF8" radius={9} />
                  <ElectricSpark x={lbbSpark.x} y={lbbSpark.y} color="#20D69A" radius={9} />
                </>
              )}
            </>
          )}

          {/* Left concise level badges */}
          <rect x="20" y="196" width="234" height="58" rx="5" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.5" />
          <text x="32" y="220" fill="#FDE68A" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>SUPRAHISIANO (AV)</text>
          <text x="32" y="242" fill="#FFFFFF" fontSize="15" fontFamily={FONT_SANS}>QRS estrecho · Benigno</text>

          <rect x="20" y="286" width="234" height="58" rx="5" fill="#0B1613" stroke="#E34F55" strokeWidth="1.5" />
          <text x="32" y="310" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>INFRAHISIANO (His)</text>
          <text x="32" y="332" fill="#FFFFFF" fontSize="15" fontFamily={FONT_SANS}>QRS ancho · Alto riesgo</text>

          <text x="272" y="502" fill="#7DD3FC" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">Rama Der.</text>
          <text x="546" y="476" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">Rama Izq.</text>

          {/* Right concise cards */}
          <rect x="466" y="64" width="314" height="96" rx="6" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.8" />
          <text x="482" y="94" fill="#FDE68A" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>Mobitz I (Wenckebach)</text>
          <text x="482" y="122" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>PR se alarga hasta P no conducida</text>

          <rect x="466" y="176" width="314" height="106" rx="6" fill="#0B1613" stroke="#E34F55" strokeWidth="1.8" />
          <text x="482" y="206" fill="#FCA5A5" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>Mobitz II / BAV 3.°</text>
          <text x="482" y="234" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>PR fijo o disociación AV (PP ≠ RR)</text>
          <text x="482" y="260" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_SANS}>→ Requiere Marcapasos</text>

          <rect x="20" y="528" width="760" height="52" rx="6" fill="#0B1613" stroke="#20D69A" strokeWidth="1.6" />
          <text x="400" y="560" fill="#FFFFFF" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            BRDHH: rSR&apos; V1 · S empastada V6   |   BRIHH: R mellada V5–V6
          </text>
        </g>
      );
    }

    // 18. Hypertrophy Hybrid Diagram (Aligned cleanly to coronal hotspots 272,360 / 660,184 / 664,390 / 480,336)
    if (kind === 'hypertrophy_hybrid' && hybridView === 'diagram') {
      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="20" y="34" fill="#FFFFFF" fontSize="22" fontWeight="700" fontFamily={FONT_SANS}>
            HIPERTROFIA VENTRICULAR Y CRECIMIENTO AURICULAR
          </text>

          {/* Left: Normal Heart Reference (aligned to hyp-norm@272,360) */}
          <rect x="20" y="64" width="330" height="230" rx="6" fill="#0B1613" stroke="#20D69A" strokeWidth="1.8" />
          <text x="36" y="96" fill="#7EF5C8" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>HVI · Sokolow ≥ 35 mm</text>
          <path d="M 44 186 L 86 186 L 94 176 L 106 254 L 118 186 L 194 186 L 210 116 L 226 202 Q 252 220 280 186 L 328 186" fill="none" stroke="#E34F55" strokeWidth="4.4" />
          <text x="185" y="276" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="middle">S V1 + R V5–V6 + Strain ST↓/T−</text>

          {/* Bottom-Left: Normal Cavity Reference wrapping hyp-norm@272,360 */}
          <rect x="20" y="312" width="330" height="264" rx="6" fill="#0B1613" stroke="#345149" strokeWidth="1.6" />
          <text x="36" y="344" fill="#7EF5C8" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>Pared Normal vs Hipertrofia</text>
          <text x="36" y="424" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>• VI normal ≤ 10 mm</text>
          <text x="36" y="454" fill="#FCA5A5" fontSize="16" fontFamily={FONT_SANS}>• HVI: vector izq. aumentado</text>
          <text x="36" y="484" fill="#7DD3FC" fontSize="16" fontFamily={FONT_SANS}>• HVD: vector der. dominante</text>
          <text x="36" y="514" fill="#FDE68A" fontSize="16" fontFamily={FONT_SANS}>• Aurículas: ↑ voltaje / duración P</text>

          {/* Top-Right: CAI / CAD (leaves hyp-la@660,184 clear on right!) */}
          <rect x="374" y="64" width="406" height="202" rx="6" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.8" />
          <text x="392" y="96" fill="#FDE68A" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>CAI (P Mitrale) &amp; CAD (P Pulm.)</text>
          <path d="M 398 192 L 434 192 C 446 140, 464 140, 474 166 C 484 140, 502 140, 514 192 L 552 192" fill="none" stroke="#E5B85C" strokeWidth="4.4" />
          <text x="476" y="240" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="middle">CAI ≥ 120 ms</text>
          <text x="660" y="240" fill="#7EF5C8" fontSize="16" fontFamily={FONT_MONO} textAnchor="middle">CAD ≥ 2,5 mm</text>

          {/* Bottom-Right: HVD (hyp-rvh@480,336) & LVH (hyp-lvh@664,390) */}
          <rect x="374" y="284" width="406" height="292" rx="6" fill="#0B1613" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="392" y="316" fill="#7DD3FC" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>HVD · R/S &gt; 1 en V1</text>
          <path d="M 418 468 L 494 468 L 518 378 L 542 482 Q 576 508 614 468 L 736 468" fill="none" stroke="#38BDF8" strokeWidth="4.6" />
          <text x="577" y="546" fill="#FFFFFF" fontSize="16" fontFamily={FONT_MONO} textAnchor="middle">
            Eje &gt; +100° · T− V1–V3 · Cornell HVI
          </text>
        </g>
      );
    }

    // 19. Artifacts & Filter Bandwidth (Ultra-clean, 1 short takeaway per box)
    if (kind === 'artifacts_svg') {
      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <rect x="20" y="14" width="760" height="42" rx="5" fill="#0B1613" stroke="#20D69A" strokeWidth="1.6" />
          <text x="400" y="41" fill="#7EF5C8" fontSize="17" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            DIAGNÓSTICO: 0,05–150 Hz   |   MONITOR: 0,5–40 Hz
          </text>

          <rect x="20" y="72" width="370" height="242" rx="6" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.8" />
          <text x="36" y="102" fill="#FDE68A" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>1. Temblor EMG (20–200 Hz)</text>
          <path d="M 38 228 L 56 218 L 64 238 L 72 214 L 80 242 L 90 220 L 100 234 L 114 148 L 122 252 L 132 222 L 146 236 L 156 212 L 166 240 L 180 220 L 194 234 L 208 212 L 218 242 L 232 218 L 246 234 L 260 148 L 268 252 L 278 222 L 296 238 L 314 214 L 332 236 L 350 218 L 368 230" fill="none" stroke="#E5B85C" strokeWidth="3" />
          <text x="36" y="294" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>Simula FA: comprobar R–R regular</text>

          <rect x="410" y="72" width="370" height="242" rx="6" fill="#0B1613" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="426" y="102" fill="#7DD3FC" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>2. Red Eléctrica 50 / 60 Hz</text>
          <path d="M 432 228 L 496 228 L 504 160 L 514 252 L 524 228 L 616 228 L 624 160 L 634 252 L 644 228 L 752 228" fill="none" stroke="#38BDF8" strokeWidth="14" strokeOpacity="0.45" />
          <path d="M 432 228 L 496 228 L 504 160 L 514 252 L 524 228 L 616 228 L 624 160 L 634 252 L 644 228 L 752 228" fill="none" stroke="#FFFFFF" strokeWidth="2.8" />
          <text x="426" y="294" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>Banda gruesa → Filtro Notch 50/60 Hz</text>

          <rect x="20" y="332" width="370" height="246" rx="6" fill="#0B1613" stroke="#20D69A" strokeWidth="1.8" />
          <text x="36" y="362" fill="#7EF5C8" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>3. Deriva Basal (&lt; 0,5 Hz)</text>
          <path d="M 38 484 C 88 484, 108 430, 152 430 L 162 380 L 172 448 C 214 448, 250 518, 294 518 L 304 466 L 314 532 C 334 532, 352 484, 370 484" fill="none" stroke="#20D69A" strokeWidth="4" />
          <text x="36" y="558" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>Respiración/sudor → Falso ST</text>

          <rect x="410" y="332" width="370" height="246" rx="6" fill="#0B1613" stroke="#E34F55" strokeWidth="1.8" />
          <text x="426" y="362" fill="#FCA5A5" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>4. Electrodo Suelto</text>
          <path d="M 432 482 L 514 482 L 522 414 L 530 526 L 538 482 L 754 482" fill="none" stroke="#E34F55" strokeWidth="4" />
          <text x="426" y="558" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>Falsa asistolia / pseudo-TV</text>
        </g>
      );
    }

    // 20. Electrode placement errors (Zero overlap with hotspots 400,184 / 240,380 / 430,264 / 556,430)
    if (kind === 'electrode_errors_svg') {
      return (
        <g transform="scale(0.5)">
          <rect x="0" y="0" width="800" height="600" fill="#07100E" />
          <text x="400" y="32" fill="#FCA5A5" fontSize="22" fontWeight="700" fontFamily={FONT_SANS} textAnchor="middle">
            ERRORES DE ELECTRODOS: CABLES Y PRECORDIALES
          </text>

          {/* Top Panel: RA <-> LA (ends at y=236 so err-v12high@430,264 sits in clean space!) */}
          <rect x="24" y="48" width="752" height="186" rx="6" fill="#0B1613" stroke="#E34F55" strokeWidth="2" />
          <text x="44" y="78" fill="#FCA5A5" fontSize="18" fontWeight="700" fontFamily={FONT_MONO}>
            RA ↔ LA: DI invertida (P− QRS− T−) + aVR (+)
          </text>

          <text x="56" y="114" fill="#7EF5C8" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>DI Normal</text>
          <path d="M 56 178 L 104 178 C 118 158, 128 158, 138 178 L 156 178 L 166 122 L 178 196 L 188 178 C 210 152, 232 152, 246 178 L 308 178" fill="none" stroke="#20D69A" strokeWidth="4.4" />

          <text x="470" y="114" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>DI con RA↔LA cruzados</text>
          <path d="M 470 164 L 518 164 C 532 184, 542 184, 552 164 L 570 164 L 580 220 L 592 146 L 602 164 C 624 190, 646 190, 660 164 L 722 164" fill="none" stroke="#E34F55" strokeWidth="4.4" />

          {/* Clean gap y=242..288 for hotspot #3 (430, 264) */}
          <rect x="24" y="246" width="356" height="36" rx="4" fill="#132520" stroke="#20D69A" strokeWidth="1.4" />
          <text x="202" y="270" fill="#B8F3D9" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            Clave: V1–V6 son normales
          </text>

          <rect x="474" y="246" width="302" height="36" rx="4" fill="#0B1613" stroke="#38BDF8" strokeWidth="1.4" />
          <text x="625" y="270" fill="#7DD3FC" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
            V1–V2 altas (2.° EIC): Pseudo-Brugada
          </text>

          {/* Bottom 3 cards (text placed in y=436..560 leaving y=340..432 clear for hotspots 240,380 and 556,430!) */}
          <rect x="24" y="302" width="240" height="274" rx="6" fill="#0B1613" stroke="#E5B85C" strokeWidth="1.8" />
          <text x="144" y="334" fill="#FDE68A" fontSize="18" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">RA ↔ LL</text>
          <text x="42" y="476" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>• Invierte I, II, III, aVF</text>
          <text x="42" y="508" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>• Falsa onda Q inferior</text>
          <text x="42" y="540" fill="#FDE68A" fontSize="16" fontFamily={FONT_SANS}>• aVR se vuelve (+)</text>

          <rect x="280" y="302" width="240" height="274" rx="6" fill="#0B1613" stroke="#38BDF8" strokeWidth="1.8" />
          <text x="400" y="334" fill="#7DD3FC" fontSize="18" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">V1–V2 Altas</text>
          <text x="298" y="476" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>• Onda P− en V1–V2</text>
          <text x="298" y="508" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>• Falso patrón rSr&apos;</text>
          <text x="298" y="540" fill="#FCA5A5" fontSize="16" fontFamily={FONT_SANS}>• Bajar al 4.° EIC</text>

          <rect x="536" y="302" width="240" height="274" rx="6" fill="#0B1613" stroke="#20D69A" strokeWidth="1.8" />
          <text x="656" y="334" fill="#7EF5C8" fontSize="18" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">V1–V6 Cruzados</text>
          <text x="554" y="476" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>• Salto brusco de R</text>
          <text x="554" y="508" fill="#FFFFFF" fontSize="16" fontFamily={FONT_SANS}>• R cae y vuelve a subir</text>
          <text x="554" y="540" fill="#7EF5C8" fontSize="16" fontFamily={FONT_SANS}>• Revisar orden V1–V6</text>
        </g>
      );
    }

    return null;
  };

  const renderStageCanvas = (isModal: boolean) => (
    <div
      className={`relative w-full aspect-[4/3] bg-[#07100E] overflow-hidden select-none ${
        isModal ? 'max-h-[78vh] mx-auto' : 'border border-[#263B35]'
      }`}
    >
      {showPhotoBackground && atlas.imageKey && (
        <img
          src={IMAGE_MAP[atlas.imageKey]}
          alt={atlas.title}
          className="w-full h-full object-cover block"
          draggable={false}
          referrerPolicy="no-referrer"
        />
      )}

      <svg
        viewBox="0 0 400 300"
        className={`${showPhotoBackground ? 'absolute inset-0' : ''} w-full h-full`}
        role="group"
        aria-label={`Diagrama interactivo: ${atlas.title}`}
      >
        {renderCustomSvgDiagram()}

        {/* Interactive Numbered Anatomical / Conceptual Hotspots */}
        {showMarkers &&
          atlas.hotspots.map((hs) => {
            const active = hs.id === activeHotspot?.id;
            const r = compact ? (active ? 10 : 8.2) : active ? 11 : 9;
            return (
              <g
                key={hs.id}
                role="button"
                tabIndex={0}
                data-no-board-pan="true"
                aria-label={`${hs.index}. ${hs.label}`}
                className="cursor-pointer focus:outline-none"
                onClick={(e) => {
                  e.stopPropagation();
                  handleHotspotClick(hs);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleHotspotClick(hs);
                  }
                }}
              >
                <circle cx={hs.cx} cy={hs.cy} r={16} fill="transparent" />
                {active && (
                  <circle
                    cx={hs.cx}
                    cy={hs.cy}
                    r={r + 4.2}
                    fill="none"
                    stroke={hs.accent}
                    strokeWidth="1.8"
                  />
                )}
                <circle cx={hs.cx} cy={hs.cy} r={r + 1.5} fill="#040807" fillOpacity="0.82" />
                <circle
                  cx={hs.cx}
                  cy={hs.cy}
                  r={r}
                  fill={active ? hs.accent : '#0C1815'}
                  stroke={active ? '#FFFFFF' : hs.accent}
                  strokeWidth={active ? '1.8' : '1.4'}
                />
                <text
                  x={hs.cx}
                  y={hs.cy + 0.5}
                  fill={active ? '#07100E' : '#FFFFFF'}
                  fontSize="8.4"
                  fontWeight="700"
                  fontFamily="monospace"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {hs.index}
                </text>
              </g>
            );
          })}
      </svg>

      {/* Bottom overlay caption + Ampliar (high-contrast white-on-obsidian in both dark & light modes) */}
      <div className="absolute bottom-2 left-2 px-2.5 py-1 bg-[#07100E]/92 border border-[#345149] text-[11px] font-mono-tabular text-[#F1F8F5] pointer-events-none shadow-sm">
        {isPlaying
          ? `Animación: ${currentStep.label}`
          : showMarkers
            ? `Toca los puntos (1–${atlas.hotspots.length}) para explorar`
            : 'Vista limpia'}
      </div>

      {!isModal && !compact && (
        <button
          type="button"
          onClick={() => setFullscreen(true)}
          aria-label={`Ampliar lámina ${atlas.title}`}
          className="absolute bottom-2 right-2 min-h-[32px] px-2.5 py-1 bg-[#07100E]/92 hover:bg-[#142520] border border-[#345149] text-[#FFFFFF] text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
          Ampliar
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-2.5">
      {/* Control Strip: Play Animation, Step, Clean View, Hybrid Diagram Switch */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 bg-[#101A18] border border-[#263B35] px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-no-board-pan="true"
            onClick={() => setIsPlaying((p) => !p)}
            className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
              isPlaying
                ? 'bg-[#E5B85C] border-[#E5B85C] text-[#08110F]'
                : 'bg-[#20D69A] border-[#20D69A] text-[#08110F]'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Animar</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-no-board-pan="true"
            onClick={() => {
              setIsPlaying(false);
              setAnimStepIdx((idx) => (idx + 1) % Math.max(1, atlas.animationSteps.length));
            }}
            title="Avanzar al siguiente paso fisiológico"
            className="min-h-[32px] px-2.5 py-1 border border-[#263B35] bg-[#13201D] hover:bg-[#1F322D] text-xs font-medium text-[#CFE0D9] inline-flex items-center gap-1"
          >
            <SkipForward className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
            <span>Paso {animStepIdx + 1}/{atlas.animationSteps.length}</span>
          </button>

          {isPlaying && (
            <button
              type="button"
              data-no-board-pan="true"
              onClick={() => {
                setIsPlaying(false);
                setAnimStepIdx(0);
              }}
              aria-label="Reiniciar animación"
              className="min-h-[32px] px-2 py-1 border border-[#263B35] bg-[#13201D] text-[#8FA89F] hover:text-[#EAF3EF] inline-flex items-center"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isHybridDiagram && (
            <div className="flex items-center border border-[#263B35] bg-[#13201D] divide-x divide-[#263B35]">
              <button
                type="button"
                data-no-board-pan="true"
                onClick={() => setHybridView('diagram')}
                className={`min-h-[30px] px-2.5 text-[11px] font-mono-tabular font-semibold ${
                  hybridView === 'diagram'
                    ? 'bg-[#1F322D] text-[#20D69A]'
                    : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                }`}
              >
                Esquema EP
              </button>
              <button
                type="button"
                data-no-board-pan="true"
                onClick={() => setHybridView('plate')}
                className={`min-h-[30px] px-2.5 text-[11px] font-mono-tabular font-semibold ${
                  hybridView === 'plate'
                    ? 'bg-[#1F322D] text-[#20D69A]'
                    : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                }`}
              >
                Lámina
              </button>
            </div>
          )}

          <button
            type="button"
            data-no-board-pan="true"
            onClick={() => setShowMarkers((m) => !m)}
            className="min-h-[32px] px-2.5 py-1 border border-[#263B35] bg-[#13201D] hover:bg-[#1F322D] text-xs font-medium text-[#CFE0D9] inline-flex items-center gap-1"
          >
            {showMarkers ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#8FA89F]" aria-hidden="true" />
                <span className="hidden sm:inline">Ocultar marcas</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
                <span className="hidden sm:inline">Mostrar marcas</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Illustration Stage */}
      {renderStageCanvas(false)}

      {/* Active Animation Step Readout */}
      {currentStep && (
        <div className="border border-[#263B35] bg-[#101A18] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#20D69A]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{currentStep.label}</span>
              <span className="text-[#8FA89F] font-mono-tabular">· {currentStep.msRange}</span>
            </div>
            <p className="text-xs text-[#CFE0D9] leading-relaxed mt-0.5">
              {currentStep.description}
            </p>
          </div>
          <div className="text-[11px] font-mono-tabular text-[#E5B85C] shrink-0 bg-[#13201D] border border-[#263B35] px-2.5 py-1">
            {currentStep.ecgPhase}
          </div>
        </div>
      )}

      {/* Selected Hotspot Inspector */}
      {activeHotspot && (
        <div className="border border-[#263B35] bg-[#13201D] p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center justify-center w-6 h-6 border border-[#20D69A] bg-[#20D69A]/15 text-xs font-mono-tabular font-bold text-[#20D69A] shrink-0">
                {activeHotspot.index}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#EAF3EF] truncate">
                {activeHotspot.label}
              </span>
            </div>
          </div>
          <p className="text-xs text-[#CFE0D9] leading-relaxed">
            {activeHotspot.structureDetail}
          </p>
          <div className="text-xs font-mono-tabular text-[#20D69A]">
            ECG: {activeHotspot.ecgCorrelation}
          </div>
          {!compact && (
            <div className="text-xs text-[#E5B85C] border-t border-[#263B35] pt-1.5 leading-relaxed">
              Perla clínica: {activeHotspot.clinicalPearl}
            </div>
          )}
        </div>
      )}

      {/* Quick Hotspot Chips */}
      <div className="flex flex-wrap gap-1.5">
        {atlas.hotspots.map((hs) => {
          const active = hs.id === activeHotspot?.id;
          return (
            <button
              key={hs.id}
              type="button"
              data-no-board-pan="true"
              onClick={() => handleHotspotClick(hs)}
              className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-mono-tabular transition-colors ${
                active
                  ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A] font-semibold'
                  : 'bg-[#101A18] border-[#263B35] text-[#CFE0D9] hover:bg-[#1F322D]'
              }`}
            >
              {hs.index}. {hs.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Fullscreen Zoom Modal */}
      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada: ${atlas.title}`}
          className="fixed inset-0 z-50 bg-[#080E0C]/90 p-3 sm:p-6 flex flex-col items-center justify-center"
          onClick={() => setFullscreen(false)}
        >
          <div
            className="w-full max-w-5xl border border-[#345149] bg-[#13201D] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-2.5 border-b border-[#263B35] flex items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-semibold text-[#EAF3EF] truncate">
                {atlas.number}. {atlas.title}
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label="Cerrar vista ampliada"
                className="min-h-[32px] px-2.5 py-1 border border-[#345149] bg-[#192824] hover:bg-[#1F322D] text-xs text-[#EAF3EF] inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Cerrar
              </button>
            </div>
            {renderStageCanvas(true)}
            {activeHotspot && (
              <div className="px-3.5 py-2.5 border-t border-[#263B35] bg-[#101A18] text-xs text-[#CFE0D9] flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-[#20D69A] font-mono-tabular">
                    {activeHotspot.index}. {activeHotspot.label}
                  </strong>{' '}
                  — {activeHotspot.structureDetail}
                </span>
                <span className="text-[11px] font-mono-tabular text-[#E5B85C]">
                  {activeHotspot.ecgCorrelation}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
