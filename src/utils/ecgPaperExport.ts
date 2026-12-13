import {
  generateExtendedLeadChunk,
  generateLeadSeries,
  generateTwelveLeadChunk,
} from '../engine/ecgMath';
import {
  EcgParameters,
  ExtendedLeadName,
  LeadName,
  MonitorSettings,
  StandardLeadName,
} from '../types/ecg';
import { ExportFileResult, PAPER_PALETTE, saveCanvasAsPng } from './ecgCanvasTheme';
import { buildMachineEcgReport } from './ecgMachineReport';

export interface EcgPaperExportOptions {
  params: EcgParameters;
  settings: MonitorSettings;
  patientSex?: 'male' | 'female';
  secondaryParams?: EcgParameters | null;
  secondaryLabel?: string;
  blindMode?: boolean;
  filename: string;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        // Fit remaining words into final line with ellipsis if needed
        const rest = [current, ...words.slice(i + 1)].join(' ');
        if (ctx.measureText(rest).width <= maxWidth) {
          lines.push(rest);
        } else {
          let trimmed = rest;
          while (trimmed.length > 4 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
            trimmed = trimmed.slice(0, -1).trimEnd();
          }
          lines.push(`${trimmed}…`);
        }
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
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

  const {
    params,
    settings,
    patientSex = 'male',
    secondaryParams = null,
    secondaryLabel,
    blindMode = false,
  } = options;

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
  const headerH = 196;
  const footerH = 58;

  // Pre-synthesize waveforms to determine exact 5mm-aligned headroom without ever clipping tall R/S voltages
  const sampleCount = Math.max(2, Math.round(totalDurationSec * hz) + 1);
  let twelveChunk: Record<StandardLeadName, Float32Array> | null = null;
  let extendedChunk: Record<ExtendedLeadName | 'II', Float32Array> | null = null;
  let mainSeries: Float32Array | null = null;
  let secondarySeries: Float32Array | null = null;
  let compareSeries: Float32Array | null = null;

