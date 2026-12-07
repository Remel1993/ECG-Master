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
        <div className="p-4 border border-[#263B35] bg-[#13201D] rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#EAF3EF]">
              <Smartphone className="w-4 h-4 text-[#20D69A]" aria-hidden="true" />
              <span>Aplicación Nativa (PWA)</span>
            </div>
            <p className="text-xs text-[#8FA89F] leading-relaxed">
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
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#20D69A]/10 border border-[#20D69A]/35 text-[#20D69A] text-xs font-medium rounded-sm shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Instalada</span>
            </span>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="px-3.5 py-2 bg-[#20D69A] text-[#071611] hover:bg-[#2CE2A6] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Instalar App</span>
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="px-3.5 py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-[#EAF3EF] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm shrink-0"
            >
              <Share className="w-3.5 h-3.5 text-[#B8F3D9]" aria-hidden="true" />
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
        className="px-2.5 py-1 bg-[#1F322D] hover:bg-[#253B35] border border-[#20D69A]/45 text-[#20D69A] text-[11px] font-semibold inline-flex items-center gap-1.5 rounded-sm whitespace-nowrap transition-colors"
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
          className="px-2.5 py-1 bg-[#1F322D] hover:bg-[#253B35] border border-[#B8F3D9]/40 text-[#B8F3D9] text-[11px] font-semibold inline-flex items-center gap-1.5 rounded-sm whitespace-nowrap transition-colors"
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
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080E0C]/80 p-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      className="w-full max-w-sm bg-[#13201D] border border-[#263B35] p-5 rounded-sm shadow-2xl space-y-3"
    >
      <div className="flex items-center justify-between">
        <h3 id="ios-install-title" className="text-sm font-semibold text-[#EAF3EF]">
          Instalar en iPhone / iPad
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar guía de instalación"
          className="p-1 text-[#8FA89F] hover:text-[#EAF3EF]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <ol className="text-xs text-[#8FA89F] space-y-2 list-decimal list-inside leading-relaxed">
        <li>
          Toca el botón <strong className="text-[#EAF3EF]">Compartir</strong> en la barra inferior de Safari.
        </li>
        <li>
          Desplázate hacia abajo y selecciona{' '}
          <strong className="text-[#EAF3EF]">Añadir a pantalla de inicio</strong>.
        </li>
        <li>
          Pulsa <strong className="text-[#20D69A]">Añadir</strong> para abrir ECG PROFESSIONAL en pantalla completa.
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="w-full py-2 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-xs font-semibold text-[#EAF3EF] rounded-sm"
      >
        Entendido
      </button>
    </div>
  </div>
);
