import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Maximize2,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import conductionImg from '../../assets/images/cardiac_conduction_system_1796634056969.jpg';
import torsoElectrodesImg from '../../assets/images/ecg_torso_clean_1796634185360.jpg';
import torsoPosteriorImg from '../../assets/images/ecg_torso_posterior_1797099720045.jpg';
import cardiacAnatomyImg from '../../assets/images/atlas_cardiac_anatomy_valves_1796671384241.jpg';
import coronaryArteriesImg from '../../assets/images/atlas_coronary_arteries_hd_1797109527598.jpg';
import cardiacVectorsImg from '../../assets/images/atlas_cardiac_vectors_hd_1797109526419.jpg';
import actionPotentialImg from '../../assets/images/atlas_action_potential_membrane_1796671386842.jpg';
import cardiacCycleImg from '../../assets/images/atlas_cardiac_cycle_systole_1796671386435.jpg';
import hypertrophyImg from '../../assets/images/atlas_hypertrophy_chambers_hd_1797109527236.jpg';
import {
  AtlasDiagramKind,
  AtlasHotspot,
  AtlasImageKey,
  VisualAtlasItem,
} from '../../data/visualAtlases';

import { AtlasProfessionalDiagram } from './AtlasProfessionalDiagrams';
import {
  DiagramAnnotatorStage,
  DiagramAnnotatorToolbar,
  useDiagramAnnotator,
} from './DiagramAnnotator';
import {
  ensureImageDecoded,
  isImageDecoded,
  markImageElementDecoded,
} from '../../utils/imagePreload';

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

interface AtlasSyncSnapshot {
  atlasId: string;
  isPlaying: boolean;
  hasAnimated: boolean;
  animStepIdx: number;
  animTick: number;
}

const atlasSyncSnapshots = new Map<string, AtlasSyncSnapshot>();
const atlasSyncListeners = new Map<string, Set<(snap: AtlasSyncSnapshot) => void>>();

function publishAtlasSync(key: string, snap: AtlasSyncSnapshot) {
  atlasSyncSnapshots.set(key, snap);
  const subs = atlasSyncListeners.get(key);
  if (subs) {
    subs.forEach((cb) => cb(snap));
  }
}

interface VisualAtlasStageProps {
  atlas: VisualAtlasItem;
  compact?: boolean;
  selectedHotspotId?: string;
  onSelectHotspot?: (hotspot: AtlasHotspot) => void;
  exerciseActive?: boolean;
  onExerciseHotspotPick?: (hotspotId: string) => void;
  /** Shared sync identifier (used on whiteboard to keep loupe mirror synced to pinned card) */
  syncKey?: string;
  /** Passive mirror mode (subscribes to syncKey without running its own timers) */
  mirrorOnly?: boolean;
}

