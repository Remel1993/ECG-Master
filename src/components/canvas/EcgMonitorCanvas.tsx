import React, { useEffect, useRef, useState } from 'react';
import { getDisplayedHeartRate, sampleLeadAtTime } from '../../engine/ecgMath';
import { EcgParameters, LeadName, MonitorSettings } from '../../types/ecg';
import { getEcgPalette } from '../../utils/ecgCanvasTheme';
import { processMonitorAudioSweep } from '../../utils/monitorAudio';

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
    setContainerWidth(Math.max(280, el.clientWidth));
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setContainerWidth(Math.max(280, width));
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

      // Monitor channel stamp (top-left, subtle technical monospace)
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.tracePrimary;
      ctx.fillText(curSettings.activeLead, 14, 22);

      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.textMuted;
      ctx.fillText(
        `${curSettings.speedMmPerSec} mm/s · ${curSettings.gainMmPerMv} mm/mV`,
        48,
        22
      );

      // Top-right corner heart rate stamp (hidden when blindMode is active)
      if (!curSettings.blindMode) {
        const displayedHr = getDisplayedHeartRate(curParams);
        const hrText = displayedHr !== null ? `FC ${displayedHr} lpm` : 'FC —';
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.fillStyle = displayedHr !== null ? palette.hrColor : palette.alertColor;
        ctx.textAlign = 'right';
        ctx.fillText(hrText, cssWidth - 12, 22);
        ctx.textAlign = 'left';
      } else {
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = palette.textAccent;
        ctx.textAlign = 'right';
        ctx.fillText('MODO CIEGO', cssWidth - 12, 22);
        ctx.textAlign = 'left';
      }

      if (secParams) {
        ctx.fillStyle = palette.traceSecondary;
        ctx.fillText(secondaryLabel, 14, 38);
      } else if (curSettings.compareLead && curSettings.compareLead !== curSettings.activeLead) {
        ctx.fillStyle = palette.traceSecondary;
        ctx.fillText(`Ref. ${curSettings.compareLead}`, 14, 38);
      }

      if (curSettings.caliperActive && caliper) {
        const x1 = traceStartX + caliper.x1Ratio * traceWidthPx;
        const x2 = traceStartX + caliper.x2Ratio * traceWidthPx;

        ctx.strokeStyle = palette.caliperColor;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x1, 0);
        ctx.lineTo(x1, cssHeight);
        ctx.moveTo(x2, 0);
        ctx.lineTo(x2, cssHeight);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (curSettings.heightRulerActive) {
        const railWidth = 42;
        const railX = rulerThumbSide === 'right' ? cssWidth - railWidth : 0;
        const railCenterX = railX + railWidth / 2;
        const railTop = 32;
        const railBottom = cssHeight - 6;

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

        ctx.font = '500 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(245, 158, 11, 0.8)';
        const zeroLabelX =
          rulerThumbSide === 'right'
            ? Math.max(traceStartX + 4, railX - 46)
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
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(spineX, baselineY);
        ctx.lineTo(spineX, targetY);
        ctx.stroke();

        // Graduated 1 mm & 5 mm ticks extending outward from the ruler spine
        const totalMm = Math.floor(distPx / pxPerMm);
        ctx.lineWidth = 1;
        ctx.font = '500 9px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(245, 158, 11, 0.92)';
        ctx.textAlign = sideDir > 0 ? 'left' : 'right';
        for (let mm = 1; mm <= totalMm; mm++) {
          const tickY = baselineY + dir * mm * pxPerMm;
          const isMajor = mm % 5 === 0;
          const tickLen = isMajor ? 9 : 4.5;
          ctx.beginPath();
          ctx.moveTo(spineX, tickY);
          ctx.lineTo(spineX + sideDir * tickLen, tickY);
          ctx.stroke();
          if (isMajor && pxPerMm * 5 >= 15) {
            ctx.fillText(String(mm), spineX + sideDir * (tickLen + 3), tickY + 3);
          }
        }
        ctx.textAlign = 'left';

        // Baseline anchor edge (0 mm) stopping short of the point
        ctx.strokeStyle = '#E5B85C';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(rulerX + sideDir * pointGap, baselineY);
        ctx.lineTo(spineX + sideDir * 8, baselineY);
        ctx.stroke();

        // Target alignment hairlines leaving open space around (rulerX, targetY)
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.92)';
        ctx.lineWidth = 1.3;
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

        ctx.font = '600 8px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(245, 158, 11, 0.78)';
        ctx.textAlign = 'center';
        ctx.fillText('ALTURA', railCenterX, railTop + 11);
        ctx.textAlign = 'left';

        // Movable tactile grip handle on the lateral rail aligned to targetY
        const handleW = 30;
        const handleH = 24;
        const handleY = Math.max(railTop + 18 + handleH / 2, Math.min(railBottom - 4 - handleH / 2, targetY));
        ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
        ctx.strokeStyle = '#E5B85C';
        ctx.lineWidth = 1.4;
        ctx.fillRect(railCenterX - handleW / 2, handleY - handleH / 2, handleW, handleH);
        ctx.strokeRect(railCenterX - handleW / 2, handleY - handleH / 2, handleW, handleH);

        // Grip lines inside thumb handle
        ctx.beginPath();
        ctx.moveTo(railCenterX - 7, handleY - 3);
        ctx.lineTo(railCenterX + 7, handleY - 3);
        ctx.moveTo(railCenterX - 7, handleY);
        ctx.lineTo(railCenterX + 7, handleY);
        ctx.moveTo(railCenterX - 7, handleY + 3);
        ctx.lineTo(railCenterX + 7, handleY + 3);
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
      e.currentTarget.setPointerCapture(e.pointerId);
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
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingCaliperRef.current = true;
      setCaliper({ x1Ratio: ratio, x2Ratio: ratio });
    } else if (!running) {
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
      setCaliper((prev) => (prev ? { ...prev, x2Ratio: ratio } : null));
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
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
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

  return (
    <div ref={containerRef} className="relative w-full select-none bg-[#0C1412]">
      <canvas
        ref={canvasRef}
        data-testid="ecg-monitor-canvas"
        data-ecg-export="true"
        data-sim-running={running ? 'true' : 'false'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{ height: `${height}px` }}
        className={`block w-full ${
          settings.heightRulerActive
            ? 'touch-none cursor-ns-resize'
            : settings.caliperActive
            ? 'touch-none cursor-crosshair'
            : !running
            ? 'touch-pan-y cursor-grab active:cursor-grabbing'
            : 'touch-pan-y cursor-default'
        }`}
      />
      {settings.heightRulerActive && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-1.5 bg-[#192824] border-t border-[#263B35] text-xs font-mono-tabular">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#E5B85C] font-semibold">Regla basal (0.00 mV)</span>
            <span className="text-[#EAF3EF]">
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
              className="px-2 py-1 bg-[#101A18] border border-[#263B35] hover:border-[#E5B85C] text-[11px] text-[#CFE0D9] rounded-sm transition-colors"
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
                  : 'bg-[#101A18] border-[#263B35] hover:border-[#B8F3D9] text-[#CFE0D9]'
              }`}
              title="Al fijar X puedes presionar en cualquier parte fuera de la onda para medir altura"
            >
              {lockRulerX ? 'Posición X fija' : 'Mover onda + altura'}
            </button>
            <span className="text-[#8FA89F] text-[11px]">
              Usa el riel lateral ({settings.gainMmPerMv} mm/mV)
            </span>
          </div>
        </div>
      )}
      {settings.caliperActive && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-1.5 bg-[#192824] border-t border-[#263B35] text-xs font-mono-tabular">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#B8F3D9] font-semibold">Calibrador</span>
            {caliper ? (
              <>
                <span className="text-[#EAF3EF]">
                  Δt: <strong>{caliperDeltaMs} ms</strong>
                </span>
                <span className="text-[#B8F3D9]">
                  {caliperEquivBpm > 0 ? `FC eq: ${caliperEquivBpm} lpm` : 'Arrastra para medir'}
                </span>
              </>
            ) : (
              <span className="text-[#8FA89F]">Arrastra horizontalmente sobre el trazo</span>
            )}
          </div>
          <span className="text-[#8FA89F] text-[11px]">{settings.speedMmPerSec} mm/s</span>
        </div>
      )}
      {!running && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#192824] border-t border-[#263B35] text-xs">
          <span className="text-[#8FA89F] font-mono-tabular">
            Congelado · Desplazamiento: {panOffsetDisplay >= 0 ? `+${panOffsetDisplay}` : panOffsetDisplay} s
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftPan(-1.0)}
              className="px-2.5 py-1 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-[#EAF3EF] transition-colors whitespace-nowrap"
            >
              ← -1.0 s
            </button>
            <button
              type="button"
              onClick={() => shiftPan(1.0)}
              className="px-2.5 py-1 bg-[#1F322D] hover:bg-[#253B35] border border-[#263B35] text-[#EAF3EF] transition-colors whitespace-nowrap"
            >
              +1.0 s →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
