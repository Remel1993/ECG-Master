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
          <span className="text-[#8FA89F]">{label}</span>
          <span className="text-[11px] font-mono-tabular text-[#B8F3D9]">
            {activeCatalogIdx + 1} / {RHYTHM_CATALOG.length} patrones
          </span>
        </div>
      )}

      <div
        className={`w-full flex items-stretch bg-[#101A18] border divide-x divide-[#263B35] rounded-sm transition-colors ${
          open ? 'border-[#B8F3D9]' : 'border-[#263B35]'
        }`}
      >
        <button
          type="button"
          onClick={() => stepRhythm(-1)}
          aria-label="Anterior patrón"
          title="Anterior patrón"
          className="px-2.5 sm:px-3 bg-[#192824] flex items-center justify-center text-[#EAF3EF] hover:text-[#20D69A] hover:bg-[#1F322D] transition-colors shrink-0"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`flex-1 min-w-0 text-left hover:bg-[#192824] transition-colors flex items-center justify-between gap-2 ${
            compact ? 'min-h-[38px] px-2.5 py-1.5' : 'min-h-[44px] px-3 py-2'
          }`}
        >
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-semibold text-[#20D69A] leading-snug break-words">
              {activeRhythm.name}
            </div>
            <div className="text-[11px] font-mono-tabular text-[#8FA89F] leading-snug break-words">
              {activeRhythm.subcategory ?? activeRhythm.category} · {activeRhythm.level} · {activeRhythm.rateRange}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-mono-tabular text-[#B8F3D9]">
            <span className="hidden sm:inline">{open ? 'Cerrar' : 'Elegir trazo'}</span>
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>

        <button
          type="button"
          onClick={() => stepRhythm(1)}
          aria-label="Siguiente patrón"
          title="Siguiente patrón"
          className="px-2.5 sm:px-3 bg-[#192824] flex items-center justify-center text-[#EAF3EF] hover:text-[#20D69A] hover:bg-[#1F322D] transition-colors shrink-0"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Inline embedded console drawer — zero mobile/OS native modals */}
      {open && (
        <div className="border border-[#263B35] bg-[#101A18] divide-y divide-[#263B35]">
          <div className="p-2 bg-[#13201D] space-y-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#8FA89F] absolute left-2.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar trazo o criterio (QRS ancho irregular, Wellens, WPW, DDD...)"
                aria-label="Filtrar trazos electrocardiográficos"
                className="w-full min-h-[34px] pl-8 pr-2.5 py-1 bg-[#0C1412] border border-[#263B35] text-xs text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setMegaCategory('all')}
                className={`px-2 py-1 text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors rounded-sm ${
                  megaCategory === 'all'
                    ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                    : 'bg-[#0C1412] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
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
                      ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                      : 'bg-[#0C1412] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
                  }`}
                >
                  {cat.code} · {cat.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[284px] overflow-y-auto divide-y divide-[#263B35]">
            {filtered.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#8FA89F]">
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
                        ? 'bg-[#1F322D] border-l-2 border-l-[#20D69A]'
                        : 'hover:bg-[#192824]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div
                        className={`text-xs font-semibold leading-snug break-words ${
                          isSelected ? 'text-[#20D69A]' : 'text-[#EAF3EF]'
                        }`}
                      >
                        {r.name}
                      </div>
                      <div className="text-[11px] text-[#8FA89F] leading-snug">
                        {r.characteristics[0]}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-[#B8F3D9] shrink-0 pt-0.5">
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
