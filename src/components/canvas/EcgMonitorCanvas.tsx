import React, { useEffect, useRef, useState } from 'react';
import { getDisplayedHeartRate, sampleLeadAtTime } from '../../engine/ecgMath';
import { EcgParameters, LeadName, MonitorSettings } from '../../types/ecg';
import { getEcgPalette } from '../../utils/ecgCanvasTheme';
import { processMonitorAudioSweep } from '../../utils/monitorAudio';
import { LeftEdgeScrollStrip } from '../ui/LeftEdgeScrollStrip';

interface EcgMonitorCanvasProps {
  params: EcgParameters;
  settings: MonitorSettings;
  running: boolean;
  resetToken: number;
  sweepEffect?: boolean;
  height?: number;
  secondaryParams?: EcgParameters | null;
  secondaryLabel?: string;
  audioEnabled?: boolean;
}

interface CaliperMeasurement {
  x1Ratio: number;
  x2Ratio: number;
}

interface HeightRulerMeasurement {
  xRatio: number;
  mv: number;
}

const PX_PER_MM_BASE = 4.4;

const getCalibrationGeometry = (curSettings: MonitorSettings) => {
  const pxPerMm = PX_PER_MM_BASE * curSettings.zoom;
  const pulseW = (curSettings.speedMmPerSec === 50 ? 10 : 5) * pxPerMm;
  const pulseStartX = 12;
  const traceStartX = curSettings.showCalibration ? pulseStartX + pulseW + 10 : 10;
  return { pxPerMm, pulseW, pulseStartX, traceStartX };
};

