import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface SlidingDrawerBoxProps {
  title: string;
  badge?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  maxHeightClass?: string;
  headerRightExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const SlidingDrawerBox: React.FC<SlidingDrawerBoxProps> = ({
  title,
  badge,
  icon,
  defaultOpen = false,
  maxHeightClass = 'max-h-60',
  headerRightExtra,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <section className="border border-[#24344D] bg-[#131E33] rounded-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3.5 sm:px-4 py-3 bg-[#131E33]">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="flex-1 min-w-[min(100%,250px)] flex items-center justify-between gap-2.5 text-left cursor-pointer group"
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {icon && <span className="shrink-0 mt-0.5">{icon}</span>}
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-semibold text-[#EDF4FC] group-hover:text-[#38BDF8] transition-colors leading-snug">
                {title}
              </div>
              {badge && (
                <div className="text-[11px] font-mono-tabular text-[#889DBB] leading-snug mt-0.5">
                  {badge}
                </div>
              )}
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#38BDF8] shrink-0 whitespace-nowrap">
            <span>{isOpen ? 'Ocultar' : 'Abrir'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {headerRightExtra && (
          <div
            className={`shrink-0 max-w-full flex flex-wrap items-center gap-x-3 gap-y-1.5 ${
              icon ? 'pl-[26px] sm:pl-0' : ''
            }`}
          >
            {headerRightExtra}
          </div>
        )}
      </div>

      {isOpen && (
        <div
          className={`border-t border-[#24344D] bg-[#0B1220] overflow-y-auto overscroll-contain ${maxHeightClass}`}
        >
          {children}
        </div>
      )}
    </section>
  );
};