  const snap40 = (px: number) => Math.ceil(px / 40) * 40;
  const getMinMax = (arr: Float32Array, endIdx = arr.length - 1) => {
    let minV = 0;
    let maxV = 0;
    const lim = Math.min(arr.length - 1, endIdx);
    for (let i = 0; i <= lim; i++) {
      const v = arr[i];
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    return { minV, maxV };
  };

  let rowH =
    viewMode === 'twelve'
      ? 200
      : viewMode === 'six' || viewMode === 'extended'
      ? 240
      : 400;
  let topGridPad = 0;
  let bottomGridPad = 0;
  let singleUpPx = 240;

  if (viewMode === 'twelve' || viewMode === 'six' || viewMode === 'extended') {
    if (viewMode === 'extended') {
      extendedChunk = generateExtendedLeadChunk(params, 0, sampleCount, hz);
    } else {
      twelveChunk = generateTwelveLeadChunk(params, 0, sampleCount, hz);
    }
    const activeMultiChunk = viewMode === 'extended' ? extendedChunk! : twelveChunk!;
    const cols = viewMode === 'six' ? 3 : 4;
    const colDurationSec = totalDurationSec / cols;
    const colEndIdx = Math.min(
      activeMultiChunk.II.length - 1,
      Math.max(1, Math.round(colDurationSec * hz))
    );
    const baselineOffsetInRow = 120; // exact multiple of 40 px (5 mm)
    const rowCountGrid = viewMode === 'twelve' ? 3 : 2;
    const colLeads: Array<Array<LeadName | null>> =
      viewMode === 'twelve'
        ? [
            ['I', 'II', 'III'],
            ['aVR', 'aVL', 'aVF'],
            ['V1', 'V2', 'V3'],
            ['V4', 'V5', 'V6'],
          ]
        : viewMode === 'extended'
        ? [
            ['V3R', 'V7'],
            ['V4R', 'V8'],
            ['V5R', 'V9'],
            ['V6R', null],
          ]
        : [
            ['I', 'aVR'],
            ['II', 'aVL'],
            ['III', 'aVF'],
          ];

    // Check upward excursion across all rows relative to headerH, and downward relative to gridBottomY
    let neededAboveRow0 = 160;
    let neededBelowLastRow = rowH - baselineOffsetInRow;
    const rhythmRowIndex = rowCountGrid;

    for (let r = 0; r < rowCountGrid; r++) {
      for (let c = 0; c < cols; c++) {
        const lead = colLeads[c][r];
        if (!lead) continue;
        const arr = (activeMultiChunk as Record<string, Float32Array>)[lead];
        const { minV, maxV } = getMinMax(arr, colEndIdx);
        const upFromHeaderNeeded = maxV * pxPerMv + 18 - r * rowH;
        if (upFromHeaderNeeded > neededAboveRow0) {
          neededAboveRow0 = upFromHeaderNeeded;
        }
        const downFromRhythmNeeded = -minV * pxPerMv + 18 - (rhythmRowIndex - r) * rowH;
        if (downFromRhythmNeeded > neededBelowLastRow) {
          neededBelowLastRow = downFromRhythmNeeded;
        }
      }
    }

    const { minV: rMinV, maxV: rMaxV } = getMinMax(activeMultiChunk.II);
    const upFromRhythmNeeded = rMaxV * pxPerMv + 18 - rhythmRowIndex * rowH;
    if (upFromRhythmNeeded > neededAboveRow0) {
      neededAboveRow0 = upFromRhythmNeeded;
    }
    const downFromRhythm = -rMinV * pxPerMv + 18;
    if (downFromRhythm > neededBelowLastRow) {
      neededBelowLastRow = downFromRhythm;
    }

    topGridPad = Math.max(40, snap40(neededAboveRow0) - baselineOffsetInRow);
    bottomGridPad = Math.max(40, snap40(neededBelowLastRow) - (rowH - baselineOffsetInRow));
  } else {
    mainSeries = generateLeadSeries(settings.activeLead, params, totalDurationSec, hz, 0);
    const mainExt = getMinMax(mainSeries);
    let maxUpMv = mainExt.maxV;
    let maxDownMv = -mainExt.minV;

    if (secondaryParams) {
      secondarySeries = generateLeadSeries(settings.activeLead, secondaryParams, totalDurationSec, hz, 0);
      const secExt = getMinMax(secondarySeries);
      maxUpMv = Math.max(maxUpMv, secExt.maxV);
      maxDownMv = Math.max(maxDownMv, -secExt.minV);
    } else if (settings.compareLead && settings.compareLead !== settings.activeLead) {
      compareSeries = generateLeadSeries(settings.compareLead, params, totalDurationSec, hz, 0);
      const cmpExt = getMinMax(compareSeries);
      maxUpMv = Math.max(maxUpMv, cmpExt.maxV);
      maxDownMv = Math.max(maxDownMv, -cmpExt.minV);
    }

    singleUpPx = Math.max(200, snap40(maxUpMv * pxPerMv + 28));
    const singleDownPx = Math.max(160, snap40(maxDownMv * pxPerMv + 28));
    rowH = singleUpPx + singleDownPx;
  }

  const numRows =
    viewMode === 'twelve' ? 4 : viewMode === 'six' || viewMode === 'extended' ? 3 : 1;
  const gridHeight = topGridPad + numRows * rowH + bottomGridPad;
  const gridStartY = headerH + topGridPad;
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

  // 2. Real-world ECG reading header (top telemetry bar + 2-column measurements & DIAGNÓSTICO ECG)
  const report = buildMachineEcgReport(params, {
    sex: patientSex,
    speedMmPerSec: speedMmPerSec === 50 ? 50 : 25,
    gainMmPerMv: gainMmPerMv === 5 || gainMmPerMv === 20 ? gainMmPerMv : 10,
    viewMode,
    activeLead: settings.activeLead,
  });

  const topBarH = 38;
  ctx.fillStyle = '#FFFDFD';
  ctx.fillRect(0, 0, width, headerH);
  ctx.fillStyle = '#F9F3F3';
  ctx.fillRect(0, 0, width, topBarH);

  ctx.strokeStyle = 'rgba(185, 28, 28, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, topBarH);
  ctx.lineTo(width, topBarH);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(185, 28, 28, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, headerH);
  ctx.lineTo(width, headerH);
  ctx.stroke();

  // Top bar acquisition & calibration telemetry (no patient/sex/study filler)
  const modeHeaderTitle =
    viewMode === 'twelve'
      ? 'REPORTE ELECTROCARDIOGRÁFICO  ·  ECG DE 12 DERIVACIONES (3×4 + TIRA II)'
      : viewMode === 'extended'
      ? 'REPORTE ELECTROCARDIOGRÁFICO  ·  DERIVACIONES DERECHAS (V3R–V6R) Y POSTERIORES (V7–V9)'
      : viewMode === 'six'
      ? 'REPORTE ELECTROCARDIOGRÁFICO  ·  6 DERIVACIONES FRONTALES + TIRA II'
      : `REPORTE ELECTROCARDIOGRÁFICO  ·  TIRA DE RITMO (DERIVACIÓN ${settings.activeLead})`;

  ctx.fillStyle = PAPER_PALETTE.textAccent;
  ctx.font = '700 14.5px "IBM Plex Mono", monospace';
  ctx.fillText(modeHeaderTitle, 24, 24);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#374151';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${report.dateText}  ${report.timeText}   |   ${speedMmPerSec} mm/s · ${gainMmPerMv} mm/mV · 0.05–150 Hz`,
    width - 24,
    24
  );
  ctx.textAlign = 'left';

