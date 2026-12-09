import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Search,
  Sparkles,
} from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ClinicalAnatomyAtlas } from '../components/ui/ClinicalAnatomyAtlas';
import { ClinicalLeadSelector } from '../components/ui/ClinicalLeadSelector';
import { MEGA_CATEGORY_META, getBibliographySourceById } from '../data/bibliography';
import { RHYTHM_CATALOG, getRhythmById } from '../data/rhythms';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { LeadName, MegaCategoryId, RhythmId } from '../types/ecg';
import { searchRhythmsSmart } from '../utils/rhythmSearch';
import { resetScrollToTop } from '../utils/scrollUtils';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';

import { Ecg500ArchivePane } from './Ecg500ArchivePane';
import { ECG_500_CATALOG } from '../data/ecg500';

const QUICK_CLINICAL_QUERIES = [
  'QRS ancho y ritmo irregular',
  'PR corto onda delta',
  'elevación ST',
  'onda U hipopotasemia',
  'espículas marcapasos',
  'artefacto o inversión electrodos',
];

type LibraryWorkspaceTab = 'archivo500' | 'evoluciones' | 'base124' | 'atlas';

export const LibraryView: React.FC = () => {
  const isMobile = useIsMobile(768);
  const storeSelectedId = useAppStore((s) => s.librarySelectedRhythmId);
  const storeMegaCategory = useAppStore((s) => s.librarySelectedMegaCategory);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const openBibliographySource = useAppStore((s) => s.openBibliographySource);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const recordRhythmPractice = useAppStore((s) => s.recordRhythmPractice);
  const rhythmPractice = useAppStore((s) => s.persisted.rhythmPractice);
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);

  const [workspaceTab, setWorkspaceTab] = useState<LibraryWorkspaceTab>(() => {
    if (viewMemory.libraryTab) return viewMemory.libraryTab;
    return storeMegaCategory !== 'all' || storeSelectedId !== 'nsr' ? 'base124' : 'archivo500';
  });
  const [tabHistory, setTabHistory] = useState<LibraryWorkspaceTab[]>([]);
  const [selectedMegaCategory, setSelectedMegaCategory] = useState<'all' | MegaCategoryId>(storeMegaCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRhythmId, setSelectedRhythmId] = useState<RhythmId>(storeSelectedId);
  const [stripLead, setStripLead] = useState<LeadName>('II');
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(() =>
    Boolean(viewMemory.libraryBase124Detail)
  );
  const [exerciseChoice, setExerciseChoice] = useState<number | null>(null);
  const [exerciseStartTime, setExerciseStartTime] = useState<number>(() => Date.now());
  const listContainerRef = useRef<HTMLDivElement>(null);
  const detailContainerRef = useRef<HTMLElement>(null);
  const prevTabRef = useRef<LibraryWorkspaceTab>(workspaceTab);
  const isPoppingTabRef = useRef(false);

  useEffect(() => {
    updateViewMemory({ libraryTab: workspaceTab, libraryBase124Detail: mobileShowDetail });
  }, [workspaceTab, mobileShowDetail, updateViewMemory]);

  useEffect(() => {
    if (prevTabRef.current !== workspaceTab) {
      if (!isPoppingTabRef.current) {
        setTabHistory((h) => [...h.slice(-19), prevTabRef.current]);
        notifySubViewPushed();
      }
      isPoppingTabRef.current = false;
      prevTabRef.current = workspaceTab;
    }
  }, [workspaceTab]);

  useBackInterceptor(() => {
    if (workspaceTab === 'base124' && mobileShowDetail) {
      setMobileShowDetail(false);
      return true;
    }
    if (tabHistory.length > 0) {
      const prevTab = tabHistory[tabHistory.length - 1];
      setTabHistory((h) => h.slice(0, -1));
      isPoppingTabRef.current = true;
      setWorkspaceTab(prevTab);
      return true;
    }
    return false;
  });

  const prevStoreMegaRef = useRef(storeMegaCategory);
  const prevStoreSelectedRef = useRef(storeSelectedId);

  useEffect(() => {
    if (prevStoreMegaRef.current === storeMegaCategory) return;
    prevStoreMegaRef.current = storeMegaCategory;
    setSelectedMegaCategory(storeMegaCategory);
    if (storeMegaCategory !== 'all') {
      setWorkspaceTab('base124');
      const firstInCat = RHYTHM_CATALOG.find((r) => r.megaCategory === storeMegaCategory);
      if (firstInCat) {
        setSelectedRhythmId(firstInCat.id);
        setStripLead(firstInCat.clinicalSheet?.bestLeads[0] ?? 'II');
      }
      setSearchQuery('');
      setMobileShowDetail(false);
    }
  }, [storeMegaCategory]);

  useEffect(() => {
    if (prevStoreSelectedRef.current === storeSelectedId) return;
    prevStoreSelectedRef.current = storeSelectedId;
    const target = getRhythmById(storeSelectedId);
    setSelectedRhythmId(target.id);
    setStripLead(target.clinicalSheet?.bestLeads[0] ?? 'II');
    setExerciseChoice(null);
    setExerciseStartTime(Date.now());
    if (viewMemory.libraryTab === 'base124') {
      setWorkspaceTab('base124');
    }
  }, [storeSelectedId, viewMemory.libraryTab]);

  useLayoutEffect(() => {
    resetScrollToTop([detailContainerRef.current]);
  }, [selectedRhythmId, mobileShowDetail, workspaceTab]);

  useLayoutEffect(() => {
    resetScrollToTop([listContainerRef.current, detailContainerRef.current]);
  }, [selectedMegaCategory]);

  const selectedRhythm = useMemo(() => getRhythmById(selectedRhythmId), [selectedRhythmId]);

  const searchHits = useMemo(() => {
    const base =
      selectedMegaCategory === 'all'
        ? RHYTHM_CATALOG
        : RHYTHM_CATALOG.filter((r) => r.megaCategory === selectedMegaCategory);
    return searchRhythmsSmart(searchQuery, base);
  }, [selectedMegaCategory, searchQuery]);

  const handleSelectRhythm = (id: RhythmId) => {
    const target = getRhythmById(id);
    setSelectedRhythmId(target.id);
    setStripLead(target.clinicalSheet?.bestLeads[0] ?? 'II');
    setExerciseChoice(null);
    setExerciseStartTime(Date.now());
    setMobileShowDetail(true);
    notifySubViewPushed();
  };

  const handleAnswerExercise = async (idx: number) => {
    if (exerciseChoice !== null) return;
    setExerciseChoice(idx);
    const elapsedSec = Math.max(1, Math.round((Date.now() - exerciseStartTime) / 1000));
    const isCorrect = idx === selectedRhythm.exercise.correctIndex;
    await recordRhythmPractice(selectedRhythm.id, isCorrect, elapsedSec);
  };

  const practiceStats = rhythmPractice[selectedRhythm.id];
  const sheet = selectedRhythm.clinicalSheet;
  const activeMegaMeta = MEGA_CATEGORY_META.find((m) => m.id === selectedRhythm.megaCategory);
  const activeHit = searchHits.find((h) => h.rhythm.id === selectedRhythm.id);

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Top Library Workspace Tabs */}
      <nav
        aria-label="Vistas de Biblioteca ECG"
        className="border border-[#263B35] bg-[#13201D] p-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap"
      >
        <button
          type="button"
          onClick={() => setWorkspaceTab('archivo500')}
          className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 ${
            workspaceTab === 'archivo500'
              ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
              : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
          }`}
        >
          Archivo {ECG_500_CATALOG.length} ECG (8 Categorías)
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab('evoluciones')}
          className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 ${
            workspaceTab === 'evoluciones'
              ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
              : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
          }`}
        >
          Evolución Temporal ECG
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab('base124')}
          className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 ${
            workspaceTab === 'base124'
              ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
              : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
          }`}
        >
          Modelos Base A–J ({RHYTHM_CATALOG.length})
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab('atlas')}
          className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-sm border transition-colors whitespace-nowrap shrink-0 ${
            workspaceTab === 'atlas'
              ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
              : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
          }`}
        >
          Atlas Anatómico
        </button>
      </nav>

      {workspaceTab === 'archivo500' && <Ecg500ArchivePane subMode="archive" />}
      {workspaceTab === 'evoluciones' && <Ecg500ArchivePane subMode="evolutions" />}
      {workspaceTab === 'atlas' && <ClinicalAnatomyAtlas />}

      {workspaceTab === 'base124' && (
        <>
          {/* Header, Smart Clinical Search & Mega-Categories A-J */}
          <section
            className={`border border-[#263B35] bg-[#192824] divide-y divide-[#263B35] ${
              mobileShowDetail ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">
              Megabiblioteca Científica ECG ({RHYTHM_CATALOG.length} Patrones)
            </h2>
            <p className="text-xs text-[#8FA89F]">
              Búsqueda clínica inteligente por morfología, intervalos o patología con trazado sintético educativo en 12 derivaciones y fuentes trazables.
            </p>
          </div>
          <div className="relative w-full lg:w-96">
            <Search
              className="w-4 h-4 text-[#8FA89F] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Búsqueda clínica inteligente de ritmos"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Ej: "QRS ancho y ritmo irregular", "Wellens", "Onda U"...'
              className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-[#101A18] border border-[#263B35] text-xs text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
            />
          </div>
        </div>

        {/* Quick Clinical Criteria Chips */}
        <div className="px-3 sm:px-4 py-2 bg-[#0D1614] flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap">
          <span className="text-[10px] font-mono-tabular text-[#B8F3D9] inline-flex items-center gap-1 shrink-0 mr-1">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            CRITERIOS:
          </span>
          {QUICK_CLINICAL_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setSearchQuery(q)}
              className={`px-2 py-1 text-[11px] border whitespace-nowrap shrink-0 rounded-sm transition-colors ${
                searchQuery.toLowerCase() === q.toLowerCase()
                  ? 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]'
                  : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              {q}
            </button>
          ))}
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-2 py-1 text-[11px] border border-[#263B35] text-[#E5B85C] hover:border-[#E5B85C] whitespace-nowrap shrink-0 rounded-sm"
            >
              Limpiar filtro
            </button>
          )}
        </div>

        {/* Mega-Categories A-J */}
        <div className="px-3 sm:px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap bg-[#13201D]">
          <button
            type="button"
            onClick={() => setSelectedMegaCategory('all')}
            className={`min-h-[34px] px-2.5 py-1 border text-xs font-medium transition-colors whitespace-nowrap shrink-0 rounded-sm ${
              selectedMegaCategory === 'all'
                ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
            }`}
          >
            Todas ({RHYTHM_CATALOG.length})
          </button>
          {MEGA_CATEGORY_META.map((cat) => {
            const count = RHYTHM_CATALOG.filter((r) => r.megaCategory === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedMegaCategory(cat.id)}
                className={`min-h-[34px] px-2.5 py-1 border text-xs font-medium transition-colors whitespace-nowrap shrink-0 rounded-sm ${
                  selectedMegaCategory === cat.id
                    ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                    : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
                }`}
              >
                {cat.code}. {cat.shortLabel} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Master-Detail Workstation */}
      <div className="border border-[#263B35] bg-[#192824] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#263B35] items-stretch">
        {/* Directory List */}
        <div
          ref={listContainerRef}
          className={`lg:col-span-5 divide-y divide-[#263B35] lg:max-h-[920px] lg:overflow-y-auto bg-[#13201D] ${
            mobileShowDetail ? 'hidden lg:block' : 'block'
          }`}
        >
          {searchHits.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#8FA89F]">
              No se encontraron ritmos que coincidan con tu búsqueda clínica.
            </div>
          ) : (
            searchHits.map((hit) => {
              const r = hit.rhythm;
              const isSelected = selectedRhythm.id === r.id;
              const rec = rhythmPractice[r.id];
              const mastered = rec && rec.attempts > 0 && rec.correct / rec.attempts >= 0.75;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRhythm(r.id)}
                  className={`w-full min-h-[58px] text-left px-3.5 sm:px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#1F322D] lg:border-l-2 lg:border-l-[#20D69A]'
                      : 'hover:bg-[#192824]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div
                      className={`text-sm font-semibold leading-snug break-words ${
                        isSelected ? 'text-[#20D69A]' : 'text-[#EAF3EF]'
                      }`}
                    >
                      {r.name}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#8FA89F] leading-snug">
                      {r.subcategory ?? r.category} · {r.level} · {r.rateRange}
                    </div>
                    {hit.matchedReasons.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {hit.matchedReasons.slice(0, 3).map((reason) => (
                          <span
                            key={reason}
                            className="px-1.5 py-0.5 bg-[#B8F3D9]/10 border border-[#B8F3D9]/30 text-[10px] text-[#B8F3D9]"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {mastered && (
                      <CheckCircle2 className="w-4 h-4 text-[#20D69A]" aria-label="Dominado" />
                    )}
                    <ChevronRight className="w-4 h-4 text-[#8FA89F] lg:hidden" aria-hidden="true" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Full 22-Field Educational Dossier */}
        <section
          ref={detailContainerRef}
          className={`lg:col-span-7 divide-y divide-[#263B35] ${
            mobileShowDetail ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Mobile Back Header */}
          <div className="lg:hidden px-3 py-2.5 bg-[#13201D] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="min-h-[36px] px-2.5 py-1 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 rounded-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#B8F3D9]" />
              <span>Catálogo ({searchHits.length})</span>
            </button>
            <span className="text-[11px] font-mono-tabular text-[#8FA89F]">
              {activeMegaMeta ? `${activeMegaMeta.code}. ${activeMegaMeta.shortLabel}` : selectedRhythm.category}
            </span>
          </div>

          {/* Header */}
          <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-mono-tabular text-[#B8F3D9]">
                {activeMegaMeta ? `Sección ${activeMegaMeta.code} · ${activeMegaMeta.shortLabel}` : selectedRhythm.category}{' '}
                · {selectedRhythm.subcategory ?? selectedRhythm.category} · Nivel {selectedRhythm.level}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#EAF3EF]">{selectedRhythm.name}</h3>
              {sheet && (
                <div className="text-xs text-[#8FA89F]">{sheet.classification}</div>
              )}
              {practiceStats && (
                <div className="text-[11px] font-mono-tabular text-[#20D69A]">
                  Práctica registrada: {practiceStats.correct}/{practiceStats.attempts} aciertos
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => loadRhythmInSimulator(selectedRhythm.id, true)}
              className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap rounded-sm"
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Abrir en Simulador</span>
            </button>
          </div>

          {/* Synthetic ECG Preview + Best Leads */}
          <div className="p-3 sm:p-4 bg-[#101A18] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono-tabular text-[#8FA89F]">
                  DERIVACIONES ÓPTIMAS:
                </span>
                {(sheet?.bestLeads ?? ['II']).map((lead) => (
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
                <ClinicalLeadSelector
                  label="Derivación:"
                  value={stripLead}
                  accentColor="green"
                  onChange={(lead) => {
                    if (lead) setStripLead(lead);
                  }}
                />
              </div>
            </div>

            <MiniEcgStrip
              params={selectedRhythm.defaultParams}
              lead={stripLead}
              animate
              height={isMobile ? 125 : 150}
              durationSec={4.2}
              label={`DERIVACIÓN ${stripLead} · 25 mm/s · 10 mm/mV`}
            />

            {activeHit && searchQuery.trim() && (
              <div className="border border-[#B8F3D9]/30 bg-[#192824] px-3 py-2 text-xs text-[#CFE0D9]">
                <strong className="text-[#B8F3D9]">Nota comparativa:</strong> {activeHit.clinicalComparisonNote}
              </div>
            )}
          </div>

          {/* Definition & Mechanism */}
          {sheet && (
            <div className="p-4 sm:p-5 space-y-3 text-xs leading-relaxed">
              <div>
                <h4 className="font-semibold text-[#EAF3EF] mb-1">Definición clínica</h4>
                <p className="text-[#CFE0D9]">{sheet.definition}</p>
              </div>
              <div>
                <h4 className="font-semibold text-[#EAF3EF] mb-1">Mecanismo electrofisiológico</h4>
                <p className="text-[#8FA89F]">{sheet.electrophysiologicalMechanism}</p>
              </div>
            </div>
          )}

          {/* Waveform & Interval Parameters Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#263B35] text-xs">
            <div className="divide-y divide-[#263B35]">
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">FRECUENCIA</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">{selectedRhythm.rateRange}</div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">ONDAS P</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">{selectedRhythm.pWaves}</div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">COMPLEJO QRS</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">{selectedRhythm.qrsComplex}</div>
              </div>
              {sheet && (
                <div className="p-3.5">
                  <div className="text-[11px] font-mono-tabular text-[#8FA89F]">SEGMENTO ST</div>
                  <div className="text-[#EAF3EF] font-medium mt-0.5">{sheet.stSegment}</div>
                </div>
              )}
            </div>

            <div className="divide-y divide-[#263B35]">
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">REGULARIDAD</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">{selectedRhythm.regularity}</div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] font-mono-tabular text-[#8FA89F]">INTERVALO PR</div>
                <div className="text-[#EAF3EF] font-medium mt-0.5">{selectedRhythm.prInterval}</div>
              </div>
              {sheet && (
                <>
                  <div className="p-3.5">
                    <div className="text-[11px] font-mono-tabular text-[#8FA89F]">ONDA T</div>
                    <div className="text-[#EAF3EF] font-medium mt-0.5">{sheet.tWave}</div>
                  </div>
                  <div className="p-3.5">
                    <div className="text-[11px] font-mono-tabular text-[#8FA89F]">INTERVALO QT / QTc</div>
                    <div className="text-[#EAF3EF] font-medium mt-0.5">{sheet.qtInterval}</div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Diagnostic Criteria, Morphology, Causes, Manifestations & Severity */}
          <div className="p-4 sm:p-5 space-y-4 text-xs leading-relaxed">
            {sheet && (
              <div>
                <h4 className="font-semibold text-[#EAF3EF] mb-1">Morfología característica</h4>
                <p className="text-[#CFE0D9]">{sheet.characteristicMorphology}</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-[#20D69A] mb-1">Criterios diagnósticos clave</h4>
                <ul className="list-disc pl-4 space-y-1 text-[#CFE0D9]">
                  {(sheet?.diagnosticCriteria ?? selectedRhythm.characteristics).map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-[#EAF3EF] mb-1">Diagnóstico diferencial</h4>
                <ul className="list-disc pl-4 space-y-1 text-[#8FA89F]">
                  {selectedRhythm.differentialDiagnosis.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            </div>

            {sheet && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-[#EAF3EF] mb-1">Causas frecuentes</h4>
                    <ul className="list-disc pl-4 space-y-1 text-[#8FA89F]">
                      {sheet.commonCauses.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#EAF3EF] mb-1">Manifestaciones clínicas</h4>
                    <ul className="list-disc pl-4 space-y-1 text-[#8FA89F]">
                      {sheet.clinicalManifestations.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="border border-[#E34F55]/30 bg-[#E34F55]/8 p-3 space-y-1">
                    <h4 className="font-semibold text-[#E34F55] inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Signos de gravedad / alarma</span>
                    </h4>
                    <ul className="list-disc pl-4 space-y-1 text-[#CFE0D9]">
                      {sheet.severitySigns.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="border border-[#E5B85C]/30 bg-[#E5B85C]/8 p-3 space-y-1">
                    <h4 className="font-semibold text-[#E5B85C]">Errores frecuentes de lectura</h4>
                    <ul className="list-disc pl-4 space-y-1 text-[#CFE0D9]">
                      {sheet.commonPitfalls.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-[#B8F3D9] mb-1">Enfoque educativo y conducta clínica</h4>
                  <p className="text-[#CFE0D9]">{sheet.educationalManagement}</p>
                </div>

                {sheet.subtypes && sheet.subtypes.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-[#EAF3EF] mb-1">Subtipos o variantes relacionadas</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {sheet.subtypes.map((sub) => (
                        <span
                          key={sub}
                          className="px-2 py-1 bg-[#101A18] border border-[#263B35] text-[11px] text-[#CFE0D9]"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {sheet.relatedRhythmIds && sheet.relatedRhythmIds.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-[#EAF3EF] mb-1.5">
                      Comparar directamente en Biblioteca
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {sheet.relatedRhythmIds.map((relId) => {
                        const rel = getRhythmById(relId);
                        return (
                          <button
                            key={relId}
                            type="button"
                            onClick={() => handleSelectRhythm(relId)}
                            className="px-2.5 py-1 bg-[#101A18] border border-[#263B35] hover:border-[#B8F3D9] text-[11px] text-[#B8F3D9] rounded-sm"
                          >
                            {rel.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Verifiable Citations */}
            <div className="border-t border-[#263B35] pt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-semibold text-[#B8F3D9] inline-flex items-center gap-1.5">
                  <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Bibliografía vinculada</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveModule('bibliografia')}
                  className="text-[11px] text-[#20D69A] hover:underline"
                >
                  Abrir módulo Bibliografía
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(selectedRhythm.citations ?? []).map((cite, idx) => {
                  const src = getBibliographySourceById(cite.sourceId);
                  if (!src) return null;
                  return (
                    <button
                      key={`${cite.sourceId}_${idx}`}
                      type="button"
                      onClick={() => openBibliographySource(cite.sourceId)}
                      className="text-left border border-[#263B35] hover:border-[#20D69A] bg-[#101A18] hover:bg-[#192824] p-2.5 space-y-0.5 text-[11px] transition-colors group cursor-pointer rounded-sm"
                    >
                      <div className="font-semibold text-[#EAF3EF] group-hover:text-[#20D69A] transition-colors flex items-center justify-between gap-2">
                        <span className="truncate">{src.title}</span>
                        <span className="text-[10px] font-mono-tabular text-[#20D69A] shrink-0">Abrir →</span>
                      </div>
                      <div className="text-[#8FA89F]">
                        {src.author} · {src.edition}
                      </div>
                      <div className="text-[#B8F3D9]">Sección: {cite.chapter}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recognition Mini-Quiz */}
          <div className="p-4 sm:p-5 bg-[#13201D] space-y-3">
            <div className="text-xs font-semibold text-[#EAF3EF]">
              Ejercicio de reconocimiento: {selectedRhythm.exercise.question}
            </div>
            <div className="border border-[#263B35] divide-y divide-[#263B35]">
              {selectedRhythm.exercise.options.map((opt, idx) => {
                const isSelected = exerciseChoice === idx;
                const isCorrect = idx === selectedRhythm.exercise.correctIndex;
                let style = 'bg-[#101A18] text-[#EAF3EF] hover:bg-[#1F322D]';
                if (exerciseChoice !== null) {
                  if (isCorrect) style = 'bg-[#20D69A]/12 text-[#20D69A]';
                  else if (isSelected) style = 'bg-[#E34F55]/12 text-[#E34F55]';
                  else style = 'bg-[#101A18] text-[#8FA89F]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={exerciseChoice !== null}
                    onClick={() => handleAnswerExercise(idx)}
                    className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs transition-colors ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {exerciseChoice !== null && (
              <p className="text-xs text-[#8FA89F] pt-1">
                {selectedRhythm.exercise.explanation}
              </p>
            )}
          </div>
        </section>
      </div>
        </>
      )}
    </div>
  );
};
