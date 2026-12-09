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
      className="fixed bottom-16 lg:bottom-4 left-3 z-40 flex items-center gap-2 rounded-sm bg-[#1B2942] border border-[#E5B85C]/55 px-3 py-1.5 text-xs font-medium text-[#E5B85C] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Modo sin conexión — Recursos locales activos</span>
    </div>
  );
};