  // Two-column header body: Left = Automated Measurements, Right = DIAGNÓSTICO ECG
  const leftColX = 24;
  const divX = 940;
  const diagBoxX = 958;
  const diagBoxY = 48;
  const diagBoxW = width - 24 - diagBoxX; // 1146 px
  const diagBoxH = headerH - 58; // 138 px

  ctx.strokeStyle = 'rgba(17, 24, 39, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(divX, topBarH + 8);
  ctx.lineTo(divX, headerH - 8);
  ctx.stroke();

  // Left Column: Automated Measurements & Tracing Specs
  ctx.fillStyle = PAPER_PALETTE.textAccent;
  ctx.font = '700 12.5px "IBM Plex Mono", monospace';
  ctx.fillText('MEDICIONES AUTOMÁTICAS DEL TRAZADO', leftColX, 58);

  const subColA = leftColX;
  const subColB = leftColX + 436;
  const drawMeasurePair = (
    x: number,
    y: number,
    label: string,
    value: string,
    valueColor = '#111827',
    maxValW = 300
  ) => {
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#6B7280';
    ctx.fillText(label, x, y);
    ctx.font = '700 14px "IBM Plex Mono", monospace';
    ctx.fillStyle = valueColor;
    ctx.fillText(value, x + 122, y, maxValW);
  };

  const viewLabel =
    viewMode === 'twelve'
      ? '12 Derivaciones simultáneas (3×4) + Tira II'
      : viewMode === 'extended'
      ? 'Derechas V3R–V6R y Posteriores V7–V9 + Tira II'
      : viewMode === 'six'
      ? '6 Derivaciones Frontales + Tira II'
      : `Derivación ${settings.activeLead}`;
  const compareInfo =
    secondaryParams && secondaryLabel
      ? ` · Comparativa: ${secondaryLabel}`
      : viewMode === 'single' && settings.compareLead && settings.compareLead !== settings.activeLead
      ? ` · Superpuesta: ${settings.compareLead}`
      : '';

