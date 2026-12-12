import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Layers,
  Search,
  Shuffle,
  ShieldAlert,
} from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ClinicalLeadSelector } from '../components/ui/ClinicalLeadSelector';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
import { getBibliographySourceById } from '../data/bibliography';
import {
  ECG_500_CATALOG,
  ECG_500_CATEGORIES,
  ECG_TEMPORAL_CATEGORIES,
  ECG_TEMPORAL_SEQUENCES,
  filterEcg500Catalog,
  getEcg500ById,
} from '../data/ecg500';
import { applyNoisePreset } from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import {
  DifficultyLevel,
  Ecg500CategoryId,
  Ecg500Record,
  EcgTemporalCategory,
  LeadName,
} from '../types/ecg';
import { resetScrollToTop } from '../utils/scrollUtils';
import { useScrollChain } from '../utils/scrollChain';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';

interface Ecg500ArchivePaneProps {
  subMode: 'archive' | 'evolutions';
}

const LEVELS: Array<DifficultyLevel | 'todos'> = [
  'todos',
  'Básico',
  'Intermedio',
  'Avanzado',
  'Experto',
];

const URGENCY_BADGE: Record<Ecg500Record['clinicalRelevance']['urgency'], string> = {
  'Rutina / Benigno': 'border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]',
  'Moderada / Seguimiento': 'border-[#BAE6FD]/40 bg-[#BAE6FD]/10 text-[#BAE6FD]',
  'Alta / Urgencia': 'border-[#E5B85C]/40 bg-[#E5B85C]/10 text-[#E5B85C]',
  'Crítica / Emergencia Vital': 'border-[#E34F55]/50 bg-[#E34F55]/15 text-[#E34F55]',
};

