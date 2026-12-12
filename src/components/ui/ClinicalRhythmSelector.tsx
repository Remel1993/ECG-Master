import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search } from 'lucide-react';
import { MEGA_CATEGORY_META } from '../../data/bibliography';
import { RHYTHM_CATALOG, getRhythmById } from '../../data/rhythms';
import { MegaCategoryId, RhythmId } from '../../types/ecg';
import { searchRhythmsSmart } from '../../utils/rhythmSearch';

interface ClinicalRhythmSelectorProps {
  id?: string;
  label?: string;
  value: RhythmId;
  onChange: (rhythmId: RhythmId) => void;
  compact?: boolean;
}

export const ClinicalRhythmSelector: React.FC<ClinicalRhythmSelectorProps> = ({
  id,
  label = 'Modelo de Ritmo / Trazo ECG',
  value,
  onChange,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [megaCategory, setMegaCategory] = useState<'all' | MegaCategoryId>('all');
  const [query, setQuery] = useState('');
  const barRef = useRef<HTMLDivElement>(null);
  const pendingTopRef = useRef<number | null>(null);

  const activeRhythm = useMemo(() => getRhythmById(value), [value]);

  const filtered = useMemo(() => {
    const base =
      megaCategory === 'all'
        ? RHYTHM_CATALOG
        : RHYTHM_CATALOG.filter((r) => r.megaCategory === megaCategory);
    const trimmed = query.trim();
    if (!trimmed) return base;
    return searchRhythmsSmart(trimmed, base).map((hit) => hit.rhythm);
  }, [megaCategory, query]);

  const activeCatalogIdx = useMemo(
    () => Math.max(0, RHYTHM_CATALOG.findIndex((r) => r.id === value)),
    [value]
  );

  useLayoutEffect(() => {
    const prevTop = pendingTopRef.current;
    if (prevTop === null) return;
    pendingTopRef.current = null;
    if (typeof window === 'undefined' || !barRef.current) return;
    const nextTop = barRef.current.getBoundingClientRect().top;
    const deltaY = nextTop - prevTop;
    if (Math.abs(deltaY) > 0.5) {
      window.scrollBy(0, deltaY);
    }
  }, [value]);

  const stepRhythm = (delta: -1 | 1) => {
    if (barRef.current) {
      pendingTopRef.current = barRef.current.getBoundingClientRect().top;
    }
    const list = filtered.length > 0 ? filtered : RHYTHM_CATALOG;
    const idxInList = list.findIndex((r) => r.id === value);
    if (idxInList === -1) {
      onChange(list[0].id);
      return;
    }
    const nextIdx = (idxInList + delta + list.length) % list.length;
    onChange(list[nextIdx].id);
  };

  return (
    <div className="space-y-1.5 [overflow-anchor:none]" id={id}>
      {label && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#889DBB]">{label}</span>
          <span className="text-[11px] font-mono-tabular text-[#BAE6FD]">
            {activeCatalogIdx + 1} / {RHYTHM_CATALOG.length} patrones
          </span>
        </div>
      )}

      <div
        ref={barRef}
        className={`w-full flex items-stretch bg-[#0B1220] border divide-x divide-[#24344D] rounded-sm transition-colors ${
          open ? 'border-[#BAE6FD]' : 'border-[#24344D]'
        }`}
      >
        <button
          type="button"
          onClick={() => stepRhythm(-1)}
          aria-label="Anterior patrón"
          title="Anterior patrón"
          className="px-2.5 sm:px-3 bg-[#131E33] flex items-center justify-center text-[#EDF4FC] hover:text-[#38BDF8] hover:bg-[#1B2942] transition-colors shrink-0"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          title={`${activeRhythm.name} (${activeRhythm.subcategory ?? activeRhythm.category})`}
          className={`flex-1 min-w-0 text-left hover:bg-[#131E33] transition-colors flex items-center justify-between gap-2 ${
            compact ? 'min-h-[38px] px-2.5 py-1.5' : 'min-h-[44px] px-3 py-2'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-xs font-semibold text-[#38BDF8] leading-snug whitespace-normal break-words">
              {activeRhythm.name}
            </div>
            <div className="text-[11px] font-mono-tabular text-[#889DBB] leading-snug whitespace-normal break-words">
              {activeRhythm.subcategory ?? activeRhythm.category} · {activeRhythm.level} · {activeRhythm.rateRange}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono-tabular text-[#BAE6FD]">
            <span className="hidden sm:inline">{open ? 'Cerrar' : 'Elegir trazo'}</span>
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>

        <button
          type="button"
          onClick={() => stepRhythm(1)}
          aria-label="Siguiente patrón"
          title="Siguiente patrón"
          className="px-2.5 sm:px-3 bg-[#131E33] flex items-center justify-center text-[#EDF4FC] hover:text-[#38BDF8] hover:bg-[#1B2942] transition-colors shrink-0"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Inline embedded console drawer — zero mobile/OS native modals */}
      {open && (
        <div className="border border-[#24344D] bg-[#0B1220] divide-y divide-[#24344D]">
          <div className="p-2 bg-[#0F172A] space-y-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#889DBB] absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar trazo o criterio (QRS ancho irregular, Wellens, WPW, DDD)"
                aria-label="Filtrar trazos electrocardiográficos"
                className="w-full min-h-[34px] pl-8 pr-2.5 py-1 bg-[#080E1A] border border-[#24344D] text-xs text-[#EDF4FC] focus:outline-none focus:border-[#BAE6FD] rounded-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 pb-0.5">
              <button
                type="button"
                onClick={() => setMegaCategory('all')}
                className={`px-2 py-1 text-[11px] font-medium border text-left leading-snug max-w-full transition-colors rounded-sm ${
                  megaCategory === 'all'
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#080E1A] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                Todos ({RHYTHM_CATALOG.length})
              </button>
              {MEGA_CATEGORY_META.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMegaCategory(cat.id)}
                  className={`px-2 py-1 text-[11px] font-medium border text-left leading-snug max-w-full transition-colors rounded-sm ${
                    megaCategory === cat.id
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#080E1A] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  {cat.code} · {cat.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[min(284px,46dvh)] overflow-y-auto divide-y divide-[#24344D]">
            {filtered.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#889DBB]">
                No hay trazos que coincidan con &ldquo;{query}&rdquo;.
              </div>
            ) : (
              filtered.map((r) => {
                const isSelected = r.id === value;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      onChange(r.id);
                      setOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 transition-colors flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#1B2942] border-l-2 border-l-[#38BDF8]'
                        : 'hover:bg-[#131E33]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div
                        className={`text-xs font-semibold leading-snug break-words ${
                          isSelected ? 'text-[#38BDF8]' : 'text-[#EDF4FC]'
                        }`}
                      >
                        {r.name}
                      </div>
                      <div className="text-[11px] text-[#889DBB] leading-snug">
                        {r.characteristics[0]}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-[#BAE6FD] shrink-0 pt-0.5">
                      {r.level}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
