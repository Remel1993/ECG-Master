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

import { AtlasProfessionalDiagram } from './AtlasProfessionalDiagrams';
import {
  DiagramAnnotatorStage,
  DiagramAnnotatorToolbar,
  useDiagramAnnotator,
} from './DiagramAnnotator';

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

  const annotator = useDiagramAnnotator({
    persistKey: compact ? undefined : `visual-atlas-${atlas.id}`,
  });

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

  const renderStageCanvas = (isModal: boolean) => {
    const stageArtwork = (
      <>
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
          <AtlasProfessionalDiagram
            kind={atlas.diagramKind}
            hybridView={hybridView}
            isPlaying={isPlaying}
            phaseProgress={phaseProgress}
            animStepIdx={animStepIdx}
            activeHotspot={activeHotspot}
          />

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
      </>
    );

    return (
      <div
        className={`relative w-full aspect-[4/3] bg-[#07100E] overflow-hidden select-none ${
          isModal ? 'max-h-[78vh] mx-auto' : 'border border-[#263B35]'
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
                    ? 'bg-[#20D69A] border-[#20D69A] text-[#071611] font-semibold'
                    : 'border-[#263B35] bg-[#13201D] hover:bg-[#1F322D] text-[#CFE0D9]'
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
                    ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A] font-semibold'
                    : 'border-[#263B35] bg-[#13201D] hover:bg-[#1F322D] text-[#CFE0D9]'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Pizarra</span>
                {annotator.annotations.length > 0 && (
                  <span className="font-mono-tabular text-[10px] px-1 bg-[#20D69A] text-[#071611] font-bold">
                    {annotator.annotations.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                data-no-board-pan="true"
                onClick={() => setFullscreen(true)}
                aria-label={`Ampliar lámina ${atlas.title}`}
                className="min-h-[32px] px-2.5 py-1 border border-[#263B35] bg-[#13201D] hover:bg-[#1F322D] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#20D69A]" aria-hidden="true" />
                <span className="hidden sm:inline">Ampliar</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Whiteboard Annotation & Loupe Toolbar (strictly above stage) */}
      {!compact && <DiagramAnnotatorToolbar controller={annotator} />}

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
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => annotator.selectTool('loupe')}
                  aria-pressed={annotator.tool === 'loupe'}
                  className={`min-h-[32px] px-2.5 py-1 border text-xs inline-flex items-center gap-1 ${
                    annotator.tool === 'loupe'
                      ? 'bg-[#20D69A] border-[#20D69A] text-[#071611] font-semibold'
                      : 'border-[#345149] bg-[#192824] hover:bg-[#1F322D] text-[#EAF3EF]'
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
                      ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A] font-semibold'
                      : 'border-[#345149] bg-[#192824] hover:bg-[#1F322D] text-[#EAF3EF]'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                  Pizarra
                </button>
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
            </div>
            <DiagramAnnotatorToolbar controller={annotator} />
            {renderStageCanvas(true)}
            {((isPlaying && currentStep) || activeHotspot) && (
              <div className="px-3.5 py-2.5 border-t border-[#263B35] bg-[#101A18] text-xs text-[#CFE0D9] flex flex-wrap items-center justify-between gap-2">
                {activeHotspot && (
                  <span>
                    <strong className="text-[#20D69A] font-mono-tabular">
                      {activeHotspot.index}. {activeHotspot.label}
                    </strong>{' '}
                    — {activeHotspot.structureDetail}
                  </span>
                )}
                <span className="text-[11px] font-mono-tabular text-[#E5B85C]">
                  {isPlaying && currentStep
                    ? `${currentStep.label} · ${currentStep.ecgPhase}`
                    : activeHotspot?.ecgCorrelation}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
