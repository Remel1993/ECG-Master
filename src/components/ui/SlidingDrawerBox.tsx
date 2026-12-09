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
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 py-3 bg-[#131E33]">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-2 min-w-0">
            {icon && <span className="shrink-0">{icon}</span>}
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-[#EDF4FC] group-hover:text-[#38BDF8] transition-colors leading-snug break-words">
                {title}
              </div>
              {badge && (
                <div className="text-[11px] font-mono-tabular text-[#889DBB] leading-snug break-words">
                  {badge}
                </div>
              )}
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#38BDF8] shrink-0">
            <span>{isOpen ? 'Ocultar' : 'Abrir'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        {headerRightExtra && <div className="shrink-0">{headerRightExtra}</div>}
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
