import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Clock,
  EyeOff,
  GraduationCap,
  LayoutGrid,
  Layers,
  List,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  COURSE_MODULE_BY_DECK_ID,
  ClassRegroupBy,
  WHITEBOARD_CLASS_DECKS,
  WhiteboardClassDeck,
  WhiteboardClassSlide,
} from '../../data/whiteboardClasses';
import { notifySubViewPushed, useBackInterceptor } from '../../utils/backNavigation';

type ViewDensity = 'cards' | 'list' | 'slides';

const REGROUP_OPTIONS: Array<{ id: ClassRegroupBy; label: string }> = [
  { id: 'course', label: 'Orden de curso' },
  { id: 'topic', label: 'Por tema' },
  { id: 'level', label: 'Por nivel' },
  { id: 'duration', label: 'Por duración' },
  { id: 'urgency', label: 'Por urgencia' },
  { id: 'pedagogy', label: 'Por enfoque' },
];

const GROUP_ORDER: Record<ClassRegroupBy, string[]> = {
  course: [
    'Módulo 1 · Bases, Electrodos y Papel',
    'Módulo 2 · Frecuencia, Ritmo y Lectura',
    'Módulo 3 · Eje Eléctrico y Crecimientos',
    'Módulo 4 · Bradicardias y Bloqueos',
    'Módulo 5 · Ectopias y Taquiarritmias',
    'Módulo 6 · Isquemia, Lesión e Infarto',
    'Módulo 7 · Electrolitos, Fármacos y Marcapasos',
  ],
  topic: [
    'Fundamentos y Anatomía',
    'Crecimientos e Hipertrofias',
    'Eje y Hemibloqueos',
    'Bloqueos y Conducción',
    'Arritmias Supraventriculares',
    'Preexcitación y Canalopatías',
    'Arritmias Ventriculares y Paro',
    'Isquemia / IAMCEST',
    'Electrolitos y Sistémicos',
    'Marcapasos y Fármacos',
  ],
  level: ['Básico', 'Intermedio', 'Avanzado'],
  duration: ['Microclase (10 min)', 'Estándar (15–20 min)', 'Taller (25+ min)'],
  urgency: ['Código Rojo', 'Urgente / Guardia', 'Consulta / Base'],
  pedagogy: ['Teórico + Atlas', 'Comparativa diferencial', 'Casos ciegos'],
};

function getDeckGroupKey(deck: WhiteboardClassDeck, by: ClassRegroupBy): string {
  switch (by) {
    case 'course':
      return COURSE_MODULE_BY_DECK_ID[deck.id] ?? 'Otros módulos';
    case 'topic':
      return deck.topicGroup;
    case 'level':
      return deck.level;
    case 'duration':
      return deck.durationGroup;
    case 'urgency':
      return deck.urgency;
    case 'pedagogy':
      return deck.pedagogy;
  }
}

function getSlideKindLabel(slide: WhiteboardClassSlide): string {
  if (slide.bgKind === 'ecg_12lead') return '12 deriv.';
  if (slide.bgKind === 'ecg_strip') return `Tira ${slide.lead ?? 'II'}`;
  if (slide.bgKind === 'atlas_electrodes') return 'Atlas electrodos';
  if (slide.bgKind === 'atlas_conduction') return 'Atlas conducción';
  if (slide.bgKind === 'atlas_hexaxial') return 'Sistema hexaxial';
  return 'Papel en blanco';
}

interface WhiteboardClassesModalProps {
  open: boolean;
  onClose: () => void;
  onLaunchClass: (
    deck: WhiteboardClassDeck,
    startSlideIndex?: number,
    forceBlindMode?: boolean,
    resetDeckSession?: boolean
  ) => void;
  activeClassId?: string | null;
}

const CUSTOM_DECK_STORAGE_KEY = 'ecg_pro_custom_wb_deck_v1';

