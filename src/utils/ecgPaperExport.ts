import { getRhythmById } from '../data/rhythms';
import {
  generateLeadSeries,
  generateTwelveLeadChunk,
  getConductionSummaryBadge,
  getDisplayedHeartRate,
  validateEcgCoherence,
} from '../engine/ecgMath';
import { EcgParameters, LeadName, MonitorSettings } from '../types/ecg';
import { ExportFileResult, PAPER_PALETTE, saveCanvasAsPng } from './ecgCanvasTheme';

export interface EcgPaperExportOptions {
  params: EcgParameters;
  settings: MonitorSettings;
  secondaryParams?: EcgParameters | null;
  secondaryLabel?: string;
  blindMode?: boolean;
  filename: string;
}

function drawCalibrationPulse(
  ctx: CanvasRenderingContext2D,
  pulseStartX: number,
  traceStartX: number,
  baselineY: number,
  pxPerMm: number,
  pxPerMv: number,
  color: string
): void {
  const pulseW = 5 * pxPerMm; // 200 ms standard at 25 mm/s (5 mm)
  const pulseH = 1.0 * pxPerMv; // 1.0 mV standard (10 mm at 10 mm/mV)
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.0;
  ctx.moveTo(16, baselineY);
  ctx.lineTo(pulseStartX, baselineY);
  ctx.lineTo(pulseStartX, baselineY - pulseH);
  ctx.lineTo(pulseStartX + pulseW, baselineY - pulseH);
  ctx.lineTo(pulseStartX + pulseW, baselineY);
  ctx.lineTo(traceStartX, baselineY);
  ctx.stroke();
}

