import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useScrollChain } from '../../utils/scrollChain';

interface SlidingDrawerBoxProps {
  title: string;
  badge?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  compact?: boolean;
  maxHeightClass?: string;
  headerRightExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const SlidingDrawerBox: React.FC<SlidingDrawerBoxProps> = ({
  title,
  badge,
  icon,
  defaultOpen = false,
  open,
  onToggle,
  compact = false,
  maxHeightClass = 'max-h-60',
  headerRightExtra,
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const canClip = maxHeightClass !== 'max-h-none';
  const { containerRef, hasOverflow } = useScrollChain<HTMLDivElement>(
    isOpen && canClip,
    `${isOpen}-${maxHeightClass}`
  );

  const handleToggle = () => {
    const next = !isOpen;
    if (!isControlled) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  return (
    <section className="border border-[#24344D] bg-[#131E33] clinical-card rounded-lg overflow-hidden">
      <div
        className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-[#131E33] ${
          compact ? 'px-3 py-2' : 'px-3.5 sm:px-4 py-3'
        }`}
      >
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={isOpen}
          className="flex-1 min-w-[min(100%,220px)] flex items-center justify-between gap-2.5 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {icon && (
              <span className="w-7 h-7 rounded-md bg-[#1B2942] border border-[#24344D] flex items-center justify-center shrink-0">
                {icon}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div
                className={`${
                  compact ? 'text-xs' : 'text-xs sm:text-sm'
                } font-semibold text-[#EDF4FC] group-hover:text-[#38BDF8] transition-colors leading-snug`}
              >
                {title}
              </div>
              {badge && (
                <div className="text-[11px] font-mono-tabular text-[#889DBB] leading-snug mt-0.5 truncate">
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
          ref={containerRef}
          className={`border-t border-[#24344D] bg-[#0B1220] touch-pan-y overscroll-auto ${
            canClip
              ? `${maxHeightClass} ${hasOverflow ? 'overflow-y-auto' : 'overflow-visible'}`
              : 'overflow-visible'
          }`}
        >
          {children}
        </div>
      )}
    </section>
  );
};
