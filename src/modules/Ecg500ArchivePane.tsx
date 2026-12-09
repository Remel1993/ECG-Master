import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  ChevronRight,
  GitCompare,
  Layers,
  Search,
  Shuffle,
  ShieldAlert,
} from 'lucide-react';
import { Ecg12LeadView } from '../components/canvas/Ecg12LeadView';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ClinicalLeadSelector } from '../components/ui/ClinicalLeadSelector';
import { getBibliographySourceById } from '../data/bibliography';
import {
  ECG_500_CATALOG,
  ECG_500_CATEGORIES,
  ECG_TEMPORAL_SEQUENCES,
  filterEcg500Catalog,
  getEcg500ById,
} from '../data/ecg500';
import { applyNoisePreset } from '../engine/ecgMath';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { DifficultyLevel, Ecg500CategoryId, Ecg500Record, LeadName } from '../types/ecg';
import { resetScrollToTop } from '../utils/scrollUtils';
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
  'Rutina / Benigno': 'border-[#20D69A]/40 bg-[#20D69A]/10 text-[#20D69A]',
  'Moderada / Seguimiento': 'border-[#B8F3D9]/40 bg-[#B8F3D9]/10 text-[#B8F3D9]',
  'Alta / Urgencia': 'border-[#E5B85C]/40 bg-[#E5B85C]/10 text-[#E5B85C]',
  'Crítica / Emergencia Vital': 'border-[#E34F55]/50 bg-[#E34F55]/15 text-[#E34F55]',
};

