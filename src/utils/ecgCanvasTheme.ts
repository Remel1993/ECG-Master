import { DisplayTheme } from '../types/ecg';

export interface EcgCanvasPalette {
  bg: string;
  gridMinor: string;
  gridMajor: string;
  divider: string;
  tracePrimary: string;
  traceGlow: string;
  traceSecondary: string;
  traceTip: string;
  textPrimary: string;
  textMuted: string;
  textAccent: string;
  hrColor: string;
  alertColor: string;
  rulerColor: string;
  stampBg: string;
  activeBorder: string;
  caliperColor: string;
}

export const MONITOR_PALETTE: EcgCanvasPalette = {
  bg: '#0C1412',
  gridMinor: 'rgba(38, 68, 60, 0.24)',
  gridMajor: 'rgba(54, 96, 84, 0.42)',
  divider: 'rgba(38, 59, 53, 0.9)',
  tracePrimary: '#20D69A',
  traceGlow: 'rgba(32, 214, 154, 0.10)',
  traceSecondary: '#B8F3D9',
  traceTip: '#E9FFF6',
  textPrimary: '#EAF3EF',
  textMuted: '#8FA89F',
  textAccent: '#B8F3D9',
  hrColor: '#20D69A',
  alertColor: '#E34F55',
  rulerColor: '#E5B85C',
  stampBg: 'rgba(12, 20, 18, 0.84)',
  activeBorder: 'rgba(32, 214, 154, 0.38)',
  caliperColor: '#B8F3D9',
};

export const PAPER_PALETTE: EcgCanvasPalette = {
  bg: '#FFF6F5',
  gridMinor: 'rgba(220, 62, 62, 0.22)',
  gridMajor: 'rgba(190, 32, 32, 0.46)',
  divider: 'rgba(185, 28, 28, 0.34)',
  tracePrimary: '#111827',
  traceGlow: 'transparent',
  traceSecondary: '#1D4ED8',
  traceTip: '#B91C1C',
  textPrimary: '#111827',
  textMuted: '#4B5563',
  textAccent: '#991B1B',
  hrColor: '#047857',
  alertColor: '#B91C1C',
  rulerColor: '#B45309',
  stampBg: 'rgba(255, 246, 245, 0.72)',
  activeBorder: 'transparent',
  caliperColor: '#1D4ED8',
};

export function getEcgPalette(theme: DisplayTheme = 'monitor'): EcgCanvasPalette {
  return theme === 'paper' ? PAPER_PALETTE : MONITOR_PALETTE;
}

export interface ExportFileResult {
  ok: boolean;
  method: 'capacitor' | 'webshare' | 'download' | 'preview' | 'error';
  message: string;
  previewDataUrl?: string;
}

type CapacitorFilesystemPlugin = {
  writeFile?: (opts: {
    path: string;
    data: string;
    directory?: 'DOCUMENTS' | 'DATA' | 'CACHE' | 'EXTERNAL';
    encoding?: 'utf8';
    recursive?: boolean;
  }) => Promise<{ uri: string }>;
  getUri?: (opts: { path: string; directory?: string }) => Promise<{ uri: string }>;
};

type CapacitorSharePlugin = {
  share?: (opts: {
    title?: string;
    text?: string;
    url?: string;
    files?: string[];
    dialogTitle?: string;
  }) => Promise<unknown>;
};

type CapacitorWindow = {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      Filesystem?: CapacitorFilesystemPlugin;
      Share?: CapacitorSharePlugin;
    };
    registerPlugin?: <T>(name: string) => T;
  };
};

function getCapacitorPlugins(): {
  isNative: boolean;
  filesystem?: CapacitorFilesystemPlugin;
  share?: CapacitorSharePlugin;
} {
  if (typeof window === 'undefined') return { isNative: false };
  const cap = (window as unknown as CapacitorWindow).Capacitor;
  const isNative = Boolean(cap?.isNativePlatform?.());
  if (!cap) return { isNative: false };
  const filesystem =
    cap.Plugins?.Filesystem ??
    (isNative ? cap.registerPlugin?.<CapacitorFilesystemPlugin>('Filesystem') : undefined);
  const share =
    cap.Plugins?.Share ??
    (isNative ? cap.registerPlugin?.<CapacitorSharePlugin>('Share') : undefined);
  return { isNative, filesystem, share };
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } catch {
      resolve(null);
    }
  });
}

function triggerBlobDownload(blob: Blob, filename: string): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return false;
  try {
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {
        // ignore
      }
    }, 30000);
    return true;
  } catch {
    return false;
  }
}

