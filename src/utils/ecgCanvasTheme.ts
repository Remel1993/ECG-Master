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
  bg: '#060C0A',
  gridMinor: 'rgba(32, 214, 154, 0.08)',
  gridMajor: 'rgba(32, 214, 154, 0.21)',
  divider: 'rgba(34, 62, 52, 0.92)',
  tracePrimary: '#20D69A',
  traceGlow: 'rgba(32, 214, 154, 0.16)',
  traceSecondary: '#38BDF8',
  traceTip: '#B8F3D9',
  textPrimary: '#EAF3EF',
  textMuted: '#8FA89F',
  textAccent: '#B8F3D9',
  hrColor: '#20D69A',
  alertColor: '#E34F55',
  rulerColor: '#E5B85C',
  stampBg: 'rgba(6, 12, 10, 0.88)',
  activeBorder: 'rgba(32, 214, 154, 0.45)',
  caliperColor: '#38BDF8',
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

type CapacitorEcgMediaPlugin = {
  saveImage?: (opts: {
    base64: string;
    filename: string;
    mimeType?: string;
    album?: string;
  }) => Promise<{ uri: string; location?: string }>;
  saveDownload?: (opts: {
    base64?: string;
    text?: string;
    filename: string;
    mimeType?: string;
    folder?: string;
  }) => Promise<{ uri: string; location?: string }>;
};

type CapacitorWindow = {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      Filesystem?: CapacitorFilesystemPlugin;
      Share?: CapacitorSharePlugin;
      EcgMedia?: CapacitorEcgMediaPlugin;
    };
    registerPlugin?: <T>(name: string) => T;
  };
};