export const Ecg500ArchivePane: React.FC<Ecg500ArchivePaneProps> = ({ subMode }) => {
  const isMobile = useIsMobile(768);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const loadEcgParamsInSimulator = useAppStore((s) => s.loadEcgParamsInSimulator);
  const loadEcgPairInLab = useAppStore((s) => s.loadEcgPairInLab);
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);

  const [categoryFilter, setCategoryFilter] = useState<Ecg500CategoryId | 'todas'>('todas');
  const [levelFilter, setLevelFilter] = useState<DifficultyLevel | 'todos'>('todos');
  const [query, setQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [selectedId, setSelectedId] = useState<string>(() => viewMemory.ecg500SelectedId ?? 'ECG-001');
  const [stripLead, setStripLead] = useState<LeadName>('II');
  const [leadMode, setLeadMode] = useState<'single' | 'twelve'>('single');
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(() =>
    Boolean(viewMemory.ecg500MobileDetail)
  );

  useEffect(() => {
    updateViewMemory({ ecg500SelectedId: selectedId, ecg500MobileDetail: mobileShowDetail });
  }, [selectedId, mobileShowDetail, updateViewMemory]);

  useBackInterceptor(() => {
    if (subMode === 'archive' && mobileShowDetail) {
      setMobileShowDetail(false);
      return true;
    }
    return false;
  });

  // Temporal evolution state
  const [selectedSeqId, setSelectedSeqId] = useState<string>(ECG_TEMPORAL_SEQUENCES[0].id);
  const [stageIdx, setStageIdx] = useState<number>(0);
  const [evoLeadMode, setEvoLeadMode] = useState<'single' | 'twelve'>('single');
  const [evoLead, setEvoLead] = useState<LeadName>('V2');

  const listRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLElement>(null);

  const filteredRecords = useMemo(
    () =>
      filterEcg500Catalog({
        categoryId: categoryFilter,
        level: levelFilter,
        query,
      }),
    [categoryFilter, levelFilter, query]
  );

  const selectedRecord = useMemo(
    () => getEcg500ById(selectedId) ?? filteredRecords[0] ?? ECG_500_CATALOG[0],
    [selectedId, filteredRecords]
  );

  useLayoutEffect(() => {
    resetScrollToTop([detailRef.current]);
  }, [selectedId, mobileShowDetail, subMode]);

  useLayoutEffect(() => {
    resetScrollToTop([listRef.current, detailRef.current]);
    setVisibleLimit(60);
  }, [categoryFilter, levelFilter]);

  const handleSelectRecord = (rec: Ecg500Record) => {
    setSelectedId(rec.id);
    setStripLead(rec.affectedLeads[0] ?? 'II');
    setMobileShowDetail(true);
    notifySubViewPushed();
  };

  const handlePickRandom = () => {
    const pool = filteredRecords.length > 0 ? filteredRecords : ECG_500_CATALOG;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) {
      handleSelectRecord(picked);
    }
  };

  const handleCompareInLab = (rec: Ecg500Record) => {
    // Pick contrasting partner: either another record in same category with different base rhythm, or basal NSR (ECG-001)
    const partner =
      ECG_500_CATALOG.find(
        (r) =>
          r.id !== rec.id &&
          r.categoryId === rec.categoryId &&
          r.params.rhythmId !== rec.params.rhythmId
      ) ?? ECG_500_CATALOG[0];
    loadEcgPairInLab(rec.params, partner.params, rec.affectedLeads[0] ?? 'II');
  };

  const activeSequence = useMemo(
    () => ECG_TEMPORAL_SEQUENCES.find((s) => s.id === selectedSeqId) ?? ECG_TEMPORAL_SEQUENCES[0],
    [selectedSeqId]
  );
  const clampedStageIdx = Math.min(stageIdx, activeSequence.stages.length - 1);
  const activeStage = activeSequence.stages[clampedStageIdx];
  const activeStageRecord = useMemo(
    () => getEcg500ById(activeStage.ecgId) ?? ECG_500_CATALOG[0],
    [activeStage.ecgId]
  );

  if (subMode === 'evolutions') {
    const firstStageRecord = getEcg500ById(activeSequence.stages[0].ecgId) ?? ECG_500_CATALOG[0];

    return (
      <div className="space-y-3 sm:space-y-4">
        <div className="border border-[#B8F3D9]/30 bg-[#192824] px-3.5 py-2.5 text-xs text-[#CFE0D9] flex flex-wrap items-center justify-between gap-2">
          <span>
            Simulación sintética educativa parametrizada — no corresponde a registro clínico real de paciente.
          </span>
          <span className="text-[11px] font-mono-tabular text-[#B8F3D9]">
            {ECG_TEMPORAL_SEQUENCES.length} secuencias evolutivas
          </span>
        </div>

        <section className="border border-[#263B35] bg-[#192824] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">
                Evolución Temporal Electrocardiográfica
              </h3>
              <p className="text-xs text-[#8FA89F]">
                Explora cómo cambia un mismo proceso patológico minuto a minuto u hora a hora en las derivaciones afectadas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ECG_TEMPORAL_SEQUENCES.map((seq) => {
              const active = seq.id === activeSequence.id;
              return (
                <button
                  key={seq.id}
                  type="button"
                  onClick={() => {
                    setSelectedSeqId(seq.id);
                    setStageIdx(0);
                    const rec = getEcg500ById(seq.stages[0].ecgId);
                    if (rec) setEvoLead(rec.affectedLeads[0] ?? 'II');
                    resetScrollToTop();
                  }}
                  className={`p-3 text-left border transition-colors rounded-sm space-y-1 ${
                    active
                      ? 'bg-[#1F322D] border-[#20D69A] text-[#EAF3EF]'
                      : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:border-[#B8F3D9] hover:text-[#EAF3EF]'
                  }`}
                >
                  <div className="text-xs font-semibold leading-snug">{seq.title}</div>
                  <div className="text-[11px] font-mono-tabular text-[#B8F3D9]">
                    {seq.stages.length} estadios · {seq.pathology}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
          <div className="p-4 sm:p-5 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono-tabular text-[#B8F3D9]">{activeSequence.pathology}</div>
                <h4 className="text-base sm:text-lg font-bold text-[#EAF3EF]">{activeSequence.title}</h4>
                <p className="text-xs text-[#8FA89F] mt-1">{activeSequence.description}</p>
              </div>
              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() =>
                    loadEcgParamsInSimulator(
                      activeStageRecord.params,
                      `${activeStageRecord.id} · ${activeStageRecord.diagnosisName}`,
                      true
                    )
                  }
                  className="flex-1 sm:flex-initial min-h-[38px] px-3.5 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm"
                >
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Abrir estadio en Simulador</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    loadEcgPairInLab(
                      firstStageRecord.params,
                      activeStageRecord.params,
                      activeStageRecord.affectedLeads[0] ?? 'II'
                    )
                  }
                  className="flex-1 sm:flex-initial min-h-[38px] px-3.5 py-2 bg-[#1F322D] border border-[#263B35] hover:border-[#B8F3D9] text-xs font-medium text-[#B8F3D9] inline-flex items-center justify-center gap-1.5 rounded-sm"
                >
                  <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Comparar Basal vs Estadio en Lab</span>
                </button>
              </div>
            </div>

            {/* Interactive Timeline Stepper */}
            <div className="pt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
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
                    className={`px-3 py-2 text-left border rounded-sm shrink-0 transition-colors ${
                      isCur
                        ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                        : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
                    }`}
                  >
                    <div className="text-[10px] font-mono-tabular opacity-80">{st.timeOffsetLabel}</div>
                    <div className="text-xs font-semibold">{st.stageLabel}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 bg-[#101A18] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono-tabular text-[#20D69A] font-semibold">
                  {activeStageRecord.id}
                </span>
                <span className="text-xs font-semibold text-[#EAF3EF]">
                  {activeStageRecord.diagnosisName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex border border-[#263B35] bg-[#192824] rounded-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setEvoLeadMode('single')}
                    className={`px-2.5 py-1 text-[11px] font-medium ${
                      evoLeadMode === 'single' ? 'bg-[#20D69A]/15 text-[#20D69A]' : 'text-[#8FA89F]'
                    }`}
                  >
                    1 Derivación
                  </button>
                  <button
                    type="button"
                    onClick={() => setEvoLeadMode('twelve')}
                    className={`px-2.5 py-1 text-[11px] font-medium ${
                      evoLeadMode === 'twelve' ? 'bg-[#20D69A]/15 text-[#20D69A]' : 'text-[#8FA89F]'
                    }`}
                  >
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

            <div className="border border-[#263B35] bg-[#192824] p-3 text-xs space-y-2">
              <div className="font-semibold text-[#B8F3D9]">
                {activeStage.stageLabel} ({activeStage.timeOffsetLabel})
              </div>
              <p className="text-[#CFE0D9] leading-relaxed">{activeStage.clinicalNote}</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 font-mono-tabular text-[11px]">
                <div>
                  <span className="text-[#8FA89F]">FC: </span>
                  <span className="text-[#20D69A]">{activeStageRecord.measurements.heartRateBpm} lpm</span>
                </div>
                <div>
                  <span className="text-[#8FA89F]">PR: </span>
                  <span className="text-[#EAF3EF]">{activeStageRecord.measurements.prDisplay}</span>
                </div>
                <div>
                  <span className="text-[#8FA89F]">QRS: </span>
                  <span className="text-[#EAF3EF]">{activeStageRecord.measurements.qrsDurationMs} ms</span>
                </div>
                <div>
                  <span className="text-[#8FA89F]">QTc: </span>
                  <span className="text-[#B8F3D9]">
                    {activeStageRecord.measurements.qtcBazettMs ?? '—'} ms
                  </span>
                </div>
                <div>
                  <span className="text-[#8FA89F]">ST: </span>
                  <span className="text-[#EAF3EF]">
                    {activeStageRecord.params.stDeviationMv >= 0 ? '+' : ''}
                    {activeStageRecord.params.stDeviationMv.toFixed(2)} mV
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={clampedStageIdx === 0}
                onClick={() => setStageIdx((i) => Math.max(0, i - 1))}
                className="min-h-[38px] px-3 py-1.5 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] disabled:opacity-40 inline-flex items-center gap-1.5 rounded-sm"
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
                className="min-h-[38px] px-3 py-1.5 bg-[#B8F3D9] text-[#071611] text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5 rounded-sm"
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
      <div className="border border-[#B8F3D9]/30 bg-[#192824] px-3.5 py-2.5 text-xs text-[#CFE0D9] flex flex-wrap items-center justify-between gap-2">
        <span>
          Simulación sintética educativa parametrizada — no corresponde a registro clínico real de paciente.
        </span>
        <span className="text-[11px] font-mono-tabular text-[#20D69A]">
          {ECG_500_CATALOG.length} trazados · 8 categorías clínicas
        </span>
      </div>

      {/* Header, Search, Level & 8 Categories */}
      <section
        className={`border border-[#263B35] bg-[#192824] divide-y divide-[#263B35] ${
          mobileShowDetail ? 'hidden lg:block' : 'block'
        }`}
      >
        <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">
              Archivo Maestro de {ECG_500_CATALOG.length} Electrocardiogramas (ECG-001 a ECG-{String(ECG_500_CATALOG.length).padStart(3, '0')})
            </h2>
            <p className="text-xs text-[#8FA89F]">
              Biblioteca progresiva de nivel básico a experto con síntesis fisiológica en 12 derivaciones, mediciones completas y bibliografía clínica.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
            <div className="relative w-full sm:w-80">
              <Search
                className="w-4 h-4 text-[#8FA89F] absolute left-3 top-1/2 -translate-y-1/2"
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
                className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-[#101A18] border border-[#263B35] text-xs text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
              />
            </div>
            <button
              type="button"
              onClick={handlePickRandom}
              className="min-h-[40px] px-3 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-medium text-[#B8F3D9] inline-flex items-center justify-center gap-1.5 rounded-sm shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Aleatorio</span>
            </button>
          </div>
        </div>

        {/* Difficulty Levels */}
        <div className="px-3 sm:px-4 py-2 bg-[#0D1614] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-mono-tabular text-[#8FA89F] shrink-0 mr-1">NIVEL:</span>
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 text-[11px] border rounded-sm whitespace-nowrap shrink-0 transition-colors ${
                  levelFilter === lvl
                    ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                    : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
                }`}
              >
                {lvl === 'todos' ? 'Todos los niveles' : lvl}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-mono-tabular text-[#8FA89F]">
            {filteredRecords.length} resultados
          </span>
        </div>

        {/* 8 Mandatory Categories */}
        <div className="px-3 sm:px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap bg-[#13201D]">
          <button
            type="button"
            onClick={() => setCategoryFilter('todas')}
            className={`min-h-[34px] px-2.5 py-1 border text-xs font-medium transition-colors whitespace-nowrap shrink-0 rounded-sm ${
              categoryFilter === 'todas'
                ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
            }`}
          >
            Todas ({ECG_500_CATALOG.length})
          </button>
          {ECG_500_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`min-h-[34px] px-2.5 py-1 border text-xs font-medium transition-colors whitespace-nowrap shrink-0 rounded-sm ${
                categoryFilter === cat.id
                  ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                  : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              {cat.code}. {cat.shortTitle} ({cat.targetCount})
            </button>
          ))}
        </div>
      </section>

      {/* Master-Detail Workstation */}
      <div className="border border-[#263B35] bg-[#192824] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#263B35] items-stretch">
        {/* Directory List */}
        <div
          ref={listRef}
          className={`lg:col-span-5 divide-y divide-[#263B35] lg:max-h-[960px] lg:overflow-y-auto bg-[#13201D] ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          {displayedList.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#8FA89F]">
              No se encontraron trazados ECG con los filtros seleccionados.
            </div>
          ) : (
            <>
              {displayedList.map((rec) => {
                const isSelected = selectedRecord.id === rec.id;
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => handleSelectRecord(rec)}
                    className={`w-full min-h-[60px] text-left px-3.5 sm:px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#1F322D] lg:border-l-2 lg:border-l-[#20D69A]'
                        : 'hover:bg-[#192824]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono-tabular text-[#B8F3D9] shrink-0">
                          {rec.id}
                        </span>
                        <span
                          className={`text-sm font-semibold leading-snug break-words ${
                            isSelected ? 'text-[#20D69A]' : 'text-[#EAF3EF]'
                          }`}
                        >
                          {rec.diagnosisName}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#8FA89F] leading-snug">
                        {rec.subcategory} · {rec.level} · {rec.measurements.heartRateBpm} lpm · QRS{' '}
                        {rec.measurements.qrsDurationMs} ms
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8FA89F] lg:hidden shrink-0" />
                  </button>
                );
              })}

              {filteredRecords.length > visibleLimit && (
                <div className="p-3 bg-[#101A18] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono-tabular text-[#8FA89F]">
                    Mostrando {displayedList.length} de {filteredRecords.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((v) => v + 80)}
                      className="px-2.5 py-1.5 bg-[#1F322D] border border-[#263B35] hover:border-[#B8F3D9] text-xs text-[#B8F3D9] rounded-sm"
                    >
                      Cargar +80
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(filteredRecords.length)}
                      className="px-2.5 py-1.5 bg-[#1F322D] border border-[#263B35] hover:border-[#20D69A] text-xs text-[#20D69A] rounded-sm"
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
          className={`lg:col-span-7 divide-y divide-[#263B35] ${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Mobile Back Bar */}
          <div className="lg:hidden px-3 py-2.5 bg-[#13201D] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="min-h-[36px] px-2.5 py-1 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 rounded-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#B8F3D9]" />
              <span>Listado ({filteredRecords.length})</span>
            </button>
            <span className="text-[11px] font-mono-tabular text-[#B8F3D9]">{selectedRecord.id}</span>
          </div>

          {/* Header & Actions */}
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular">
                  <span className="text-[#20D69A] font-bold">{selectedRecord.id}</span>
                  <span className="text-[#B8F3D9]">{selectedRecord.categoryLabel}</span>
                  <span className="text-[#8FA89F]">· Nivel {selectedRecord.level}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[#EAF3EF] leading-snug">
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
                  className="min-h-[40px] px-3.5 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 rounded-sm whitespace-nowrap"
                >
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Abrir en Simulador</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCompareInLab(selectedRecord)}
                  className="min-h-[40px] px-3.5 py-2 bg-[#1F322D] border border-[#263B35] hover:border-[#B8F3D9] text-xs font-medium text-[#B8F3D9] inline-flex items-center justify-center gap-1.5 rounded-sm whitespace-nowrap"
                >
                  <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Comparar en Lab A/B</span>
                </button>
              </div>
            </div>
          </div>

          {/* Signal Preview (1-Lead / 12-Lead) */}
          <div className="p-3 sm:p-4 bg-[#101A18] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono-tabular text-[#8FA89F]">
                  DERIVACIONES AFECTADAS:
                </span>
                {selectedRecord.affectedLeads.map((lead) => (
                  <button
                    key={lead}
                    type="button"
                    onClick={() => setStripLead(lead)}
                    className={`px-2 py-0.5 text-[11px] font-mono-tabular border rounded-sm ${
                      stripLead === lead
                        ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                        : 'bg-[#192824] border-[#263B35] text-[#B8F3D9] hover:border-[#B8F3D9]'
                    }`}
                  >
                    {lead}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex border border-[#263B35] bg-[#192824] rounded-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setLeadMode('single')}
                    className={`px-2.5 py-1 text-[11px] font-medium ${
                      leadMode === 'single' ? 'bg-[#20D69A]/15 text-[#20D69A]' : 'text-[#8FA89F]'
                    }`}
                  >
                    1 Derivación
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeadMode('twelve')}
                    className={`px-2.5 py-1 text-[11px] font-medium inline-flex items-center gap-1 ${
                      leadMode === 'twelve' ? 'bg-[#20D69A]/15 text-[#20D69A]' : 'text-[#8FA89F]'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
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
            <div className="border border-[#B8F3D9]/30 bg-[#13201D] p-3 rounded-sm">
              <div className="font-semibold text-[#B8F3D9] mb-1">Presentación / Viñeta clínica</div>
              <p className="text-[#EAF3EF]">{selectedRecord.clinicalRelevance.clinicalVignette}</p>
            </div>
            <div>
              <h4 className="font-semibold text-[#EAF3EF] mb-1">Significado clínico</h4>
              <p className="text-[#CFE0D9]">{selectedRecord.clinicalRelevance.clinicalSummary}</p>
            </div>
          </div>

          {/* Structured Measurements Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#263B35] text-xs">
            <div className="divide-y divide-[#263B35]">
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">FRECUENCIA CARDÍACA</div>
                <div className="text-[#20D69A] font-medium mt-0.5">
                  {selectedRecord.measurements.rateDisplay}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">ONDAS P Y RELACIÓN P:QRS</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">
                  {selectedRecord.measurements.pWaveStatus} · Relación{' '}
                  {selectedRecord.measurements.pToQrsRatio}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">COMPLEJO QRS</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">
                  {selectedRecord.measurements.qrsDisplay}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">SEGMENTO ST</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">{selectedRecord.stSegment}</div>
              </div>
            </div>

            <div className="divide-y divide-[#263B35]">
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">REGULARIDAD</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">
                  {selectedRecord.measurements.regularity}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">INTERVALO PR</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">
                  {selectedRecord.measurements.prDisplay}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">INTERVALO QT / QTc</div>
                <div className="text-[#B8F3D9] font-medium mt-0.5">
                  {selectedRecord.measurements.qtDisplay}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">EJE ELÉCTRICO FRONTAL</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">
                  {selectedRecord.measurements.axisDegrees > 0
                    ? `+${selectedRecord.measurements.axisDegrees}`
                    : selectedRecord.measurements.axisDegrees}
                  ° ({selectedRecord.measurements.axisQuadrant})
                </div>
              </div>
            </div>
          </div>

          {/* Morphology, Interpretation, Findings, Differentials, Pitfalls & Bibliography */}
          <div className="p-4 sm:p-5 space-y-4 text-xs leading-relaxed">
            <div className="space-y-2 border border-[#263B35] bg-[#13201D] p-3.5">
              <h4 className="font-semibold text-[#EAF3EF]">Morfología detallada de ondas</h4>
              <p className="text-[#CFE0D9]">
                <strong className="text-[#B8F3D9]">Onda P:</strong> {selectedRecord.morphology.pWave}
              </p>
              <p className="text-[#CFE0D9]">
                <strong className="text-[#B8F3D9]">Complejo QRS:</strong>{' '}
                {selectedRecord.morphology.qrsComplex}
              </p>
              <p className="text-[#CFE0D9]">
                <strong className="text-[#B8F3D9]">Onda T:</strong> {selectedRecord.morphology.tWave}
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-[#20D69A] mb-1">
                Interpretación sistemática paso a paso
              </h4>
              <p className="text-[#CFE0D9]">{selectedRecord.interpretationExplanation}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-[#20D69A] mb-1">Hallazgos característicos</h4>
                <ul className="list-disc pl-4 space-y-1 text-[#CFE0D9]">
                  {selectedRecord.characteristicFindings.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-[#EAF3EF] mb-1">Diagnósticos diferenciales</h4>
                <ul className="list-disc pl-4 space-y-1 text-[#8FA89F]">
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
              <ul className="list-disc pl-4 space-y-1 text-[#CFE0D9]">
                {selectedRecord.clinicalRelevance.commonPitfalls.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[#263B35] pt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-semibold text-[#B8F3D9] inline-flex items-center gap-1.5">
                  <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Referencias bibliográficas</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveModule('bibliografia')}
                  className="text-[11px] text-[#20D69A] hover:underline"
                >
                  Abrir Bibliografía
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedRecord.bibliography.map((cite, idx) => {
                  const src = getBibliographySourceById(cite.sourceId);
                  if (!src) return null;
                  return (
                    <div
                      key={`${cite.sourceId}_${idx}`}
                      className="border border-[#263B35] bg-[#101A18] p-2.5 space-y-0.5 text-[11px]"
                    >
                      <div className="font-semibold text-[#EAF3EF]">{src.title}</div>
                      <div className="text-[#8FA89F]">
                        {src.author} · {src.edition}
                      </div>
                      <div className="text-[#B8F3D9]">Sección: {cite.citation}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
