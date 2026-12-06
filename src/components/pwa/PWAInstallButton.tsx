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
        <div className="p-4 border border-[#192A37] bg-[#070E14] rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E6EFF4]">
              <Smartphone className="w-4 h-4 text-[#00F068]" aria-hidden="true" />
              <span>Aplicación Nativa (PWA)</span>
            </div>
            <p className="text-xs text-[#839BA8] leading-relaxed">
              {isInstalled
                ? 'ECG MASTER ya está ejecutándose como aplicación instalada en modo independiente y funciona sin conexión.'
                : isInstallable
                  ? 'Instala ECG MASTER en la pantalla de inicio para abrirla en pantalla completa sin barras del navegador y usarla sin conexión.'
                  : isIOS
                    ? 'En iPhone o iPad puedes añadir ECG MASTER a tu pantalla de inicio desde Safari para abrirla como app nativa.'
                    : 'ECG MASTER es instalable como app nativa. Usa el menú de tu navegador ("Instalar aplicación" o "Añadir a pantalla de inicio") si el aviso automático no aparece.'}
            </p>
          </div>

          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00F068]/10 border border-[#00F068]/35 text-[#00F068] text-xs font-medium rounded-sm shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Instalada</span>
            </span>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="px-3.5 py-2 bg-[#00F068] text-[#041008] hover:bg-[#19F87C] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Instalar App</span>
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="px-3.5 py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-[#E6EFF4] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm shrink-0"
            >
              <Share className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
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
        className="px-2.5 py-1 bg-[#0F1B24] hover:bg-[#162734] border border-[#00F068]/45 text-[#00F068] text-[11px] font-semibold inline-flex items-center gap-1.5 rounded-sm whitespace-nowrap transition-colors"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="px-2.5 py-1 bg-[#0F1B24] hover:bg-[#162734] border border-[#38BDF8]/40 text-[#38BDF8] text-[11px] font-semibold inline-flex items-center gap-1.5 rounded-sm whitespace-nowrap transition-colors"
        >
          <Share className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Instalar iOS</span>
        </button>
        {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} />}
      </>
    );
  }

  return null;
};

const IOSInstallModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020508]/80 p-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      className="w-full max-w-sm bg-[#070E14] border border-[#192A37] p-5 rounded-sm shadow-2xl space-y-3"
    >
      <div className="flex items-center justify-between">
        <h3 id="ios-install-title" className="text-sm font-semibold text-[#E6EFF4]">
          Instalar en iPhone / iPad
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar guía de instalación"
          className="p-1 text-[#839BA8] hover:text-[#E6EFF4]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <ol className="text-xs text-[#839BA8] space-y-2 list-decimal list-inside leading-relaxed">
        <li>
          Toca el botón <strong className="text-[#E6EFF4]">Compartir</strong> en la barra inferior de Safari.
        </li>
        <li>
          Desplázate hacia abajo y selecciona{' '}
          <strong className="text-[#E6EFF4]">Añadir a pantalla de inicio</strong>.
        </li>
        <li>
          Pulsa <strong className="text-[#00F068]">Añadir</strong> para abrir ECG MASTER en pantalla completa.
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-xs font-semibold text-[#E6EFF4] rounded-sm"
      >
        Entendido
      </button>
    </div>
  </div>
);