function getCapacitorPlugins(): {
  isNative: boolean;
  filesystem?: CapacitorFilesystemPlugin;
  share?: CapacitorSharePlugin;
  ecgMedia?: CapacitorEcgMediaPlugin;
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
  const ecgMedia =
    cap.Plugins?.EcgMedia ??
    (isNative ? cap.registerPlugin?.<CapacitorEcgMediaPlugin>('EcgMedia') : undefined);
  return { isNative, filesystem, share, ecgMedia };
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

function dataUrlToBlob(dataUrl: string, fallbackMime = 'image/png'): Blob | null {
  try {
    const parts = dataUrl.split(',');
    const mimeMatch = parts[0]?.match(/data:([^;]+);base64/);
    const mime = mimeMatch?.[1] ?? fallbackMime;
    const binary = atob(parts[1] ?? '');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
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

export async function savePngDataUrl(
  dataUrl: string,
  filename: string,
  precomputedBlob?: Blob | null
): Promise<ExportFileResult> {
  if (!dataUrl || typeof document === 'undefined') {
    return { ok: false, method: 'error', message: 'No se pudo generar la imagen del trazado.' };
  }

  const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  const { isNative, filesystem, share, ecgMedia } = getCapacitorPlugins();

  // 1. Native Android/iOS Capacitor APK: save directly into Android Gallery (MediaStore) first
  if (isNative) {
    if (ecgMedia?.saveImage) {
      try {
        const res = await ecgMedia.saveImage({
          base64: base64Data,
          filename,
          mimeType: 'image/png',
          album: 'ECG-PROFESSIONAL',
        });
        return {
          ok: true,
          method: 'capacitor',
          message: `Imagen guardada en ${res.location ?? `tu Galería (Imágenes/ECG-PROFESSIONAL/${filename})`}.`,
          previewDataUrl: dataUrl,
        };
      } catch {
        // Try MediaStore Downloads next
      }
    }

    if (ecgMedia?.saveDownload) {
      try {
        const res = await ecgMedia.saveDownload({
          base64: base64Data,
          filename,
          mimeType: 'image/png',
          folder: 'ECG-PROFESSIONAL',
        });
        return {
          ok: true,
          method: 'capacitor',
          message: `Imagen guardada en ${res.location ?? `Descargas/ECG-PROFESSIONAL/${filename}`}.`,
          previewDataUrl: dataUrl,
        };
      } catch {
        // Fallback to Capacitor Filesystem
      }
    }

    if (filesystem?.writeFile) {
      try {
        await filesystem.writeFile({
          path: `ECG-PROFESSIONAL/${filename}`,
          data: base64Data,
          directory: 'DOCUMENTS',
          recursive: true,
        });
        return {
          ok: true,
          method: 'capacitor',
          message: `Imagen guardada en Archivos → Documentos/ECG-PROFESSIONAL/${filename}.`,
          previewDataUrl: dataUrl,
        };
      } catch {
        // Fallback to Cache + Share only if direct save is blocked
        try {
          const res = await filesystem.writeFile({
            path: filename,
            data: base64Data,
            directory: 'CACHE',
            recursive: true,
          });
          if (share?.share) {
            await share.share({
              title: filename,
              text: 'Registro ECG — ECG PROFESSIONAL',
              url: res.uri,
              dialogTitle: 'Guardar o compartir imagen ECG',
            });
            return {
              ok: true,
              method: 'capacitor',
              message: `Imagen lista: ${filename}.`,
              previewDataUrl: dataUrl,
            };
          }
        } catch {
          // fall through to preview modal
        }
      }
    }

    return {
      ok: true,
      method: 'preview',
      message: 'Vista previa lista. Usa Compartir para guardar la imagen en tu teléfono.',
      previewDataUrl: dataUrl,
    };
  }

  // 2. Web / PWA (Desktop & Mobile): download PNG directly via Blob URL
  const blob = precomputedBlob ?? dataUrlToBlob(dataUrl, 'image/png');
  if (blob && triggerBlobDownload(blob, filename)) {
    return {
      ok: true,
      method: 'download',
      message: `Imagen descargada: ${filename}.`,
      previewDataUrl: dataUrl,
    };
  }

  return {
    ok: true,
    method: 'preview',
    message: 'Captura generada. Toca Descargar PNG para guardarla.',
    previewDataUrl: dataUrl,
  };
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

  const { isNative } = getCapacitorPlugins();
  const blob = isNative ? null : await canvasToBlob(canvas);
  return savePngDataUrl(dataUrl, filename, blob);
}

export async function sharePngDataUrl(dataUrl: string, filename: string): Promise<boolean> {
  const { isNative, filesystem, share } = getCapacitorPlugins();
  if (isNative && filesystem?.writeFile && share?.share) {
    try {
      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const res = await filesystem.writeFile({
        path: filename,
        data: base64Data,
        directory: 'CACHE',
        recursive: true,
      });
      await share.share({
        title: filename,
        text: 'Registro ECG — ECG PROFESSIONAL',
        url: res.uri,
        dialogTitle: 'Compartir imagen ECG',
      });
      return true;
    } catch {
      return false;
    }
  }

  if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
    try {
      const resp = await fetch(dataUrl);
      const blob = await resp.blob();
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename,
          text: 'Registro ECG — ECG PROFESSIONAL',
        });
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

export async function saveTextFile(
  content: string,
  filename: string,
  mimeType = 'application/json'
): Promise<ExportFileResult> {
  const { isNative, filesystem, share, ecgMedia } = getCapacitorPlugins();

  if (isNative && ecgMedia?.saveDownload) {
    try {
      const res = await ecgMedia.saveDownload({
        text: content,
        filename,
        mimeType,
        folder: 'ECG-PROFESSIONAL',
      });
      return {
        ok: true,
        method: 'capacitor',
        message: `Respaldo guardado en ${res.location ?? `Descargas/ECG-PROFESSIONAL/${filename}`}.`,
      };
    } catch {
      // fall through to Filesystem
    }
  }

  if (isNative && filesystem?.writeFile) {
    try {
      await filesystem.writeFile({
        path: `ECG-PROFESSIONAL/${filename}`,
        data: content,
        directory: 'DOCUMENTS',
        encoding: 'utf8',
        recursive: true,
      });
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