function strokeContinuousTrace(
  ctx: CanvasRenderingContext2D,
  samples: Float32Array,
  startIdx: number,
  endIdx: number,
  traceStartX: number,
  traceWidthPx: number,
  baselineY: number,
  pxPerMv: number,
  color: string,
  lineWidth = 2.0
): void {
  const totalDenom = Math.max(1, samples.length - 1);
  const clampedStart = Math.max(0, startIdx);
  const clampedEnd = Math.min(samples.length - 1, endIdx);
  if (clampedEnd <= clampedStart) return;

  ctx.save();
  ctx.beginPath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;

  for (let i = clampedStart; i <= clampedEnd; i++) {
    const x = traceStartX + (i / totalDenom) * traceWidthPx;
    const y = baselineY - samples[i] * pxPerMv;
    if (i === clampedStart) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a high-resolution, unbroken hospital thermal ECG paper sheet
 * (complete ink line, zero sweep gap, zero fade) for PNG export.
 */
export function renderEcgPaperCanvas(options: Omit<EcgPaperExportOptions, 'filename'>): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const { params, settings, secondaryParams = null, secondaryLabel, blindMode = false } = options;

  // High-DPI crisp thermal paper calibration: 8 px/mm -> 5 mm big square = 40 px
  const pxPerMm = 8;
  const paperWidthMm = 250; // 50 large 5 mm squares = exact 10.0 s at 25 mm/s
  const traceWidthPx = paperWidthMm * pxPerMm; // 2000 px
  const calMargin = 96; // 12 mm left margin + calibration pulse
  const rightMargin = 32; // 4 mm right margin
  const width = calMargin + traceWidthPx + rightMargin; // 2128 px

  const speedMmPerSec = settings.speedMmPerSec || 25;
  const gainMmPerMv = settings.gainMmPerMv || 10;
  const pxPerSec = speedMmPerSec * pxPerMm;
  const pxPerMv = gainMmPerMv * pxPerMm;
  const totalDurationSec = traceWidthPx / pxPerSec;
  const hz = 1000;
  const exportScale = 2; // 2x HD supersampling (~4256px wide, hospital print sharpness)

  const viewMode = secondaryParams ? 'single' : settings.viewMode;
  const headerH = 88;
  const footerH = 44;

  const rowH = viewMode === 'twelve' ? 200 : viewMode === 'six' ? 240 : 320;
  const numRows = viewMode === 'twelve' ? 4 : viewMode === 'six' ? 3 : 1;
  const gridHeight = numRows * rowH;
  const height = headerH + gridHeight + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width * exportScale;
  canvas.height = height * exportScale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(exportScale, exportScale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Paper base background
  ctx.fillStyle = PAPER_PALETTE.bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Header band (crisp clinical telemetry & calibration stamp)
  ctx.fillStyle = '#FFFBFB';
  ctx.fillRect(0, 0, width, headerH);
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, headerH);
  ctx.lineTo(width, headerH);
  ctx.stroke();

  const coherence = validateEcgCoherence(params);
  const displayedHr = getDisplayedHeartRate(params);
  const rhythmTitle = blindMode
    ? 'MODO CIEGO · TRAZADO DE PRÁCTICA'
    : getRhythmById(params.rhythmId).name.toUpperCase();

  ctx.fillStyle = PAPER_PALETTE.textAccent;
  ctx.font = '700 18px "IBM Plex Mono", monospace';
  ctx.fillText('ECG PROFESSIONAL · REGISTRO ELECTROCARDIOGRÁFICO', 24, 30);

  ctx.fillStyle = PAPER_PALETTE.textPrimary;
  ctx.font = '600 16px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillText(rhythmTitle, 24, 55);

  const viewLabel =
    viewMode === 'twelve'
      ? '12 Derivaciones simultáneas (3×4) + Tira II general'
      : viewMode === 'six'
      ? '6 Derivaciones Frontales simultáneas + Tira II general'
      : `Derivación ${settings.activeLead}`;
  const compareInfo =
    secondaryParams && secondaryLabel
      ? `  ·  Comparativa: ${secondaryLabel}`
      : viewMode === 'single' && settings.compareLead && settings.compareLead !== settings.activeLead
      ? `  ·  Superpuesta: ${settings.compareLead}`
      : '';

  ctx.fillStyle = PAPER_PALETTE.textMuted;
  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${viewLabel}${compareInfo}  ·  ${speedMmPerSec} mm/s  ·  ${gainMmPerMv} mm/mV  ·  Duración íntegra: ${totalDurationSec.toFixed(1)} s  ·  1000 Hz HD`,
    24,
    76
  );

  // Right-aligned interval metrics (masked in blind mode)
  ctx.textAlign = 'right';
  if (blindMode) {
    ctx.fillStyle = PAPER_PALETTE.alertColor;
    ctx.font = '700 16px "IBM Plex Mono", monospace';
    ctx.fillText('FC — lpm  |  PR —  |  QRS —  |  QTc —', width - 24, 36);
  } else {
    const hrLabel = displayedHr !== null ? `${displayedHr} lpm` : '—';
    const conduction = getConductionSummaryBadge(params);
    ctx.fillStyle = PAPER_PALETTE.textPrimary;
    ctx.font = '700 17px "IBM Plex Mono", monospace';
    ctx.fillText(
      `FC ${hrLabel}   |   ${conduction.label} ${conduction.value}   |   QRS ${params.qrsDurationMs} ms   |   QT/QTcF ${params.qtIntervalMs}/${coherence.qtcFridericiaMs || '—'} ms`,
      width - 24,
      36
    );
    ctx.fillStyle = PAPER_PALETTE.textMuted;
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillText(
      `Eje frontal: ${params.axisDegrees}°   ·   ST: ${
        params.stDeviationMv >= 0 ? `+${params.stDeviationMv.toFixed(2)}` : params.stDeviationMv.toFixed(2)
      } mV`,
      width - 24,
      62
    );
  }
  ctx.textAlign = 'left';

  // 3. Full calibrated 1 mm / 5 mm ECG paper grid anchored at (calMargin, headerH)
  const gridBottomY = headerH + gridHeight;
  const drawGridLines = (step: number, strokeStyle: string, lineWidth: number) => {
    ctx.beginPath();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    for (let x = calMargin; x <= width; x += step) {
      ctx.moveTo(x, headerH);
      ctx.lineTo(x, gridBottomY);
    }
    for (let x = calMargin - step; x >= 0; x -= step) {
      ctx.moveTo(x, headerH);
      ctx.lineTo(x, gridBottomY);
    }
    for (let y = headerH; y <= gridBottomY; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  };

  drawGridLines(pxPerMm, 'rgba(220, 52, 52, 0.25)', 0.65);
  drawGridLines(pxPerMm * 5, 'rgba(185, 28, 28, 0.52)', 1.25);

  const pulseStartX = 24;

  // 4. Synthesize and draw complete unbroken ECG traces (alpha = 1.0 everywhere)
  if (viewMode === 'twelve') {
    const sampleCount = Math.max(2, Math.round(totalDurationSec * hz) + 1);
    const chunk = generateTwelveLeadChunk(params, 0, sampleCount, hz);
    const totalSamples = chunk.II.length;
    const cols = 4;
    const colW = traceWidthPx / cols;
    const colDurationSec = totalDurationSec / cols;
    const colEndIdx = Math.min(totalSamples - 1, Math.max(1, Math.round(colDurationSec * hz)));
    const colLeads: LeadName[][] = [
      ['I', 'II', 'III'],
      ['aVR', 'aVL', 'aVF'],
      ['V1', 'V2', 'V3'],
      ['V4', 'V5', 'V6'],
    ];

    for (let r = 0; r < 3; r++) {
      const y0 = headerH + r * rowH;
      const baselineY = y0 + 120; // exact multiple of 40 px (5 mm)
      drawCalibrationPulse(
        ctx,
        pulseStartX,
        calMargin,
        baselineY,
        pxPerMm,
        pxPerMv,
        PAPER_PALETTE.tracePrimary
      );

      for (let c = 0; c < cols; c++) {
        const lead = colLeads[c][r];
        const colX = calMargin + c * colW;
        const colSamples = chunk[lead].subarray(0, colEndIdx + 1);

        ctx.save();
        ctx.beginPath();
        ctx.rect(colX + 0.5, y0, colW - 1, rowH);
        ctx.clip();
        strokeContinuousTrace(
          ctx,
          colSamples,
          0,
          colSamples.length - 1,
          colX,
          colW,
          baselineY,
          pxPerMv,
          PAPER_PALETTE.tracePrimary,
          2.0
        );
        ctx.restore();

        // Column boundary divider + marker ticks at c = 1, 2, 3
        if (c > 0) {
          ctx.strokeStyle = 'rgba(17, 24, 39, 0.22)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(colX, y0);
          ctx.lineTo(colX, y0 + rowH);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(17, 24, 39, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(colX, y0 + 10);
          ctx.lineTo(colX, y0 + 28);
          ctx.moveTo(colX, y0 + rowH - 28);
          ctx.lineTo(colX, y0 + rowH - 10);
          ctx.stroke();
        }

        // Lead label stamp
        ctx.fillStyle = PAPER_PALETTE.stampBg;
        ctx.fillRect(colX + 8, y0 + 8, lead.length > 2 ? 42 : 30, 22);
        ctx.fillStyle = PAPER_PALETTE.textPrimary;
        ctx.font = '700 15px "IBM Plex Mono", monospace';
        ctx.fillText(lead, colX + 12, y0 + 24);
      }
    }

    // Continuous Lead II rhythm strip across bottom row (general continuous time compás)
    const ry0 = headerH + 3 * rowH;
    const rBaselineY = ry0 + 120;
    ctx.strokeStyle = PAPER_PALETTE.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, ry0);
    ctx.lineTo(width, ry0);
    ctx.stroke();

    drawCalibrationPulse(
      ctx,
      pulseStartX,
      calMargin,
      rBaselineY,
      pxPerMm,
      pxPerMv,
      PAPER_PALETTE.tracePrimary
    );
    strokeContinuousTrace(
      ctx,
      chunk.II,
      0,
      totalSamples - 1,
      calMargin,
      traceWidthPx,
      rBaselineY,
      pxPerMv,
      PAPER_PALETTE.tracePrimary,
      2.1
    );

    ctx.fillStyle = PAPER_PALETTE.stampBg;
    ctx.fillRect(calMargin + 8, ry0 + 8, 290, 22);
    ctx.fillStyle = PAPER_PALETTE.textAccent;
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText(`II · TIRA CONTINUA GENERAL (${totalDurationSec.toFixed(1)} s)`, calMargin + 12, ry0 + 24);
  } else if (viewMode === 'six') {
    const sampleCount = Math.max(2, Math.round(totalDurationSec * hz) + 1);
    const chunk = generateTwelveLeadChunk(params, 0, sampleCount, hz);
    const totalSamples = chunk.II.length;
    const cols = 3;
    const colW = traceWidthPx / cols;
    const colDurationSec = totalDurationSec / cols;
    const colEndIdx = Math.min(totalSamples - 1, Math.max(1, Math.round(colDurationSec * hz)));
    const colLeads: LeadName[][] = [
      ['I', 'aVR'],
      ['II', 'aVL'],
      ['III', 'aVF'],
    ];

    for (let r = 0; r < 2; r++) {
      const y0 = headerH + r * rowH;
      const baselineY = y0 + 120;
      drawCalibrationPulse(
        ctx,
        pulseStartX,
        calMargin,
        baselineY,
        pxPerMm,
        pxPerMv,
        PAPER_PALETTE.tracePrimary
      );

      for (let c = 0; c < cols; c++) {
        const lead = colLeads[c][r];
        const colX = calMargin + c * colW;
        const colSamples = chunk[lead].subarray(0, colEndIdx + 1);

        ctx.save();
        ctx.beginPath();
        ctx.rect(colX + 0.5, y0, colW - 1, rowH);
        ctx.clip();
        strokeContinuousTrace(
          ctx,
          colSamples,
          0,
          colSamples.length - 1,
          colX,
          colW,
          baselineY,
          pxPerMv,
          PAPER_PALETTE.tracePrimary,
          2.05
        );
        ctx.restore();

        if (c > 0) {
          ctx.strokeStyle = 'rgba(17, 24, 39, 0.22)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(colX, y0);
          ctx.lineTo(colX, y0 + rowH);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(17, 24, 39, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(colX, y0 + 10);
          ctx.lineTo(colX, y0 + 28);
          ctx.moveTo(colX, y0 + rowH - 28);
          ctx.lineTo(colX, y0 + rowH - 10);
          ctx.stroke();
        }

        ctx.fillStyle = PAPER_PALETTE.stampBg;
        ctx.fillRect(colX + 8, y0 + 8, lead.length > 2 ? 42 : 30, 22);
        ctx.fillStyle = PAPER_PALETTE.textPrimary;
        ctx.font = '700 15px "IBM Plex Mono", monospace';
        ctx.fillText(lead, colX + 12, y0 + 24);
      }
    }

    const ry0 = headerH + 2 * rowH;
    const rBaselineY = ry0 + 120;
    ctx.strokeStyle = PAPER_PALETTE.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, ry0);
    ctx.lineTo(width, ry0);
    ctx.stroke();

    drawCalibrationPulse(
      ctx,
      pulseStartX,
      calMargin,
      rBaselineY,
      pxPerMm,
      pxPerMv,
      PAPER_PALETTE.tracePrimary
    );
    strokeContinuousTrace(
      ctx,
      chunk.II,
      0,
      totalSamples - 1,
      calMargin,
      traceWidthPx,
      rBaselineY,
      pxPerMv,
      PAPER_PALETTE.tracePrimary,
      2.15
    );

    ctx.fillStyle = PAPER_PALETTE.stampBg;
    ctx.fillRect(calMargin + 8, ry0 + 8, 290, 22);
    ctx.fillStyle = PAPER_PALETTE.textAccent;
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText(`II · TIRA CONTINUA GENERAL (${totalDurationSec.toFixed(1)} s)`, calMargin + 12, ry0 + 24);
  } else {
    const baselineY = headerH + 160; // exact multiple of 40 px
    drawCalibrationPulse(
      ctx,
      pulseStartX,
      calMargin,
      baselineY,
      pxPerMm,
      pxPerMv,
      PAPER_PALETTE.tracePrimary
    );

    if (secondaryParams) {
      const secSeries = generateLeadSeries(settings.activeLead, secondaryParams, totalDurationSec, hz, 0);
      strokeContinuousTrace(
        ctx,
        secSeries,
        0,
        secSeries.length - 1,
        calMargin,
        traceWidthPx,
        baselineY,
        pxPerMv,
        PAPER_PALETTE.traceSecondary,
        1.9
      );
    } else if (settings.compareLead && settings.compareLead !== settings.activeLead) {
      const cmpSeries = generateLeadSeries(settings.compareLead, params, totalDurationSec, hz, 0);
      strokeContinuousTrace(
        ctx,
        cmpSeries,
        0,
        cmpSeries.length - 1,
        calMargin,
        traceWidthPx,
        baselineY,
        pxPerMv,
        PAPER_PALETTE.traceSecondary,
        1.9
      );
    }

    const mainSeries = generateLeadSeries(settings.activeLead, params, totalDurationSec, hz, 0);
    strokeContinuousTrace(
      ctx,
      mainSeries,
      0,
      mainSeries.length - 1,
      calMargin,
      traceWidthPx,
      baselineY,
      pxPerMv,
      PAPER_PALETTE.tracePrimary,
      2.15
    );

    ctx.fillStyle = PAPER_PALETTE.stampBg;
    ctx.fillRect(calMargin + 10, headerH + 10, 180, 24);
    ctx.fillStyle = PAPER_PALETTE.textPrimary;
    ctx.font = '700 16px "IBM Plex Mono", monospace';
    ctx.fillText(`DERIVACIÓN ${settings.activeLead}`, calMargin + 14, headerH + 28);
  }

  // 5. Bottom footer with calibrated time ticks (0s, 1s, 2s ... end)
  ctx.fillStyle = '#FFFBFB';
  ctx.fillRect(0, gridBottomY, width, footerH);
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, gridBottomY);
  ctx.lineTo(width, gridBottomY);
  ctx.stroke();

  ctx.font = '600 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = PAPER_PALETTE.textAccent;
  const tickStepSec = totalDurationSec >= 15 ? 2 : 1;
  for (let s = 0; s <= Math.floor(totalDurationSec + 0.001); s += tickStepSec) {
    const tx = calMargin + s * pxPerSec;
    if (tx > width - 16) break;
    ctx.beginPath();
    ctx.strokeStyle = PAPER_PALETTE.textAccent;
    ctx.lineWidth = 1.5;
    ctx.moveTo(tx, gridBottomY);
    ctx.lineTo(tx, gridBottomY + 8);
    ctx.stroke();
    ctx.textAlign = s === 0 ? 'left' : 'center';
    ctx.fillText(`${s}s`, tx, gridBottomY + 24);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = PAPER_PALETTE.textMuted;
  ctx.fillText('1 cuadro pequeño = 40 ms / 0.1 mV  ·  1 cuadro grande = 200 ms / 0.5 mV', width - 24, gridBottomY + 28);
  ctx.textAlign = 'left';

  return canvas;
}

export async function exportEcgPaperPng(
  options: EcgPaperExportOptions
): Promise<ExportFileResult> {
  const canvas = renderEcgPaperCanvas(options);
  return saveCanvasAsPng(canvas, options.filename);
}
