import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { notifySubViewPushed, useBackInterceptor } from '../../utils/backNavigation';

export interface ClinicalSelectOption<T extends string | number = string> {
  value: T;
  label: string;
  hint?: string;
}

interface ClinicalSelectProps<T extends string | number = string> {
  value: T;
  options: Array<ClinicalSelectOption<T>>;
  onChange: (value: T) => void;
  title: string;
  ariaLabel?: string;
  prefixLabel?: string;
  layout?: 'list' | 'grid';
  compact?: boolean;
  className?: string;
}

export function ClinicalSelect<T extends string | number = string>({
  value,
  options,
  onChange,
  title,
  ariaLabel,
  prefixLabel,
  layout = 'list',
  compact = false,
  className = '',
}: ClinicalSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (open) {
      notifySubViewPushed();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useBackInterceptor(() => {
    if (open) {
      setOpen(false);
      return true;
    }
    return false;
  });

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel ?? title}
        onClick={() => setOpen(true)}
        className={`inline-flex items-center justify-between gap-1.5 bg-[#101A18] hover:bg-[#1F322D] border text-[#EAF3EF] transition-colors rounded-sm ${
          open ? 'border-[#20D69A]' : 'border-[#263B35] hover:border-[#345149]'
        } ${
          compact
            ? 'min-h-[34px] px-2.5 text-[11px] font-mono-tabular font-semibold'
            : 'w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium'
        } ${className}`}
      >
        <span className="truncate">
          {prefixLabel ? (
            <>
              <span className="text-[#8FA89F] font-normal mr-1">{prefixLabel}</span>
              <span className="text-[#20D69A] font-semibold">{selected?.label}</span>
            </>
          ) : (
            selected?.label
          )}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8FA89F] shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#20D69A]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[70] bg-[#080E0C]/80 p-4 flex items-center justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm max-h-[80vh] border border-[#345149] bg-[#192824] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-2.5 border-b border-[#263B35] bg-[#13201D] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#EAF3EF] truncate">{title}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar selector"
                className="p-1 border border-[#263B35] bg-[#101A18] text-[#8FA89F] hover:text-[#EAF3EF]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {layout === 'grid' ? (
              <div
                role="listbox"
                aria-label={title}
                className="p-3 grid grid-cols-3 sm:grid-cols-4 gap-2 overflow-y-auto bg-[#192824]"
              >
                {options.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`min-h-[44px] px-2 py-2 border text-center transition-colors flex flex-col items-center justify-center ${
                        active
                          ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                          : 'bg-[#101A18] border-[#263B35] text-[#EAF3EF] hover:border-[#345149] hover:bg-[#1F322D]'
                      }`}
                    >
                      <span className="text-xs font-mono-tabular font-bold">{opt.label}</span>
                      {opt.hint && (
                        <span className="text-[9.5px] text-[#8FA89F] truncate max-w-full">
                          {opt.hint}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                role="listbox"
                aria-label={title}
                className="overflow-y-auto divide-y divide-[#263B35] bg-[#192824]"
              >
                {options.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full min-h-[44px] px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-[#1F322D] text-[#20D69A] font-semibold'
                          : 'text-[#EAF3EF] hover:bg-[#13201D]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate">{opt.label}</div>
                        {opt.hint && (
                          <div className="text-[10px] text-[#8FA89F] truncate">{opt.hint}</div>
                        )}
                      </div>
                      {active && (
                        <Check className="w-4 h-4 text-[#20D69A] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