  if (blindMode) {
    drawMeasurePair(subColA, 84, 'FC Vent.:', '--- lpm', PAPER_PALETTE.alertColor);
    drawMeasurePair(subColA, 108, 'Interv. RR:', '--- ms', '#6B7280');
    drawMeasurePair(subColA, 132, 'Interv. PR:', '--- ms', '#6B7280');
    drawMeasurePair(subColA, 156, 'Dur. QRS:', '--- ms', '#6B7280');

    drawMeasurePair(subColB, 84, 'QT / QTcF:', '--- / --- ms', '#6B7280');
    drawMeasurePair(subColB, 108, 'QTc Bazett:', '--- ms', '#6B7280');
    drawMeasurePair(subColB, 132, 'Ejes P/QRS/T:', '--- / --- / ---', '#6B7280');
    drawMeasurePair(subColB, 156, 'Desv. ST:', '--- mV', '#6B7280');

    ctx.font = '600 12.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = PAPER_PALETTE.alertColor;
    ctx.fillText(
      `MODO CIEGO · Mediciones ocultas   |   ${viewLabel}${compareInfo} · ${totalDurationSec.toFixed(1)} s`,
      leftColX,
      182,
      divX - leftColX - 16
    );
  } else {
    const m = report.measurements;
    const ab = m.abnormal;
    const valColor = (isAbnormal: boolean) => (isAbnormal ? '#B91C1C' : '#111827');

    drawMeasurePair(subColA, 84, 'FC Vent.:', m.ventricularHrText, valColor(ab.ventricularHr));
    drawMeasurePair(subColA, 108, 'Interv. RR:', m.rrText, valColor(ab.rr));
    drawMeasurePair(subColA, 132, 'Interv. PR:', m.prText, valColor(ab.pr));
    drawMeasurePair(subColA, 156, 'Dur. QRS:', m.qrsText, valColor(ab.qrs));

    drawMeasurePair(subColB, 84, 'QT / QTcF:', m.qtQtcfText, valColor(ab.qtQtcf), 330);
    drawMeasurePair(subColB, 108, 'QTc Bazett:', m.qtcbText, valColor(ab.qtcb), 330);
    drawMeasurePair(subColB, 132, 'Ejes P/QRS/T:', m.axesText, valColor(ab.axes), 330);
    drawMeasurePair(subColB, 156, 'Desv. ST:', m.stSummaryText, valColor(ab.stSummary), 330);

    if (m.atrialHrText) {
      drawMeasurePair(subColA, 182, 'F. Auric.:', m.atrialHrText, valColor(ab.atrialHr), 290);
      ctx.font = '500 12.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#6B7280';
      ctx.fillText(`${viewLabel}${compareInfo} · ${totalDurationSec.toFixed(1)} s`, subColB, 182, 440);
    } else {
      ctx.font = '500 12.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#6B7280';
      ctx.fillText(
        `${viewLabel}${compareInfo} · Duración: ${totalDurationSec.toFixed(1)} s · Filtro CA 60 Hz`,
        leftColX,
        182,
        divX - leftColX - 16
      );
    }
  }

  // Right Column: Prominent real-world DIAGNÓSTICO ECG box
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(diagBoxX, diagBoxY, diagBoxW, diagBoxH);
  ctx.strokeStyle =
    !blindMode && report.status === 'CRÍTICO'
      ? 'rgba(185, 28, 28, 0.55)'
      : 'rgba(17, 24, 39, 0.24)';
  ctx.lineWidth = !blindMode && report.status === 'CRÍTICO' ? 1.5 : 1;
  ctx.strokeRect(diagBoxX, diagBoxY, diagBoxW, diagBoxH);

  const diagInnerX = diagBoxX + 16;
  const diagInnerW = diagBoxW - 32;

  ctx.fillStyle = PAPER_PALETTE.textAccent;
  ctx.font = '700 12.5px "IBM Plex Mono", monospace';
  ctx.fillText('DIAGNÓSTICO ECG', diagInnerX, diagBoxY + 20);

