import React, { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (variant === 'card') {
    return (
      <>
        <div className="p-4 border border-[#24344D] bg-[#0F172A] rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#EDF4FC]">
              <Smartphone className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              <span>Aplicación Nativa (PWA)</span>
            </div>
            <p className="text-xs text-[#889DBB] leading-relaxed">
              {isInstalled
                ? 'ECG PROFESSIONAL ya está ejecutándose como aplicación instalada en modo independiente y funciona sin conexión.'
                : isInstallable
                  ? 'Instala ECG PROFESSIONAL en la pantalla de inicio para abrirla en pantalla completa sin barras del navegador y usarla sin conexión.'
                  : isIOS
                    ? 'En iPhone o iPad puedes añadir ECG PROFESSIONAL a tu pantalla de inicio desde Safari para abrirla como app nativa.'
                    : 'ECG PROFESSIONAL es instalable como app nativa. Usa el menú de tu navegador ("Instalar aplicación" o "Añadir a pantalla de inicio") si el aviso automático no aparece.'}
            </p>
          </div>

          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#38BDF8]/10 border border-[#38BDF8]/35 text-[#38BDF8] text-xs font-medium rounded-sm shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Instalada</span>
            </span>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="px-3.5 py-2 bg-[#38BDF8] text-[#061221] hover:bg-[#60CFFF] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Instalar App</span>
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="px-3.5 py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-[#EDF4FC] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm shrink-0"
            >
              <Share className="w-3.5 h-3.5 text-[#BAE6FD]" aria-hidden="true" />
              <span>Instalar en iOS</span>
            </button>
          ) : null}
        </div>

        {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} />}
      </>
    );
  }

  // Compact header / drawer button: automatically suppressed when running in standalone mode
  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="px-2 sm:px-2.5 py-1 bg-[#1B2942] hover:bg-[#233452] border border-[#38BDF8]/45 text-[#38BDF8] text-[10.5px] sm:text-[11px] font-semibold inline-flex items-center gap-1 sm:gap-1.5 rounded-sm whitespace-nowrap transition-colors shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="sm:hidden">Instalar</span>
        <span className="hidden sm:inline">Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="px-2 sm:px-2.5 py-1 bg-[#1B2942] hover:bg-[#233452] border border-[#BAE6FD]/40 text-[#BAE6FD] text-[10.5px] sm:text-[11px] font-semibold inline-flex items-center gap-1 sm:gap-1.5 rounded-sm whitespace-nowrap transition-colors shrink-0"
        >
          <Share className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="sm:hidden">Instalar</span>
          <span className="hidden sm:inline">Instalar iOS</span>
        </button>
        {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} />}
      </>
    );
  }

  return null;
};

const IOSInstallModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center bg-[#060B14]/80 py-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto bg-[#0F172A] border border-[#24344D] p-4 sm:p-5 rounded-sm shadow-2xl space-y-3 my-auto"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="ios-install-title" className="text-sm font-semibold text-[#EDF4FC] break-words min-w-0">
          Instalar en iPhone / iPad
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar guía de instalación"
          className="p-1 text-[#889DBB] hover:text-[#EDF4FC] shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <ol className="text-xs text-[#889DBB] space-y-2 list-decimal list-inside leading-relaxed break-words">
        <li>
          Toca el botón <strong className="text-[#EDF4FC]">Compartir</strong> en la barra inferior de Safari.
        </li>
        <li>
          Desplázate hacia abajo y selecciona{' '}
          <strong className="text-[#EDF4FC]">Añadir a pantalla de inicio</strong>.
        </li>
        <li>
          Pulsa <strong className="text-[#38BDF8]">Añadir</strong> para abrir ECG PROFESSIONAL en pantalla completa.
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-xs font-semibold text-[#EDF4FC] rounded-sm"
      >
        Entendido
      </button>
    </div>
  </div>
);