function loadSavedCustomDeck(): { title: string; slides: WhiteboardClassSlide[] } {
  try {
    if (typeof window === 'undefined') return { title: 'Mi clase personalizada', slides: [] };
    const raw = window.localStorage.getItem(CUSTOM_DECK_STORAGE_KEY);
    if (!raw) return { title: 'Mi clase personalizada', slides: [] };
    const parsed = JSON.parse(raw) as { title?: unknown; slides?: unknown };
    return {
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : 'Mi clase personalizada',
      slides: Array.isArray(parsed.slides) ? (parsed.slides as WhiteboardClassSlide[]) : [],
    };
  } catch {
    return { title: 'Mi clase personalizada', slides: [] };
  }
}

export const WhiteboardClassesModal: React.FC<WhiteboardClassesModalProps> = ({
  open,
  onClose,
  onLaunchClass,
  activeClassId,
}) => {
  const [regroupBy, setRegroupBy] = useState<ClassRegroupBy>('course');
  const [density, setDensity] = useState<ViewDensity>('cards');
  const [query, setQuery] = useState('');
  const [forceBlind, setForceBlind] = useState(false);
  const [expandedDeckId, setExpandedDeckId] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [showBuilder, setShowBuilder] = useState(false);
  const [customTitle, setCustomTitle] = useState(() => loadSavedCustomDeck().title);
  const [customSlides, setCustomSlides] = useState<WhiteboardClassSlide[]>(
    () => loadSavedCustomDeck().slides
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CUSTOM_DECK_STORAGE_KEY,
        JSON.stringify({ title: customTitle, slides: customSlides })
      );
    } catch {
      // Ignore storage quota / restricted mode errors
    }
  }, [customTitle, customSlides]);

  useEffect(() => {
    if (open) {
      notifySubViewPushed();
    }
  }, [open]);

  useBackInterceptor(() => {
    if (!open) return false;
    onClose();
    return true;
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredDecks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WHITEBOARD_CLASS_DECKS;
    return WHITEBOARD_CLASS_DECKS.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.topicGroup.toLowerCase().includes(q) ||
        d.level.toLowerCase().includes(q) ||
        d.urgency.toLowerCase().includes(q) ||
        d.pedagogy.toLowerCase().includes(q) ||
        d.objectives.some((o) => o.toLowerCase().includes(q)) ||
        d.slides.some(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.subtitle.toLowerCase().includes(q) ||
            s.question.toLowerCase().includes(q)
        )
    );
  }, [query]);

  const groupedDecks = useMemo(() => {
    const map = new Map<string, WhiteboardClassDeck[]>();
    for (const deck of filteredDecks) {
      const key = getDeckGroupKey(deck, regroupBy);
      const list = map.get(key) ?? [];
      list.push(deck);
      map.set(key, list);
    }
    const order = GROUP_ORDER[regroupBy];
    return Array.from(map.entries()).sort((a, b) => {
      const ia = order.indexOf(a[0]);
      const ib = order.indexOf(b[0]);
      if (ia === -1 && ib === -1) return a[0].localeCompare(b[0]);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
  }, [filteredDecks, regroupBy]);

  const totalSlidesCount = useMemo(
    () => WHITEBOARD_CLASS_DECKS.reduce((acc, d) => acc + d.slides.length, 0),
    []
  );

  const addSlideToCustom = (slide: WhiteboardClassSlide) => {
    setCustomSlides((prev) => {
      if (prev.some((s) => s.id === slide.id)) return prev;
      return [...prev, slide];
    });
  };

  const addDeckToCustom = (deck: WhiteboardClassDeck) => {
    setCustomSlides((prev) => {
      const existing = new Set(prev.map((s) => s.id));
      const additions = deck.slides.filter((s) => !existing.has(s.id));
      return [...prev, ...additions];
    });
    setShowBuilder(true);
  };

  const moveCustomSlide = (idx: number, dir: -1 | 1) => {
    setCustomSlides((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeCustomSlide = (idx: number) => {
    setCustomSlides((prev) => prev.filter((_, i) => i !== idx));
  };

  const launchCustomClass = () => {
    if (customSlides.length === 0) return;
    const customDeck: WhiteboardClassDeck = {
      id: `custom_${Date.now()}`,
      title: customTitle.trim() || 'Mi clase personalizada',
      summary: `Clase reagrupada con ${customSlides.length} diapositivas seleccionadas.`,
      topicGroup: 'Fundamentos y Anatomía',
      level: 'Intermedio',
      durationMinutes: Math.max(5, customSlides.length * 3),
      durationGroup:
        customSlides.length <= 3
          ? 'Microclase (10 min)'
          : customSlides.length <= 7
            ? 'Estándar (15–20 min)'
            : 'Taller (25+ min)',
      urgency: 'Urgente / Guardia',
      pedagogy: 'Comparativa diferencial',
      objectives: ['Secuencia personalizada preparada por el docente.'],
      slides: customSlides,
    };
    onLaunchClass(customDeck, 0, forceBlind);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Clases preparadas para pizarra interactiva"
      className="fixed inset-0 z-[70] bg-[#060B14]/85 py-2 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:p-5 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[calc(100dvh-1rem)] sm:max-h-[90dvh] border border-[#334A6D] bg-[#131E33] flex flex-col [@media(max-height:540px)]:overflow-y-auto [@media(min-height:541px)]:overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-[#24344D] bg-[#0F172A] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 border border-[#38BDF8]/50 bg-[#38BDF8]/15 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#EDF4FC] leading-snug">
                Clases preparadas para pizarra
              </h2>
              <p className="text-[11px] text-[#889DBB] leading-snug">
                {WHITEBOARD_CLASS_DECKS.length} clases interactivas · {totalSlidesCount} diapositivas listas con trazados, atlas y guía docente
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 max-w-full">
            <button
              type="button"
              onClick={() => setShowBuilder((v) => !v)}
              aria-pressed={showBuilder}
              className={`min-h-[34px] px-2.5 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                showBuilder || customSlides.length > 0
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mi clase{customSlides.length > 0 ? ` (${customSlides.length})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar clases"
              className="min-h-[34px] px-2.5 border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Regrouping + Search + View Density Bar */}
        <div className="px-3.5 sm:px-4 py-2.5 border-b border-[#24344D] bg-[#0B1220] space-y-2 [@media(min-height:541px)]:shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 min-w-[180px]">
              <Search
                className="w-3.5 h-3.5 text-[#889DBB] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar clase, tema o diapositiva (ej: Mobitz, HBAI, Wellens, Brugada)"
                className="w-full min-h-[34px] pl-8 pr-8 bg-[#0F172A] border border-[#24344D] text-xs text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#889DBB] hover:text-[#EDF4FC]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Force blind mode toggle */}
            <button
              type="button"
              onClick={() => setForceBlind((v) => !v)}
              aria-pressed={forceBlind}
              title="Ocultar el diagnóstico en todas las diapositivas ECG al iniciar la clase"
              className={`min-h-[34px] px-2.5 border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors ${
                forceBlind
                  ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B]'
                  : 'bg-[#0F172A] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Todo en modo ciego</span>
            </button>

            {/* View mode toggle */}
            <div className="flex items-center border border-[#24344D] bg-[#0F172A]">
              {(
                [
                  { id: 'cards', label: 'Tarjetas', icon: LayoutGrid },
                  { id: 'list', label: 'Lista', icon: List },
                  { id: 'slides', label: 'Diapositivas', icon: Layers },
                ] as const
              ).map((v) => {
                const Icon = v.icon;
                const active = density === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setDensity(v.id)}
                    aria-pressed={active}
                    title={v.label}
                    className={`min-h-[32px] px-2.5 text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                      active
                        ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                        : 'text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{v.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5 Regrouping Modes */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[10px] font-mono-tabular text-[#889DBB] uppercase tracking-wider mr-1">
              Reagrupar:
            </span>
            {REGROUP_OPTIONS.map((opt) => {
              const active = regroupBy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setRegroupBy(opt.id);
                    setCollapsedGroups({});
                  }}
                  aria-pressed={active}
                  className={`min-h-[30px] px-2.5 border text-[11px] font-medium text-left leading-snug max-w-full transition-colors ${
                    active
                      ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-semibold'
                      : 'bg-[#0F172A] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content + Optional Custom Class Builder */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row [@media(min-height:541px)]:overflow-hidden">
          {/* Grouped Decks List */}
          <div className="flex-1 min-w-0 [@media(min-height:541px)]:overflow-y-auto p-3 sm:p-4 space-y-4">
            {groupedDecks.map(([groupName, decks]) => {
              const collapsed = !!collapsedGroups[groupName];
              const groupSlides = decks.reduce((a, d) => a + d.slides.length, 0);
              return (
                <section key={groupName} className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({
                        ...prev,
                        [groupName]: !prev[groupName],
                      }))
                    }
                    className="w-full flex items-center justify-between gap-2 border-b border-[#24344D] pb-1.5 text-left group"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {collapsed ? (
                        <ChevronRight className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
                      )}
                      <h3 className="text-xs font-semibold text-[#EDF4FC] uppercase tracking-wide leading-snug group-hover:text-[#38BDF8]">
                        {groupName}
                      </h3>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-[#889DBB] shrink-0">
                      {decks.length} {decks.length === 1 ? 'clase' : 'clases'} · {groupSlides} diap.
                    </span>
                  </button>

                  {!collapsed && (
                    <div
                      className={
                        density === 'cards'
                          ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
                          : 'space-y-2'
                      }
                    >
                      {decks.map((deck) => {
                        const isActive = activeClassId === deck.id;
                        const isExpanded = density === 'slides' || expandedDeckId === deck.id;
                        return (
                          <div
                            key={deck.id}
                            className={`min-w-0 overflow-hidden border bg-[#0F172A] flex flex-col justify-between transition-colors ${
                              isActive
                                ? 'border-[#38BDF8]'
                                : 'border-[#24344D] hover:border-[#334A6D]'
                            }`}
                          >
                            <div className="p-3 space-y-1.5 min-w-0">
                              {/* Quiet typographic metadata (no pill clutter) */}
                              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10px] font-mono-tabular text-[#889DBB]">
                                <span className="leading-snug break-words">
                                  {deck.level} · {deck.urgency} · {deck.pedagogy}
                                </span>
                                <span className="inline-flex items-center gap-1 shrink-0 text-[#BAE6FD]">
                                  <Clock className="w-3 h-3" aria-hidden="true" />
                                  {deck.durationMinutes} min
                                </span>
                              </div>

                              <div className="text-sm font-semibold text-[#EDF4FC] leading-snug break-words">
                                {deck.title}
                              </div>

                              {density !== 'list' && (
                                <p className="text-[11px] text-[#CBD9EC] leading-relaxed">
                                  {deck.summary}
                                </p>
                              )}

                              {/* Controls row */}
                              <div className="pt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onLaunchClass(deck, 0, forceBlind, isActive);
                                      onClose();
                                    }}
                                    className="min-h-[32px] px-3 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                                  >
                                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                                    {isActive ? 'Reiniciar' : 'Iniciar clase'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => addDeckToCustom(deck)}
                                    title="Agregar todas sus diapositivas a Mi clase personalizada"
                                    className="min-h-[32px] px-2 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-[#CBD9EC] text-[11px] inline-flex items-center gap-1"
                                  >
                                    <Plus className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                                    <span className="hidden sm:inline">Sumar</span>
                                  </button>
                                </div>

                                {density !== 'slides' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedDeckId((curr) =>
                                        curr === deck.id ? null : deck.id
                                      )
                                    }
                                    className="min-h-[30px] px-2 text-[11px] text-[#889DBB] hover:text-[#38BDF8] inline-flex items-center gap-1"
                                  >
                                    <span>{deck.slides.length} diapositivas</span>
                                    {isExpanded ? (
                                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                    ) : (
                                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Expandable Slide Breakdown */}
                            {isExpanded && (
                              <div className="border-t border-[#24344D] bg-[#0B1220] divide-y divide-[#24344D]/60">
                                {deck.slides.map((slide, sIdx) => {
                                  const inCustom = customSlides.some((c) => c.id === slide.id);
                                  return (
                                    <div
                                      key={slide.id}
                                      className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] hover:bg-[#131E33]/60"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onLaunchClass(deck, sIdx, forceBlind);
                                          onClose();
                                        }}
                                        className="flex-1 min-w-0 text-left flex items-center gap-2"
                                        title="Abrir directamente esta diapositiva en la pizarra"
                                      >
                                        <span className="font-mono-tabular text-[10px] text-[#38BDF8] w-4 shrink-0">
                                          {sIdx + 1}.
                                        </span>
                                        <span className="text-[#EDF4FC] font-medium leading-snug">
                                          {slide.title}
                                        </span>
                                        <span className="text-[10px] font-mono-tabular text-[#889DBB] shrink-0 hidden sm:inline">
                                          · {getSlideKindLabel(slide)}
                                          {slide.blindMode ? ' · Ciego' : ''}
                                          {slide.autoMarching ? ` · Compás ${slide.autoMarching}` : ''}
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          addSlideToCustom(slide);
                                          setShowBuilder(true);
                                        }}
                                        disabled={inCustom}
                                        title={
                                          inCustom
                                            ? 'Ya está en Mi clase'
                                            : 'Añadir diapositiva a Mi clase'
                                        }
                                        className="min-h-[26px] px-1.5 border border-[#24344D] bg-[#0F172A] text-[10px] text-[#CBD9EC] hover:border-[#38BDF8] disabled:opacity-40 shrink-0"
                                      >
                                        {inCustom ? '✓' : '+'}
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}

            {groupedDecks.length === 0 && (
              <div className="border border-[#24344D] bg-[#0B1220] p-6 text-center text-xs text-[#889DBB]">
                No se encontraron clases para "{query}".
              </div>
            )}
          </div>

          {/* Custom Regrouped Class Builder Drawer */}
          {showBuilder && (
            <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-[#24344D] bg-[#0B1220] flex flex-col shrink-0 [@media(min-height:541px)]:max-h-[42dvh] md:max-h-none">
              <div className="px-3 py-2.5 border-b border-[#24344D] bg-[#0F172A] flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#EDF4FC]">
                  Reagrupar Mi clase ({customSlides.length})
                </div>
                {customSlides.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCustomSlides([])}
                    className="text-[10px] text-[#E34F55] hover:underline"
                  >
                    Vaciar
                  </button>
                )}
              </div>

              <div className="p-2.5 border-b border-[#24344D]">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Título de tu clase"
                  className="w-full min-h-[32px] px-2.5 bg-[#0F172A] border border-[#24344D] text-xs text-[#EDF4FC] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                {customSlides.length === 0 ? (
                  <div className="text-[11px] text-[#889DBB] leading-relaxed p-2 border border-dashed border-[#24344D]">
                    Toca <strong className="text-[#38BDF8]">+ Sumar</strong> en cualquier clase o diapositiva para combinar y reordenar tu propia sesión interactiva.
                  </div>
                ) : (
                  customSlides.map((s, idx) => (
                    <div
                      key={`${s.id}_${idx}`}
                      className="border border-[#24344D] bg-[#0F172A] px-2 py-1.5 flex items-center gap-1.5 text-[11px]"
                    >
                      <span className="font-mono-tabular text-[10px] text-[#38BDF8] w-4 shrink-0">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[#EDF4FC] font-medium leading-snug">{s.title}</div>
                        <div className="text-[10px] text-[#889DBB] leading-snug">
                          {getSlideKindLabel(s)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => moveCustomSlide(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Subir diapositiva"
                        className="p-1 text-[#889DBB] hover:text-[#EDF4FC] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCustomSlide(idx, 1)}
                        disabled={idx === customSlides.length - 1}
                        aria-label="Bajar diapositiva"
                        className="p-1 text-[#889DBB] hover:text-[#EDF4FC] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCustomSlide(idx)}
                        aria-label="Quitar diapositiva"
                        className="p-1 text-[#889DBB] hover:text-[#E34F55]"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2.5 border-t border-[#24344D] bg-[#0F172A]">
                <button
                  type="button"
                  onClick={launchCustomClass}
                  disabled={customSlides.length === 0}
                  className="w-full min-h-[36px] bg-[#38BDF8] hover:bg-[#0EA5E9] disabled:opacity-40 text-[#061221] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Iniciar Mi clase ({customSlides.length})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