export const EcgMonitorCanvas: React.FC<EcgMonitorCanvasProps> = ({
  params,
  settings,
  running,
  resetToken,
  sweepEffect = true,
  height = 380,
  secondaryParams = null,
  secondaryLabel = 'Señal B',
  audioEnabled = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const paramsRef = useRef(params);
  const secondaryParamsRef = useRef(secondaryParams);
  const settingsRef = useRef(settings);
  const runningRef = useRef(running);
  const sweepEffectRef = useRef(sweepEffect);
  const audioEnabledRef = useRef(audioEnabled);

  paramsRef.current = params;
  secondaryParamsRef.current = secondaryParams;
  settingsRef.current = settings;
  runningRef.current = running;
  sweepEffectRef.current = sweepEffect;
  audioEnabledRef.current = audioEnabled;

  const simTimeRef = useRef(6.2);
  const lastBeepSimTimeRef = useRef(-10);
  const panOffsetSecRef = useRef(0);
  const [panOffsetDisplay, setPanOffsetDisplay] = useState(0);

  const workerRef = useRef<Worker | null>(null);
  const chunkCacheRef = useRef<{
    startSec: number;
    hz: number;
    lead: LeadName;
    paramsKey: string;
    samples: Float32Array;
  } | null>(null);

  const [caliper, setCaliper] = useState<CaliperMeasurement | null>(null);
  const draggingCaliperRef = useRef(false);
  const caliperDragTargetRef = useRef<'x1' | 'x2'>('x2');
  const [heightRuler, setHeightRuler] = useState<HeightRulerMeasurement | null>(null);
  const [rulerThumbSide, setRulerThumbSide] = useState<'right' | 'left'>('right');
  const [lockRulerX, setLockRulerX] = useState(false);
  const heightDragModeRef = useRef<'both' | 'height_only'>('both');
  const draggingHeightRulerRef = useRef(false);
  const draggingPanRef = useRef<{ startX: number; initialOffsetSec: number } | null>(null);
  const [containerWidth, setContainerWidth] = useState(640);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setContainerWidth(Math.max(240, el.clientWidth));
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setContainerWidth(Math.max(240, width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    try {
      const worker = new Worker(new URL('../../engine/ecgWorker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (e) => {
        if (e.data?.type === 'single_chunk') {
          chunkCacheRef.current = {
            startSec: e.data.startTimeSec,
            hz: settingsRef.current.samplingRateHz,
            lead: settingsRef.current.activeLead,
            paramsKey: JSON.stringify(paramsRef.current),
            samples: e.data.samples,
          };
        }
      };
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      return undefined;
    }
  }, []);

  useEffect(() => {
    if (resetToken === 0) return;
    simTimeRef.current = 0;
    lastBeepSimTimeRef.current = -10;
    panOffsetSecRef.current = 0;
    setPanOffsetDisplay(0);
    chunkCacheRef.current = null;
  }, [resetToken]);

  useEffect(() => {
    if (running) {
      panOffsetSecRef.current = 0;
      setPanOffsetDisplay(0);
    }
  }, [running]);

  useEffect(() => {
    if (settings.heightRulerActive && !heightRuler) {
      setHeightRuler({ xRatio: 0.52, mv: 1.0 });
    }
  }, [settings.heightRulerActive, heightRuler]);

  useEffect(() => {
    if (!workerRef.current) return;
    const hz = settings.samplingRateHz;
    const windowStart = Math.max(0, simTimeRef.current - 12);
    workerRef.current.postMessage({
      type: 'generate_single',
      requestId: Date.now(),
      startTimeSec: windowStart,
      sampleCount: hz * 16,
      samplingRateHz: hz,
      lead: settings.activeLead,
      params,
    });
  }, [params, settings.activeLead, settings.samplingRateHz]);

  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();

    const drawFrame = (now: number) => {
      const dtReal = Math.min(0.05, Math.max(0, (now - lastPerf) / 1000));
      lastPerf = now;

      const curSettings = settingsRef.current;
      const curParams = paramsRef.current;
      const secParams = secondaryParamsRef.current;
      const palette = getEcgPalette(curSettings.displayTheme);

      if (runningRef.current) {
        const prevT = simTimeRef.current;
        const nextT = prevT + dtReal;
        simTimeRef.current = nextT;

        if (audioEnabledRef.current && dtReal > 0) {
          lastBeepSimTimeRef.current = processMonitorAudioSweep(
            prevT,
            nextT,
            lastBeepSimTimeRef.current,
            curParams,
            98
          );
        }
      }

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        if (runningRef.current) rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = Math.max(280, container.clientWidth);
      const cssHeight = height;

      if (canvas.width !== Math.floor(cssWidth * dpr) || canvas.height !== Math.floor(cssHeight * dpr)) {
        canvas.width = Math.floor(cssWidth * dpr);
        canvas.height = Math.floor(cssHeight * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        if (runningRef.current) rafId = requestAnimationFrame(drawFrame);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Monitor / Thermal paper screen
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      const { pxPerMm, pulseW, pulseStartX, traceStartX } = getCalibrationGeometry(curSettings);
      const pxPerSec = curSettings.speedMmPerSec * pxPerMm;
      const pxPerMv = curSettings.gainMmPerMv * pxPerMm;
      const baselineY = cssHeight * 0.58;
      const traceWidthPx = Math.max(40, cssWidth - traceStartX);
      const visibleDurationSec = traceWidthPx / pxPerSec;

      // Calibrated millimeter graticule anchored to (traceStartX, baselineY) so 0.00 mV and t=0 sit on 5 mm lines
      if (curSettings.showGrid) {
        const smallStep = pxPerMm;
        const bigStep = pxPerMm * 5;
        const drawAlignedGrid = (step: number, strokeStyle: string, lineWidth: number) => {
          ctx.beginPath();
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = lineWidth;
          for (let x = traceStartX; x < cssWidth; x += step) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, cssHeight);
          }
          for (let x = traceStartX - step; x >= 0; x -= step) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, cssHeight);
          }
          for (let y = baselineY; y < cssHeight; y += step) {
            ctx.moveTo(0, y);
            ctx.lineTo(cssWidth, y);
          }
          for (let y = baselineY - step; y >= 0; y -= step) {
            ctx.moveTo(0, y);
            ctx.lineTo(cssWidth, y);
          }
          ctx.stroke();
        };

        if (smallStep >= 3.0) {
          drawAlignedGrid(smallStep, palette.gridMinor, 0.5);
        }
        drawAlignedGrid(bigStep, palette.gridMajor, 0.85);
      }

      // Calibration pulse (1.0 mV tall, exact 200 ms wide: 5 mm at 25 mm/s, 10 mm at 50 mm/s)
      if (curSettings.showCalibration) {
        const pulseH = 1.0 * pxPerMv;
        ctx.beginPath();
        ctx.strokeStyle = palette.tracePrimary;
        ctx.lineWidth = 1.05;
        ctx.moveTo(6, baselineY);
        ctx.lineTo(pulseStartX, baselineY);
        ctx.lineTo(pulseStartX, baselineY - pulseH);
        ctx.lineTo(pulseStartX + pulseW, baselineY - pulseH);
        ctx.lineTo(pulseStartX + pulseW, baselineY);
        ctx.lineTo(traceStartX - 2, baselineY);
        ctx.stroke();
      }

      const isPaper = curSettings.displayTheme === 'paper';
      const effectiveEndTime = Math.max(0, simTimeRef.current + panOffsetSecRef.current);
      const useSweep = sweepEffectRef.current && runningRef.current;

      const curParamsKey = JSON.stringify(curParams);
      const cache = chunkCacheRef.current;
      const canUseCache =
        cache &&
        cache.lead === curSettings.activeLead &&
        cache.hz === curSettings.samplingRateHz &&
        cache.paramsKey === curParamsKey;

      const evalSample = (t: number, lead: LeadName, p: EcgParameters, allowCache: boolean): number => {
        if (allowCache && canUseCache && cache) {
          const exactIdx = (t - cache.startSec) * cache.hz;
          const i0 = Math.floor(exactIdx);
          if (i0 >= 0 && i0 + 1 < cache.samples.length) {
            const frac = exactIdx - i0;
            return cache.samples[i0] * (1 - frac) + cache.samples[i0 + 1] * frac;
          }
        }
        return sampleLeadAtTime(t, lead, p);
      };

      // High-resolution sub-pixel path rendering locked to fixed traceStartX grid (zero peak shimmer)
      const renderSegment = (
        xFrom: number,
        xTo: number,
        timeBase: number,
        lead: LeadName,
        p: EcgParameters,
        color: string,
        lineWidth: number,
        allowCache: boolean,
        alpha = 1
      ) => {
        if (xTo <= xFrom) return;
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        const dtPx = 1 / pxPerSec;
        const subSteps = Math.max(1, Math.min(3, Math.ceil(dtPx / 0.0025)));
        const dx = 1 / subSteps;

        ctx.beginPath();
        const startT = timeBase + (xFrom - traceStartX) / pxPerSec;
        let started = false;
        if (startT >= 0) {
          ctx.moveTo(xFrom, baselineY - evalSample(startT, lead, p, allowCache) * pxPerMv);
          started = true;
        }

        const firstStep = Math.ceil((xFrom - traceStartX) / dx);
        const lastStep = Math.floor((xTo - traceStartX) / dx);
        for (let step = firstStep; step <= lastStep; step++) {
          const x = traceStartX + step * dx;
          const t = timeBase + (x - traceStartX) / pxPerSec;
          if (t < 0) continue;
          const mv = evalSample(t, lead, p, allowCache);
          const y = baselineY - mv * pxPerMv;
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
        }

        const endT = timeBase + (xTo - traceStartX) / pxPerSec;
        if (started && endT >= 0) {
          ctx.lineTo(xTo, baselineY - evalSample(endT, lead, p, allowCache) * pxPerMv);
        }

        // Subtle tight phosphor glow (OLED monitor only) + razor-sharp clinical trace
        if (palette.traceGlow !== 'transparent') {
          ctx.globalAlpha = alpha * 0.08;
          ctx.lineWidth = lineWidth + 0.7;
          ctx.strokeStyle = color;
          ctx.stroke();
        }

        ctx.globalAlpha = alpha;
        ctx.lineWidth = isPaper ? Math.max(1.0, lineWidth) : lineWidth;
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.restore();
      };

      const renderTrace = (
        lead: LeadName,
        p: EcgParameters,
        color: string,
        lineWidth: number,
        allowCache: boolean
      ) => {
        if (useSweep) {
          const sweepPosSec = effectiveEndTime % visibleDurationSec;
          const sweepX = traceStartX + sweepPosSec * pxPerSec;
          const gapPx = 22;
          const cycleBase = Math.floor(effectiveEndTime / visibleDurationSec) * visibleDurationSec;

          renderSegment(traceStartX, sweepX, cycleBase, lead, p, color, lineWidth, allowCache, 1);

          if (cycleBase > 0 && sweepX + gapPx < cssWidth) {
            renderSegment(
              sweepX + gapPx,
              cssWidth,
              cycleBase - visibleDurationSec,
              lead,
              p,
              color,
              lineWidth,
              allowCache,
              0.56
            );
          }

          const headMv = evalSample(effectiveEndTime, lead, p, allowCache);
          const headY = baselineY - headMv * pxPerMv;
          ctx.fillStyle = palette.traceTip;
          ctx.beginPath();
          ctx.arc(sweepX, headY, 1.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const windowStart = Math.max(0, effectiveEndTime - visibleDurationSec);
          renderSegment(traceStartX, cssWidth, windowStart, lead, p, color, lineWidth, allowCache, 1);
        }
      };

      if (secParams) {
        renderTrace(curSettings.activeLead, secParams, palette.traceSecondary, 0.95, false);
      } else if (curSettings.compareLead && curSettings.compareLead !== curSettings.activeLead) {
        renderTrace(curSettings.compareLead, curParams, palette.traceSecondary, 0.95, false);
      }

      renderTrace(curSettings.activeLead, curParams, palette.tracePrimary, 1.05, true);

      // Zoom- & width-adaptive compact typography so numbers stay small and legible at any zoom
      const zoomNorm = Math.max(0.75, Math.min(1.8, curSettings.zoom));
      const narrowFactor = cssWidth < 460 ? 0.9 : 1;
      const zoomCompact =
        zoomNorm > 1.0
          ? Math.max(0.84, 1 - (zoomNorm - 1) * 0.16)
          : Math.max(0.88, 0.92 + (zoomNorm - 0.75) * 0.32);
      const monoFont = (basePx: number, weight = 600) =>
        `${weight} ${(basePx * narrowFactor * zoomCompact).toFixed(1)}px "IBM Plex Mono", monospace`;

      // Dynamic calibrated bottom time ruler (0s, 1s, 0.2s, 40ms granularity depending on zoom/speed)
      if (curSettings.showGrid) {
        ctx.save();
        const rulerY = cssHeight - 3;
        const show40ms = pxPerSec * 0.04 >= 7;
        const show200ms = pxPerSec * 0.2 >= 22;
        const show200msLbl = pxPerSec * 0.2 >= 44;
        const showHalfSec = !show200ms && pxPerSec * 0.5 >= 32;

        if (show40ms) {
          ctx.strokeStyle = palette.textAccent;
          ctx.globalAlpha = 0.38;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          for (let x = traceStartX; x < cssWidth - 6; x += pxPerSec * 0.04) {
            ctx.moveTo(x, rulerY - 2.5);
            ctx.lineTo(x, rulerY);
          }
          ctx.stroke();
        }

        if (show200ms || showHalfSec) {
          const stepSec = show200ms ? 0.2 : 0.5;
          ctx.strokeStyle = palette.textAccent;
          ctx.globalAlpha = 0.6;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          for (let s = stepSec; traceStartX + s * pxPerSec < cssWidth - 8; s += stepSec) {
            if (Math.abs(s - Math.round(s)) < 1e-4) continue;
            const x = traceStartX + s * pxPerSec;
            ctx.moveTo(x, rulerY - 4.5);
            ctx.lineTo(x, rulerY);
          }
          ctx.stroke();
        }

        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = palette.textAccent;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let s = 0; traceStartX + s * pxPerSec < cssWidth - 4; s += 1) {
          const x = traceStartX + s * pxPerSec;
          ctx.moveTo(x, rulerY - 7);
          ctx.lineTo(x, rulerY);
        }
        ctx.stroke();

        ctx.font = monoFont(8.2, 600);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        const secLabelStep = pxPerSec >= 44 ? 1 : 2;
        for (let s = 0; traceStartX + s * pxPerSec < cssWidth - 16; s += 0.2) {
          const secRound = Math.round(s * 10) / 10;
          const isWhole = Math.abs(secRound - Math.round(secRound)) < 1e-4;
          if (!isWhole && !show200msLbl) continue;
          if (isWhole && Math.round(secRound) % secLabelStep !== 0) continue;
          const x = traceStartX + secRound * pxPerSec;
          if (x < traceStartX + 12 && !isWhole) continue;
          const lbl = isWhole ? `${Math.round(secRound)}s` : `${secRound.toFixed(1)}s`;
          const tw = ctx.measureText(lbl).width + 4;
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = palette.stampBg;
          ctx.fillRect(x - tw / 2, rulerY - 17, tw, 10);
          ctx.globalAlpha = isWhole ? 0.92 : 0.72;
          ctx.fillStyle = isWhole ? palette.textAccent : palette.textMuted;
          ctx.fillText(lbl, x, rulerY - 7.5);
        }
        ctx.restore();
      }

      // Monitor channel stamp (top-left, zoom-adaptive compact monospace, non-overlapping)
      ctx.font = monoFont(11.5, 700);
      const leadLabelW = ctx.measureText(curSettings.activeLead).width;
      ctx.fillStyle = palette.tracePrimary;
      ctx.fillText(curSettings.activeLead, 14, 21);

      let hrStampW = 0;
      if (!curSettings.blindMode) {
        const displayedHr = getDisplayedHeartRate(curParams);
        const hrText = displayedHr !== null ? `FC ${displayedHr} lpm` : 'FC —';
        ctx.font = monoFont(11.5, 700);
        hrStampW = ctx.measureText(hrText).width;
        ctx.fillStyle = displayedHr !== null ? palette.hrColor : palette.alertColor;
        ctx.textAlign = 'right';
        ctx.fillText(hrText, cssWidth - 12, 21);
        ctx.textAlign = 'left';
      } else {
        const blindText = 'MODO CIEGO';
        ctx.font = monoFont(10.5, 600);
        hrStampW = ctx.measureText(blindText).width;
        ctx.fillStyle = palette.textAccent;
        ctx.textAlign = 'right';
        ctx.fillText(blindText, cssWidth - 12, 21);
        ctx.textAlign = 'left';
      }

      const metaX = 14 + leadLabelW + 10;
      const maxMetaW = Math.max(40, cssWidth - 18 - hrStampW - metaX);
      ctx.font = monoFont(10.2, 500);
      ctx.fillStyle = palette.textMuted;
      ctx.fillText(
        `${curSettings.speedMmPerSec} mm/s · ${curSettings.gainMmPerMv} mm/mV`,
        metaX,
        21,
        maxMetaW
      );

      if (secParams) {
        ctx.font = monoFont(10, 600);
        ctx.fillStyle = palette.traceSecondary;
        ctx.fillText(secondaryLabel, 14, 36, Math.max(80, cssWidth - 28));
      } else if (curSettings.compareLead && curSettings.compareLead !== curSettings.activeLead) {
        ctx.font = monoFont(10, 600);
        ctx.fillStyle = palette.traceSecondary;
        ctx.fillText(`Ref. ${curSettings.compareLead}`, 14, 36);
      }

      if (curSettings.caliperActive && caliper) {
        const rawX1 = traceStartX + caliper.x1Ratio * traceWidthPx;
        const rawX2 = traceStartX + caliper.x2Ratio * traceWidthPx;
        const leftX = Math.min(rawX1, rawX2);
        const rightX = Math.max(rawX1, rawX2);
        const spanPx = rightX - leftX;
        const calY = Math.max(46, Math.min(baselineY - 26, cssHeight * 0.28));

        ctx.save();
        ctx.strokeStyle = palette.caliperColor;
        ctx.lineWidth = 1.15;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(rawX1, 28);
        ctx.lineTo(rawX1, cssHeight - 16);
        ctx.moveTo(rawX2, 28);
        ctx.lineTo(rawX2, cssHeight - 16);
        ctx.stroke();
        ctx.setLineDash([]);

        if (spanPx >= 3) {
          // Connecting ruler bar with dynamic millimeter subdivisions
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(leftX, calY);
          ctx.lineTo(rightX, calY);
          ctx.stroke();

          const spanMm = spanPx / pxPerMm;
          const minorMmStep = pxPerMm >= 7.2 ? 0.5 : pxPerMm >= 3.8 ? 1 : 5;
          ctx.font = monoFont(8.0, 600);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          for (let mm = minorMmStep; mm < spanMm - 0.15; mm += minorMmStep) {
            const tx = leftX + mm * pxPerMm;
            const nearFive = Math.abs(mm / 5 - Math.round(mm / 5)) < 1e-4;
            const nearOne = Math.abs(mm - Math.round(mm)) < 1e-4;
            const tickH = nearFive ? 7 : nearOne ? 4.2 : 2.5;
            ctx.lineWidth = nearFive ? 1.15 : 0.8;
            ctx.beginPath();
            ctx.moveTo(tx, calY - tickH);
            ctx.lineTo(tx, calY + tickH * 0.65);
            ctx.stroke();
            if (nearFive && pxPerMm * 5 >= 22 && tx - leftX >= 14 && rightX - tx >= 14) {
              ctx.fillStyle = palette.caliperColor;
              ctx.fillText(String(Math.round(mm)), tx, calY + tickH * 0.75 + 2);
            }
          }

          // Compact zoom-adaptive measurement pill above caliper bar
          const dtMs = Math.round((spanPx / pxPerSec) * 1000);
          const bpmStr = dtMs >= 160 && dtMs <= 2500 ? ` · ${Math.round(60000 / dtMs)} lpm` : '';
          const calLabel = `${dtMs} ms · ${spanMm.toFixed(1)} mm${bpmStr}`;
          ctx.font = monoFont(9.4, 700);
          const pillW = Math.min(cssWidth - 16, ctx.measureText(calLabel).width + 10);
          const pillH = 15 * narrowFactor * zoomCompact;
          const pillX = Math.max(8, Math.min(cssWidth - pillW - 8, (leftX + rightX) / 2 - pillW / 2));
          const pillY = Math.max(30, calY - pillH - 9);
          ctx.fillStyle = palette.stampBg;
          ctx.fillRect(pillX, pillY, pillW, pillH);
          ctx.strokeStyle = palette.caliperColor;
          ctx.lineWidth = 1;
          ctx.strokeRect(pillX, pillY, pillW, pillH);
          ctx.fillStyle = palette.caliperColor;
          ctx.textBaseline = 'middle';
          ctx.fillText(calLabel, pillX + pillW / 2, pillY + pillH / 2 + 0.5, pillW - 6);
        }

        // Endpoint handles
        ctx.fillStyle = palette.caliperColor;
        ctx.beginPath();
        ctx.arc(rawX1, calY, 3, 0, Math.PI * 2);
        ctx.arc(rawX2, calY, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (curSettings.heightRulerActive) {
        const railWidth = cssWidth < 420 ? 36 : 42;
        const railX = rulerThumbSide === 'right' ? cssWidth - railWidth : 0;
        const railCenterX = railX + railWidth / 2;
        const railTop = 32;
        const railBottom = cssHeight - 12;

        // Isoelectric 0.00 mV baseline reference across the trace
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(traceStartX, baselineY);
        ctx.lineTo(cssWidth, baselineY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = monoFont(8.5, 500);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
        const zeroLabelX =
          rulerThumbSide === 'right'
            ? Math.max(traceStartX + 4, railX - 48)
            : Math.min(cssWidth - 48, railWidth + 6);
        ctx.fillText('0.00 mV', zeroLabelX, baselineY - 4);

        const activeRuler = heightRuler ?? { xRatio: 0.45, mv: 1.0 };
        const minRulerX = rulerThumbSide === 'left' ? Math.max(traceStartX + 8, railWidth + 10) : traceStartX + 8;
        const maxRulerX = rulerThumbSide === 'right' ? Math.max(minRulerX, railX - 10) : cssWidth - 8;
        const rulerX = Math.max(
          minRulerX,
          Math.min(maxRulerX, traceStartX + activeRuler.xRatio * traceWidthPx)
        );
        const rawTargetY = baselineY - activeRuler.mv * pxPerMv;
        const targetY = Math.max(8, Math.min(cssHeight - 8, rawTargetY));

        const dir = targetY <= baselineY ? -1 : 1; // -1 = upward (positive), +1 = downward (negative)
        const distPx = Math.abs(targetY - baselineY);
        // Place ruler spine on the side opposite the user's thumb rail so numbers & spine stay uncovered
        const preferredSideDir = rulerThumbSide === 'right' ? -1 : 1;
        const sideDir =
          preferredSideDir < 0
            ? rulerX - 54 >= traceStartX
              ? -1
              : 1
            : rulerX + 54 <= (rulerThumbSide === 'right' ? railX : cssWidth)
            ? 1
            : -1;
        const spineX = rulerX + sideDir * 18;
        const pointGap = 8; // clear open radius around the exact measured point

        // Offset vertical ruler spine anchored at baselineY (leaves the ECG point uncovered)
        ctx.strokeStyle = '#E5B85C';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(spineX, baselineY);
        ctx.lineTo(spineX, targetY);
        ctx.stroke();

        // Dynamic graduated ticks: 0.5 mm (high zoom), 1 mm, 5 mm, and 10 mm cadence when zoomed out
        const stepMm = pxPerMm >= 6.8 ? 0.5 : pxPerMm >= 3.0 ? 1 : 5;
        const maxMm = distPx / pxPerMm;
        const labelStepMm = pxPerMm * 5 >= 17 ? 5 : 10;
        const showMvUnit = pxPerMm * 5 >= 30;
        ctx.font = monoFont(8.4, 600);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.94)';
        ctx.textAlign = sideDir > 0 ? 'left' : 'right';
        for (let mm = stepMm; mm <= maxMm + 1e-4; mm += stepMm) {
          const tickY = baselineY + dir * mm * pxPerMm;
          const isMajor = Math.abs(mm / 5 - Math.round(mm / 5)) < 1e-4;
          const isWholeMm = Math.abs(mm - Math.round(mm)) < 1e-4;
          const tickLen = isMajor ? 8.5 : isWholeMm ? 4.2 : 2.4;
          ctx.lineWidth = isMajor ? 1.1 : 0.8;
          ctx.beginPath();
          ctx.moveTo(spineX, tickY);
          ctx.lineTo(spineX + sideDir * tickLen, tickY);
          ctx.stroke();
          if (isMajor && Math.round(mm) % labelStepMm === 0) {
            const mmInt = Math.round(mm);
            const mvTag = showMvUnit && mmInt % 10 === 0 ? ` (${(mmInt / curSettings.gainMmPerMv).toFixed(1)}mV)` : '';
            ctx.fillText(`${mmInt}${mvTag}`, spineX + sideDir * (tickLen + 3), tickY + 3);
          }
        }
        ctx.textAlign = 'left';

        // Baseline anchor edge (0 mm) stopping short of the point
        ctx.strokeStyle = '#E5B85C';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rulerX + sideDir * pointGap, baselineY);
        ctx.lineTo(spineX + sideDir * 8, baselineY);
        ctx.stroke();

        // Target alignment hairlines leaving open space around (rulerX, targetY)
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.92)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(spineX + sideDir * 8, targetY);
        ctx.lineTo(rulerX + sideDir * pointGap, targetY);
        ctx.stroke();

        // Horizontal alignment guide bridging the lateral thumb handle to the measured wave point
        const railConnectEdgeX = rulerThumbSide === 'right' ? railX + 5 : railWidth - 5;
        const pointBridgeStartX =
          rulerThumbSide === 'right' ? rulerX + pointGap : rulerX - pointGap;
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.58)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        if (
          (rulerThumbSide === 'right' && railConnectEdgeX > pointBridgeStartX) ||
          (rulerThumbSide === 'left' && railConnectEdgeX < pointBridgeStartX)
        ) {
          ctx.moveTo(railConnectEdgeX, targetY);
          ctx.lineTo(pointBridgeStartX, targetY);
        }
        // Short extension past the open gap on the far side for leveling
        const farExtensionX =
          rulerThumbSide === 'right'
            ? Math.max(traceStartX, rulerX - 34)
            : Math.min(cssWidth, rulerX + 34);
        ctx.moveTo(rulerX - (rulerThumbSide === 'right' ? pointGap : -pointGap), targetY);
        ctx.lineTo(farExtensionX, targetY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Open hollow reticle ring around the exact measured point so the wave stays 100% visible
        ctx.strokeStyle = '#E5B85C';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rulerX, targetY, 5.5, 0, Math.PI * 2);
        ctx.stroke();

        // Compact floating height/voltage pill near the reticle
        const signedMm = (baselineY - targetY) / pxPerMm;
        const signedMv = (baselineY - targetY) / pxPerMv;
        const signCh = signedMm > 0.05 ? '+' : signedMm < -0.05 ? '-' : '';
        const hText = `${signCh}${Math.abs(signedMm).toFixed(1)} mm · ${signCh}${Math.abs(signedMv).toFixed(2)} mV`;
        ctx.font = monoFont(8.8, 700);
        const hpW = ctx.measureText(hText).width + 8;
        const hpH = 14 * narrowFactor * zoomCompact;
        const minAreaX = rulerThumbSide === 'left' ? railWidth + 4 : traceStartX + 4;
        const maxAreaX = rulerThumbSide === 'right' ? railX - 4 : cssWidth - 4;
        const hpX = Math.max(
          minAreaX,
          Math.min(maxAreaX - hpW, sideDir < 0 ? rulerX + 12 : rulerX - hpW - 12)
        );
        const hpY = Math.max(30, Math.min(cssHeight - hpH - 18, targetY - hpH - 6));
        ctx.fillStyle = palette.stampBg;
        ctx.fillRect(hpX, hpY, hpW, hpH);
        ctx.strokeStyle = '#E5B85C';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(hpX, hpY, hpW, hpH);
        ctx.fillStyle = '#E5B85C';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hText, hpX + hpW / 2, hpY + hpH / 2 + 0.5, hpW - 4);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        // Lateral thumb control rail on the chosen edge so dragging height never obscures the vertical ruler
        ctx.fillStyle = 'rgba(7, 14, 20, 0.62)';
        ctx.fillRect(railX, railTop, railWidth, railBottom - railTop);

        ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.lineWidth = 1;
        const innerBorderX = rulerThumbSide === 'right' ? railX : railWidth;
        ctx.beginPath();
        ctx.moveTo(innerBorderX, railTop);
        ctx.lineTo(innerBorderX, railBottom);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
        ctx.beginPath();
        ctx.moveTo(railCenterX, railTop + 18);
        ctx.lineTo(railCenterX, railBottom - 8);
        ctx.stroke();

        // Baseline marker notch on the side rail
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(railCenterX - 8, baselineY);
        ctx.lineTo(railCenterX + 8, baselineY);
        ctx.stroke();

        ctx.font = monoFont(7.6, 600);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.78)';
        ctx.textAlign = 'center';
        ctx.fillText('ALTURA', railCenterX, railTop + 11);
        ctx.textAlign = 'left';

        // Movable tactile grip handle on the lateral rail aligned to targetY
        const handleW = railWidth - 10;
        const handleH = 22;
        const handleY = Math.max(railTop + 18 + handleH / 2, Math.min(railBottom - 4 - handleH / 2, targetY));
        ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
        ctx.strokeStyle = '#E5B85C';
        ctx.lineWidth = 1.4;
        ctx.fillRect(railCenterX - handleW / 2, handleY - handleH / 2, handleW, handleH);
        ctx.strokeRect(railCenterX - handleW / 2, handleY - handleH / 2, handleW, handleH);

        // Grip lines inside thumb handle
        ctx.beginPath();
        ctx.moveTo(railCenterX - 6, handleY - 3);
        ctx.lineTo(railCenterX + 6, handleY - 3);
        ctx.moveTo(railCenterX - 6, handleY);
        ctx.lineTo(railCenterX + 6, handleY);
        ctx.moveTo(railCenterX - 6, handleY + 3);
        ctx.lineTo(railCenterX + 6, handleY + 3);
        ctx.stroke();

        ctx.restore();
      }

      ctx.restore();
      if (runningRef.current) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [height, running, params, secondaryParams, settings, caliper, heightRuler, rulerThumbSide, panOffsetDisplay, resetToken]);

  const computeHeightRulerFromPointer = (
    clientX: number,
    clientY: number,
    rect: DOMRect,
    heightOnly: boolean,
    prevXRatio: number
  ): HeightRulerMeasurement => {
    const { pxPerMm, traceStartX } = getCalibrationGeometry(settings);
    const pxPerMv = settings.gainMmPerMv * pxPerMm;
    const traceWidthPx = Math.max(40, rect.width - traceStartX);
    const railWidth = 42;
    const minX = rulerThumbSide === 'left' ? Math.max(traceStartX + 8, railWidth + 10) : traceStartX + 8;
    const maxX = rulerThumbSide === 'right' ? Math.max(minX, rect.width - railWidth - 10) : rect.width - 8;
    const clampedClientLocalX = Math.max(minX, Math.min(maxX, clientX - rect.left));
    const xRatio = heightOnly
      ? prevXRatio
      : Math.max(0, Math.min(1, (clampedClientLocalX - traceStartX) / traceWidthPx));
    const localY = Math.max(8, Math.min(rect.height - 8, clientY - rect.top));
    const baselineY = rect.height * 0.58;
    const mv = Math.abs(localY - baselineY) < 2 ? 0 : (baselineY - localY) / pxPerMv;
    return { xRatio, mv };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { traceStartX } = getCalibrationGeometry(settings);
    const traceWidthPx = Math.max(40, rect.width - traceStartX);
    const localX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, (localX - traceStartX) / traceWidthPx));

    if (settings.heightRulerActive) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointers
      }
      draggingHeightRulerRef.current = true;
      const hitSideRail =
        rulerThumbSide === 'right' ? localX >= rect.width - 46 : localX <= 46;
      const isHeightOnly = hitSideRail || lockRulerX;
      heightDragModeRef.current = isHeightOnly ? 'height_only' : 'both';
      setHeightRuler((prev) =>
        computeHeightRulerFromPointer(
          e.clientX,
          e.clientY,
          rect,
          isHeightOnly,
          prev?.xRatio ?? 0.45
        )
      );
    } else if (settings.caliperActive) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointers
      }
      draggingCaliperRef.current = true;
      if (caliper) {
        const x1Px = traceStartX + caliper.x1Ratio * traceWidthPx;
        const x2Px = traceStartX + caliper.x2Ratio * traceWidthPx;
        const dist1 = Math.abs(localX - x1Px);
        const dist2 = Math.abs(localX - x2Px);
        if (Math.min(dist1, dist2) <= 28) {
          const target: 'x1' | 'x2' = dist1 <= dist2 ? 'x1' : 'x2';
          caliperDragTargetRef.current = target;
          setCaliper((prev) => (prev ? { ...prev, [target]: ratio } : null));
          return;
        }
      }
      caliperDragTargetRef.current = 'x2';
      setCaliper({ x1Ratio: ratio, x2Ratio: ratio });
    } else if (!running) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointers
      }
      draggingPanRef.current = {
        startX: e.clientX,
        initialOffsetSec: panOffsetSecRef.current,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { pxPerMm, traceStartX } = getCalibrationGeometry(settings);
    const pxPerSec = settings.speedMmPerSec * pxPerMm;
    const traceWidthPx = Math.max(40, rect.width - traceStartX);

    if (settings.heightRulerActive && draggingHeightRulerRef.current) {
      const isHeightOnly = heightDragModeRef.current === 'height_only';
      setHeightRuler((prev) =>
        computeHeightRulerFromPointer(
          e.clientX,
          e.clientY,
          rect,
          isHeightOnly,
          prev?.xRatio ?? 0.45
        )
      );
    } else if (settings.caliperActive && draggingCaliperRef.current) {
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left - traceStartX) / traceWidthPx));
      const target = caliperDragTargetRef.current;
      setCaliper((prev) => (prev ? { ...prev, [target]: ratio } : null));
    } else if (draggingPanRef.current && !running) {
      const dx = e.clientX - draggingPanRef.current.startX;
      const nextOffset = Math.max(
        -simTimeRef.current,
        Math.min(0, draggingPanRef.current.initialOffsetSec - dx / pxPerSec)
      );
      panOffsetSecRef.current = nextOffset;
      setPanOffsetDisplay(Number(nextOffset.toFixed(2)));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic release errors
    }
    draggingCaliperRef.current = false;
    draggingHeightRulerRef.current = false;
    heightDragModeRef.current = 'both';
    draggingPanRef.current = null;
  };

  const shiftPan = (deltaSec: number) => {
    const next = Math.max(-simTimeRef.current, Math.min(0, panOffsetSecRef.current + deltaSec));
    panOffsetSecRef.current = next;
    setPanOffsetDisplay(Number(next.toFixed(2)));
  };

  const { pxPerMm: pxPerMmUi, traceStartX: traceStartXUi } = getCalibrationGeometry(settings);
  const pxPerSecUi = settings.speedMmPerSec * pxPerMmUi;
  const pxPerMvUi = settings.gainMmPerMv * pxPerMmUi;
  const traceWidthPxUi = Math.max(40, containerWidth - traceStartXUi);

  const activeHeightRuler = heightRuler ?? { xRatio: 0.52, mv: 1.0 };
  const baselineYUi = height * 0.58;
  const targetYUi = Math.max(8, Math.min(height - 8, baselineYUi - activeHeightRuler.mv * pxPerMvUi));
  const signedMvUi = (baselineYUi - targetYUi) / pxPerMvUi;
  const signedMmUi = (baselineYUi - targetYUi) / pxPerMmUi;
  const formatSigned = (val: number, tol: number, decimals: number) => {
    const sign = val > tol ? '+' : val < -tol ? '-' : '';
    return `${sign}${Math.abs(val).toFixed(decimals)}`;
  };

  const caliperDeltaMs = caliper
    ? Math.round((Math.abs(caliper.x2Ratio - caliper.x1Ratio) * traceWidthPxUi / pxPerSecUi) * 1000)
    : 0;
  const caliperEquivBpm = caliperDeltaMs > 40 ? Math.round(60000 / caliperDeltaMs) : 0;

  const hasTouchTrap =
    settings.heightRulerActive || settings.caliperActive || !running;

  return (
    <div className="flex flex-row items-stretch w-full bg-[#060C0A]">
      {hasTouchTrap && (
        <LeftEdgeScrollStrip label="Borde lateral para deslizar la pantalla sobre el monitor ECG" />
      )}
      <div ref={containerRef} className="relative flex-1 min-w-0 select-none bg-[#060C0A]">
      <canvas
        ref={canvasRef}
        data-testid="ecg-monitor-canvas"
        data-ecg-export="true"
        data-sim-running={running ? 'true' : 'false'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={(e) => {
          try {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
              handlePointerUp(e);
            }
          } catch {
            handlePointerUp(e);
          }
        }}
        style={{ height: `${height}px` }}
        className={`block w-full ${
          settings.heightRulerActive
            ? 'touch-none cursor-ns-resize'
            : settings.caliperActive
            ? 'touch-none cursor-crosshair'
            : !running
            ? 'touch-none cursor-grab active:cursor-grabbing'
            : 'touch-pan-y cursor-default'
        }`}
      />
      {settings.heightRulerActive && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-1.5 bg-[#131E33] border-t border-[#24344D] text-xs font-mono-tabular">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#E5B85C] font-semibold">Regla basal (0.00 mV)</span>
            <span className="text-[#EDF4FC]">
              Altura: <strong>{formatSigned(signedMmUi, 0.05, 1)} mm</strong>
            </span>
            <span className="text-[#E5B85C]">
              Voltaje: <strong>{formatSigned(signedMvUi, 0.005, 2)} mV</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRulerThumbSide((s) => (s === 'right' ? 'left' : 'right'))}
              className="px-2 py-1 bg-[#0B1220] border border-[#24344D] hover:border-[#E5B85C] text-[11px] text-[#CBD9EC] rounded-sm transition-colors"
              title="Cambiar de lado el riel táctil lateral de altura"
            >
              Riel: {rulerThumbSide === 'right' ? 'Derecha' : 'Izquierda'}
            </button>
            <button
              type="button"
              onClick={() => setLockRulerX((v) => !v)}
              className={`px-2 py-1 border text-[11px] rounded-sm transition-colors ${
                lockRulerX
                  ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                  : 'bg-[#0B1220] border-[#24344D] hover:border-[#BAE6FD] text-[#CBD9EC]'
              }`}
              title="Al fijar X puedes presionar en cualquier parte fuera de la onda para medir altura"
            >
              {lockRulerX ? 'Posición X fija' : 'Mover onda + altura'}
            </button>
            <span className="text-[#889DBB] text-[11px]">
              Usa el riel lateral ({settings.gainMmPerMv} mm/mV)
            </span>
          </div>
        </div>
      )}
      {settings.caliperActive && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-1.5 bg-[#131E33] border-t border-[#24344D] text-xs font-mono-tabular">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#BAE6FD] font-semibold">Calibrador</span>
            {caliper ? (
              <>
                <span className="text-[#EDF4FC]">
                  Δt: <strong>{caliperDeltaMs} ms</strong>
                </span>
                <span className="text-[#BAE6FD]">
                  {caliperEquivBpm > 0 ? `FC eq: ${caliperEquivBpm} lpm` : 'Arrastra para medir'}
                </span>
              </>
            ) : (
              <span className="text-[#889DBB]">Arrastra horizontalmente sobre el trazo</span>
            )}
          </div>
          <span className="text-[#889DBB] text-[11px]">{settings.speedMmPerSec} mm/s</span>
        </div>
      )}
      {!running && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#131E33] border-t border-[#24344D] text-xs">
          <span className="text-[#889DBB] font-mono-tabular">
            Congelado · Desplazamiento: {panOffsetDisplay >= 0 ? `+${panOffsetDisplay}` : panOffsetDisplay} s
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftPan(-1.0)}
              className="px-2.5 py-1 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-[#EDF4FC] transition-colors whitespace-nowrap"
            >
              ← -1.0 s
            </button>
            <button
              type="button"
              onClick={() => shiftPan(1.0)}
              className="px-2.5 py-1 bg-[#1B2942] hover:bg-[#233452] border border-[#24344D] text-[#EDF4FC] transition-colors whitespace-nowrap"
            >
              +1.0 s →
            </button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