  if (blindMode) {
    ctx.textAlign = 'right';
    ctx.fillStyle = PAPER_PALETTE.alertColor;
    ctx.font = '700 12.5px "IBM Plex Mono", monospace';
    ctx.fillText('[ MODO CIEGO · SIN INTERPRETACIÓN ]', diagBoxX + diagBoxW - 16, diagBoxY + 20);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#111827';
    ctx.font = '700 17px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText('TRAZADO PARA LECTURA Y PRÁCTICA (DIAGNÓSTICO OCULTO)', diagInnerX, diagBoxY + 50, diagInnerW);

    ctx.fillStyle = '#4B5563';
    ctx.font = '500 13px "IBM Plex Sans", system-ui, sans-serif';
    ctx.fillText(
      '• Interpretación automática y medidas ocultas para lectura directa sobre el papel milimetrado.',
      diagInnerX,
      diagBoxY + 80,
      diagInnerW
    );

    ctx.fillStyle = '#6B7280';
    ctx.font = '600 11.5px "IBM Plex Mono", monospace';
    ctx.fillText('Desactive el Modo Ciego para incluir el diagnóstico ECG en el reporte', diagInnerX, diagBoxY + 124, diagInnerW);
  } else {
    const statusColor =
      report.status === 'NORMAL'
        ? '#166534'
        : report.status === 'LIMÍTROFE'
        ? '#B45309'
        : '#B91C1C';

    ctx.textAlign = 'right';
    ctx.fillStyle = statusColor;
    ctx.font = '700 12.5px "IBM Plex Mono", monospace';
    ctx.fillText(`[ ${report.statusBadge} ]`, diagBoxX + diagBoxW - 16, diagBoxY + 20);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#111827';
    ctx.font = '700 17px "IBM Plex Sans", system-ui, sans-serif';
    const diagLines = wrapTextLines(ctx, report.primaryDiagnosis, diagInnerW, 2);
    let cursorY = diagBoxY + 46;
    for (const dLine of diagLines) {
      ctx.fillText(dLine, diagInnerX, cursorY);
      cursorY += 21;
    }

    cursorY += 2;
    ctx.fillStyle = '#374151';
    ctx.font = '500 13px "IBM Plex Sans", system-ui, sans-serif';
    const maxStatementBottom = diagBoxY + diagBoxH - 24;
    for (const stmt of report.statements) {
      if (cursorY > maxStatementBottom) break;
      const wrappedStmt = wrapTextLines(ctx, `• ${stmt}`, diagInnerW, 2);
      for (const sLine of wrappedStmt) {
        if (cursorY > maxStatementBottom) break;
        ctx.fillText(sLine, diagInnerX, cursorY);
        cursorY += 17;
      }
    }

    ctx.fillStyle = report.validationNotice.startsWith('***') ? '#B91C1C' : '#6B7280';
    ctx.font = `${report.validationNotice.startsWith('***') ? '700' : '600'} 11.5px "IBM Plex Mono", monospace`;
    ctx.fillText(report.validationNotice, diagInnerX, diagBoxY + diagBoxH - 9, diagInnerW);
  }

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

  // 4. Draw complete unbroken ECG traces (alpha = 1.0 everywhere) with vertical overlap across rows
  if (viewMode === 'twelve' && twelveChunk) {
    const totalSamples = twelveChunk.II.length;
    const cols = 4;
    const colW = traceWidthPx / cols;
    const colDurationSec = totalDurationSec / cols;
    const colEndIdx = Math.min(totalSamples - 1, Math.max(1, Math.round(colDurationSec * hz)));
    const colLeads: StandardLeadName[][] = [
      ['I', 'II', 'III'],
      ['aVR', 'aVL', 'aVF'],
      ['V1', 'V2', 'V3'],
      ['V4', 'V5', 'V6'],
    ];

    const labelStamps: Array<{ lead: StandardLeadName; x: number; y: number }> = [];

    for (let r = 0; r < 3; r++) {
      const y0 = gridStartY + r * rowH;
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
        const colSamples = twelveChunk[lead].subarray(0, colEndIdx + 1);

        // Clip horizontally only so tall R/S waves overlap cleanly between adjacent vertical rows
        ctx.save();
        ctx.beginPath();
        ctx.rect(colX + 0.5, headerH, colW - 1, gridHeight);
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

        labelStamps.push({ lead, x: colX + 8, y: y0 + 8 });
      }
    }

    // Continuous Lead II rhythm strip across bottom row (general continuous time compás)
    const ry0 = gridStartY + 3 * rowH;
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
    ctx.save();
    ctx.beginPath();
    ctx.rect(calMargin, headerH, traceWidthPx, gridHeight);
    ctx.clip();
    strokeContinuousTrace(
      ctx,
      twelveChunk.II,
      0,
      totalSamples - 1,
      calMargin,
      traceWidthPx,
      rBaselineY,
      pxPerMv,
      PAPER_PALETTE.tracePrimary,
      2.1
    );
    ctx.restore();

    // Render lead label stamps above overlapping waveforms so labels always stay crisp
    for (const stamp of labelStamps) {
      ctx.fillStyle = PAPER_PALETTE.stampBg;
      ctx.fillRect(stamp.x, stamp.y, stamp.lead.length > 2 ? 42 : 30, 22);
      ctx.fillStyle = PAPER_PALETTE.textPrimary;
      ctx.font = '700 15px "IBM Plex Mono", monospace';
      ctx.fillText(stamp.lead, stamp.x + 4, stamp.y + 16);
    }

