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
        className={`inline-flex items-center justify-between gap-1.5 bg-[#0B1220] hover:bg-[#1B2942] border text-[#EDF4FC] transition-colors rounded-sm ${
          open ? 'border-[#38BDF8]' : 'border-[#24344D] hover:border-[#334A6D]'
        } ${
          compact
            ? 'min-h-[34px] px-2.5 text-[11px] font-mono-tabular font-semibold'
            : 'w-full min-h-[38px] px-2.5 py-1.5 text-xs font-medium'
        } ${className}`}
      >
        <span className="text-left leading-tight">
          {prefixLabel ? (
            <>
              <span className="text-[#889DBB] font-normal mr-1">{prefixLabel}</span>
              <span className="text-[#38BDF8] font-semibold">{selected?.label}</span>
            </>
          ) : (
            selected?.label
          )}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#889DBB] shrink-0 transition-transform ${
            open ? 'rotate-180 text-[#38BDF8]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[70] bg-[#060B14]/80 py-3 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-4 flex items-center justify-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] sm:max-h-[80dvh] border border-[#334A6D] bg-[#131E33] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-2.5 border-b border-[#24344D] bg-[#0F172A] flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-semibold text-[#EDF4FC] leading-snug min-w-0 flex-1 break-words">{title}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar selector"
                className="p-1 border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:text-[#EDF4FC] shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {layout === 'grid' ? (
              <div
                role="listbox"
                aria-label={title}
                className="flex-1 min-h-0 p-3 grid grid-cols-3 sm:grid-cols-4 gap-2 overflow-y-auto bg-[#131E33]"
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
                          ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                          : 'bg-[#0B1220] border-[#24344D] text-[#EDF4FC] hover:border-[#334A6D] hover:bg-[#1B2942]'
                      }`}
                    >
                      <span className="text-xs font-mono-tabular font-bold break-words">{opt.label}</span>
                      {opt.hint && (
                        <span className="text-[9.5px] text-[#889DBB] leading-tight text-center max-w-full break-words">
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
                className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#24344D] bg-[#131E33]"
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
                          ? 'bg-[#1B2942] text-[#38BDF8] font-semibold'
                          : 'text-[#EDF4FC] hover:bg-[#0F172A]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="leading-snug break-words">{opt.label}</div>
                        {opt.hint && (
                          <div className="text-[10px] text-[#889DBB] leading-snug break-words">{opt.hint}</div>
                        )}
                      </div>
                      {active && (
                        <Check className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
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
