import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Compass,
  PenTool,
  Search,
  Sparkles,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { MiniEcgStrip } from '../components/canvas/MiniEcgStrip';
import { EcgWaveMeasurementsCard } from '../components/ui/EcgWaveMeasurementsCard';
import { HexaxialAxisCard } from '../components/ui/HexaxialAxisCard';
import { VisualAtlasStage } from '../components/ui/VisualAtlasStage';
import {
  ATLAS_SECTIONS,
  AtlasSectionId,
  VISUAL_ATLAS_CATALOG,
  getVisualAtlasById,
} from '../data/visualAtlases';
import { useIsMobile } from '../hooks/useIsMobile';
import { useAppStore } from '../store/useAppStore';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';
import { resetScrollToTop } from '../utils/scrollUtils';

type DetailTab = 'visual' | 'didactica' | 'ejemplos' | 'evaluacion';

export const VisualFundamentalsView: React.FC = () => {
  const isMobile = useIsMobile(1024);
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const openAtlasInWhiteboard = useAppStore((s) => s.openAtlasInWhiteboard);
  const updateMonitorSettings = useAppStore((s) => s.updateMonitorSettings);

  const [sectionFilter, setSectionFilter] = useState<'all' | AtlasSectionId>(
    () => viewMemory.fundamentalsSection ?? 'all'
  );
  const [query, setQuery] = useState('');
  const [selectedAtlasId, setSelectedAtlasId] = useState<string>(
    () => viewMemory.fundamentalsAtlasId ?? VISUAL_ATLAS_CATALOG[0].id
  );
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(() =>
    Boolean(viewMemory.fundamentalsMobileDetail)
  );
  const [didacticLevel, setDidacticLevel] = useState<'basico' | 'avanzado'>('basico');
  const [detailTab, setDetailTab] = useState<DetailTab>('visual');

  // Interactive exercise & quiz state per atlas
  const [exerciseArmed, setExerciseArmed] = useState<boolean>(false);
  const [exerciseHotspotPick, setExerciseHotspotPick] = useState<string | null>(null);
  const [exerciseChoiceId, setExerciseChoiceId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [completedAtlases, setCompletedAtlases] = useState<Record<string, boolean>>({});

  const selectedAtlasBtnRef = useRef<HTMLButtonElement | null>(null);
  const savedCatalogScrollYRef = useRef<number>(0);
  const prevMobileDetailRef = useRef<boolean>(mobileShowDetail);

  useEffect(() => {
    updateViewMemory({
      fundamentalsSection: sectionFilter,
      fundamentalsAtlasId: selectedAtlasId,
      fundamentalsMobileDetail: mobileShowDetail,
    });
    if (mobileShowDetail) {
      notifySubViewPushed();
    }
  }, [sectionFilter, selectedAtlasId, mobileShowDetail, updateViewMemory]);

  useBackInterceptor(() => {
    if (isMobile && mobileShowDetail) {
      setMobileShowDetail(false);
      return true;
    }
    return false;
  });

  useLayoutEffect(() => {
    const prevDetail = prevMobileDetailRef.current;
    prevMobileDetailRef.current = mobileShowDetail;

    if (prevDetail && !mobileShowDetail) {
      if (typeof window !== 'undefined') {
        const targetY = savedCatalogScrollYRef.current;
        window.requestAnimationFrame(() => {
          if (targetY > 0) {
            try {
              window.scrollTo({ top: targetY, left: 0, behavior: 'instant' as ScrollBehavior });
            } catch {
              window.scrollTo(0, targetY);
            }
          }
          const btn = selectedAtlasBtnRef.current;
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

    if (mobileShowDetail || !isMobile) {
      if (mobileShowDetail) {
        resetScrollToTop();
      }
    }
  }, [selectedAtlasId, mobileShowDetail, isMobile]);

  const filteredAtlases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VISUAL_ATLAS_CATALOG.filter((item) => {
      if (sectionFilter !== 'all' && item.sectionId !== sectionFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.sectionTitle.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.hotspots.some((h) => h.label.toLowerCase().includes(q))
      );
    });
  }, [sectionFilter, query]);

  const activeAtlas = useMemo(
    () => getVisualAtlasById(selectedAtlasId),
    [selectedAtlasId]
  );

  const handleSelectAtlas = (id: string) => {
    if (isMobile && !mobileShowDetail && typeof window !== 'undefined') {
      savedCatalogScrollYRef.current = window.scrollY;
    }
    setSelectedAtlasId(id);
    setExerciseArmed(false);
    setExerciseHotspotPick(null);
    setExerciseChoiceId(null);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setDetailTab('visual');
    if (isMobile) {
      setMobileShowDetail(true);
    }
  };

  const handleTestInSimulator = (
    rhythmId: typeof activeAtlas.ecgExamples[number]['params']['rhythmId'],
    lead: typeof activeAtlas.ecgExamples[number]['lead']
  ) => {
    updateMonitorSettings({ activeLead: lead });
    loadRhythmInSimulator(rhythmId, true);
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    const total = activeAtlas.quizQuestions.length;
    const correct = activeAtlas.quizQuestions.filter(
      (q) => quizAnswers[q.id] === q.correctIndex
    ).length;
    if (correct === total) {
      setCompletedAtlases((prev) => ({ ...prev, [activeAtlas.id]: true }));
    }
  };

  const currentIdx = VISUAL_ATLAS_CATALOG.findIndex((a) => a.id === activeAtlas.id);
  const prevAtlas = currentIdx > 0 ? VISUAL_ATLAS_CATALOG[currentIdx - 1] : null;
  const nextAtlas =
    currentIdx >= 0 && currentIdx < VISUAL_ATLAS_CATALOG.length - 1
      ? VISUAL_ATLAS_CATALOG[currentIdx + 1]
      : null;

  const groupedCatalog = useMemo(() => {
    return ATLAS_SECTIONS.map((sec) => ({
      section: sec,
      items: filteredAtlases.filter((a) => a.sectionId === sec.id),
    })).filter((g) => g.items.length > 0);
  }, [filteredAtlases]);

  const showCatalogPane = !isMobile || !mobileShowDetail;
  const showDetailPane = !isMobile || mobileShowDetail;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Workstation Header */}
      <section className="border border-[#24344D] bg-[#131E33] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="text-[11px] font-mono-tabular text-[#38BDF8]">
            FUNDAMENTOS VISUALES DE ELECTROCARDIOGRAFÍA · 20 ATLAS INTERACTIVOS
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#EDF4FC]">
            Fundamentos visuales de electrocardiografía
          </h2>
          <p className="text-xs sm:text-sm text-[#889DBB] max-w-3xl leading-relaxed">
            Recorrido progresivo desde la anatomía y el potencial de acción hasta vectores, trazado milimetrado, irrigación coronaria, hipertrofias y artefactos técnicos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openAtlasInWhiteboard(activeAtlas.id)}
            className="min-h-[40px] px-3.5 py-2 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#061221] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Usar atlas en Pizarra Clínica</span>
          </button>
        </div>
      </section>

      {/* Section Filter Strip & Search */}
      {showCatalogPane && (
        <section className="border border-[#24344D] bg-[#0F172A] p-3 space-y-2.5">
          <div className="flex flex-col md:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#889DBB] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar atlas: conducción, potencial de acción, hexaxial, coronarias, Wellens, artefactos..."
                className="w-full min-h-[38px] pl-9 pr-8 bg-[#0B1220] border border-[#24344D] text-xs text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#889DBB] hover:text-[#EDF4FC]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSectionFilter('all')}
              className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium transition-colors ${
                sectionFilter === 'all'
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
              }`}
            >
              Todos (20)
            </button>
            {ATLAS_SECTIONS.map((sec) => {
              const active = sectionFilter === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSectionFilter(sec.id)}
                  className={`min-h-[32px] px-2.5 py-1 border text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  {sec.id}. {sec.shortTitle}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
        {/* Left Catalog Pane */}
        {showCatalogPane && (
          <aside className="lg:col-span-4 border border-[#24344D] bg-[#0F172A] divide-y divide-[#24344D]">
            {groupedCatalog.length === 0 ? (
              <div className="p-5 text-center text-xs text-[#889DBB]">
                No hay atlas que coincidan con "{query}".
              </div>
            ) : (
              groupedCatalog.map(({ section, items }) => (
                <div key={section.id}>
                  <div className="px-3.5 py-2.5 bg-[#0B1220] border-b border-[#24344D]">
                    <div className="text-[10px] font-mono-tabular text-[#38BDF8]">
                      SECCIÓN {section.code} · {section.levelLabel}
                    </div>
                    <div className="text-xs font-semibold text-[#EDF4FC] leading-snug">
                      {section.title}
                    </div>
                  </div>
                  <div className="divide-y divide-[#24344D]">
                    {items.map((item) => {
                      const active = item.id === activeAtlas.id;
                      const done = Boolean(completedAtlases[item.id]);
                      return (
                        <button
                          key={item.id}
                          ref={active ? selectedAtlasBtnRef : undefined}
                          type="button"
                          onClick={() => handleSelectAtlas(item.id)}
                          className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-[#1B2942] border-l-2 border-l-[#38BDF8]'
                              : 'hover:bg-[#131E33]'
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#EDF4FC]">
                              <span className="font-mono-tabular text-[#38BDF8]">
                                {String(item.number).padStart(2, '0')}.
                              </span>
                              <span className="leading-snug">{item.title}</span>
                            </div>
                            <p className="text-[11px] text-[#889DBB] leading-snug">
                              {item.subtitle}
                            </p>
                            <div className="text-[10px] font-mono-tabular text-[#BAE6FD]">
                              {item.difficulty} · {item.hotspots.length} puntos · {item.ecgExamples.length} ECG
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 pt-0.5">
                            {done && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                            )}
                            <ChevronRight className="w-4 h-4 text-[#889DBB]" aria-hidden="true" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </aside>
        )}

        {/* Right Detail Workspace */}
        {showDetailPane && (
          <section className="lg:col-span-8 border border-[#24344D] bg-[#131E33] divide-y divide-[#24344D]">
            {/* Detail Header */}
            <div className="p-3.5 sm:p-4 bg-[#0F172A] space-y-2.5">
              {isMobile && (
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="min-h-[34px] px-2.5 py-1 border border-[#24344D] bg-[#0B1220] text-xs font-medium text-[#EDF4FC] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Volver a los 20 atlas</span>
                </button>
              )}

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-mono-tabular text-[#38BDF8]">
                    ATLAS {String(activeAtlas.number).padStart(2, '0')} / 20 · SECCIÓN {activeAtlas.sectionId} · {activeAtlas.difficulty.toUpperCase()}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#EDF4FC]">
                    {activeAtlas.title}
                  </h3>
                  <p className="text-xs text-[#889DBB]">{activeAtlas.subtitle}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!prevAtlas}
                    onClick={() => prevAtlas && handleSelectAtlas(prevAtlas.id)}
                    className="min-h-[32px] px-2.5 border border-[#24344D] bg-[#0B1220] text-xs text-[#CBD9EC] hover:border-[#38BDF8] disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={!nextAtlas}
                    onClick={() => nextAtlas && handleSelectAtlas(nextAtlas.id)}
                    className="min-h-[32px] px-2.5 border border-[#24344D] bg-[#0B1220] text-xs text-[#CBD9EC] hover:border-[#38BDF8] disabled:opacity-40"
                  >
                    Siguiente
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#CBD9EC] leading-relaxed border-t border-[#24344D] pt-2">
                {activeAtlas.summary}
              </p>
            </div>

            {/* Sub-Navigation Tabs inside Atlas (Clean, single-line) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 bg-[#0B1220] border-b border-[#24344D]">
              {(
                [
                  { id: 'visual', label: 'Lámina y Ejercicio', icon: Target },
                  { id: 'didactica', label: 'Teoría y Correlación', icon: BookOpen },
                  { id: 'ejemplos', label: 'Trazados ECG', icon: Activity },
                  { id: 'evaluacion', label: 'Evaluación', icon: ClipboardCheck },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = detailTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailTab(tab.id)}
                    className={`min-h-[42px] px-2.5 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                      active
                        ? 'border-[#38BDF8] bg-[#131E33] text-[#38BDF8]'
                        : 'border-transparent text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="leading-tight text-center">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: Interactive Illustration + Animation + Practical Exercise */}
            {detailTab === 'visual' && (
              <div className="p-3.5 sm:p-4 space-y-4">
                <VisualAtlasStage
                  atlas={activeAtlas}
                  exerciseActive={
                    exerciseArmed &&
                    activeAtlas.interactiveExercise.mode === 'locate_hotspot'
                  }
                  onExerciseHotspotPick={(id) => setExerciseHotspotPick(id)}
                />

                {/* Embedded Special Interactive Tools for Hexaxial & Waves */}
                {activeAtlas.embedWidget === 'hexaxial' && (
                  <div className="border border-[#24344D] bg-[#0F172A]">
                    <div className="px-3.5 py-2 border-b border-[#24344D] flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
                      <Compass className="w-4 h-4" aria-hidden="true" />
                      <span>Simulador interactivo de Eje Eléctrico y Polaridades Frontales</span>
                    </div>
                    <HexaxialAxisCard />
                  </div>
                )}

                {activeAtlas.embedWidget === 'measures' && (
                  <div className="border border-[#24344D] bg-[#0F172A] p-3.5">
                    <EcgWaveMeasurementsCard />
                  </div>
                )}

                {/* Interactive Practical Exercise */}
                <div className="border border-[#24344D] bg-[#0F172A] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#E5B85C]">
                      <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Ejercicio interactivo práctico</span>
                    </div>
                    {activeAtlas.interactiveExercise.mode === 'locate_hotspot' && (
                      <button
                        type="button"
                        onClick={() => {
                          setExerciseArmed((v) => !v);
                          setExerciseHotspotPick(null);
                        }}
                        className={`min-h-[30px] px-2.5 text-[11px] font-semibold border transition-colors ${
                          exerciseArmed
                            ? 'bg-[#E5B85C] border-[#E5B85C] text-[#061221]'
                            : 'bg-[#0B1220] border-[#38BDF8] text-[#38BDF8]'
                        }`}
                      >
                        {exerciseArmed
                          ? 'Reto activo: toca en la lámina'
                          : 'Activar reto sobre la lámina'}
                      </button>
                    )}
                  </div>

                  <p className="text-xs font-semibold text-[#EDF4FC] leading-relaxed">
                    {activeAtlas.interactiveExercise.prompt}
                  </p>
                  <p className="text-[11px] text-[#889DBB]">
                    {activeAtlas.interactiveExercise.instruction}
                  </p>

                  {activeAtlas.interactiveExercise.mode === 'locate_hotspot' && (
                    <div className="space-y-2">
                      {!exerciseArmed && (
                        <p className="text-[11px] text-[#BAE6FD]">
                          Pista: {activeAtlas.interactiveExercise.hint}
                        </p>
                      )}
                      {exerciseHotspotPick && (() => {
                        const ok =
                          exerciseHotspotPick ===
                          activeAtlas.interactiveExercise.targetHotspotId;
                        const picked = activeAtlas.hotspots.find(
                          (h) => h.id === exerciseHotspotPick
                        );
                        return (
                          <div
                            className={`border p-2.5 text-xs flex items-start gap-2 ${
                              ok
                                ? 'border-[#20D69A] bg-[#20D69A]/10 text-[#EDF4FC]'
                                : 'border-[#E34F55] bg-[#E34F55]/10 text-[#EDF4FC]'
                            }`}
                          >
                            {ok ? (
                              <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-4 h-4 text-[#E34F55] shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="font-semibold">
                                {ok
                                  ? `Correcto: ${picked?.label}`
                                  : `Seleccionaste "${picked?.shortLabel}". Intenta de nuevo.`}
                              </div>
                              {ok && (
                                <div className="text-[11px] text-[#CBD9EC] mt-0.5">
                                  {picked?.ecgCorrelation}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {activeAtlas.interactiveExercise.mode === 'clinical_choice' &&
                    activeAtlas.interactiveExercise.options && (
                      <div className="space-y-1.5 pt-1">
                        {activeAtlas.interactiveExercise.options.map((opt) => {
                          const picked = exerciseChoiceId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setExerciseChoiceId(opt.id)}
                                className={`w-full p-2.5 border text-left text-xs transition-colors ${
                                  picked
                                    ? opt.correct
                                      ? 'border-[#20D69A] bg-[#20D69A]/15 text-[#20D69A]'
                                      : 'border-[#E34F55] bg-[#E34F55]/15 text-[#E34F55]'
                                    : 'border-[#24344D] bg-[#0B1220] text-[#CBD9EC] hover:bg-[#1B2942]'
                                }`}
                            >
                              <div className="font-medium">{opt.label}</div>
                              {picked && (
                                <div className="text-[11px] text-[#CBD9EC] mt-1 pt-1 border-t border-[#24344D]">
                                  {opt.feedback}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                </div>
              </div>
            )}

            {/* TAB 2: Progressive Didactic Explanation & ECG Correlation */}
            {detailTab === 'didactica' && (
              <div className="p-3.5 sm:p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#EDF4FC]">
                    Nivel de explicación didáctica
                  </div>
                  <div className="flex items-center border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
                    <button
                      type="button"
                      onClick={() => setDidacticLevel('basico')}
                      className={`min-h-[32px] px-3 text-xs font-medium transition-colors ${
                        didacticLevel === 'basico'
                          ? 'bg-[#1B2942] text-[#38BDF8]'
                          : 'text-[#889DBB] hover:text-[#EDF4FC]'
                      }`}
                    >
                      Estudiantil / Básico
                    </button>
                    <button
                      type="button"
                      onClick={() => setDidacticLevel('avanzado')}
                      className={`min-h-[32px] px-3 text-xs font-medium transition-colors ${
                        didacticLevel === 'avanzado'
                          ? 'bg-[#1B2942] text-[#E5B85C]'
                          : 'text-[#889DBB] hover:text-[#EDF4FC]'
                      }`}
                    >
                      Clínico / Avanzado
                    </button>
                  </div>
                </div>

                <div className="border border-[#24344D] bg-[#0F172A] p-3.5 space-y-2.5">
                  {(didacticLevel === 'basico'
                    ? activeAtlas.basicExplanation
                    : activeAtlas.advancedExplanation
                  ).map((paragraph, idx) => (
                    <p key={idx} className="text-xs sm:text-sm text-[#CBD9EC] leading-relaxed">
                      {paragraph}
                    </p>
                  ))}

                  <div className="border-t border-[#24344D] pt-2.5 flex items-start gap-2 text-xs text-[#38BDF8]">
                    <Sparkles className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="font-semibold">Idea clave para recordar: </span>
                      <span className="text-[#EDF4FC]">{activeAtlas.keyTakeaway}</span>
                    </div>
                  </div>
                </div>

                {/* ECG Correlation Table */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#889DBB]">
                    Correlación directa con el electrocardiograma
                  </h4>
                  <div className="border border-[#24344D] bg-[#0B1220] overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[520px]">
                      <thead>
                        <tr className="border-b border-[#24344D] bg-[#0F172A] text-[10px] font-mono-tabular uppercase text-[#889DBB]">
                          <th className="px-3 py-2">Evento / Estructura</th>
                          <th className="px-3 py-2">Traducción en ECG</th>
                          <th className="px-3 py-2">Referencia normal</th>
                          <th className="px-3 py-2">Significado clínico</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#24344D] text-xs">
                        {activeAtlas.ecgCorrelations.map((row, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2 font-medium text-[#EDF4FC]">{row.event}</td>
                            <td className="px-3 py-2 font-mono-tabular text-[#38BDF8]">
                              {row.deflection}
                            </td>
                            <td className="px-3 py-2 font-mono-tabular text-[#E5B85C]">
                              {row.normalRange}
                            </td>
                            <td className="px-3 py-2 text-[#CBD9EC]">{row.clinicalMeaning}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Real Synthesized ECG Examples */}
            {detailTab === 'ejemplos' && (
              <div className="p-3.5 sm:p-4 space-y-3">
                <p className="text-xs text-[#889DBB]">
                  Trazados calibrados a 25 mm/s y 10 mm/mV que muestran cómo este fundamento anatómico o fisiológico modifica el ECG real.
                </p>

                {activeAtlas.ecgExamples.map((ex) => (
                  <div
                    key={ex.id}
                    className="border border-[#24344D] bg-[#0F172A] p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs sm:text-sm font-semibold text-[#EDF4FC]">
                          {ex.label}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#889DBB]">
                          Derivación {ex.lead} · {ex.isNormal ? 'Fisiológico normal' : 'Patrón alterado'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleTestInSimulator(ex.params.rhythmId, ex.lead)
                        }
                        className="min-h-[32px] px-2.5 py-1 border border-[#38BDF8] bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 text-[#38BDF8] text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Abrir en Simulador</span>
                      </button>
                    </div>

                    <MiniEcgStrip
                      params={ex.params}
                      lead={ex.lead}
                      height={116}
                      label={`${ex.lead} · ${ex.label}`}
                    />

                    <p className="text-xs text-[#CBD9EC] leading-relaxed">{ex.note}</p>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: Atlas Evaluation Quiz */}
            {detailTab === 'evaluacion' && (
              <div className="p-3.5 sm:p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-[#EDF4FC]">
                      Autoevaluación del atlas
                    </h4>
                    <p className="text-xs text-[#889DBB]">
                      Comprueba tu dominio de «{activeAtlas.title}».
                    </p>
                  </div>
                  {quizSubmitted && (
                    <div className="text-xs font-mono-tabular font-bold text-[#20D69A]">
                      {
                        activeAtlas.quizQuestions.filter(
                          (q) => quizAnswers[q.id] === q.correctIndex
                        ).length
                      }{' '}
                      / {activeAtlas.quizQuestions.length} correctas
                    </div>
                  )}
                </div>

                {activeAtlas.quizQuestions.map((q, qIdx) => {
                  const chosen = quizAnswers[q.id];
                  return (
                    <div
                      key={q.id}
                      className="border border-[#24344D] bg-[#0F172A] p-3.5 space-y-2.5"
                    >
                      <div className="text-xs sm:text-sm font-semibold text-[#EDF4FC]">
                        {qIdx + 1}. {q.prompt}
                      </div>
                      <div className="space-y-1.5">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          const isCorrect = optIdx === q.correctIndex;
                          let cls =
                            'border-[#24344D] bg-[#0B1220] text-[#CBD9EC] hover:bg-[#1B2942]';
                          if (quizSubmitted) {
                            if (isCorrect) {
                              cls = 'border-[#20D69A] bg-[#20D69A]/15 text-[#20D69A] font-medium';
                            } else if (isSelected && !isCorrect) {
                              cls = 'border-[#E34F55] bg-[#E34F55]/15 text-[#E34F55]';
                            }
                          } else if (isSelected) {
                            cls = 'border-[#38BDF8] bg-[#1B2942] text-[#38BDF8]';
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() =>
                                setQuizAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: optIdx,
                                }))
                              }
                              className={`w-full p-2.5 border text-left text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
                            >
                              <span>{opt}</span>
                              {quizSubmitted && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
                              )}
                              {quizSubmitted && isSelected && !isCorrect && (
                                <XCircle className="w-4 h-4 text-[#E34F55] shrink-0" aria-hidden="true" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && (
                        <div className="border-t border-[#24344D] pt-2 text-xs text-[#BAE6FD]">
                          <strong>Explicación:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex flex-wrap items-center gap-2">
                  {!quizSubmitted ? (
                    <button
                      type="button"
                      disabled={
                        Object.keys(quizAnswers).length <
                        activeAtlas.quizQuestions.length
                      }
                      onClick={handleSubmitQuiz}
                      className="min-h-[38px] px-4 py-2 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#061221] text-xs font-semibold disabled:opacity-45"
                    >
                      Comprobar respuestas
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="min-h-[38px] px-4 py-2 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-xs font-semibold text-[#EDF4FC]"
                    >
                      Reintentar evaluación
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
