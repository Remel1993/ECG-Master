import React, { useMemo, useState } from 'react';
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

  const stepRhythm = (delta: -1 | 1) => {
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
    <div className="space-y-1.5" id={id}>
      {label && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[#839BA8]">{label}</span>
          <span className="text-[11px] font-mono-tabular text-[#38BDF8]">
            {activeCatalogIdx + 1} / {RHYTHM_CATALOG.length} patrones
          </span>
        </div>
      )}

      <div
        className={`w-full flex items-stretch bg-[#050A0E] border divide-x divide-[#192A37] rounded-sm transition-colors ${
          open ? 'border-[#38BDF8]' : 'border-[#192A37]'
        }`}
      >
        <button
          type="button"
          onClick={() => stepRhythm(-1)}
          aria-label="Anterior patrón"
          title="Anterior patrón"
          className="px-2.5 sm:px-3 bg-[#0A131A] flex items-center justify-center text-[#E6EFF4] hover:text-[#00F068] hover:bg-[#0F1B24] transition-colors shrink-0"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`flex-1 min-w-0 text-left hover:bg-[#0A131A] transition-colors flex items-center justify-between gap-2 ${
            compact ? 'min-h-[38px] px-2.5 py-1.5' : 'min-h-[44px] px-3 py-2'
          }`}
        >
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-semibold text-[#00F068] leading-snug break-words">
              {activeRhythm.name}
            </div>
            <div className="text-[11px] font-mono-tabular text-[#839BA8] leading-snug break-words">
              {activeRhythm.subcategory ?? activeRhythm.category} · {activeRhythm.level} · {activeRhythm.rateRange}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono-tabular text-[#38BDF8]">
            <span className="hidden sm:inline">{open ? 'Cerrar' : 'Elegir trazo'}</span>
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>

        <button
          type="button"
          onClick={() => stepRhythm(1)}
          aria-label="Siguiente patrón"
          title="Siguiente patrón"
          className="px-2.5 sm:px-3 bg-[#0A131A] flex items-center justify-center text-[#E6EFF4] hover:text-[#00F068] hover:bg-[#0F1B24] transition-colors shrink-0"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Inline embedded console drawer — zero mobile/OS native modals */}
      {open && (
        <div className="border border-[#192A37] bg-[#050A0E] divide-y divide-[#192A37]">
          <div className="p-2 bg-[#070E14] space-y-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#839BA8] absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar trazo o criterio (QRS ancho irregular, Wellens, WPW, DDD...)"
                aria-label="Filtrar trazos electrocardiográficos"
                className="w-full min-h-[34px] pl-8 pr-2.5 py-1 bg-[#03080C] border border-[#192A37] text-xs text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setMegaCategory('all')}
                className={`px-2 py-1 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors rounded-sm ${
                  megaCategory === 'all'
                    ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
                    : 'bg-[#03080C] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
                }`}
              >
                Todos ({RHYTHM_CATALOG.length})
              </button>
              {MEGA_CATEGORY_META.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMegaCategory(cat.id)}
                  className={`px-2 py-1 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors rounded-sm ${
                    megaCategory === cat.id
                      ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
                      : 'bg-[#03080C] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
                  }`}
                >
                  {cat.code} · {cat.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[284px] overflow-y-auto divide-y divide-[#192A37]">
            {filtered.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#839BA8]">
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
                        ? 'bg-[#0F1B24] border-l-2 border-l-[#00F068]'
                        : 'hover:bg-[#0A131A]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div
                        className={`text-xs font-semibold leading-snug break-words ${
                          isSelected ? 'text-[#00F068]' : 'text-[#E6EFF4]'
                        }`}
                      >
                        {r.name}
                      </div>
                      <div className="text-[11px] text-[#839BA8] leading-snug">
                        {r.characteristics[0]}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-[#38BDF8] shrink-0 pt-0.5">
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
