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

export function downloadCanvasAsPng(canvas: HTMLCanvasElement | null, filename: string): boolean {
  if (!canvas || typeof document === 'undefined') return false;
  try {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