export const Ecg500ArchivePane: React.FC<Ecg500ArchivePaneProps> = ({ subMode }) => {
  const isMobile = useIsMobile(768);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);

  const [categoryFilter, setCategoryFilter] = useState<Ecg500CategoryId | 'todas'>('todas');
  const [levelFilter, setLevelFilter] = useState<DifficultyLevel | 'todos'>('todos');
  const [sortBy, setSortBy] = useState<'clinical' | 'id'>('clinical');
  const [query, setQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [selectedId, setSelectedId] = useState<string>(() => viewMemory.ecg500SelectedId ?? 'ECG-001');
  const [stripLead, setStripLead] = useState<LeadName>('II');
  const [leadMode, setLeadMode] = useState<'single' | 'twelve'>('single');
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(() =>
    Boolean(viewMemory.ecg500MobileDetail)
  );

  const navTransitionToken = useAppStore((s) => s.navTransitionToken);
  const prevNavTokenRef = useRef(navTransitionToken);

  useEffect(() => {
    updateViewMemory({ ecg500SelectedId: selectedId, ecg500MobileDetail: mobileShowDetail });
  }, [selectedId, mobileShowDetail, updateViewMemory]);

  useEffect(() => {
    if (prevNavTokenRef.current === navTransitionToken) return;
    prevNavTokenRef.current = navTransitionToken;
    if (viewMemory.ecg500SelectedId && viewMemory.ecg500SelectedId !== selectedId) {
      setSelectedId(viewMemory.ecg500SelectedId);
      setCategoryFilter('todas');
      setLevelFilter('todos');
      setQuery('');
      if (viewMemory.ecg500MobileDetail) {
        setMobileShowDetail(true);
      }
    }
  }, [navTransitionToken, viewMemory.ecg500SelectedId, viewMemory.ecg500MobileDetail, selectedId]);

  useBackInterceptor(() => {
    if (subMode === 'archive' && mobileShowDetail) {
      setMobileShowDetail(false);
      return true;
    }
    return false;
  });

  // Temporal evolution state
  const [evoCategoryFilter, setEvoCategoryFilter] = useState<EcgTemporalCategory | 'todas'>('todas');
  const [selectedSeqId, setSelectedSeqId] = useState<string>(ECG_TEMPORAL_SEQUENCES[0].id);
  const [stageIdx, setStageIdx] = useState<number>(0);
  const [evoLeadMode, setEvoLeadMode] = useState<'single' | 'twelve'>('single');
  const [evoLead, setEvoLead] = useState<LeadName>('V2');
  const [evoTopicsOpen, setEvoTopicsOpen] = useState<boolean>(true);

  const listRef = useRef<HTMLDivElement>(null);
  const { containerRef: evoListRef, hasOverflow: evoListHasOverflow } =
    useScrollChain<HTMLDivElement>(
      subMode === 'evolutions' && evoTopicsOpen,
      `${evoCategoryFilter}-${evoTopicsOpen}`
    );
  useScrollChain<HTMLDivElement>(
    subMode === 'archive',
    `${categoryFilter}-${levelFilter}-${query}-${visibleLimit}`,
    listRef
  );
  const detailRef = useRef<HTMLElement>(null);
  const evoSelectorRef = useRef<HTMLDivElement>(null);
  const evoDetailRef = useRef<HTMLElement>(null);
  const stripSectionRef = useRef<HTMLDivElement>(null);
  const bottomStepperRef = useRef<HTMLDivElement>(null);
  const pendingAnchorRef = useRef<{ target: 'strip' | 'bottom'; top: number } | null>(null);
  const selectedItemBtnRef = useRef<HTMLButtonElement | null>(null);
  const savedListScrollYRef = useRef<number>(0);
  const prevMobileDetailRef = useRef<boolean>(mobileShowDetail);
  const prevSubModeRef = useRef<'archive' | 'evolutions'>(subMode);

  const filteredRecords = useMemo(
    () =>
      filterEcg500Catalog({
        categoryId: categoryFilter,
        level: levelFilter,
        query,
        sortBy,
      }),
    [categoryFilter, levelFilter, query, sortBy]
  );

  const selectedRecord = useMemo(
    () => getEcg500ById(selectedId) ?? filteredRecords[0] ?? ECG_500_CATALOG[0],
    [selectedId, filteredRecords]
  );

  const activeFilteredIdx = useMemo(
    () => filteredRecords.findIndex((r) => r.id === selectedRecord.id),
    [filteredRecords, selectedRecord.id]
  );
  const prevFilteredRecord =
    activeFilteredIdx > 0 ? filteredRecords[activeFilteredIdx - 1] ?? null : null;
  const nextFilteredRecord =
    activeFilteredIdx >= 0 && activeFilteredIdx < filteredRecords.length - 1
      ? filteredRecords[activeFilteredIdx + 1] ?? null
      : null;

  useEffect(() => {
    if (activeFilteredIdx >= visibleLimit) {
      setVisibleLimit(activeFilteredIdx + 20);
    }
  }, [activeFilteredIdx, visibleLimit]);

  useLayoutEffect(() => {
    const subModeChanged = prevSubModeRef.current !== subMode;
    const prevDetail = prevMobileDetailRef.current;
    prevSubModeRef.current = subMode;
    prevMobileDetailRef.current = mobileShowDetail;

    if (subModeChanged) {
      resetScrollToTop([detailRef.current]);
      return;
    }

    if (subMode !== 'archive') return;

    if (!prevDetail && mobileShowDetail) {
      resetScrollToTop([detailRef.current]);
      return;
    }

    if (prevDetail && !mobileShowDetail) {
      if (typeof window !== 'undefined') {
        const targetY = savedListScrollYRef.current;
        window.requestAnimationFrame(() => {
          if (targetY > 0) {
            try {
              window.scrollTo({ top: targetY, left: 0, behavior: 'instant' as ScrollBehavior });
            } catch {
              window.scrollTo(0, targetY);
            }
          }
          const btn = selectedItemBtnRef.current;
          if (btn) {
            const rect = btn.getBoundingClientRect();
            const outOfView = rect.top < 72 || rect.bottom > window.innerHeight - 76;
            if (targetY === 0 || outOfView) {
              btn.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
            }
          }
        });
      }
      return;
    }

    const anchor = pendingAnchorRef.current;
    pendingAnchorRef.current = null;
    if (anchor && typeof window !== 'undefined') {
      const targetEl = anchor.target === 'bottom' ? bottomStepperRef.current : stripSectionRef.current;
      if (targetEl) {
        const nextTop = targetEl.getBoundingClientRect().top;
        const deltaY = nextTop - anchor.top;
        if (Math.abs(deltaY) > 0.5) {
          window.scrollBy(0, deltaY);
        }
      }
      return;
    }

    if (!mobileShowDetail && detailRef.current) {
      detailRef.current.scrollTop = 0;
    }
  }, [selectedId, mobileShowDetail, subMode]);

  useLayoutEffect(() => {
    resetScrollToTop([listRef.current, detailRef.current]);
    setVisibleLimit(60);
  }, [categoryFilter, levelFilter, sortBy]);

  const handleSelectRecord = (rec: Ecg500Record, anchorSource?: 'strip' | 'bottom') => {
    if (!mobileShowDetail && typeof window !== 'undefined') {
      savedListScrollYRef.current = window.scrollY;
    } else if (mobileShowDetail && typeof window !== 'undefined') {
      if (anchorSource === 'bottom' && bottomStepperRef.current) {
        pendingAnchorRef.current = {
          target: 'bottom',
          top: bottomStepperRef.current.getBoundingClientRect().top,
        };
      } else if (anchorSource === 'strip' && window.scrollY > 20 && stripSectionRef.current) {
        pendingAnchorRef.current = {
          target: 'strip',
          top: stripSectionRef.current.getBoundingClientRect().top,
        };
      }
    }
    setSelectedId(rec.id);
    setStripLead(rec.affectedLeads[0] ?? 'II');
    if (!mobileShowDetail) {
      setMobileShowDetail(true);
      notifySubViewPushed();
    }
  };

  const handlePickRandom = () => {
    const pool = filteredRecords.length > 0 ? filteredRecords : ECG_500_CATALOG;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) {
      handleSelectRecord(picked);
    }
  };

  const filteredSequences = useMemo(() => {
    if (evoCategoryFilter === 'todas') return ECG_TEMPORAL_SEQUENCES;
    return ECG_TEMPORAL_SEQUENCES.filter((s) => s.category === evoCategoryFilter);
  }, [evoCategoryFilter]);

  const activeSequence = useMemo(
    () =>
      filteredSequences.find((s) => s.id === selectedSeqId) ??
      filteredSequences[0] ??
      ECG_TEMPORAL_SEQUENCES[0],
    [filteredSequences, selectedSeqId]
  );
  const clampedStageIdx = Math.min(stageIdx, activeSequence.stages.length - 1);
  const activeStage = activeSequence.stages[clampedStageIdx];
  const activeStageRecord = useMemo(
    () => getEcg500ById(activeStage.ecgId) ?? ECG_500_CATALOG[0],
    [activeStage.ecgId]
  );

  const evoCategoryLabelMap = useMemo(
    () => new Map(ECG_TEMPORAL_CATEGORIES.map((c) => [c.id, c.label])),
    []
  );

  const scrollToEvoTarget = (target: HTMLElement | null) => {
    if (typeof window === 'undefined' || !target) return;
    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  if (subMode === 'evolutions') {

    return (
      <div className="space-y-3 sm:space-y-4">
        <div className="border border-[#BAE6FD]/30 bg-[#131E33] px-3.5 py-2.5 text-xs text-[#CBD9EC] flex flex-wrap items-center justify-between gap-2">
          <span>
            Simulación sintética educativa parametrizada — no corresponde a registro clínico real de paciente.
          </span>
          <span className="text-[11px] font-mono-tabular text-[#BAE6FD]">
            {filteredSequences.length} de {ECG_TEMPORAL_SEQUENCES.length} secuencias evolutivas
          </span>
        </div>

        <div ref={evoSelectorRef} className="scroll-mt-14 lg:scroll-mt-4">
          <SlidingDrawerBox
            title="Evolución Temporal Electrocardiográfica · Temas"
            badge={`${activeSequence.title} · ${filteredSequences.length} de ${ECG_TEMPORAL_SEQUENCES.length} secuencias`}
            icon={<Layers className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
            open={evoTopicsOpen}
            onToggle={setEvoTopicsOpen}
            maxHeightClass="max-h-none"
          >
            <div className="p-3.5 sm:p-4 space-y-3">
              <p className="text-xs text-[#889DBB]">
                Progresiones seriadas ordenadas por patología: desplaza la caja y toca un tema para ir directo a su trazado y estadios. Puedes plegar este panel cuando compares las 12 derivaciones.
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEvoCategoryFilter('todas');
                    const first = ECG_TEMPORAL_SEQUENCES[0];
                    if (first) {
                      setSelectedSeqId(first.id);
                      setStageIdx(0);
                      const rec = getEcg500ById(first.stages[0].ecgId);
                      if (rec) setEvoLead(rec.affectedLeads[0] ?? 'II');
                    }
                  }}
                  className={`px-2.5 py-1 text-[11px] border rounded-sm text-left leading-snug max-w-full break-words transition-colors ${
                    evoCategoryFilter === 'todas'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#131E33] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  Todas ({ECG_TEMPORAL_SEQUENCES.length})
                </button>
                {ECG_TEMPORAL_CATEGORIES.map((cat) => {
                  const count = ECG_TEMPORAL_SEQUENCES.filter((s) => s.category === cat.id).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setEvoCategoryFilter(cat.id);
                        const first = ECG_TEMPORAL_SEQUENCES.find((s) => s.category === cat.id);
                        if (first) {
                          setSelectedSeqId(first.id);
                          setStageIdx(0);
                          const rec = getEcg500ById(first.stages[0].ecgId);
                          if (rec) setEvoLead(rec.affectedLeads[0] ?? 'II');
                        }
                      }}
                      className={`px-2.5 py-1 text-[11px] border rounded-sm text-left leading-snug max-w-full break-words transition-colors ${
                        evoCategoryFilter === cat.id
                          ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                          : 'bg-[#131E33] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div
                ref={evoListRef}
                role="region"
                aria-label="Lista desplazable de progresiones electrocardiográficas"
                className={`max-h-[248px] sm:max-h-[296px] overscroll-auto touch-pan-y border border-[#24344D] bg-[#080E1A]/80 p-2 rounded-sm ${
                  evoListHasOverflow ? 'overflow-y-auto' : 'overflow-visible'
                }`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {filteredSequences.map((seq) => {
                    const active = seq.id === activeSequence.id;
                    const catLabel = seq.category ? evoCategoryLabelMap.get(seq.category) : undefined;
                    return (
                      <button
                        key={seq.id}
                        type="button"
                        onClick={() => {
                          setSelectedSeqId(seq.id);
                          setStageIdx(0);
                          const rec = getEcg500ById(seq.stages[0].ecgId);
                          if (rec) setEvoLead(rec.affectedLeads[0] ?? 'II');
                          scrollToEvoTarget(evoDetailRef.current);
                        }}
                        className={`min-w-0 w-full p-3 text-left border transition-colors rounded-sm space-y-1.5 overflow-hidden ${
                          active
                            ? 'bg-[#1B2942] border-[#38BDF8] text-[#EDF4FC]'
                            : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:border-[#BAE6FD] hover:text-[#EDF4FC]'
                        }`}
                      >
                        {catLabel && evoCategoryFilter === 'todas' && (
                          <div className="text-[10px] font-mono-tabular px-1.5 py-0.5 border border-[#24344D] bg-[#131E33] text-[#889DBB] rounded-sm w-fit max-w-full leading-snug break-words">
                            {catLabel}
                          </div>
                        )}
                        <div className="text-xs font-semibold leading-snug break-words">{seq.title}</div>
                        <div className="text-[11px] font-mono-tabular text-[#BAE6FD] leading-snug break-words">
                          {seq.stages.length} estadios · {seq.pathology}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </SlidingDrawerBox>
        </div>

        <section
          ref={evoDetailRef}
          className="scroll-mt-14 lg:scroll-mt-4 border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]"
        >
          <div className="p-4 sm:p-5 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-[#BAE6FD]">
                  {activeSequence.category && evoCategoryLabelMap.get(activeSequence.category) && (
                    <span className="px-1.5 py-0.5 border border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8] rounded-sm text-[10px] max-w-full break-words">
                      {evoCategoryLabelMap.get(activeSequence.category)}
                    </span>
                  )}
                  <span className="break-words">{activeSequence.pathology}</span>
                </div>
                <h4 className="text-base sm:text-lg font-bold text-[#EDF4FC] mt-1 leading-snug break-words">
                  {activeSequence.title}
                </h4>
                <p className="text-xs text-[#889DBB] mt-1 leading-relaxed break-words">
                  {activeSequence.description}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setEvoTopicsOpen(true);
                    scrollToEvoTarget(evoSelectorRef.current);
                  }}
                  className="min-h-[38px] px-3 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-[#BAE6FD] text-xs font-medium inline-flex items-center justify-center gap-1.5 rounded-sm"
                >
                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Temas</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    loadEcgParamsInSimulator(
                      activeStageRecord.params,
                      `${activeStageRecord.id} · ${activeStageRecord.diagnosisName}`,
                      true
                    )
                  }
                  className="flex-1 sm:flex-initial min-h-[38px] px-3.5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
                >
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Abrir estadio en Simulador</span>
                </button>
              </div>
            </div>

            {/* Interactive Timeline Stepper */}
            <div className="pt-2 flex flex-wrap items-center gap-1.5">
              {activeSequence.stages.map((st, idx) => {
                const isCur = idx === clampedStageIdx;
                return (
                  <button
                    key={st.ecgId + idx}
                    type="button"
                    onClick={() => {
                      setStageIdx(idx);
                      const rec = getEcg500ById(st.ecgId);
                      if (rec) setEvoLead(rec.affectedLeads[0] ?? 'II');
                    }}
                    className={`px-3 py-2 text-left border rounded-sm max-w-full transition-colors ${
                      isCur
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    <div className="text-[10px] font-mono-tabular opacity-80">{st.timeOffsetLabel}</div>
                    <div className="text-xs font-semibold leading-snug">{st.stageLabel}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 bg-[#0B1220] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="text-xs font-mono-tabular text-[#38BDF8] font-semibold">
                  {activeStageRecord.id}
                </span>
                <span className="text-xs font-semibold text-[#EDF4FC]">
                  {activeStageRecord.diagnosisName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex items-center border border-[#24344D] bg-[#131E33] rounded-sm overflow-hidden"
                  role="group"
                  aria-label="Comparar estadios de progresión"
                >
                  <button
                    type="button"
                    disabled={clampedStageIdx === 0}
                    onClick={() => setStageIdx((i) => Math.max(0, i - 1))}
                    title="Estadio anterior"
                    aria-label="Estadio anterior"
                    className="min-h-[32px] px-2 py-1 text-[#EDF4FC] hover:bg-[#1B2942] disabled:opacity-35 disabled:pointer-events-none transition-colors inline-flex items-center justify-center border-r border-[#24344D]"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="px-2.5 py-1 text-[11px] font-mono-tabular text-[#BAE6FD] whitespace-nowrap">
                    {clampedStageIdx + 1}/{activeSequence.stages.length} · {activeStage.timeOffsetLabel}
                  </span>
                  <button
                    type="button"
                    disabled={clampedStageIdx >= activeSequence.stages.length - 1}
                    onClick={() =>
                      setStageIdx((i) => Math.min(activeSequence.stages.length - 1, i + 1))
                    }
                    title="Siguiente estadio"
                    aria-label="Siguiente estadio"
                    className="min-h-[32px] px-2 py-1 text-[#EDF4FC] hover:bg-[#1B2942] disabled:opacity-35 disabled:pointer-events-none transition-colors inline-flex items-center justify-center border-l border-[#24344D]"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="inline-flex flex-wrap max-w-full border border-[#24344D] bg-[#24344D] gap-px rounded-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setEvoLeadMode('single')}
                    className={`px-2.5 py-1.5 text-[11px] font-medium leading-tight ${
                      evoLeadMode === 'single' ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'bg-[#131E33] text-[#889DBB]'
                    }`}
                  >
                    1 Derivación
                  </button>
                  <button
                    type="button"
                    onClick={() => setEvoLeadMode('twelve')}
                    className={`px-2.5 py-1.5 text-[11px] font-medium leading-tight inline-flex items-center gap-1 ${
                      evoLeadMode === 'twelve' ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'bg-[#131E33] text-[#889DBB]'
                    }`}
                  >
                    <Layers className="w-3 h-3 shrink-0" />
                    12 Derivaciones
                  </button>
                </div>

                {evoLeadMode === 'single' && (
                  <ClinicalLeadSelector
                    label="Derivación:"
                    value={evoLead}
                    accentColor="green"
                    onChange={(lead) => {
                      if (lead) setEvoLead(lead);
                    }}
                  />
                )}
              </div>
            </div>

            {evoLeadMode === 'twelve' ? (
              <Ecg12LeadView
                params={applyNoisePreset(activeStageRecord.params, noisePreset)}
                hideSummaryCards
                onSelectLead={(l) => {
                  setEvoLead(l);
                  setEvoLeadMode('single');
                }}
                settings={{
                  speedMmPerSec: 25,
                  gainMmPerMv: 10,
                  samplingRateHz: 500,
                  activeLead: evoLead,
                  compareLead: null,
                  viewMode: 'twelve',
                  zoom: 1,
                  showGrid: true,
                  showCalibration: true,
                  caliperActive: false,
                  displayTheme,
                }}
              />
            ) : (
              <MiniEcgStrip
                params={activeStageRecord.params}
                lead={evoLead}
                animate
                height={isMobile ? 132 : 168}
                label={`${activeStageRecord.id} · ${evoLead} · ${activeStage.timeOffsetLabel}`}
              />
            )}

            {evoLeadMode === 'twelve' && (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#24344D] bg-[#131E33] px-3 py-2 rounded-sm">
                <button
                  type="button"
                  disabled={clampedStageIdx === 0}
                  onClick={() => setStageIdx((i) => Math.max(0, i - 1))}
                  className="min-h-[34px] px-2.5 py-1 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-xs font-medium text-[#EDF4FC] disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1.5 rounded-sm transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Anterior (12D)</span>
                </button>
                <div className="text-[11px] font-mono-tabular text-[#BAE6FD] text-center">
                  Estadio {clampedStageIdx + 1} de {activeSequence.stages.length} · {activeStage.stageLabel}
                </div>
                <button
                  type="button"
                  disabled={clampedStageIdx >= activeSequence.stages.length - 1}
                  onClick={() =>
                    setStageIdx((i) => Math.min(activeSequence.stages.length - 1, i + 1))
                  }
                  className="min-h-[34px] px-2.5 py-1 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#061221] text-xs font-semibold disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1.5 rounded-sm transition-colors"
                >
                  <span>Siguiente (12D)</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="border border-[#24344D] bg-[#131E33] p-3 text-xs space-y-2">
              <div className="font-semibold text-[#BAE6FD]">
                {activeStage.stageLabel} ({activeStage.timeOffsetLabel})
              </div>
              <p className="text-[#CBD9EC] leading-relaxed">{activeStage.clinicalNote}</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 font-mono-tabular text-[11px]">
                <div>
                  <span className="text-[#889DBB]">FC: </span>
                  <span className="text-[#38BDF8]">{activeStageRecord.measurements.heartRateBpm} lpm</span>
                </div>
                <div>
                  <span className="text-[#889DBB]">PR: </span>
                  <span className="text-[#EDF4FC]">{activeStageRecord.measurements.prDisplay}</span>
                </div>
                <div>
                  <span className="text-[#889DBB]">QRS: </span>
                  <span className="text-[#EDF4FC]">{activeStageRecord.measurements.qrsDurationMs} ms</span>
                </div>
                <div>
                  <span className="text-[#889DBB]">QTc: </span>
                  <span className="text-[#BAE6FD]">
                    {activeStageRecord.measurements.qtcBazettMs ?? '—'} ms
                  </span>
                </div>
                <div>
                  <span className="text-[#889DBB]">ST: </span>
                  <span className="text-[#EDF4FC]">
                    {activeStageRecord.params.stDeviationMv >= 0 ? '+' : ''}
                    {activeStageRecord.params.stDeviationMv.toFixed(2)} mV
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={clampedStageIdx === 0}
                onClick={() => setStageIdx((i) => Math.max(0, i - 1))}
                className="min-h-[38px] px-3 py-1.5 bg-[#1B2942] border border-[#24344D] text-xs font-medium text-[#EDF4FC] disabled:opacity-40 inline-flex items-center gap-1.5 rounded-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Estadio anterior</span>
              </button>
              <button
                type="button"
                disabled={clampedStageIdx >= activeSequence.stages.length - 1}
                onClick={() =>
                  setStageIdx((i) => Math.min(activeSequence.stages.length - 1, i + 1))
                }
                className="min-h-[38px] px-3 py-1.5 bg-[#BAE6FD] text-[#061221] text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5 rounded-sm"
              >
                <span>Siguiente estadio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const displayedList = filteredRecords.slice(0, visibleLimit);

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="border border-[#BAE6FD]/30 bg-[#131E33] px-3.5 py-2.5 text-xs text-[#CBD9EC] flex flex-wrap items-center justify-between gap-2">
        <span>
          Simulación sintética educativa parametrizada — no corresponde a registro clínico real de paciente.
        </span>
        <span className="text-[11px] font-mono-tabular text-[#38BDF8]">
          {ECG_500_CATALOG.length} trazados · 8 categorías clínicas
        </span>
      </div>

      {/* Header, Search, Level & 8 Categories */}
      <section
        className={`border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D] ${
          mobileShowDetail ? 'hidden lg:block' : 'block'
        }`}
      >
        <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#EDF4FC]">
              Archivo Maestro de {ECG_500_CATALOG.length} Electrocardiogramas (ECG-001 a ECG-{String(ECG_500_CATALOG.length).padStart(3, '0')})
            </h2>
            <p className="text-xs text-[#889DBB]">
              Biblioteca progresiva de nivel básico a experto con síntesis fisiológica en 12 derivaciones, mediciones completas y bibliografía clínica.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
            <div className="relative w-full sm:w-80">
              <Search
                className="w-4 h-4 text-[#889DBB] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={`Buscar en los ${ECG_500_CATALOG.length} ECG`}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleLimit(60);
                }}
                placeholder="Buscar ID, diagnóstico, Wellens, Brugada, QT..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-[#0B1220] border border-[#24344D] text-xs text-[#EDF4FC] focus:outline-none focus:border-[#BAE6FD] rounded-sm"
              />
            </div>
            <button
              type="button"
              onClick={handlePickRandom}
              className="min-h-[40px] px-3 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-xs font-medium text-[#BAE6FD] inline-flex items-center justify-center gap-1.5 rounded-sm shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Aleatorio</span>
            </button>
          </div>
        </div>

        {/* Collapsible Difficulty Levels, Sort Order & 8 Clinical Categories */}
        <SlidingDrawerBox
          title="Filtros por nivel, orden y 8 categorías"
          badge={`${levelFilter === 'todos' ? 'Todos los niveles' : levelFilter} · ${
            categoryFilter === 'todas'
              ? 'Todas las categorías'
              : ECG_500_CATEGORIES.find((c) => c.id === categoryFilter)?.shortTitle ?? categoryFilter
          } · ${filteredRecords.length} resultados`}
          compact
          defaultOpen={false}
          maxHeightClass="max-h-96"
        >
          <div className="divide-y divide-[#24344D]">
            <div className="px-3 sm:px-4 py-2 bg-[#080E1A] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
                <span className="text-[10px] font-mono-tabular text-[#889DBB] shrink-0 mr-1">NIVEL:</span>
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={`px-2.5 py-1 text-[11px] border rounded-sm leading-tight max-w-full transition-colors ${
                      levelFilter === lvl
                        ? 'bg-[#BAE6FD]/15 border-[#BAE6FD] text-[#BAE6FD]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    {lvl === 'todos' ? 'Todos los niveles' : lvl}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center border border-[#24344D] bg-[#24344D] gap-px rounded-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSortBy('clinical')}
                    className={`px-2 py-1 text-[11px] leading-tight transition-colors ${
                      sortBy === 'clinical'
                        ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-medium'
                        : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    Orden clínico
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('id')}
                    className={`px-2 py-1 text-[11px] leading-tight transition-colors ${
                      sortBy === 'id'
                        ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-medium'
                        : 'bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    Por ID
                  </button>
                </div>
                <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                  {filteredRecords.length} resultados
                </span>
              </div>
            </div>

            <div className="px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-1.5 bg-[#0F172A]">
              <button
                type="button"
                onClick={() => setCategoryFilter('todas')}
                className={`min-h-[34px] px-2.5 py-1 border text-xs font-medium transition-colors text-left leading-snug max-w-full rounded-sm ${
                  categoryFilter === 'todas'
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                Todas ({ECG_500_CATALOG.length})
              </button>
              {ECG_500_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`min-h-[34px] px-2.5 py-1 border text-xs font-medium transition-colors text-left leading-snug max-w-full rounded-sm ${
                    categoryFilter === cat.id
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  {cat.code}. {cat.shortTitle} ({cat.targetCount})
                </button>
              ))}
            </div>
          </div>
        </SlidingDrawerBox>
      </section>

      {/* Master-Detail Workstation */}
      <div className="border border-[#24344D] bg-[#131E33] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#24344D] items-stretch">
        {/* Directory List */}
        <div
          ref={listRef}
          className={`lg:col-span-5 divide-y divide-[#24344D] lg:max-h-[960px] lg:overflow-y-auto overscroll-auto touch-pan-y bg-[#0F172A] ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          {displayedList.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#889DBB]">
              No se encontraron trazados ECG con los filtros seleccionados.
            </div>
          ) : (
            <>
              {displayedList.map((rec) => {
                const isSelected = selectedRecord.id === rec.id;
                return (
                  <button
                    key={rec.id}
                    ref={isSelected ? selectedItemBtnRef : undefined}
                    type="button"
                    onClick={() => handleSelectRecord(rec)}
                    className={`w-full min-h-[60px] text-left px-3.5 sm:px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#1B2942] border-l-2 border-l-[#38BDF8]'
                        : 'hover:bg-[#131E33]'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono-tabular text-[#BAE6FD] shrink-0">
                          {rec.id}
                        </span>
                        <span
                          className={`text-sm font-semibold leading-snug break-words ${
                            isSelected ? 'text-[#38BDF8]' : 'text-[#EDF4FC]'
                          }`}
                        >
                          {rec.diagnosisName}
                        </span>
                        {isSelected && (
                          <span className="lg:hidden px-1.5 py-0.5 text-[10px] font-mono-tabular border border-[#38BDF8]/45 bg-[#38BDF8]/12 text-[#38BDF8] rounded-sm shrink-0">
                            Actual
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#889DBB] leading-snug break-words">
                        {rec.subcategory} · {rec.level} · {rec.measurements.heartRateBpm} lpm · QRS{' '}
                        {rec.measurements.qrsDurationMs} ms
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#889DBB] lg:hidden shrink-0" />
                  </button>
                );
              })}

              {filteredRecords.length > visibleLimit && (
                <div className="p-3 bg-[#0B1220] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                    Mostrando {displayedList.length} de {filteredRecords.length}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((v) => v + 80)}
                      className="px-2.5 py-1.5 bg-[#1B2942] border border-[#24344D] hover:border-[#BAE6FD] text-xs text-[#BAE6FD] rounded-sm"
                    >
                      Cargar +80
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(filteredRecords.length)}
                      className="px-2.5 py-1.5 bg-[#1B2942] border border-[#24344D] hover:border-[#38BDF8] text-xs text-[#38BDF8] rounded-sm"
                    >
                      Ver todos
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Full 22-Field Clinical Dossier */}
        <section
          ref={detailRef}
          className={`lg:col-span-7 divide-y divide-[#24344D] [overflow-anchor:none] ${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Sticky Mobile Back & Stepper Bar */}
          <div className="lg:hidden sticky top-12 z-20 px-3 py-2 bg-[#0F172A]/95 backdrop-blur border-b border-[#24344D] flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="min-h-[36px] px-2.5 py-1 bg-[#1B2942] hover:bg-[#233452] border border-[#38BDF8]/45 text-xs font-semibold text-[#EDF4FC] inline-flex items-center gap-1.5 rounded-sm min-w-0 max-w-full text-left leading-tight"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span>Volver a la lista ({filteredRecords.length})</span>
            </button>
            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              <span className="text-[11px] font-mono-tabular text-[#BAE6FD]">
                {selectedRecord.id}
              </span>
              <div className="flex items-center rounded-sm border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] overflow-hidden">
                <button
                  type="button"
                  disabled={!prevFilteredRecord}
                  onClick={() => prevFilteredRecord && handleSelectRecord(prevFilteredRecord, 'strip')}
                  aria-label="ECG anterior en la lista"
                  title="ECG anterior"
                  className="w-8 h-8 inline-flex items-center justify-center text-[#EDF4FC] disabled:opacity-35 hover:bg-[#1B2942]"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={!nextFilteredRecord}
                  onClick={() => nextFilteredRecord && handleSelectRecord(nextFilteredRecord, 'strip')}
                  aria-label="Siguiente ECG en la lista"
                  title="Siguiente ECG"
                  className="w-8 h-8 inline-flex items-center justify-center text-[#EDF4FC] disabled:opacity-35 hover:bg-[#1B2942]"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Header & Actions */}
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                  <span className="text-[#38BDF8] font-bold">{selectedRecord.id}</span>
                  <span className="text-[#BAE6FD] break-words">{selectedRecord.categoryLabel}</span>
                  <span className="text-[#889DBB]">· Nivel {selectedRecord.level}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#EDF4FC] leading-snug break-words">
                  {selectedRecord.diagnosisName}
                </h3>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span
                    className={`px-2 py-0.5 text-[11px] border rounded-sm ${
                      URGENCY_BADGE[selectedRecord.clinicalRelevance.urgency]
                    }`}
                  >
                    {selectedRecord.clinicalRelevance.urgency}
                  </span>
                  {typeof selectedRecord.shockable === 'boolean' && (
                    <span
                      className={`px-2 py-0.5 text-[11px] border rounded-sm inline-flex items-center gap-1 ${
                        selectedRecord.shockable
                          ? 'border-[#E34F55]/50 bg-[#E34F55]/15 text-[#E34F55]'
                          : 'border-[#E5B85C]/40 bg-[#E5B85C]/10 text-[#E5B85C]'
                      }`}
                    >
                      <ShieldAlert className="w-3 h-3" />
                      {selectedRecord.shockable ? 'Ritmo Desfibrilable (ACLS)' : 'Ritmo No Desfibrilable'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() =>
                    loadEcgParamsInSimulator(
                      selectedRecord.params,
                      `${selectedRecord.id} · ${selectedRecord.diagnosisName}`,
                      true
                    )
                  }
                  className="min-h-[40px] px-3.5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm whitespace-nowrap"
                >
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Abrir en Simulador</span>
                </button>
              </div>
            </div>
          </div>

          {/* Signal Preview (1-Lead / 12-Lead) */}
          <div ref={stripSectionRef} className="p-3 sm:p-4 bg-[#0B1220] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                  DERIVACIONES AFECTADAS:
                </span>
                {selectedRecord.affectedLeads.map((lead) => (
                  <button
                    key={lead}
                    type="button"
                    onClick={() => setStripLead(lead)}
                    className={`px-2 py-0.5 text-[11px] font-mono-tabular border rounded-sm ${
                      stripLead === lead
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#131E33] border-[#24344D] text-[#BAE6FD] hover:border-[#BAE6FD]'
                    }`}
                  >
                    {lead}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap max-w-full border border-[#24344D] bg-[#24344D] gap-px rounded-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setLeadMode('single')}
                    className={`px-2.5 py-1.5 text-[11px] font-medium leading-tight ${
                      leadMode === 'single' ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'bg-[#131E33] text-[#889DBB]'
                    }`}
                  >
                    1 Derivación
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeadMode('twelve')}
                    className={`px-2.5 py-1.5 text-[11px] font-medium leading-tight inline-flex items-center gap-1 ${
                      leadMode === 'twelve' ? 'bg-[#38BDF8]/15 text-[#38BDF8]' : 'bg-[#131E33] text-[#889DBB]'
                    }`}
                  >
                    <Layers className="w-3 h-3 shrink-0" />
                    12 Derivaciones
                  </button>
                </div>

                {leadMode === 'single' && (
                  <ClinicalLeadSelector
                    label="Derivación:"
                    value={stripLead}
                    accentColor="green"
                    onChange={(lead) => {
                      if (lead) setStripLead(lead);
                    }}
                  />
                )}
              </div>
            </div>

            {leadMode === 'twelve' ? (
              <Ecg12LeadView
                params={applyNoisePreset(selectedRecord.params, noisePreset)}
                hideSummaryCards
                onSelectLead={(l) => {
                  setStripLead(l);
                  setLeadMode('single');
                }}
                settings={{
                  speedMmPerSec: 25,
                  gainMmPerMv: 10,
                  samplingRateHz: 500,
                  activeLead: stripLead,
                  compareLead: null,
                  viewMode: 'twelve',
                  zoom: 1,
                  showGrid: true,
                  showCalibration: true,
                  caliperActive: false,
                  displayTheme,
                }}
              />
            ) : (
              <MiniEcgStrip
                params={selectedRecord.params}
                lead={stripLead}
                animate
                height={isMobile ? 128 : 156}
                label={`${selectedRecord.id} · DERIVACIÓN ${stripLead} · 25 mm/s · 10 mm/mV`}
              />
            )}
          </div>

          {/* Clinical Vignette & Summary */}
          <div className="p-4 sm:p-5 space-y-3 text-xs leading-relaxed">
            <div className="border border-[#BAE6FD]/30 bg-[#0F172A] p-3 rounded-sm">
              <div className="font-semibold text-[#BAE6FD] mb-1">Presentación / Viñeta clínica</div>
              <p className="text-[#EDF4FC]">{selectedRecord.clinicalRelevance.clinicalVignette}</p>
            </div>
            <div>
              <h4 className="font-semibold text-[#EDF4FC] mb-1">Significado clínico</h4>
              <p className="text-[#CBD9EC]">{selectedRecord.clinicalRelevance.clinicalSummary}</p>
            </div>
          </div>

          {/* Structured Measurements Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#24344D] text-xs">
            <div className="divide-y divide-[#24344D]">
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#889DBB]">FRECUENCIA CARDÍACA</div>
                <div className="text-[#38BDF8] font-medium mt-0.5">
                  {selectedRecord.measurements.rateDisplay}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#889DBB]">ONDAS P Y RELACIÓN P:QRS</div>
                <div className="text-[#EDF4FC] font-medium mt-0.5">
                  {selectedRecord.measurements.pWaveStatus} · Relación{' '}
                  {selectedRecord.measurements.pToQrsRatio}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#889DBB]">COMPLEJO QRS</div>
                <div className="text-[#EDF4FC] font-medium mt-0.5">
                  {selectedRecord.measurements.qrsDisplay}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#889DBB]">SEGMENTO ST</div>
                <div className="text-[#EDF4FC] font-medium mt-0.5">{selectedRecord.stSegment}</div>
              </div>
            </div>

            <div className="divide-y divide-[#24344D]">
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#889DBB]">REGULARIDAD</div>
                <div className="text-[#EDF4FC] font-medium mt-0.5">
                  {selectedRecord.measurements.regularity}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#889DBB]">INTERVALO PR</div>
                <div className="text-[#EDF4FC] font-medium mt-0.5">
                  {selectedRecord.measurements.prDisplay}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#889DBB]">INTERVALO QT / QTc</div>
                <div className="text-[#BAE6FD] font-medium mt-0.5">
                  {selectedRecord.measurements.qtDisplay}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#889DBB]">EJE ELÉCTRICO FRONTAL</div>
                <div className="text-[#EDF4FC] font-medium mt-0.5">
                  {selectedRecord.measurements.axisDegrees > 0
                    ? `+${selectedRecord.measurements.axisDegrees}`
                    : selectedRecord.measurements.axisDegrees}
                  ° ({selectedRecord.measurements.axisQuadrant})
                </div>
              </div>
            </div>
          </div>

          {/* Morphology, Interpretation, Findings, Differentials, Pitfalls & Bibliography in Sliding Drawers */}
          <div className="p-3.5 sm:p-4 space-y-2.5 bg-[#0F172A] text-xs leading-relaxed">
            <SlidingDrawerBox
              title="Morfología detallada de ondas e interpretación paso a paso"
              badge="Onda P · Complejo QRS · Onda T · Lectura sistemática"
              icon={<Activity className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
              defaultOpen
              maxHeightClass="max-h-96"
            >
              <div className="p-3.5 sm:p-4 space-y-3">
                <div className="space-y-1.5 border border-[#24344D] bg-[#131E33] p-3">
                  <p className="text-[#CBD9EC]">
                    <strong className="text-[#BAE6FD]">Onda P:</strong> {selectedRecord.morphology.pWave}
                  </p>
                  <p className="text-[#CBD9EC]">
                    <strong className="text-[#BAE6FD]">Complejo QRS:</strong>{' '}
                    {selectedRecord.morphology.qrsComplex}
                  </p>
                  <p className="text-[#CBD9EC]">
                    <strong className="text-[#BAE6FD]">Onda T:</strong> {selectedRecord.morphology.tWave}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-[#38BDF8] mb-1">
                    Interpretación sistemática paso a paso
                  </h4>
                  <p className="text-[#CBD9EC]">{selectedRecord.interpretationExplanation}</p>
                </div>
              </div>
            </SlidingDrawerBox>

            <SlidingDrawerBox
              title="Hallazgos clave, diferenciales y errores frecuentes"
              badge={`${selectedRecord.characteristicFindings.length} hallazgos · ${selectedRecord.differentialDiagnoses.length} diferenciales · ${selectedRecord.clinicalRelevance.commonPitfalls.length} alertas`}
              icon={<AlertTriangle className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />}
              defaultOpen={false}
              maxHeightClass="max-h-96"
            >
              <div className="p-3.5 sm:p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-[#38BDF8] mb-1">Hallazgos característicos</h4>
                    <ul className="list-disc pl-4 space-y-1 text-[#CBD9EC]">
                      {selectedRecord.characteristicFindings.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#EDF4FC] mb-1">Diagnósticos diferenciales</h4>
                    <ul className="list-disc pl-4 space-y-1 text-[#889DBB]">
                      {selectedRecord.differentialDiagnoses.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="border border-[#E5B85C]/30 bg-[#E5B85C]/8 p-3 space-y-1">
                  <h4 className="font-semibold text-[#E5B85C] inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Errores frecuentes de interpretación</span>
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-[#CBD9EC]">
                    {selectedRecord.clinicalRelevance.commonPitfalls.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </SlidingDrawerBox>

            <SlidingDrawerBox
              title="Referencias bibliográficas vinculadas"
              badge={`${selectedRecord.bibliography.length} fuentes`}
              icon={<BookMarked className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />}
              defaultOpen={false}
              maxHeightClass="max-h-72"
              headerRightExtra={
                <button
                  type="button"
                  onClick={() => setActiveModule('bibliografia')}
                  className="text-[11px] text-[#38BDF8] hover:underline whitespace-nowrap"
                >
                  Abrir Bibliografía
                </button>
              }
            >
              <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedRecord.bibliography.map((cite, idx) => {
                  const src = getBibliographySourceById(cite.sourceId);
                  if (!src) return null;
                  return (
                    <div
                      key={`${cite.sourceId}_${idx}`}
                      className="border border-[#24344D] bg-[#131E33] p-2.5 space-y-0.5 text-[11px]"
                    >
                      <div className="font-semibold text-[#EDF4FC]">{src.title}</div>
                      <div className="text-[#889DBB]">
                        {src.author} · {src.edition}
                      </div>
                      <div className="text-[#BAE6FD]">Sección: {cite.citation}</div>
                    </div>
                  );
                })}
              </div>
            </SlidingDrawerBox>
          </div>

          {/* Mobile Bottom Back-to-List Bar */}
          <div
            ref={bottomStepperRef}
            className="lg:hidden p-3.5 bg-[#0F172A] flex flex-wrap items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="min-h-[38px] px-3 py-1.5 bg-[#1B2942] hover:bg-[#233452] border border-[#38BDF8]/45 text-xs font-semibold text-[#EDF4FC] inline-flex items-center gap-1.5 rounded-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>Volver a la lista ({filteredRecords.length})</span>
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevFilteredRecord}
                onClick={() => prevFilteredRecord && handleSelectRecord(prevFilteredRecord, 'bottom')}
                className="min-h-[38px] px-2.5 py-1.5 border border-[#24344D] bg-[#0B1220] text-xs text-[#EDF4FC] disabled:opacity-35 inline-flex items-center gap-1 rounded-sm"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Anterior</span>
              </button>
              <button
                type="button"
                disabled={!nextFilteredRecord}
                onClick={() => nextFilteredRecord && handleSelectRecord(nextFilteredRecord, 'bottom')}
                className="min-h-[38px] px-2.5 py-1.5 border border-[#24344D] bg-[#0B1220] text-xs text-[#EDF4FC] disabled:opacity-35 inline-flex items-center gap-1 rounded-sm"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
