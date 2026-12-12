import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ListChecks,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { ClinicalAnatomyAtlas } from '../components/ui/ClinicalAnatomyAtlas';
import {
  CRITERIA_LIBRARY,
  ClinicalCriteriaLibraryView,
} from '../components/ui/ClinicalCriteriaCatalog';
import { ClinicalLeadSelector } from '../components/ui/ClinicalLeadSelector';
import { SlidingDrawerBox } from '../components/ui/SlidingDrawerBox';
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

type LibraryWorkspaceTab = 'archivo500' | 'evoluciones' | 'base124' | 'atlas' | 'criterios';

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
  const [showCriteriaBar, setShowCriteriaBar] = useState(false);
  const [selectedRhythmId, setSelectedRhythmId] = useState<RhythmId>(storeSelectedId);
  const [stripLead, setStripLead] = useState<LeadName>('II');
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(() =>
    Boolean(viewMemory.libraryBase124Detail)
  );
  const [exerciseChoice, setExerciseChoice] = useState<number | null>(null);
  const [exerciseStartTime, setExerciseStartTime] = useState<number>(() => Date.now());
  const listContainerRef = useRef<HTMLDivElement>(null);
  const detailContainerRef = useRef<HTMLElement>(null);
  const stripSectionRef = useRef<HTMLDivElement>(null);
  const bottomStepperRef = useRef<HTMLDivElement>(null);
  const pendingAnchorRef = useRef<{ target: 'strip' | 'bottom'; top: number } | null>(null);
  const selectedItemBtnRef = useRef<HTMLButtonElement | null>(null);
  const savedListScrollYRef = useRef<number>(0);
  const prevMobileDetailRef = useRef<boolean>(mobileShowDetail);
  const prevWorkspaceTabRef = useRef<LibraryWorkspaceTab>(workspaceTab);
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
  const navTransitionToken = useAppStore((s) => s.navTransitionToken);
  const prevNavTokenRef = useRef(navTransitionToken);

  useEffect(() => {
    if (prevNavTokenRef.current === navTransitionToken) return;
    prevNavTokenRef.current = navTransitionToken;
    if (viewMemory.libraryTab && viewMemory.libraryTab !== workspaceTab) {
      setWorkspaceTab(viewMemory.libraryTab);
    }
    if (viewMemory.libraryTab === 'base124' && viewMemory.libraryBase124Detail) {
      setMobileShowDetail(true);
    }
  }, [navTransitionToken, viewMemory.libraryTab, viewMemory.libraryBase124Detail, workspaceTab]);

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
    const tabChanged = prevWorkspaceTabRef.current !== workspaceTab;
    const prevDetail = prevMobileDetailRef.current;
    prevWorkspaceTabRef.current = workspaceTab;
    prevMobileDetailRef.current = mobileShowDetail;

    if (tabChanged) {
      resetScrollToTop([detailContainerRef.current]);
      return;
    }

    if (workspaceTab !== 'base124') return;

    if (!prevDetail && mobileShowDetail) {
      // Entering a rhythm on mobile: start at top of its sheet
      resetScrollToTop([detailContainerRef.current]);
      return;
    }

    if (prevDetail && !mobileShowDetail) {
      // Returning to the rhythm list on mobile: restore scroll spot & keep active rhythm visible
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

    if (!mobileShowDetail && detailContainerRef.current) {
      // Desktop side-by-side: preserve page scroll while keeping internal detail scroll intact
      detailContainerRef.current.scrollTop = 0;
    }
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

  const activeHitIndex = useMemo(
    () => searchHits.findIndex((h) => h.rhythm.id === selectedRhythm.id),
    [searchHits, selectedRhythm.id]
  );
  const prevHitRhythm = activeHitIndex > 0 ? searchHits[activeHitIndex - 1]?.rhythm ?? null : null;
  const nextHitRhythm =
    activeHitIndex >= 0 && activeHitIndex < searchHits.length - 1
      ? searchHits[activeHitIndex + 1]?.rhythm ?? null
      : null;

  const handleSelectRhythm = (id: RhythmId, anchorSource?: 'strip' | 'bottom') => {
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
    const target = getRhythmById(id);
    setSelectedRhythmId(target.id);
    setStripLead(target.clinicalSheet?.bestLeads[0] ?? 'II');
    setExerciseChoice(null);
    setExerciseStartTime(Date.now());
    if (!mobileShowDetail) {
      setMobileShowDetail(true);
      notifySubViewPushed();
    }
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
    <div className="space-y-3.5 sm:space-y-4">
      {/* Top Library Workspace Tabs */}
      <nav
        aria-label="Vistas de Biblioteca ECG"
        className="rounded-xl clinical-card border border-[#24344D] bg-[#0F172A] p-1.5 grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => setWorkspaceTab('archivo500')}
          className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors text-center leading-tight max-w-full ${
            workspaceTab === 'archivo500'
              ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#38BDF8]'
              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
          }`}
        >
          Archivo {ECG_500_CATALOG.length} ECG
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab('evoluciones')}
          className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors text-center leading-tight max-w-full ${
            workspaceTab === 'evoluciones'
              ? 'bg-[#818CF8]/15 border-[#818CF8]/60 text-[#818CF8]'
              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
          }`}
        >
          Evolución Temporal
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab('base124')}
          className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors text-center leading-tight max-w-full ${
            workspaceTab === 'base124'
              ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#38BDF8]'
              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
          }`}
        >
          Modelos Base A–J ({RHYTHM_CATALOG.length})
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab('atlas')}
          className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors text-center leading-tight max-w-full ${
            workspaceTab === 'atlas'
              ? 'bg-[#2DD4BF]/15 border-[#2DD4BF]/60 text-[#2DD4BF]'
              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
          }`}
        >
          Atlas Anatómico
        </button>
        <button
          type="button"
          onClick={() => setWorkspaceTab('criterios')}
          className={`col-span-2 sm:col-span-1 min-h-[38px] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors inline-flex items-center justify-center gap-1.5 text-center leading-tight max-w-full ${
            workspaceTab === 'criterios'
              ? 'bg-[#E5B85C]/15 border-[#E5B85C]/60 text-[#E5B85C]'
              : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Criterios Importantes ({CRITERIA_LIBRARY.length})</span>
        </button>
      </nav>

      {workspaceTab === 'archivo500' && <Ecg500ArchivePane subMode="archive" />}
      {workspaceTab === 'evoluciones' && <Ecg500ArchivePane subMode="evolutions" />}
      {workspaceTab === 'atlas' && <ClinicalAnatomyAtlas />}
      {workspaceTab === 'criterios' && <ClinicalCriteriaLibraryView />}

      {workspaceTab === 'base124' && (
        <>
          {/* Compact Streamlined Search & Mega-Category Header */}
          <section
            className={`rounded-xl clinical-card border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D] overflow-hidden ${
              mobileShowDetail ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-[#EDF4FC]">
                  Modelos Base ECG ({RHYTHM_CATALOG.length} Patrones)
                </h2>
                <p className="text-xs text-[#889DBB]">
                  Búsqueda clínica por morfología, intervalos o diagnóstico con trazado sintético y bibliografía.
                </p>
              </div>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto">
                <div className="relative flex-1 lg:w-80">
                  <Search
                    className="w-4 h-4 text-[#889DBB] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Búsqueda clínica inteligente de ritmos"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder='Ej: "QRS ancho", "Wellens", "Onda U"...'
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 bg-[#0B1220] border border-[#24344D] text-xs text-[#EDF4FC] focus:outline-none focus:border-[#BAE6FD] rounded-md"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowCriteriaBar((v) => !v)}
                  aria-expanded={showCriteriaBar}
                  className={`min-h-[38px] px-2.5 py-1.5 border text-xs font-medium inline-flex items-center gap-1.5 rounded-md transition-colors shrink-0 ${
                    showCriteriaBar || searchQuery
                      ? 'bg-[#BAE6FD]/12 border-[#BAE6FD]/50 text-[#BAE6FD]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Criterios</span>
                  {showCriteriaBar ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {(showCriteriaBar || searchQuery) && (
              <div className="px-3 sm:px-4 py-2 bg-[#080E1A] flex flex-wrap items-center gap-1.5">
                {QUICK_CLINICAL_QUERIES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSearchQuery(q)}
                    className={`px-2 py-1 text-[11px] border max-w-full rounded-md transition-colors ${
                      searchQuery.toLowerCase() === q.toLowerCase()
                        ? 'bg-[#BAE6FD]/15 border-[#BAE6FD] text-[#BAE6FD]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-2 py-1 text-[11px] border border-[#24344D] text-[#E5B85C] hover:border-[#E5B85C] rounded-md"
                  >
                    Limpiar
                  </button>
                )}
              </div>
            )}

            {/* Mega-Categories A-J in Collapsible Drawer */}
            <SlidingDrawerBox
              title="Categorías A–J del Catálogo Base"
              badge={`${
                selectedMegaCategory === 'all'
                  ? `Todas (${RHYTHM_CATALOG.length})`
                  : `${MEGA_CATEGORY_META.find((m) => m.id === selectedMegaCategory)?.code ?? ''}. ${
                      MEGA_CATEGORY_META.find((m) => m.id === selectedMegaCategory)?.shortLabel ??
                      selectedMegaCategory
                    }`
              } · ${searchHits.length} resultados`}
              compact
              defaultOpen={false}
              maxHeightClass="max-h-72"
            >
              <div className="px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-1.5 bg-[#0F172A]">
                <button
                  type="button"
                  onClick={() => setSelectedMegaCategory('all')}
                  className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium transition-colors text-left leading-snug max-w-full rounded-md ${
                    selectedMegaCategory === 'all'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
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
                      className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium transition-colors text-left leading-snug max-w-full rounded-md ${
                        selectedMegaCategory === cat.id
                          ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                          : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                      }`}
                    >
                      {cat.code}. {cat.shortLabel} ({count})
                    </button>
                  );
                })}
              </div>
            </SlidingDrawerBox>
          </section>

          {/* Master-Detail Workstation */}
          <div className="rounded-lg border border-[#24344D] bg-[#131E33] overflow-x-clip grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#24344D] items-stretch">
            {/* Directory List */}
            <div
              ref={listContainerRef}
              className={`lg:col-span-5 divide-y divide-[#24344D] lg:max-h-[920px] lg:overflow-y-auto overscroll-auto touch-pan-y bg-[#0F172A] ${
                mobileShowDetail ? 'hidden lg:block' : 'block'
              }`}
            >
              {searchHits.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#889DBB]">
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
                      ref={isSelected ? selectedItemBtnRef : undefined}
                      type="button"
                      onClick={() => handleSelectRhythm(r.id)}
                      className={`w-full min-h-[58px] text-left px-3.5 sm:px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-[#1B2942] border-l-2 border-l-[#38BDF8]'
                          : 'hover:bg-[#131E33]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span
                            className={`text-sm font-semibold leading-snug break-words ${
                              isSelected ? 'text-[#38BDF8]' : 'text-[#EDF4FC]'
                            }`}
                          >
                            {r.name}
                          </span>
                          {isSelected && (
                            <span className="lg:hidden px-1.5 py-0.5 text-[10px] font-mono-tabular border border-[#38BDF8]/45 bg-[#38BDF8]/12 text-[#38BDF8] rounded-sm shrink-0">
                              Actual
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#889DBB] leading-snug break-words">
                          {r.subcategory ?? r.category} · {r.level} · {r.rateRange}
                        </div>
                        {hit.matchedReasons.length > 0 && (
                          <div className="text-[10px] font-mono-tabular text-[#BAE6FD] break-words">
                            {hit.matchedReasons.slice(0, 3).join(' · ')}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {mastered && (
                          <CheckCircle2 className="w-4 h-4 text-[#38BDF8]" aria-label="Dominado" />
                        )}
                        <ChevronRight className="w-4 h-4 text-[#889DBB] lg:hidden" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Full Educational Dossier */}
            <section
              ref={detailContainerRef}
              className={`lg:col-span-7 divide-y divide-[#24344D] [overflow-anchor:none] ${
                mobileShowDetail ? 'block' : 'hidden lg:block'
              }`}
            >
              {/* Sticky Mobile Back & Stepper Bar */}
              <div className="lg:hidden sticky top-12 z-20 px-3 py-2 bg-[#0F172A]/95 backdrop-blur border-b border-[#24344D] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="min-h-[36px] px-2.5 py-1 bg-[#1B2942] hover:bg-[#233452] border border-[#38BDF8]/45 text-xs font-semibold text-[#EDF4FC] inline-flex items-center gap-1.5 rounded-md min-w-0 max-w-full text-left leading-tight"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                  <span>Volver a la lista ({searchHits.length})</span>
                </button>
                <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                  {activeHitIndex >= 0 && (
                    <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                      {activeHitIndex + 1}/{searchHits.length}
                    </span>
                  )}
                  <div className="flex items-center rounded-md border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D] overflow-hidden">
                    <button
                      type="button"
                      disabled={!prevHitRhythm}
                      onClick={() => prevHitRhythm && handleSelectRhythm(prevHitRhythm.id, 'strip')}
                      aria-label="Ritmo anterior en la lista"
                      title="Ritmo anterior"
                      className="w-8 h-8 inline-flex items-center justify-center text-[#EDF4FC] disabled:opacity-35 hover:bg-[#1B2942]"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={!nextHitRhythm}
                      onClick={() => nextHitRhythm && handleSelectRhythm(nextHitRhythm.id, 'strip')}
                      aria-label="Siguiente ritmo en la lista"
                      title="Siguiente ritmo"
                      className="w-8 h-8 inline-flex items-center justify-center text-[#EDF4FC] disabled:opacity-35 hover:bg-[#1B2942]"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Header */}
              <div className="p-4 sm:p-5 flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="text-xs font-mono-tabular text-[#BAE6FD] break-words">
                    {activeMegaMeta ? `Sección ${activeMegaMeta.code} · ${activeMegaMeta.shortLabel}` : selectedRhythm.category}{' '}
                    · {selectedRhythm.subcategory ?? selectedRhythm.category} · Nivel {selectedRhythm.level}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#EDF4FC] leading-snug break-words">{selectedRhythm.name}</h3>
                  {sheet && (
                    <div className="text-xs text-[#889DBB] break-words">{sheet.classification}</div>
                  )}
                  {practiceStats && (
                    <div className="text-[11px] font-mono-tabular text-[#38BDF8]">
                      Práctica registrada: {practiceStats.correct}/{practiceStats.attempts} aciertos
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => loadRhythmInSimulator(selectedRhythm.id, true)}
                  className="w-full sm:w-auto min-h-[40px] px-4 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap rounded-md"
                >
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Abrir en Simulador</span>
                </button>
              </div>

              {/* Synthetic ECG Preview + Best Leads */}
              <div ref={stripSectionRef} className="p-3.5 sm:p-4 bg-[#0B1220] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                      DERIVACIONES ÓPTIMAS:
                    </span>
                    {(sheet?.bestLeads ?? ['II']).map((lead) => (
                      <button
                        key={lead}
                        type="button"
                        onClick={() => setStripLead(lead)}
                        className={`px-2 py-0.5 text-[11px] font-mono-tabular border rounded-md ${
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
                  <div className="rounded-md border border-[#BAE6FD]/30 bg-[#131E33] px-3 py-2 text-xs text-[#CBD9EC]">
                    <strong className="text-[#BAE6FD]">Nota comparativa:</strong> {activeHit.clinicalComparisonNote}
                  </div>
                )}
              </div>

              {/* Definition & Mechanism */}
              {sheet && (
                <div className="p-4 sm:p-5 space-y-3 text-xs leading-relaxed">
                  <div>
                    <h4 className="font-semibold text-[#EDF4FC] mb-1">Definición clínica</h4>
                    <p className="text-[#CBD9EC]">{sheet.definition}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#EDF4FC] mb-1">Mecanismo electrofisiológico</h4>
                    <p className="text-[#889DBB]">{sheet.electrophysiologicalMechanism}</p>
                  </div>
                </div>
              )}

              {/* Waveform & Interval Parameters Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#24344D] text-xs">
                <div className="divide-y divide-[#24344D]">
                  <div className="p-3.5">
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">FRECUENCIA</div>
                    <div className="text-[#EDF4FC] font-medium mt-0.5">{selectedRhythm.rateRange}</div>
                  </div>
                  <div className="p-3.5">
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">ONDAS P</div>
                    <div className="text-[#EDF4FC] font-medium mt-0.5">{selectedRhythm.pWaves}</div>
                  </div>
                  <div className="p-3.5">
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">COMPLEJO QRS</div>
                    <div className="text-[#EDF4FC] font-medium mt-0.5">{selectedRhythm.qrsComplex}</div>
                  </div>
                  {sheet && (
                    <div className="p-3.5">
                      <div className="text-[11px] font-mono-tabular text-[#889DBB]">SEGMENTO ST</div>
                      <div className="text-[#EDF4FC] font-medium mt-0.5">{sheet.stSegment}</div>
                    </div>
                  )}
                </div>

                <div className="divide-y divide-[#24344D]">
                  <div className="p-3.5">
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">REGULARIDAD</div>
                    <div className="text-[#EDF4FC] font-medium mt-0.5">{selectedRhythm.regularity}</div>
                  </div>
                  <div className="p-3.5">
                    <div className="text-[11px] font-mono-tabular text-[#889DBB]">INTERVALO PR</div>
                    <div className="text-[#EDF4FC] font-medium mt-0.5">{selectedRhythm.prInterval}</div>
                  </div>
                  {sheet && (
                    <>
                      <div className="p-3.5">
                        <div className="text-[11px] font-mono-tabular text-[#889DBB]">ONDA T</div>
                        <div className="text-[#EDF4FC] font-medium mt-0.5">{sheet.tWave}</div>
                      </div>
                      <div className="p-3.5">
                        <div className="text-[11px] font-mono-tabular text-[#889DBB]">INTERVALO QT / QTc</div>
                        <div className="text-[#EDF4FC] font-medium mt-0.5">{sheet.qtInterval}</div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Diagnostic Criteria, Morphology, Causes, Manifestations, Severity & Bibliography in Sliding Drawers */}
              <div className="p-3.5 sm:p-4 space-y-2.5 bg-[#0F172A] text-xs leading-relaxed">
                <SlidingDrawerBox
                  title="Criterios diagnósticos, morfología y diferenciales"
                  badge={`${(sheet?.diagnosticCriteria ?? selectedRhythm.characteristics).length} criterios · ${selectedRhythm.differentialDiagnosis.length} diferenciales`}
                  icon={<Activity className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />}
                  defaultOpen
                  maxHeightClass="max-h-96"
                >
                  <div className="p-3.5 sm:p-4 space-y-4">
                    {sheet && (
                      <div>
                        <h4 className="font-semibold text-[#EDF4FC] mb-1">Morfología característica</h4>
                        <p className="text-[#CBD9EC]">{sheet.characteristicMorphology}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-semibold text-[#38BDF8] mb-1">Criterios diagnósticos clave</h4>
                        <ul className="list-disc pl-4 space-y-1 text-[#CBD9EC]">
                          {(sheet?.diagnosticCriteria ?? selectedRhythm.characteristics).map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold text-[#EDF4FC] mb-1">Diagnóstico diferencial</h4>
                        <ul className="list-disc pl-4 space-y-1 text-[#889DBB]">
                          {selectedRhythm.differentialDiagnosis.map((d) => (
                            <li key={d}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </SlidingDrawerBox>

                {sheet && (
                  <SlidingDrawerBox
                    title="Causas, clínica, signos de alarma y conducta"
                    badge={`${sheet.commonCauses.length} causas · ${sheet.severitySigns.length} signos de alarma · ${sheet.commonPitfalls.length} errores`}
                    icon={<AlertTriangle className="w-4 h-4 text-[#E5B85C]" aria-hidden="true" />}
                    defaultOpen={false}
                    maxHeightClass="max-h-[420px]"
                  >
                    <div className="p-3.5 sm:p-4 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold text-[#EDF4FC] mb-1">Causas frecuentes</h4>
                          <ul className="list-disc pl-4 space-y-1 text-[#889DBB]">
                            {sheet.commonCauses.map((c) => (
                              <li key={c}>{c}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold text-[#EDF4FC] mb-1">Manifestaciones clínicas</h4>
                          <ul className="list-disc pl-4 space-y-1 text-[#889DBB]">
                            {sheet.clinicalManifestations.map((m) => (
                              <li key={m}>{m}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-md border border-[#E34F55]/30 bg-[#E34F55]/8 p-3 space-y-1">
                          <h4 className="font-semibold text-[#E34F55] inline-flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Signos de gravedad / alarma</span>
                          </h4>
                          <ul className="list-disc pl-4 space-y-1 text-[#CBD9EC]">
                            {sheet.severitySigns.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-md border border-[#E5B85C]/30 bg-[#E5B85C]/8 p-3 space-y-1">
                          <h4 className="font-semibold text-[#E5B85C]">Errores frecuentes de lectura</h4>
                          <ul className="list-disc pl-4 space-y-1 text-[#CBD9EC]">
                            {sheet.commonPitfalls.map((p) => (
                              <li key={p}>{p}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-semibold text-[#BAE6FD] mb-1">Enfoque educativo y conducta clínica</h4>
                        <p className="text-[#CBD9EC]">{sheet.educationalManagement}</p>
                      </div>

                      {sheet.subtypes && sheet.subtypes.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-[#EDF4FC] mb-1">Subtipos o variantes relacionadas</h4>
                          <p className="text-[#CBD9EC] text-[11px]">
                            {sheet.subtypes.join(' · ')}
                          </p>
                        </div>
                      )}

                      {sheet.relatedRhythmIds && sheet.relatedRhythmIds.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-[#EDF4FC] mb-1.5">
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
                                  className="px-2.5 py-1 bg-[#131E33] border border-[#24344D] hover:border-[#BAE6FD] text-[11px] text-[#BAE6FD] rounded-md"
                                >
                                  {rel.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </SlidingDrawerBox>
                )}

                <SlidingDrawerBox
                  title="Bibliografía vinculada"
                  badge={`${(selectedRhythm.citations ?? []).length} referencias`}
                  icon={<BookMarked className="w-4 h-4 text-[#BAE6FD]" aria-hidden="true" />}
                  defaultOpen={false}
                  maxHeightClass="max-h-72"
                  headerRightExtra={
                    <button
                      type="button"
                      onClick={() => setActiveModule('bibliografia')}
                      className="text-[11px] text-[#38BDF8] hover:underline whitespace-nowrap"
                    >
                      Abrir módulo Bibliografía
                    </button>
                  }
                >
                  <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(selectedRhythm.citations ?? []).map((cite, idx) => {
                      const src = getBibliographySourceById(cite.sourceId);
                      if (!src) return null;
                      return (
                        <button
                          key={`${cite.sourceId}_${idx}`}
                          type="button"
                          onClick={() => openBibliographySource(cite.sourceId)}
                          className="text-left border border-[#24344D] hover:border-[#38BDF8] bg-[#131E33] hover:bg-[#1B2942] p-2.5 space-y-0.5 text-[11px] transition-colors group cursor-pointer rounded-md"
                        >
                          <div className="font-semibold text-[#EDF4FC] group-hover:text-[#38BDF8] transition-colors flex items-start justify-between gap-2">
                            <span className="leading-snug">{src.title}</span>
                            <span className="text-[10px] font-mono-tabular text-[#38BDF8] shrink-0">Abrir →</span>
                          </div>
                          <div className="text-[#889DBB]">
                            {src.author} · {src.edition}
                          </div>
                          <div className="text-[#BAE6FD]">Sección: {cite.chapter}</div>
                        </button>
                      );
                    })}
                  </div>
                </SlidingDrawerBox>
              </div>

              {/* Recognition Mini-Quiz */}
              <div className="p-4 sm:p-5 bg-[#0F172A] space-y-3">
                <div className="text-xs font-semibold text-[#EDF4FC]">
                  Ejercicio de reconocimiento: {selectedRhythm.exercise.question}
                </div>
                <div className="rounded-md overflow-hidden border border-[#24344D] divide-y divide-[#24344D]">
                  {selectedRhythm.exercise.options.map((opt, idx) => {
                    const isSelected = exerciseChoice === idx;
                    const isCorrect = idx === selectedRhythm.exercise.correctIndex;
                    let style = 'bg-[#0B1220] text-[#EDF4FC] hover:bg-[#1B2942]';
                    if (exerciseChoice !== null) {
                      if (isCorrect) style = 'bg-[#20D69A]/15 text-[#20D69A] font-medium';
                      else if (isSelected) style = 'bg-[#E34F55]/15 text-[#E34F55]';
                      else style = 'bg-[#0B1220] text-[#889DBB]';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={exerciseChoice !== null}
                        onClick={() => handleAnswerExercise(idx)}
                        className={`w-full min-h-[44px] text-left px-3.5 py-2.5 text-xs transition-colors flex items-center justify-between gap-2 ${style}`}
                      >
                        <span>{opt}</span>
                        {exerciseChoice !== null && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
                        )}
                        {exerciseChoice !== null && isSelected && !isCorrect && (
                          <XCircle className="w-4 h-4 text-[#E34F55] shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {exerciseChoice !== null && (
                  <p className="text-xs text-[#889DBB] pt-1">
                    {selectedRhythm.exercise.explanation}
                  </p>
                )}
              </div>

              {/* Mobile Bottom Back-to-List Bar */}
              <div
                ref={bottomStepperRef}
                className="lg:hidden p-3.5 bg-[#0F172A] flex flex-wrap items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="min-h-[38px] px-3 py-1.5 bg-[#1B2942] hover:bg-[#233452] border border-[#38BDF8]/45 text-xs font-semibold text-[#EDF4FC] inline-flex items-center gap-1.5 rounded-md"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Volver a la lista ({searchHits.length})</span>
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!prevHitRhythm}
                    onClick={() => prevHitRhythm && handleSelectRhythm(prevHitRhythm.id, 'bottom')}
                    className="min-h-[38px] px-2.5 py-1.5 border border-[#24344D] bg-[#0B1220] text-xs text-[#EDF4FC] disabled:opacity-35 inline-flex items-center gap-1 rounded-md"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Anterior</span>
                  </button>
                  <button
                    type="button"
                    disabled={!nextHitRhythm}
                    onClick={() => nextHitRhythm && handleSelectRhythm(nextHitRhythm.id, 'bottom')}
                    className="min-h-[38px] px-2.5 py-1.5 border border-[#24344D] bg-[#0B1220] text-xs text-[#EDF4FC] disabled:opacity-35 inline-flex items-center gap-1 rounded-md"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
