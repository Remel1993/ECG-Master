import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateTwelveLeadChunk, validateEcgCoherence } from '../../engine/ecgMath';
import { ALL_LEADS, EcgParameters, LeadName, MonitorSettings } from '../../types/ecg';

interface Ecg12LeadViewProps {
  params: EcgParameters;
  settings: MonitorSettings;
  onSelectLead?: (lead: LeadName) => void;
  hideSummaryCards?: boolean;
}

const LEAD_COLUMNS: LeadName[][] = [
  ['I', 'II', 'III'],
  ['aVR', 'aVL', 'aVF'],
  ['V1', 'V2', 'V3'],
  ['V4', 'V5', 'V6'],
];

export const Ecg12LeadView: React.FC<Ecg12LeadViewProps> = ({
  params,
  settings,
  onSelectLead,
  hideSummaryCards = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [compareLeads, setCompareLeads] = useState<[LeadName, LeadName]>(['II', 'V1']);

  const coherence = useMemo(() => validateEcgCoherence(params), [params]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let lastCssWidth = 0;
    const render12Lead = () => {
      const cssWidth = Math.max(300, Math.round(container.clientWidth));
      if (cssWidth === lastCssWidth && canvas.width > 0) return;
      lastCssWidth = cssWidth;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const isCompact = cssWidth < 680;
      const cssHeight = isCompact ? 680 : 480;

      canvas.style.height = `${cssHeight}px`;
      canvas.width = Math.floor(cssWidth * dpr);
      canvas.height = Math.floor(cssHeight * dpr);

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#03080C';
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      // Standard clinical 1mm / 5mm graticule
      const pxPerMm = isCompact ? 3.2 : Math.max(3.0, cssWidth / 255);
      if (settings.showGrid) {
        const small = pxPerMm;
        const big = pxPerMm * 5;
        if (small >= 2.8) {
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(38, 72, 92, 0.16)';
          ctx.lineWidth = 0.5;
          for (let x = 0; x < cssWidth; x += small) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, cssHeight);
          }
          for (let y = 0; y < cssHeight; y += small) {
            ctx.moveTo(0, y);
            ctx.lineTo(cssWidth, y);
          }
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.strokeStyle = 'rgba(46, 92, 115, 0.34)';
        ctx.lineWidth = 0.8;
        for (let x = 0; x < cssWidth; x += big) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, cssHeight);
        }
        for (let y = 0; y < cssHeight; y += big) {
          ctx.moveTo(0, y);
          ctx.lineTo(cssWidth, y);
        }
        ctx.stroke();
      }

      // 10-second simultaneous 12-lead buffer at 1000 Hz so every R peak is crisp
      const hz = 1000;
      const totalSec = settings.speedMmPerSec === 50 ? 5.0 : 10.0;
      const buffers = generateTwelveLeadChunk(params, 0, Math.ceil(totalSec * hz), hz);

      const rhythmStripHeight = 96;
      const gridHeight = cssHeight - rhythmStripHeight;
      const cols = isCompact ? 2 : 4;
      const rows = isCompact ? 6 : 3;

      const calMargin = settings.showCalibration ? 22 : 8;
      const traceAreaW = cssWidth - calMargin - 8;
      const colW = traceAreaW / cols;
      const rowH = gridHeight / rows;

      // Exact clinical calibration: 10 mm/mV -> 10 * pxPerMm pixels per mV
      const gainPxPerMv = settings.gainMmPerMv * pxPerMm * settings.zoom;

      // Draw row baselines & 1.0 mV calibration brackets
      for (let r = 0; r < rows; r++) {
        const baseline = r * rowH + rowH * 0.58;
        if (settings.showCalibration) {
          ctx.beginPath();
          ctx.strokeStyle = '#00F068';
          ctx.lineWidth = 1.4;
          const calH = 1.0 * gainPxPerMv;
          ctx.moveTo(4, baseline);
          ctx.lineTo(8, baseline);
          ctx.lineTo(8, baseline - calH);
          ctx.lineTo(15, baseline - calH);
          ctx.lineTo(15, baseline);
          ctx.lineTo(19, baseline);
          ctx.stroke();
        }
      }

      const orderedGrid: LeadName[] = isCompact
        ? ALL_LEADS
        : [
            'I', 'aVR', 'V1', 'V4',
            'II', 'aVL', 'V2', 'V5',
            'III', 'aVF', 'V3', 'V6',
          ];

      orderedGrid.forEach((lead, idx) => {
        const r = isCompact ? idx % 6 : Math.floor(idx / 4);
        const c = isCompact ? Math.floor(idx / 6) : idx % 4;
        const x0 = calMargin + c * colW;
        const y0 = r * rowH;
        const baseline = y0 + rowH * 0.58;

        // Vertical clinical column separator tick (standard GE/Philips style)
        if (c > 0) {
          ctx.strokeStyle = 'rgba(131, 155, 168, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x0, baseline - 14);
          ctx.lineTo(x0, baseline + 14);
          ctx.stroke();
        }

        // Time-aligned window: col 0 = 0..2.5s, col 1 = 2.5..5.0s, col 2 = 5.0..7.5s, col 3 = 7.5..10.0s
        const samplesPerCol = Math.floor(buffers[lead].length / cols);
        const startIdx = c * samplesPerCol;
        const endIdx = Math.min(buffers[lead].length, startIdx + samplesPerCol);
        const samples = buffers[lead];

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0 + 2, colW - 2, rowH - 4);
        ctx.clip();

        ctx.beginPath();
        ctx.strokeStyle = '#00F068';
        ctx.lineWidth = 1.45;
        ctx.lineJoin = 'round';

        for (let i = startIdx; i < endIdx; i++) {
          const x = x0 + ((i - startIdx) / samplesPerCol) * (colW - 2);
          const y = baseline - samples[i] * gainPxPerMv;
          if (i === startIdx) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#E6EFF4';
        ctx.fillText(lead, x0 + 6, y0 + 16);
      });

      // Bottom continuous Lead II Rhythm Strip (time-aligned 0..10s across full width)
      const ry0 = gridHeight;
      const rBaseline = ry0 + rhythmStripHeight * 0.58;
      ctx.strokeStyle = 'rgba(25, 42, 55, 0.9)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, ry0);
      ctx.lineTo(cssWidth, ry0);
      ctx.stroke();

      if (settings.showCalibration) {
        ctx.beginPath();
        ctx.strokeStyle = '#00F068';
        ctx.lineWidth = 1.4;
        const calH = 1.0 * gainPxPerMv;
        ctx.moveTo(4, rBaseline);
        ctx.lineTo(8, rBaseline);
        ctx.lineTo(8, rBaseline - calH);
        ctx.lineTo(15, rBaseline - calH);
        ctx.lineTo(15, rBaseline);
        ctx.lineTo(19, rBaseline);
        ctx.stroke();
      }

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(`II · Tira continua (${totalSec} s · ${settings.speedMmPerSec} mm/s · ${settings.gainMmPerMv} mm/mV)`, calMargin + 4, ry0 + 16);

      const stripSamples = buffers.II;
      ctx.beginPath();
      ctx.strokeStyle = '#00F068';
      ctx.lineWidth = 1.55;
      ctx.lineJoin = 'round';
      for (let i = 0; i < stripSamples.length; i++) {
        const x = calMargin + (i / stripSamples.length) * traceAreaW;
        const y = rBaseline - stripSamples[i] * gainPxPerMv;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.restore();
    };

    render12Lead();
    const ro = new ResizeObserver(() => {
      if (Math.round(container.clientWidth) !== lastCssWidth) {
        render12Lead();
      }
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [params, settings]);

  // Comparison overlay canvas
  const compareCanvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = compareCanvasRef.current;
    if (!c) return;
    const width = 460;
    const height = 104;
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#03080C';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(46, 92, 115, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.58);
    ctx.lineTo(width, height * 0.58);
    ctx.stroke();

    const hz = 1000;
    const dur = 2.4;
    const buffers = generateTwelveLeadChunk(params, 0, Math.floor(dur * hz), hz);
    const gain = 24 * (settings.gainMmPerMv / 10);

    const drawCompare = (lead: LeadName, color: string) => {
      const arr = buffers[lead];
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.65;
      for (let i = 0; i < arr.length; i++) {
        const x = (i / arr.length) * width;
        const y = height * 0.58 - arr[i] * gain;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    drawCompare(compareLeads[1], '#38BDF8');
    drawCompare(compareLeads[0], '#00F068');
  }, [params, settings.gainMmPerMv, compareLeads]);

  return (
    <div className="space-y-3">
      {!hideSummaryCards && (
        <div className="grid grid-cols-2 sm:grid-cols-5 border border-[#192A37] bg-[#0A131A] divide-y sm:divide-y-0 sm:divide-x divide-[#192A37]">
          <div className="px-3 py-2">
            <div className="text-[11px] text-[#839BA8]">Frecuencia</div>
            <div className="text-base font-semibold font-mono-tabular text-[#00F068]">
              {params.rhythmId === 'asystole' || params.rhythmId === 'vfib' ? '—' : `${params.heartRate} lpm`}
            </div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[11px] text-[#839BA8]">Intervalo PR</div>
            <div className="text-base font-semibold font-mono-tabular text-[#E6EFF4]">
              {params.pWaveMv <= 0.01 ? 'N/A' : `${params.prIntervalMs} ms`}
            </div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[11px] text-[#839BA8]">Duración QRS</div>
            <div className="text-base font-semibold font-mono-tabular text-[#E6EFF4]">{params.qrsDurationMs} ms</div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[11px] text-[#839BA8]">QT / QTc (Bazett)</div>
            <div className="text-base font-semibold font-mono-tabular text-[#38BDF8]">
              {params.qtIntervalMs} / {coherence.qtcBazettMs || '—'} ms
            </div>
          </div>
          <div className="px-3 py-2 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-[#839BA8]">Eje Frontal</div>
            <div className="text-base font-semibold font-mono-tabular text-[#E6EFF4]">{params.axisDegrees}°</div>
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        data-testid="ecg-12lead-container"
        className="w-full overflow-hidden border border-[#192A37] bg-[#03080C]"
      >
        <canvas ref={canvasRef} className="block w-full" />
      </div>

      {/* Hairline-divided clinical lead inspection & overlay comparator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 border border-[#192A37] bg-[#0A131A] divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
        <div className="p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h4 className="text-xs font-semibold text-[#E6EFF4]">
              Aislar derivación en monitor continuo
            </h4>
            <span className="text-[11px] text-[#839BA8] font-mono-tabular whitespace-nowrap shrink-0">
              Einthoven: II = I + III
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1">
            {LEAD_COLUMNS.flat().map((lead) => (
              <button
                key={lead}
                type="button"
                onClick={() => onSelectLead?.(lead)}
                className={`px-2 py-1.5 text-xs font-mono-tabular font-medium border transition-colors ${
                  settings.activeLead === lead
                    ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
                    : 'bg-[#0F1B24] border-[#192A37] text-[#E6EFF4] hover:border-[#38BDF8]'
                }`}
              >
                {lead}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h4 className="text-xs font-semibold text-[#E6EFF4]">Superponer morfologías</h4>
            <div className="flex items-center gap-2 text-xs">
              <label className="flex items-center gap-1 text-[#00F068]">
                <span>A:</span>
                <select
                  aria-label="Primera derivación a comparar"
                  value={compareLeads[0]}
                  onChange={(e) => setCompareLeads([e.target.value as LeadName, compareLeads[1]])}
                  className="bg-[#0F1B24] border border-[#192A37] px-1.5 py-1 text-xs text-[#E6EFF4]"
                >
                  {ALL_LEADS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1 text-[#38BDF8]">
                <span>B:</span>
                <select
                  aria-label="Segunda derivación a comparar"
                  value={compareLeads[1]}
                  onChange={(e) => setCompareLeads([compareLeads[0], e.target.value as LeadName])}
                  className="bg-[#0F1B24] border border-[#192A37] px-1.5 py-1 text-xs text-[#E6EFF4]"
                >
                  {ALL_LEADS.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <canvas
            ref={compareCanvasRef}
            className="w-full h-[104px] border border-[#192A37] bg-[#03080C]"
          />
        </div>
      </div>
    </div>
  );
};