export const VisualAtlasStage: React.FC<VisualAtlasStageProps> = ({
  atlas,
  compact = false,
  selectedHotspotId,
  onSelectHotspot,
  exerciseActive = false,
  onExerciseHotspotPick,
  syncKey,
  mirrorOnly = false,
}) => {
  const [internalHotspotId, setInternalHotspotId] = useState<string>(
    atlas.hotspots[0]?.id ?? ''
  );
  const [showMarkers, setShowMarkers] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(() =>
    AUTO_PLAY_KINDS.has(atlas.diagramKind)
  );
  const [hasAnimated, setHasAnimated] = useState<boolean>(() =>
    AUTO_PLAY_KINDS.has(atlas.diagramKind)
  );
  const [animStepIdx, setAnimStepIdx] = useState<number>(0);
  const [animTick, setAnimTick] = useState<number>(0);
  const [hybridView, setHybridView] = useState<'diagram' | 'plate'>('diagram');
  const [electrodeView, setElectrodeView] = useState<'standard' | 'right' | 'posterior'>('standard');
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const [posteriorReady, setPosteriorReady] = useState<boolean>(() =>
    isImageDecoded(torsoPosteriorImg)
  );
  const [mirroredSnap, setMirroredSnap] = useState<AtlasSyncSnapshot | null>(() =>
    mirrorOnly && syncKey ? atlasSyncSnapshots.get(syncKey) ?? null : null
  );

  const annotator = useDiagramAnnotator({
    persistKey: compact ? undefined : `visual-atlas-${atlas.id}`,
  });

  // Reset state & auto-enable electrical flow animation on propagation atlases
  useEffect(() => {
    const autoPlay = AUTO_PLAY_KINDS.has(atlas.diagramKind);
    setInternalHotspotId(atlas.hotspots[0]?.id ?? '');
    setElectrodeView('standard');
    setAnimStepIdx(0);
    setAnimTick(0);
    setIsPlaying(autoPlay);
    setHasAnimated(autoPlay);
    setHybridView(
      atlas.diagramKind === 'action_potential_hybrid' ||
        atlas.diagramKind === 'cardiac_cycle_hybrid' ||
        atlas.diagramKind === 'hypertrophy_hybrid'
        ? 'diagram'
        : 'plate'
    );
  }, [atlas.id, atlas.diagramKind, atlas.hotspots]);

  // Subscribe passive mirrors (e.g., whiteboard optical loupe) to primary pinned card state
  useEffect(() => {
    if (!mirrorOnly || !syncKey) return;
    setMirroredSnap(atlasSyncSnapshots.get(syncKey) ?? null);
    let subs = atlasSyncListeners.get(syncKey);
    if (!subs) {
      subs = new Set();
      atlasSyncListeners.set(syncKey, subs);
    }
    const listener = (snap: AtlasSyncSnapshot) => {
      if (snap.atlasId === atlas.id) {
        setMirroredSnap(snap);
      }
    };
    subs.add(listener);
    return () => {
      subs?.delete(listener);
      if (subs && subs.size === 0) {
        atlasSyncListeners.delete(syncKey);
      }
    };
  }, [mirrorOnly, syncKey, atlas.id]);

  // Publish primary playback state for passive mirrors
  useEffect(() => {
    if (mirrorOnly || !syncKey) return;
    publishAtlasSync(syncKey, {
      atlasId: atlas.id,
      isPlaying,
      hasAnimated,
      animStepIdx,
      animTick,
    });
  }, [mirrorOnly, syncKey, atlas.id, isPlaying, hasAnimated, animStepIdx, animTick]);

  // Smooth 24fps clock for continuous electrical conduction & physiological phase stepping
  useEffect(() => {
    if (mirrorOnly || !isPlaying) return;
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
  }, [mirrorOnly, isPlaying, atlas.animationSteps.length]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  const effectiveIsPlaying =
    mirrorOnly && mirroredSnap?.atlasId === atlas.id ? mirroredSnap.isPlaying : isPlaying;
  const effectiveHasAnimated =
    mirrorOnly && mirroredSnap?.atlasId === atlas.id ? mirroredSnap.hasAnimated : hasAnimated;
  const effectiveStepIdx =
    mirrorOnly && mirroredSnap?.atlasId === atlas.id ? mirroredSnap.animStepIdx : animStepIdx;
  const effectiveTick =
    mirrorOnly && mirroredSnap?.atlasId === atlas.id ? mirroredSnap.animTick : animTick;

  const activeHotspotId = selectedHotspotId ?? internalHotspotId;
  const activeHotspot = useMemo(
    () => atlas.hotspots.find((h) => h.id === activeHotspotId) ?? atlas.hotspots[0],
    [atlas.hotspots, activeHotspotId]
  );

  const currentStep =
    atlas.animationSteps[effectiveStepIdx % Math.max(1, atlas.animationSteps.length)] ??
    atlas.animationSteps[0];

  const handleTogglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) setHasAnimated(true);
      return next;
    });
  };

  const handleNextStep = () => {
    const stepCount = Math.max(1, atlas.animationSteps.length);
    const nextIdx = (animStepIdx + 1) % stepCount;
    setIsPlaying(false);
    setHasAnimated(true);
    setAnimStepIdx(nextIdx);
    const customProgress =
      atlas.diagramKind === 'action_potential_hybrid'
        ? [0.14, 0.34, 0.58, 0.82][nextIdx % 4]
        : (nextIdx + 0.35) / stepCount;
    setAnimTick(Math.max(1, Math.min(119, Math.round(customProgress * 120))));
  };

  const handleResetAnim = () => {
    setIsPlaying(false);
    setHasAnimated(false);
    setAnimStepIdx(0);
    setAnimTick(0);
  };

  const handleHotspotClick = (hs: AtlasHotspot) => {
    setInternalHotspotId(hs.id);
    if (atlas.diagramKind === 'electrodes_plate') {
      setElectrodeView(hs.electrodeView ?? 'standard');
    }
    onSelectHotspot?.(hs);
    if (exerciseActive) {
      onExerciseHotspotPick?.(hs.id);
    }
  };

  const handleSwitchElectrodeView = (nextView: 'standard' | 'right' | 'posterior') => {
    setElectrodeView(nextView);
    const currentView = activeHotspot?.electrodeView ?? 'standard';
    if (currentView !== nextView) {
      const target =
        atlas.hotspots.find((h) => (h.electrodeView ?? 'standard') === nextView) ??
        atlas.hotspots[0];
      if (target) {
        setInternalHotspotId(target.id);
        onSelectHotspot?.(target);
      }
    }
  };

  const isHybridDiagram =
    atlas.diagramKind === 'action_potential_hybrid' ||
    atlas.diagramKind === 'cardiac_cycle_hybrid' ||
    atlas.diagramKind === 'hypertrophy_hybrid';

  const hasPhotoPlate = Boolean(atlas.imageKey);
  const showPhotoBackground =
    hasPhotoPlate && (!isHybridDiagram || hybridView === 'plate');

  const phaseProgress = (effectiveTick % 120) / 120;

  const isElectrodesPlate = atlas.diagramKind === 'electrodes_plate';

  useEffect(() => {
    if (!isElectrodesPlate) return;
    ensureImageDecoded(torsoElectrodesImg);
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
  }, [isElectrodesPlate]);

  const visibleHotspots = useMemo(() => {
    if (!isElectrodesPlate) return atlas.hotspots;
    return atlas.hotspots.filter((hs) => {
      const view = hs.electrodeView ?? 'standard';
      if (electrodeView === 'right') {
        return view === 'right' || hs.id === 'V1' || hs.id === 'V2';
      }
      return view === electrodeView;
    });
  }, [atlas.hotspots, isElectrodesPlate, electrodeView]);

  const renderStageCanvas = (isModal: boolean) => {
    const plateSrc = atlas.imageKey ? IMAGE_MAP[atlas.imageKey] : undefined;
    const isPosteriorView = isElectrodesPlate && electrodeView === 'posterior';
    const markersSyncedReady = !isPosteriorView || posteriorReady;

    const stageArtwork = (
      <>
        {showPhotoBackground && plateSrc && (
          isElectrodesPlate ? (
            <>
              <img
                src={torsoElectrodesImg}
                alt={atlas.title}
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
                alt={`${atlas.title} — vista dorsal posterior`}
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
            </>
          ) : (
            <img
              src={plateSrc}
              alt={atlas.title}
              className="w-full h-full object-cover block"
              draggable={false}
              referrerPolicy="no-referrer"
            />
          )
        )}

        {markersSyncedReady && (
        <svg
          viewBox="0 0 400 300"
          className={`${showPhotoBackground ? 'absolute inset-0' : ''} w-full h-full`}
          role="group"
          aria-label={`Diagrama interactivo: ${atlas.title}`}
        >
          <AtlasProfessionalDiagram
            kind={atlas.diagramKind}
            hybridView={hybridView}
            electrodeView={isElectrodesPlate ? electrodeView : 'standard'}
            isPlaying={effectiveIsPlaying}
            hasAnimated={effectiveHasAnimated}
            phaseProgress={phaseProgress}
            animStepIdx={effectiveStepIdx}
            activeHotspot={activeHotspot}
          />

          {/* Interactive Numbered Anatomical / Conceptual Hotspots */}
          {showMarkers &&
            visibleHotspots.map((hs) => {
              const active = hs.id === activeHotspot?.id;
              const isSternalRef =
                isElectrodesPlate &&
                electrodeView === 'right' &&
                (hs.id === 'V1' || hs.id === 'V2');
              const r = compact ? (active ? 10 : 8.2) : active ? 11 : isSternalRef ? 7.4 : 9;
              return (
                <g
                  key={hs.id}
                  role="button"
                  tabIndex={0}
                  data-no-board-pan="true"
                  aria-label={`${hs.index}. ${hs.label}`}
                  className="cursor-pointer focus:outline-none"
                  opacity={isSternalRef && !active ? 0.68 : 1}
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
                    fill={active ? hs.accent : '#091424'}
                    stroke={active ? '#FFFFFF' : hs.accent}
                    strokeWidth={active ? '1.8' : '1.4'}
                  />
                  <text
                    x={hs.cx}
                    y={hs.cy + 0.5}
                    fill={active ? '#070C17' : '#FFFFFF'}
                    fontSize={
                      isElectrodesPlate
                        ? hs.shortLabel.split(' ')[0].length >= 3
                          ? '5.4'
                          : '6.6'
                        : '8.4'
                    }
                    fontWeight="700"
                    fontFamily="monospace"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {isElectrodesPlate ? hs.shortLabel.split(' ')[0] : hs.index}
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
        className={`relative w-full aspect-[4/3] bg-[#070C17] overflow-hidden select-none ${
          isModal ? 'max-h-[78dvh] mx-auto' : 'border border-[#24344D]'
        }`}
      >
        {compact ? (
          stageArtwork
        ) : (
          <DiagramAnnotatorStage
            controller={annotator}
            coordW={400}
            coordH={300}
            className="w-full h-full"
          >
            {stageArtwork}
          </DiagramAnnotatorStage>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2.5">
      {/* Control Strip: Play Animation, Step, Clean View, Hybrid Diagram Switch */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 bg-[#0B1220] border border-[#24344D] px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-no-board-pan="true"
            onClick={handleTogglePlay}
            className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
              effectiveIsPlaying
                ? 'bg-[#E5B85C] border-[#E5B85C] text-[#061221]'
                : 'bg-[#38BDF8] border-[#38BDF8] text-[#061221]'
            }`}
          >
            {effectiveIsPlaying ? (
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
            onClick={handleNextStep}
            title="Avanzar al siguiente paso fisiológico"
            className="min-h-[32px] px-2.5 py-1 border border-[#24344D] bg-[#0F172A] hover:bg-[#1B2942] text-xs font-medium text-[#CBD9EC] inline-flex items-center gap-1"
          >
            <SkipForward className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>Paso {effectiveStepIdx + 1}/{atlas.animationSteps.length}</span>
          </button>

          {(effectiveIsPlaying || effectiveTick > 0 || effectiveStepIdx > 0) && (
            <button
              type="button"
              data-no-board-pan="true"
              onClick={handleResetAnim}
              aria-label="Reiniciar animación"
              className="min-h-[32px] px-2 py-1 border border-[#24344D] bg-[#0F172A] text-[#889DBB] hover:text-[#EDF4FC] inline-flex items-center"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isHybridDiagram && (
            <div className="flex items-center border border-[#24344D] bg-[#0F172A] divide-x divide-[#24344D]">
              <button
                type="button"
                data-no-board-pan="true"
                onClick={() => setHybridView('diagram')}
                className={`min-h-[30px] px-2.5 text-[11px] font-mono-tabular font-semibold ${
                  hybridView === 'diagram'
                    ? 'bg-[#1B2942] text-[#38BDF8]'
                    : 'text-[#889DBB] hover:text-[#EDF4FC]'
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
                    ? 'bg-[#1B2942] text-[#38BDF8]'
                    : 'text-[#889DBB] hover:text-[#EDF4FC]'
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
            className="min-h-[32px] px-2.5 py-1 border border-[#24344D] bg-[#0F172A] hover:bg-[#1B2942] text-xs font-medium text-[#CBD9EC] inline-flex items-center gap-1"
          >
            {showMarkers ? (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#889DBB]" aria-hidden="true" />
                <span className="hidden sm:inline">Ocultar marcas</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span className="hidden sm:inline">Mostrar marcas</span>
              </>
            )}
          </button>

          {!compact && (
            <>
              <button
                type="button"
                data-no-board-pan="true"
                onClick={() => annotator.selectTool('loupe')}
                aria-pressed={annotator.tool === 'loupe'}
                title="Inspeccionar con lupa óptica"
                className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                  annotator.tool === 'loupe'
                    ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-semibold'
                    : 'border-[#24344D] bg-[#0F172A] hover:bg-[#1B2942] text-[#CBD9EC]'
                }`}
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Lupa</span>
              </button>

              <button
                type="button"
                data-no-board-pan="true"
                onClick={annotator.toggleToolbar}
                aria-pressed={annotator.toolsOpen}
                title="Herramientas de pizarra: lápiz, resaltar, flecha, texto, regla y láser"
                className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                  annotator.toolsOpen
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                    : 'border-[#24344D] bg-[#0F172A] hover:bg-[#1B2942] text-[#CBD9EC]'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Pizarra</span>
                {annotator.annotations.length > 0 && (
                  <span className="font-mono-tabular text-[10px] px-1 bg-[#38BDF8] text-[#061221] font-bold">
                    {annotator.annotations.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                data-no-board-pan="true"
                onClick={() => setFullscreen(true)}
                aria-label={`Ampliar lámina ${atlas.title}`}
                className="min-h-[32px] px-2.5 py-1 border border-[#24344D] bg-[#0F172A] hover:bg-[#1B2942] text-xs font-medium text-[#EDF4FC] inline-flex items-center gap-1"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span className="hidden sm:inline">Ampliar</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Whiteboard Annotation & Loupe Toolbar (strictly above stage) */}
      {!compact && <DiagramAnnotatorToolbar controller={annotator} />}

      {/* Anterior Standard / Right-sided / Posterior View Switch for Electrodes Atlas */}
      {isElectrodesPlate && (
        <div
          role="group"
          aria-label="Plano anatómico de electrodos"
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
                data-no-board-pan="true"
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

      {/* Interactive Illustration Stage */}
      {renderStageCanvas(false)}

      {/* Active Animation Step Readout */}
      {currentStep && (
        <div className="border border-[#24344D] bg-[#0B1220] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#38BDF8]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="leading-snug">{currentStep.label}</span>
              <span className="text-[#889DBB] font-mono-tabular">· {currentStep.msRange}</span>
            </div>
            <p className="text-xs text-[#CBD9EC] leading-relaxed mt-0.5">
              {currentStep.description}
            </p>
          </div>
          <div className="text-[11px] font-mono-tabular text-[#E5B85C] shrink-0 bg-[#0F172A] border border-[#24344D] px-2.5 py-1">
            {currentStep.ecgPhase}
          </div>
        </div>
      )}

      {/* Selected Hotspot Inspector */}
      {activeHotspot && (
        <div className="border border-[#24344D] bg-[#0F172A] p-3 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center justify-center w-6 h-6 border border-[#38BDF8] bg-[#38BDF8]/15 text-xs font-mono-tabular font-bold text-[#38BDF8] shrink-0">
                {activeHotspot.index}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#EDF4FC] leading-snug">
                {activeHotspot.label}
              </span>
            </div>
          </div>
          <p className="text-xs text-[#CBD9EC] leading-relaxed">
            {activeHotspot.structureDetail}
          </p>
          <div className="text-xs font-mono-tabular text-[#38BDF8]">
            ECG: {activeHotspot.ecgCorrelation}
          </div>
          {!compact && (
            <div className="text-xs text-[#E5B85C] border-t border-[#24344D] pt-1.5 leading-relaxed">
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
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:bg-[#1B2942]'
              }`}
            >
              {hs.index}. {hs.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Fullscreen Zoom View (Edge-to-edge full width) */}
      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada: ${atlas.title}`}
          className="fixed inset-0 z-50 bg-[#0F172A] w-full h-[100dvh] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] flex flex-col overflow-hidden"
        >
          <div className="w-full h-full flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#24344D] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="text-xs sm:text-sm font-semibold text-[#EDF4FC] leading-snug min-w-0 flex-1 break-words">
                {atlas.number}. {atlas.title}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                {isElectrodesPlate && (
                  <div className="flex items-center border border-[#334A6D] bg-[#131E33] divide-x divide-[#334A6D]">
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
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1 border transition-colors ${
                    effectiveIsPlaying
                      ? 'bg-[#E5B85C] border-[#E5B85C] text-[#061221]'
                      : 'bg-[#38BDF8] border-[#38BDF8] text-[#061221]'
                  }`}
                >
                  {effectiveIsPlaying ? (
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
                  onClick={handleNextStep}
                  title="Avanzar al siguiente paso fisiológico"
                  className="min-h-[32px] px-2.5 py-1 border border-[#334A6D] bg-[#131E33] hover:bg-[#1B2942] text-xs font-medium text-[#CBD9EC] inline-flex items-center gap-1"
                >
                  <SkipForward className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Paso {effectiveStepIdx + 1}/{atlas.animationSteps.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => annotator.selectTool('loupe')}
                  aria-pressed={annotator.tool === 'loupe'}
                  className={`min-h-[32px] px-2.5 py-1 border text-xs inline-flex items-center gap-1 ${
                    annotator.tool === 'loupe'
                      ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-semibold'
                      : 'border-[#334A6D] bg-[#131E33] hover:bg-[#1B2942] text-[#EDF4FC]'
                  }`}
                >
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  Lupa
                </button>
                <button
                  type="button"
                  onClick={annotator.toggleToolbar}
                  aria-pressed={annotator.toolsOpen}
                  className={`min-h-[32px] px-2.5 py-1 border text-xs inline-flex items-center gap-1 ${
                    annotator.toolsOpen
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                      : 'border-[#334A6D] bg-[#131E33] hover:bg-[#1B2942] text-[#EDF4FC]'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                  Pizarra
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
              <DiagramAnnotatorToolbar controller={annotator} />
              {renderStageCanvas(true)}
              {(currentStep || activeHotspot) && (
                <div className="px-3.5 py-2.5 border-t border-[#24344D] bg-[#0B1220] text-xs text-[#CBD9EC] flex flex-wrap items-center justify-between gap-2">
                  {activeHotspot && (
                    <span className="break-words min-w-0">
                      <strong className="text-[#38BDF8] font-mono-tabular">
                        {activeHotspot.index}. {activeHotspot.label}
                      </strong>{' '}
                      — {activeHotspot.structureDetail}
                    </span>
                  )}
                  <span className="text-[11px] font-mono-tabular text-[#E5B85C] break-words">
                    {currentStep
                      ? `${currentStep.label} · ${currentStep.ecgPhase}`
                      : activeHotspot?.ecgCorrelation}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