    ctx.fillStyle = PAPER_PALETTE.stampBg;
    ctx.fillRect(calMargin + 8, ry0 + 8, 290, 22);
    ctx.fillStyle = PAPER_PALETTE.textAccent;
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText(`II · TIRA CONTINUA GENERAL (${totalDurationSec.toFixed(1)} s)`, calMargin + 12, ry0 + 24);
  } else if (viewMode === 'six' && twelveChunk) {
    const totalSamples = twelveChunk.II.length;
    const cols = 3;
    const colW = traceWidthPx / cols;
    const colDurationSec = totalDurationSec / cols;
    const colEndIdx = Math.min(totalSamples - 1, Math.max(1, Math.round(colDurationSec * hz)));
    const colLeads: StandardLeadName[][] = [
      ['I', 'aVR'],
      ['II', 'aVL'],
      ['III', 'aVF'],
    ];

    const labelStamps: Array<{ lead: StandardLeadName; x: number; y: number }> = [];

    for (let r = 0; r < 2; r++) {
      const y0 = gridStartY + r * rowH;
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
        const colSamples = twelveChunk[lead].subarray(0, colEndIdx + 1);

        ctx.save();
        ctx.beginPath();
        ctx.rect(colX + 0.5, headerH, colW - 1, gridHeight);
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

        labelStamps.push({ lead, x: colX + 8, y: y0 + 8 });
      }
    }

    const ry0 = gridStartY + 2 * rowH;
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
    ctx.save();
    ctx.beginPath();
    ctx.rect(calMargin, headerH, traceWidthPx, gridHeight);
    ctx.clip();
    strokeContinuousTrace(
      ctx,
      twelveChunk.II,
      0,
      totalSamples - 1,
      calMargin,
      traceWidthPx,
      rBaselineY,
      pxPerMv,
      PAPER_PALETTE.tracePrimary,
      2.15
    );
    ctx.restore();

    for (const stamp of labelStamps) {
      ctx.fillStyle = PAPER_PALETTE.stampBg;
      ctx.fillRect(stamp.x, stamp.y, stamp.lead.length > 2 ? 42 : 30, 22);
      ctx.fillStyle = PAPER_PALETTE.textPrimary;
      ctx.font = '700 15px "IBM Plex Mono", monospace';
      ctx.fillText(stamp.lead, stamp.x + 4, stamp.y + 16);
    }

    ctx.fillStyle = PAPER_PALETTE.stampBg;
    ctx.fillRect(calMargin + 8, ry0 + 8, 290, 22);
    ctx.fillStyle = PAPER_PALETTE.textAccent;
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText(`II · TIRA CONTINUA GENERAL (${totalDurationSec.toFixed(1)} s)`, calMargin + 12, ry0 + 24);
  } else if (viewMode === 'extended' && extendedChunk) {
    const totalSamples = extendedChunk.II.length;
    const cols = 4;
    const colW = traceWidthPx / cols;
    const colDurationSec = totalDurationSec / cols;
    const colEndIdx = Math.min(totalSamples - 1, Math.max(1, Math.round(colDurationSec * hz)));
    const colLeads: Array<Array<ExtendedLeadName | null>> = [
      ['V3R', 'V7'],
      ['V4R', 'V8'],
      ['V5R', 'V9'],
      ['V6R', null],
    ];

    const labelStamps: Array<{ lead: ExtendedLeadName; x: number; y: number }> = [];

    for (let r = 0; r < 2; r++) {
      const y0 = gridStartY + r * rowH;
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
        if (lead) {
          const colSamples = extendedChunk[lead].subarray(0, colEndIdx + 1);
          ctx.save();
          ctx.beginPath();
          ctx.rect(colX + 0.5, headerH, colW - 1, gridHeight);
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
          labelStamps.push({ lead, x: colX + 8, y: y0 + 8 });
        } else {
          ctx.fillStyle = PAPER_PALETTE.stampBg;
          ctx.fillRect(colX + 16, y0 + 40, colW - 32, rowH - 80);
          ctx.fillStyle = PAPER_PALETTE.textAccent;
          ctx.font = '700 14px "IBM Plex Mono", monospace';
          ctx.fillText('UMBRAL ↑ST EXTENDIDO', colX + 28, y0 + 72);
          ctx.fillStyle = PAPER_PALETTE.textPrimary;
          ctx.font = '600 13px "IBM Plex Mono", monospace';
          ctx.fillText('V3R–V6R: ≥ 0.5 mm (VD)', colX + 28, y0 + 102);
          ctx.fillText('V7–V9:   ≥ 0.5 mm (Posterior)', colX + 28, y0 + 126);
        }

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
      }
    }

    const ry0 = gridStartY + 2 * rowH;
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
    ctx.save();
    ctx.beginPath();
    ctx.rect(calMargin, headerH, traceWidthPx, gridHeight);
    ctx.clip();
    strokeContinuousTrace(
      ctx,
      extendedChunk.II,
      0,
      totalSamples - 1,
      calMargin,
      traceWidthPx,
      rBaselineY,
      pxPerMv,
      PAPER_PALETTE.tracePrimary,
      2.15
    );
    ctx.restore();

    for (const stamp of labelStamps) {
      ctx.fillStyle = PAPER_PALETTE.stampBg;
      ctx.fillRect(stamp.x, stamp.y, 44, 22);
      ctx.fillStyle = PAPER_PALETTE.textPrimary;
      ctx.font = '700 15px "IBM Plex Mono", monospace';
      ctx.fillText(stamp.lead, stamp.x + 4, stamp.y + 16);
    }

    ctx.fillStyle = PAPER_PALETTE.stampBg;
    ctx.fillRect(calMargin + 8, ry0 + 8, 290, 22);
    ctx.fillStyle = PAPER_PALETTE.textAccent;
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText(`II · TIRA CONTINUA GENERAL (${totalDurationSec.toFixed(1)} s)`, calMargin + 12, ry0 + 24);
  } else {
    const baselineY = headerH + singleUpPx; // exact multiple of 40 px
    drawCalibrationPulse(
      ctx,
      pulseStartX,
      calMargin,
      baselineY,
      pxPerMm,
      pxPerMv,
      PAPER_PALETTE.tracePrimary
    );

    ctx.save();
    ctx.beginPath();
    ctx.rect(calMargin, headerH, traceWidthPx, gridHeight);
    ctx.clip();

    if (secondarySeries) {
      strokeContinuousTrace(
        ctx,
        secondarySeries,
        0,
        secondarySeries.length - 1,
        calMargin,
        traceWidthPx,
        baselineY,
        pxPerMv,
        PAPER_PALETTE.traceSecondary,
        1.9
      );
    } else if (compareSeries) {
      strokeContinuousTrace(
        ctx,
        compareSeries,
        0,
        compareSeries.length - 1,
        calMargin,
        traceWidthPx,
        baselineY,
        pxPerMv,
        PAPER_PALETTE.traceSecondary,
        1.9
      );
    }

    const activeSeries = mainSeries ?? generateLeadSeries(settings.activeLead, params, totalDurationSec, hz, 0);
    strokeContinuousTrace(
      ctx,
      activeSeries,
      0,
      activeSeries.length - 1,
      calMargin,
      traceWidthPx,
      baselineY,
      pxPerMv,
      PAPER_PALETTE.tracePrimary,
      2.15
    );
    ctx.restore();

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
  const totalFullSec = Math.floor(totalDurationSec + 0.001);
  for (let s = 0; s <= totalFullSec; s += tickStepSec) {
    const tx = calMargin + s * pxPerSec;
    if (tx > width - 16) break;
    ctx.beginPath();
    ctx.strokeStyle = PAPER_PALETTE.textAccent;
    ctx.lineWidth = 1.5;
    ctx.moveTo(tx, gridBottomY);
    ctx.lineTo(tx, gridBottomY + 8);
    ctx.stroke();
    ctx.textAlign = s === 0 ? 'left' : s === totalFullSec ? 'right' : 'center';
    ctx.fillText(`${s}s`, s === totalFullSec ? tx - 2 : tx, gridBottomY + 23);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = PAPER_PALETTE.textMuted;
  ctx.fillText('1 cuadro pequeño = 40 ms / 0.1 mV  ·  1 cuadro grande = 200 ms / 0.5 mV', width - 24, gridBottomY + 46);
  ctx.textAlign = 'left';

  return canvas;
}

export async function exportEcgPaperPng(
  options: EcgPaperExportOptions
): Promise<ExportFileResult> {
  const canvas = renderEcgPaperCanvas(options);
  return saveCanvasAsPng(canvas, options.filename);
}
