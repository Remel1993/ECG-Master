import React, { useEffect, useRef, useState } from 'react';
import { sampleLeadAtTime } from '../../engine/ecgMath';
import { EcgParameters, LeadName, MonitorSettings } from '../../types/ecg';

interface EcgMonitorCanvasProps {
  params: EcgParameters;
  settings: MonitorSettings;
  running: boolean;
  resetToken: number;
  sweepEffect?: boolean;
  height?: number;
  secondaryParams?: EcgParameters | null;
  secondaryLabel?: string;
}

interface CaliperMeasurement {
  x1Ratio: number;
  x2Ratio: number;
}

const PX_PER_MM_BASE = 4.4;

export const EcgMonitorCanvas: React.FC<EcgMonitorCanvasProps> = ({
  params,
  settings,
  running,
  resetToken,
  sweepEffect = true,
  height = 380,
  secondaryParams = null,
  secondaryLabel = 'Señal B',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const paramsRef = useRef(params);
  const secondaryParamsRef = useRef(secondaryParams);
  const settingsRef = useRef(settings);
  const runningRef = useRef(running);
  const sweepEffectRef = useRef(sweepEffect);

  paramsRef.current = params;
  secondaryParamsRef.current = secondaryParams;
  settingsRef.current = settings;
  runningRef.current = running;
  sweepEffectRef.current = sweepEffect;

  const simTimeRef = useRef(6.2);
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
  const draggingPanRef = useRef<{ startX: number; initialOffsetSec: number } | null>(null);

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

      if (runningRef.current) {
        simTimeRef.current += dtReal;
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

      const curSettings = settingsRef.current;
      const curParams = paramsRef.current;
      const secParams = secondaryParamsRef.current;

      // Deep OLED clinical monitor screen
      ctx.fillStyle = '#03080C';
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      const pxPerMm = PX_PER_MM_BASE * curSettings.zoom;
      const pxPerSec = curSettings.speedMmPerSec * pxPerMm;
      const pxPerMv = curSettings.gainMmPerMv * pxPerMm;

      // Subtle, calibrated clinical millimeter graticule (never competes with waveform)
      if (curSettings.showGrid) {
        const smallStep = pxPerMm;
        const bigStep = pxPerMm * 5;

        if (smallStep >= 3.2) {
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(38, 72, 92, 0.18)';
          ctx.lineWidth = 0.5;
          for (let x = 0; x < cssWidth; x += smallStep) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, cssHeight);
          }
          for (let y = 0; y < cssHeight; y += smallStep) {
            ctx.moveTo(0, y);
            ctx.lineTo(cssWidth, y);
          }
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.strokeStyle = 'rgba(46, 92, 115, 0.34)';
        ctx.lineWidth = 0.85;
        for (let x = 0; x < cssWidth; x += bigStep) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, cssHeight);
        }
        for (let y = 0; y < cssHeight; y += bigStep) {
          ctx.moveTo(0, y);
          ctx.lineTo(cssWidth, y);
        }
        ctx.stroke();
      }

      const baselineY = cssHeight * 0.58;
      const calWidthPx = curSettings.showCalibration ? 6.5 * pxPerMm : 0;
      const traceStartX = calWidthPx + 10;
      const traceWidthPx = Math.max(40, cssWidth - traceStartX);
      const visibleDurationSec = traceWidthPx / pxPerSec;

      // Calibration pulse (1.0 mV tall, 200 ms wide)
      if (curSettings.showCalibration) {
        const pulseW = 5 * pxPerMm * (curSettings.speedMmPerSec === 50 ? 0.5 : 1);
        const pulseH = 1.0 * pxPerMv;
        ctx.beginPath();
        ctx.strokeStyle = '#00F068';
        ctx.lineWidth = 1.8;
        ctx.moveTo(8, baselineY);
        ctx.lineTo(13, baselineY);
        ctx.lineTo(13, baselineY - pulseH);
        ctx.lineTo(13 + Math.max(9, pulseW * 0.5), baselineY - pulseH);
        ctx.lineTo(13 + Math.max(9, pulseW * 0.5), baselineY);
        ctx.lineTo(18 + Math.max(9, pulseW * 0.5), baselineY);
        ctx.stroke();
      }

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

        // Subtle clinical phosphor bloom + crisp analog-sampled trace
        ctx.globalAlpha = alpha * 0.13;
        ctx.lineWidth = lineWidth + 1.6;
        ctx.strokeStyle = color;
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.lineWidth = lineWidth;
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
          ctx.fillStyle = '#E6FFF0';
          ctx.beginPath();
          ctx.arc(sweepX, headY, 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const windowStart = Math.max(0, effectiveEndTime - visibleDurationSec);
          renderSegment(traceStartX, cssWidth, windowStart, lead, p, color, lineWidth, allowCache, 1);
        }
      };

      if (secParams) {
        renderTrace(curSettings.activeLead, secParams, '#38BDF8', 1.45, false);
      } else if (curSettings.compareLead && curSettings.compareLead !== curSettings.activeLead) {
        renderTrace(curSettings.compareLead, curParams, '#38BDF8', 1.4, false);
      }

      renderTrace(curSettings.activeLead, curParams, '#00F068', 1.65, true);

      // Monitor channel stamp (top-left, subtle technical monospace)
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#00F068';
      ctx.fillText(curSettings.activeLead, 14, 22);

      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#839BA8';
      ctx.fillText(
        `${curSettings.speedMmPerSec} mm/s · ${curSettings.gainMmPerMv} mm/mV · ${curSettings.samplingRateHz} Hz`,
        48,
        22
      );

      if (secParams) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillText(secondaryLabel, 14, 38);
      } else if (curSettings.compareLead && curSettings.compareLead !== curSettings.activeLead) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillText(`Ref. ${curSettings.compareLead}`, 14, 38);
      }

      if (curSettings.caliperActive && caliper) {
        const x1 = traceStartX + caliper.x1Ratio * traceWidthPx;
        const x2 = traceStartX + caliper.x2Ratio * traceWidthPx;
        const deltaPx = Math.abs(x2 - x1);
        const deltaMs = Math.round((deltaPx / pxPerSec) * 1000);
        const equivBpm = deltaMs > 40 ? Math.round(60000 / deltaMs) : 0;

        ctx.fillStyle = 'rgba(56, 189, 248, 0.10)';
        ctx.fillRect(Math.min(x1, x2), 0, deltaPx, cssHeight);

        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x1, 0);
        ctx.lineTo(x1, cssHeight);
        ctx.moveTo(x2, 0);
        ctx.lineTo(x2, cssHeight);
        ctx.stroke();
        ctx.setLineDash([]);

        const midX = Math.max(60, Math.min(cssWidth - 155, (x1 + x2) / 2 - 70));
        ctx.fillStyle = 'rgba(5, 10, 14, 0.94)';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1;
        ctx.fillRect(midX, 34, 148, 38);
        ctx.strokeRect(midX, 34, 148, 38);

        ctx.fillStyle = '#E6EFF4';
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillText(`Δt: ${deltaMs} ms`, midX + 8, 50);
        ctx.fillStyle = '#38BDF8';
        ctx.fillText(equivBpm > 0 ? `FC eq: ${equivBpm} lpm` : 'Arrastra para medir', midX + 8, 65);
      }

      ctx.restore();
      if (runningRef.current) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [height, running, params, secondaryParams, settings, caliper, panOffsetDisplay, resetToken]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pxPerMm = PX_PER_MM_BASE * settings.zoom;
    const calWidthPx = settings.showCalibration ? 6.5 * pxPerMm : 0;
    const traceStartX = calWidthPx + 10;
    const traceWidthPx = Math.max(40, rect.width - traceStartX);
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left - traceStartX) / traceWidthPx));

    if (settings.caliperActive) {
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
    const pxPerMm = PX_PER_MM_BASE * settings.zoom;
    const pxPerSec = settings.speedMmPerSec * pxPerMm;
    const calWidthPx = settings.showCalibration ? 6.5 * pxPerMm : 0;
    const traceStartX = calWidthPx + 10;
    const traceWidthPx = Math.max(40, rect.width - traceStartX);

    if (settings.caliperActive && draggingCaliperRef.current) {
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

  const handlePointerUp = () => {
    draggingCaliperRef.current = false;
    draggingPanRef.current = null;
  };

  const shiftPan = (deltaSec: number) => {
    const next = Math.max(-simTimeRef.current, Math.min(0, panOffsetSecRef.current + deltaSec));
    panOffsetSecRef.current = next;
    setPanOffsetDisplay(Number(next.toFixed(2)));
  };

  return (
    <div ref={containerRef} className="relative w-full select-none bg-[#03080C]">
      <canvas
        ref={canvasRef}
        data-testid="ecg-monitor-canvas"
        data-sim-running={running ? 'true' : 'false'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{ height: `${height}px` }}
        className={`block w-full ${
          settings.caliperActive
            ? 'touch-none cursor-crosshair'
            : !running
            ? 'touch-pan-y cursor-grab active:cursor-grabbing'
            : 'touch-pan-y cursor-default'
        }`}
      />
      {!running && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#0A131A] border-t border-[#192A37] text-xs">
          <span className="text-[#839BA8] font-mono-tabular">
            Congelado · Desplazamiento: {panOffsetDisplay >= 0 ? `+${panOffsetDisplay}` : panOffsetDisplay} s
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftPan(-1.0)}
              className="px-2.5 py-1 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-[#E6EFF4] transition-colors whitespace-nowrap"
            >
              ← -1.0 s
            </button>
            <button
              type="button"
              onClick={() => shiftPan(1.0)}
              className="px-2.5 py-1 bg-[#0F1B24] hover:bg-[#162734] border border-[#192A37] text-[#E6EFF4] transition-colors whitespace-nowrap"
            >
              +1.0 s →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
