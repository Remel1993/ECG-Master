import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Compass,
  HeartPulse,
  Images,
  Layers,
  ListChecks,
  Maximize2,
  Minimize2,
  Pin,
  RotateCcw,
  Ruler,
  Search,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { ClinicalAnatomyAtlas } from './ClinicalAnatomyAtlas';
import { EcgWaveMeasurementsCard } from './EcgWaveMeasurementsCard';
import { HexaxialAxisCard } from './HexaxialAxisCard';
import { MedicalPlateVisual } from './MedicalPlateVisual';
import { BIBLIOGRAPHY_ATLAS_PLATES } from '../../data/bibliography';
import {
  CRITERIA_CATEGORY_OPTIONS as CATEGORY_OPTIONS,
  CRITERIA_LIBRARY,
  CriteriaCategory,
  MiniWaveformDiagram,
  PinnedCriteriaWidget,
} from './ClinicalCriteriaCatalog';
import {
  ATLAS_SECTIONS,
  AtlasSectionId,
  VISUAL_ATLAS_CATALOG,
} from '../../data/visualAtlases';

export { PinnedCriteriaWidget };
export type { CriteriaCategory };

export type ReferencePanelTab = 'criteria' | 'hexaxial' | 'atlas' | 'measures';

export type BoardWidgetKind =
  | 'hexaxial'
  | 'electrodes'
  | 'conduction'
  | 'heart3d'
  | 'measures'
  | 'criteria_card'
  | 'fundamental_atlas'
  | 'rhythm_guide'
  | 'hd_plate';

export interface BoardWidgetRequest {
  kind: BoardWidgetKind;
  title: string;
  criteriaId?: string;
  atlasId?: string;
  plateKey?: string;
}



interface WhiteboardReferencePanelProps {
  activeTab: ReferencePanelTab;
  onChangeTab: (tab: ReferencePanelTab) => void;
  initialCategory?: CriteriaCategory;
  splitPercent: number;
  onSetSplitPercent: (pct: number) => void;
  onPinToBoard?: (req: BoardWidgetRequest) => void;
  onSelectBoardBg?: (kind: 'atlas_electrodes' | 'atlas_conduction' | 'atlas_hexaxial' | 'upload') => void;
  onSelectPlateBg?: (plateKey: string) => void;
  onClose: () => void;
  fullscreen?: boolean;
}

