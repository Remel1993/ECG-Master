import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-4 left-3 z-40 flex items-center gap-2 rounded-sm bg-[#0F1B24] border border-[#F59E0B]/55 px-3 py-1.5 text-xs font-medium text-[#F59E0B] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Modo sin conexión — Recursos locales activos</span>
    </div>
  );
};