export async function saveCanvasAsPng(
  canvas: HTMLCanvasElement | null,
  filename: string
): Promise<ExportFileResult> {
  if (!canvas || typeof document === 'undefined') {
    return { ok: false, method: 'error', message: 'No se pudo generar la imagen del trazado.' };
  }

  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    return { ok: false, method: 'error', message: 'Error al capturar el lienzo ECG.' };
  }

  const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const { isNative, filesystem, share } = getCapacitorPlugins();

  // 1. Native Android/iOS Capacitor APK path (WebView ignores <a download>)
  if (isNative) {
    if (filesystem?.writeFile) {
      let savedUri: string | null = null;
      let savedToDocuments = false;
      try {
        const res = await filesystem.writeFile({
          path: `ECG-PROFESSIONAL/${filename}`,
          data: base64Data,
          directory: 'DOCUMENTS',
          recursive: true,
        });
        savedUri = res.uri;
        savedToDocuments = true;
      } catch {
        try {
          const res = await filesystem.writeFile({
            path: filename,
            data: base64Data,
            directory: 'CACHE',
            recursive: true,
          });
          savedUri = res.uri;
        } catch {
          savedUri = null;
        }
      }

      if (savedUri) {
        if (share?.share) {
          try {
            await share.share({
              title: filename,
              text: 'Registro ECG — ECG PROFESSIONAL',
              url: savedUri,
              dialogTitle: 'Guardar o compartir imagen ECG',
            });
            return {
              ok: true,
              method: 'capacitor',
              message: savedToDocuments
                ? `Imagen guardada en Documentos/ECG-PROFESSIONAL/${filename}.`
                : `Imagen lista: ${filename}.`,
              previewDataUrl: dataUrl,
            };
          } catch {
            // User dismissed share sheet; if saved to Documents it's still saved!
            if (savedToDocuments) {
              return {
                ok: true,
                method: 'capacitor',
                message: `Guardado en Documentos/ECG-PROFESSIONAL/${filename}.`,
                previewDataUrl: dataUrl,
              };
            }
          }
        }
        if (savedToDocuments) {
          return {
            ok: true,
            method: 'capacitor',
            message: `Guardado en Documentos/ECG-PROFESSIONAL/${filename}.`,
            previewDataUrl: dataUrl,
          };
        }
      }
    }

    // Native WebView fallback when Filesystem plugin isn't installed yet: open preview modal
    return {
      ok: true,
      method: 'preview',
      message: 'Vista previa lista. Mantén presionada la imagen para guardarla o actualiza el APK.',
      previewDataUrl: dataUrl,
    };
  }

  // 2. Web / PWA path: convert to Blob (avoids mobile data: URL size limits)
  const blob = await canvasToBlob(canvas);
  const isTouchStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches ||
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

  if (blob && isTouchStandalone && typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename,
          text: 'Registro ECG — ECG PROFESSIONAL',
        });
        return {
          ok: true,
          method: 'webshare',
          message: `Imagen compartida/guardada: ${filename}.`,
          previewDataUrl: dataUrl,
        };
      }
    } catch (err) {
      // If user canceled the share dialog, don't force an unwanted error
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          ok: true,
          method: 'preview',
          message: 'Captura lista para descargar o guardar.',
          previewDataUrl: dataUrl,
        };
      }
    }
  }

  if (blob && triggerBlobDownload(blob, filename)) {
    return {
      ok: true,
      method: 'download',
      message: `Descarga iniciada: ${filename}.`,
      previewDataUrl: dataUrl,
    };
  }

  return {
    ok: true,
    method: 'preview',
    message: 'Captura generada. Mantén presionada la imagen para guardarla.',
    previewDataUrl: dataUrl,
  };
}

export async function saveTextFile(
  content: string,
  filename: string,
  mimeType = 'application/json'
): Promise<ExportFileResult> {
  const { isNative, filesystem, share } = getCapacitorPlugins();

  if (isNative && filesystem?.writeFile) {
    try {
      const res = await filesystem.writeFile({
        path: `ECG-PROFESSIONAL/${filename}`,
        data: content,
        directory: 'DOCUMENTS',
        encoding: 'utf8',
        recursive: true,
      });
      if (share?.share) {
        try {
          await share.share({
            title: filename,
            url: res.uri,
            dialogTitle: 'Exportar respaldo ECG PROFESSIONAL',
          });
        } catch {
          // ignore share cancel; file is already in Documents
        }
      }
      return {
        ok: true,
        method: 'capacitor',
        message: `Respaldo guardado en Documentos/ECG-PROFESSIONAL/${filename}.`,
      };
    } catch {
      try {
        const res = await filesystem.writeFile({
          path: filename,
          data: content,
          directory: 'CACHE',
          encoding: 'utf8',
          recursive: true,
        });
        if (share?.share) {
          await share.share({
            title: filename,
            url: res.uri,
            dialogTitle: 'Exportar respaldo ECG PROFESSIONAL',
          });
          return { ok: true, method: 'capacitor', message: `Respaldo compartido: ${filename}.` };
        }
      } catch {
        // fall through to blob download
      }
    }
  }

  const blob = new Blob([content], { type: mimeType });
  if (triggerBlobDownload(blob, filename)) {
    return { ok: true, method: 'download', message: `Respaldo descargado: ${filename}.` };
  }
  return { ok: false, method: 'error', message: 'No se pudo descargar el archivo de respaldo.' };
}

export function downloadCanvasAsPng(canvas: HTMLCanvasElement | null, filename: string): boolean {
  if (!canvas || typeof document === 'undefined') return false;
  void saveCanvasAsPng(canvas, filename);
  return true;
}
