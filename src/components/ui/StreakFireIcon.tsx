import React from 'react';
import { Flame } from 'lucide-react';

interface StreakFireIconProps {
  active: boolean;
  className?: string;
}

/**
 * Dual-tone yellow-red fire icon when streak is active, muted outline when inactive.
 */
export const StreakFireIcon: React.FC<StreakFireIconProps> = ({
  active,
  className = 'w-4 h-4',
}) => {
  if (!active) {
    return (
      <Flame
        className={`${className} text-[#647A99] shrink-0`}
        aria-hidden="true"
      />
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`${className} shrink-0 drop-shadow-[0_0_6px_rgba(239,68,68,0.45)]`}
      aria-hidden="true"
    >
      {/* Outer red-orange flame */}
      <path
        d="M12.4 2.1c.3 2.5-.9 4.5-2.6 6.1-1.3 1.2-2.4 2.3-2.6 4.1-.2-.9-.1-1.9.3-2.9C5 10.9 3.6 13.7 4 16.6c.4 3.2 3.4 5.4 7.8 5.4 4.7 0 8.2-3 8.2-7.5 0-3.3-1.8-5.9-4.1-8.2-1.1-1.1-2.5-2.4-3.5-4.2Z"
        fill="#EF4444"
        stroke="#DC2626"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Mid amber-orange flame */}
      <path
        d="M12.1 7.2c.2 1.7-.7 3.1-1.9 4.3-1.1 1-1.8 2.1-1.8 3.6 0 2.7 1.8 4.6 4.2 4.6 2.6 0 4.5-1.9 4.5-4.6 0-2.1-1.1-3.8-2.6-5.4-.8-.8-1.7-1.6-2.4-2.5Z"
        fill="#F97316"
      />
      {/* Bright yellow inner core */}
      <path
        d="M12.2 11.4c.1 1.2-.5 2.1-1.3 2.9-.7.7-1.1 1.4-1.1 2.3 0 1.6 1.2 2.9 2.7 2.9 1.6 0 2.8-1.2 2.8-2.9 0-1.4-.8-2.5-1.7-3.4-.6-.6-1-.9-1.4-1.8Z"
        fill="#FACC15"
      />
    </svg>
  );
};