export const WhiteboardReferencePanel: React.FC<WhiteboardReferencePanelProps> = ({
  activeTab,
  onChangeTab,
  initialCategory,
  splitPercent,
  onSetSplitPercent,
  onPinToBoard,
  onSelectBoardBg,
  onSelectPlateBg,
  onClose,
}) => {
  const [category, setCategory] = useState<CriteriaCategory>(initialCategory ?? 'all');
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    bav2_m1: true,
    brdhh: true,
    hbai: true,
  });
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [atlasQuery, setAtlasQuery] = useState('');
  const [atlasSection, setAtlasSection] = useState<'all' | AtlasSectionId>('all');
  const [plateQuery, setPlateQuery] = useState('');
  const [plateFilter, setPlateFilter] = useState<'all' | 'pathology'>('all');

  React.useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  const filteredPlates = useMemo(() => {
    const q = plateQuery.trim().toLowerCase();
    return BIBLIOGRAPHY_ATLAS_PLATES.filter((plate) => {
      if (plateFilter === 'pathology' && !plate.isPathology) return false;
      if (!q) return true;
      return (
        plate.title.toLowerCase().includes(q) ||
        plate.subtitle.toLowerCase().includes(q) ||
        plate.category.toLowerCase().includes(q) ||
        plate.caption.toLowerCase().includes(q) ||
        (plate.ecgHallmarks?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [plateFilter, plateQuery]);

  const filteredAtlases = useMemo(() => {
    const q = atlasQuery.trim().toLowerCase();
    return VISUAL_ATLAS_CATALOG.filter((atlas) => {
      if (atlasSection !== 'all' && atlas.sectionId !== atlasSection) return false;
      if (!q) return true;
      return (
        atlas.title.toLowerCase().includes(q) ||
        atlas.subtitle.toLowerCase().includes(q) ||
        atlas.summary.toLowerCase().includes(q) ||
        atlas.sectionTitle.toLowerCase().includes(q) ||
        atlas.difficulty.toLowerCase().includes(q) ||
        atlas.hotspots.some((h) => h.label.toLowerCase().includes(q)) ||
        String(atlas.number) === q
      );
    });
  }, [atlasSection, atlasQuery]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CRITERIA_LIBRARY.filter((card) => {
      if (category !== 'all' && card.category !== category) return false;
      if (!q) return true;
      return (
        card.title.toLowerCase().includes(q) ||
        card.subtitle.toLowerCase().includes(q) ||
        card.categoryLabel.toLowerCase().includes(q) ||
        card.keyMetric.toLowerCase().includes(q) ||
        card.leads.toLowerCase().includes(q) ||
        card.criteria.some((c) => c.toLowerCase().includes(q)) ||
        card.pearl.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const checkedCount = useMemo(
    () => Object.values(checkedItems).filter(Boolean).length,
    [checkedItems]
  );

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCheck = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <aside
      aria-label="Panel de referencia clínica interactivo"
      className="bg-[#0F172A] flex flex-col overflow-hidden h-full w-full min-w-0"
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 bg-[#131E33] border-b border-[#24344D] flex items-center justify-between gap-1.5 shrink-0">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#EDF4FC] leading-snug">
            Panel interactivo
          </div>
          <div className="text-[10px] text-[#889DBB] leading-snug hidden sm:block">
            Arrastra el divisor para deslizar
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {[35, 50, 70].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => onSetSplitPercent(pct)}
              title={`Ajustar panel al ${pct}%`}
              className={`hidden sm:inline-flex min-h-[26px] px-1.5 border text-[10px] font-mono-tabular items-center transition-colors ${
                Math.abs(splitPercent - pct) <= 4
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
              }`}
            >
              {pct}%
            </button>
          ))}
          <button
            type="button"
            onClick={() => onSetSplitPercent(splitPercent >= 62 ? 42 : 76)}
            aria-label={splitPercent >= 62 ? 'Reducir panel' : 'Ampliar panel'}
            title={splitPercent >= 62 ? 'Reducir panel' : 'Ampliar panel'}
            className="sm:hidden min-h-[28px] px-1.5 border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC] inline-flex items-center"
          >
            {splitPercent >= 62 ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de referencia"
            className="min-h-[28px] px-1.5 border border-[#24344D] bg-[#0B1220] hover:border-[#E34F55] text-[#889DBB] hover:text-[#E34F55] inline-flex items-center"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mode tabs (compact icon-above-label on narrow widths so text never clips!) */}
      <div className="grid grid-cols-4 border-b border-[#24344D] bg-[#0B1220] shrink-0">
        {(
          [
            { id: 'criteria', label: 'Criterios', icon: BookOpen },
            { id: 'hexaxial', label: 'Hexaxial', icon: Compass },
            { id: 'atlas', label: 'Atlas', icon: HeartPulse },
            { id: 'measures', label: 'Medidas', icon: Ruler },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              aria-pressed={active}
              title={t.label}
              className={`min-h-[40px] px-0.5 py-1 text-[9px] sm:text-[10px] font-medium flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 border-b-2 transition-colors min-w-0 ${
                active
                  ? 'border-[#38BDF8] bg-[#131E33] text-[#38BDF8]'
                  : 'border-transparent text-[#889DBB] hover:text-[#EDF4FC] hover:bg-[#0F172A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="max-w-full leading-tight text-center">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {activeTab === 'criteria' && (
          <>
            {onPinToBoard && (
              <button
                type="button"
                onClick={() =>
                  onPinToBoard({
                    kind: 'rhythm_guide',
                    title: 'Laminilla · Lectura del Ritmo',
                  })
                }
                className="w-full min-h-[34px] px-2.5 py-1 border border-[#38BDF8]/70 bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center justify-between gap-2 transition-colors text-left"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <ListChecks className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                  <span className="leading-snug">Laminilla · Lectura del Ritmo (7 pasos)</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-[#38BDF8] shrink-0">
                  <Pin className="w-3 h-3" aria-hidden="true" />
                  Sacar
                </span>
              </button>
            )}

            {/* Search input */}
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#889DBB] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar: HBAI, BRDHH, Mobitz, Sgarbossa, WPW..."
                className="w-full min-h-[34px] pl-8 pr-8 bg-[#0B1220] border border-[#24344D] text-xs text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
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

            {/* Category filter strip */}
            <div className="flex flex-wrap gap-1">
              {CATEGORY_OPTIONS.map((opt) => {
                const active = category === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCategory(opt.id)}
                    aria-pressed={active}
                    className={`min-h-[28px] px-2 py-0.5 border text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Result count & checklist reset */}
            <div className="flex items-center justify-between text-[10px] text-[#889DBB] px-0.5">
              <span>
                {filteredCards.length}{' '}
                {filteredCards.length === 1 ? 'cuadro clínico' : 'cuadros clínicos'}
                {checkedCount > 0 ? ` · ${checkedCount} marcados` : ''}
              </span>
              {checkedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setCheckedItems({})}
                  className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reiniciar check
                </button>
              )}
            </div>

            {/* Criteria Cards */}
            <div className="space-y-2">
              {filteredCards.map((card) => {
                const isOpen = !!expandedIds[card.id] || query.trim().length > 0;
                const cardChecked = card.criteria.reduce(
                  (acc, _, idx) => acc + (checkedItems[`${card.id}_${idx}`] ? 1 : 0),
                  0
                );
                return (
                  <div
                    key={card.id}
                    className="border border-[#24344D] bg-[#131E33] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleExpand(card.id)}
                      aria-expanded={isOpen}
                      className="w-full px-3 py-2 text-left flex items-start justify-between gap-2 hover:bg-[#1B2942] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] text-[#889DBB] font-mono-tabular leading-snug">
                          {card.categoryLabel} · {card.leads}
                          {cardChecked > 0 ? ` · ${cardChecked}/${card.criteria.length}` : ''}
                        </div>
                        <div className="text-xs font-semibold text-[#EDF4FC] leading-snug">
                          {card.title}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#38BDF8] mt-0.5">
                          {card.keyMetric}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#889DBB] shrink-0 mt-1" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#889DBB] shrink-0 mt-1" aria-hidden="true" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-3 pb-3 pt-1.5 border-t border-[#24344D] space-y-2 bg-[#0F172A]">
                        <div className="text-[11px] text-[#889DBB]">{card.subtitle}</div>
                        {card.diagram && <MiniWaveformDiagram kind={card.diagram} />}

                        <ul className="space-y-1.5">
                          {card.criteria.map((line, idx) => {
                            const key = `${card.id}_${idx}`;
                            const checked = !!checkedItems[key];
                            return (
                              <li key={key}>
                                <button
                                  type="button"
                                  onClick={() => toggleCheck(key)}
                                  className="w-full text-left flex items-start gap-2 text-[11px] leading-snug group"
                                >
                                  {checked ? (
                                    <CheckSquare
                                      className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Square
                                      className="w-3.5 h-3.5 text-[#647A99] group-hover:text-[#CBD9EC] shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span
                                    className={
                                      checked
                                        ? 'text-[#BAE6FD] font-medium'
                                        : 'text-[#CBD9EC]'
                                    }
                                  >
                                    {line}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>

                        <div className="border-l-2 border-[#F59E0B] pl-2.5 py-1 text-[11px] text-[#CBD9EC] bg-[#0B1220]/60">
                          <span className="text-[#F59E0B] font-semibold">Perla: </span>
                          {card.pearl}
                        </div>

                        {onPinToBoard && (
                          <button
                            type="button"
                            onClick={() =>
                              onPinToBoard({
                                kind: 'criteria_card',
                                title: card.title,
                                criteriaId: card.id,
                              })
                            }
                            className="w-full min-h-[30px] px-2.5 border border-[#38BDF8]/70 bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            <span>Sacar a la pizarra</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredCards.length === 0 && (
                <div className="border border-[#24344D] bg-[#0B1220] p-4 text-center text-xs text-[#889DBB]">
                  No se encontraron criterios para "{query}".
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'hexaxial' && (
          <div className="space-y-2">
            {(onPinToBoard || onSelectBoardBg) && (
              <div className="flex items-center gap-1.5">
                {onPinToBoard && (
                  <button
                    type="button"
                    onClick={() =>
                      onPinToBoard({
                        kind: 'hexaxial',
                        title: 'Sistema Hexaxial (Bailey)',
                      })
                    }
                    className="flex-1 min-h-[34px] px-2.5 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="leading-tight text-center">Sacar Hexaxial</span>
                  </button>
                )}
                {onSelectBoardBg && (
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('atlas_hexaxial')}
                    className="min-h-[34px] px-2.5 border border-[#38BDF8]/70 bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center justify-center gap-1 shrink-0 transition-colors"
                  >
                    <span>Fondo completo</span>
                  </button>
                )}
              </div>
            )}
            <HexaxialAxisCard />
          </div>
        )}

        {activeTab === 'atlas' && (
          <div className="space-y-2.5">
            {onPinToBoard && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'heart3d',
                      title: 'Corazón 3D · Territorios',
                    })
                  }
                  className="min-h-[32px] px-2.5 py-1 bg-[#20D69A] hover:bg-[#1BC08A] text-[#051812] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Pin className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span className="leading-tight text-center">Sacar Corazón 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'electrodes',
                      title: 'Atlas · Electrodos 12D',
                    })
                  }
                  className="min-h-[32px] px-2.5 py-1 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Pin className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span className="leading-tight text-center">Sacar Electrodos</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'conduction',
                      title: 'Atlas · Conducción',
                    })
                  }
                  className="min-h-[32px] px-2.5 py-1 border border-[#38BDF8] bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Pin className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span className="leading-tight text-center">Sacar Conducción</span>
                </button>
              </div>
            )}

            {onSelectBoardBg && (
              <div className="border border-[#24344D] bg-[#0B1220] p-2 space-y-1.5">
                <div className="text-[10px] font-semibold text-[#889DBB]">
                  O usar lámina como fondo completo de la pizarra:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('atlas_electrodes')}
                    className="min-h-[28px] px-2 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-medium text-[#CBD9EC] hover:text-[#38BDF8] leading-tight text-center"
                  >
                    Electrodos
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('atlas_conduction')}
                    className="min-h-[28px] px-2 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-medium text-[#CBD9EC] hover:text-[#38BDF8] leading-tight text-center"
                  >
                    Conducción
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('atlas_hexaxial')}
                    className="min-h-[28px] px-2 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-medium text-[#CBD9EC] hover:text-[#38BDF8] leading-tight text-center"
                  >
                    Hexaxial 360°
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectBoardBg('upload')}
                    className="min-h-[28px] px-2 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-medium text-[#BAE6FD] inline-flex items-center justify-center gap-1 leading-tight text-center"
                  >
                    <Upload className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Subir img</span>
                  </button>
                </div>
              </div>
            )}

            {/* Catalog of all 24 High-Resolution Medical & Pathology Plates */}
            <div className="border border-[#38BDF8]/40 bg-[#131E33] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#EDF4FC] inline-flex items-center gap-1.5">
                    <Images className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                    <span className="leading-snug">
                      {BIBLIOGRAPHY_ATLAS_PLATES.length} Láminas Médicas HD y Patologías
                    </span>
                  </div>
                  <div className="text-[10px] text-[#889DBB]">
                    Úsalas como tarjeta flotante o fondo completo para dibujar en vivo
                  </div>
                </div>
                <span className="px-1.5 py-0.5 bg-[#0B1220] border border-[#24344D] text-[10px] font-mono-tabular text-[#38BDF8] shrink-0">
                  {filteredPlates.length}/{BIBLIOGRAPHY_ATLAS_PLATES.length}
                </span>
              </div>

              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#889DBB] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={plateQuery}
                  onChange={(e) => setPlateQuery(e.target.value)}
                  placeholder="Buscar lámina: pericarditis, TEP, WPW, Brugada, hiperK..."
                  className="w-full min-h-[30px] pl-7 pr-7 bg-[#0B1220] border border-[#24344D] text-[11px] text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
                />
                {plateQuery && (
                  <button
                    type="button"
                    onClick={() => setPlateQuery('')}
                    aria-label="Limpiar búsqueda de láminas"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#889DBB] hover:text-[#EDF4FC]"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setPlateFilter('all')}
                  className={`min-h-[24px] px-2 border text-[10px] font-medium transition-colors ${
                    plateFilter === 'all'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  Todas ({BIBLIOGRAPHY_ATLAS_PLATES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPlateFilter('pathology')}
                  className={`min-h-[24px] px-2 border text-[10px] font-medium transition-colors ${
                    plateFilter === 'pathology'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  Patologías ({BIBLIOGRAPHY_ATLAS_PLATES.filter((p) => p.isPathology).length})
                </button>
              </div>

              <div className="max-h-[300px] overflow-y-auto space-y-1.5 pr-0.5">
                {filteredPlates.map((plate) => (
                  <div
                    key={plate.key}
                    className="border border-[#24344D] bg-[#0B1220] p-1.5 flex items-center gap-2 hover:border-[#38BDF8]/60 transition-colors"
                  >
                    <div className="w-20 aspect-video shrink-0 border border-[#24344D] bg-[#08100E] overflow-hidden">
                      <MedicalPlateVisual
                        plateKey={plate.key}
                        alt={plate.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="text-[9px] font-mono-tabular uppercase tracking-wide text-[#38BDF8] leading-snug">
                          {plate.category}
                        </span>
                        {plate.format === 'vector' && (
                          <span className="px-1 bg-[#131E33] border border-[#24344D] text-[8px] font-mono-tabular text-[#BAE6FD]">
                            SVG HD
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-[#EDF4FC] leading-snug">
                        {plate.title}
                      </div>
                      <div className="text-[9px] text-[#889DBB] leading-snug">
                        {plate.ecgHallmarks ?? plate.subtitle}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0">
                      {onPinToBoard && (
                        <button
                          type="button"
                          onClick={() =>
                            onPinToBoard({
                              kind: 'hd_plate',
                              title: plate.title,
                              plateKey: plate.key,
                            })
                          }
                          title={`Sacar "${plate.title}" como tarjeta flotante`}
                          className="min-h-[24px] px-2 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          <Pin className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Sacar</span>
                        </button>
                      )}
                      {onSelectPlateBg && (
                        <button
                          type="button"
                          onClick={() => onSelectPlateBg(plate.key)}
                          title={`Usar "${plate.title}" como fondo completo de la pizarra`}
                          className="min-h-[24px] px-2 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[#BAE6FD] hover:text-[#38BDF8] text-[10px] font-medium inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          <Layers className="w-2.5 h-2.5" aria-hidden="true" />
                          <span>Fondo</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {filteredPlates.length === 0 && (
                  <div className="py-4 text-center text-[11px] text-[#889DBB]">
                    No se encontraron láminas con &ldquo;{plateQuery}&rdquo;.
                  </div>
                )}
              </div>
            </div>

            {/* Catalog of all 20 Fundamentos Visuales Atlases */}
            <div className="border border-[#24344D] bg-[#131E33] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-[#EDF4FC]">
                    20 Atlas Visuales de Electrocardiografía
                  </div>
                  <div className="text-[10px] text-[#889DBB]">
                    Anatomía, trazado, eje, vectores, ondas y errores técnicos
                  </div>
                </div>
                <span className="px-1.5 py-0.5 bg-[#0B1220] border border-[#24344D] text-[10px] font-mono-tabular text-[#38BDF8] shrink-0">
                  {filteredAtlases.length}/20
                </span>
              </div>

              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#889DBB] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={atlasQuery}
                  onChange={(e) => setAtlasQuery(e.target.value)}
                  placeholder="Buscar atlas: Wiggers, coronarias, hexaxial, P, QRS..."
                  className="w-full min-h-[30px] pl-7 pr-7 bg-[#0B1220] border border-[#24344D] text-[11px] text-[#EDF4FC] placeholder:text-[#647A99] focus:outline-none focus:border-[#38BDF8]"
                />
                {atlasQuery && (
                  <button
                    type="button"
                    onClick={() => setAtlasQuery('')}
                    aria-label="Limpiar búsqueda de atlas"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#889DBB] hover:text-[#EDF4FC]"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setAtlasSection('all')}
                  className={`min-h-[24px] px-2 border text-[10px] font-medium transition-colors ${
                    atlasSection === 'all'
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  Todos
                </button>
                {ATLAS_SECTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setAtlasSection(sec.id)}
                    className={`min-h-[24px] px-2 border text-[10px] font-medium transition-colors ${
                      atlasSection === sec.id
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                    }`}
                  >
                    {sec.id}. {sec.shortTitle}
                  </button>
                ))}
              </div>

              <div className="max-h-[280px] overflow-y-auto space-y-1.5 pr-0.5">
                {filteredAtlases.map((atlas) => (
                  <div
                    key={atlas.id}
                    className="border border-[#24344D] bg-[#0B1220] p-2 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-mono-tabular font-bold text-[#38BDF8]">
                          #{atlas.number.toString().padStart(2, '0')}
                        </span>
                        <span className="text-[11px] font-semibold text-[#EDF4FC] leading-tight">
                          {atlas.title}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#889DBB] mt-0.5 leading-snug">
                        {atlas.subtitle}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="px-1.5 py-0.5 border border-[#24344D] bg-[#0F172A] text-[9px] font-mono-tabular text-[#CBD9EC]">
                          {atlas.difficulty}
                        </span>
                        <span className="text-[9px] font-mono-tabular text-[#E5B85C] leading-snug">
                          {atlas.hotspots.length} puntos · {atlas.ecgExamples.length} trazados
                        </span>
                      </div>
                    </div>
                    {onPinToBoard && (
                      <button
                        type="button"
                        onClick={() =>
                          onPinToBoard({
                            kind: 'fundamental_atlas',
                            title: `Atlas ${atlas.number} · ${atlas.title}`,
                            atlasId: atlas.id,
                          })
                        }
                        title={`Sacar "${atlas.title}" a la pizarra`}
                        className="shrink-0 min-h-[28px] px-2 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-[10px] font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        <Pin className="w-3 h-3" aria-hidden="true" />
                        Sacar
                      </button>
                    )}
                  </div>
                ))}
                {filteredAtlases.length === 0 && (
                  <div className="py-4 text-center text-[11px] text-[#889DBB]">
                    No se encontraron atlas con "{atlasQuery}".
                  </div>
                )}
              </div>
            </div>

            <ClinicalAnatomyAtlas initialTab="electrodes" />
          </div>
        )}

        {activeTab === 'measures' && (
          <div className="space-y-2">
            {onPinToBoard && (
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'rhythm_guide',
                      title: 'Laminilla · Lectura del Ritmo',
                    })
                  }
                  className="w-full min-h-[34px] px-3 border border-[#38BDF8] bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 text-[#38BDF8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ListChecks className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span>Sacar Laminilla · Lectura del Ritmo</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onPinToBoard({
                      kind: 'measures',
                      title: 'Medidas P–QRS–T',
                    })
                  }
                  className="w-full min-h-[34px] px-3 bg-[#38BDF8] hover:bg-[#0EA5E9] text-[#061221] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sacar Medidas a la pizarra</span>
                </button>
              </div>
            )}
            <EcgWaveMeasurementsCard />
          </div>
        )}
      </div>
    </aside>
  );
};
