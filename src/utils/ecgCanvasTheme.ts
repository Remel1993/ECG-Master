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
  bg: '#03080C',
  gridMinor: 'rgba(38, 72, 92, 0.18)',
  gridMajor: 'rgba(46, 92, 115, 0.34)',
  divider: 'rgba(25, 42, 55, 0.85)',
  tracePrimary: '#00F068',
  traceGlow: 'rgba(0, 240, 104, 0.08)',
  traceSecondary: '#38BDF8',
  traceTip: '#E6FFF0',
  textPrimary: '#E6EFF4',
  textMuted: '#839BA8',
  textAccent: '#38BDF8',
  hrColor: '#00F068',
  alertColor: '#EF4444',
  rulerColor: '#F59E0B',
  stampBg: 'rgba(3, 8, 12, 0.82)',
  activeBorder: 'rgba(0, 240, 104, 0.35)',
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
