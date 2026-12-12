import React, { useMemo, useRef, useState } from 'react';
import { PenTool, Search } from 'lucide-react';
import {
  DiagramAnnotatorStage,
  DiagramAnnotatorToolbar,
  useDiagramAnnotator,
} from './DiagramAnnotator';
import { LeftEdgeScrollStrip } from './LeftEdgeScrollStrip';

interface FrontalLeadDef {
  id: 'I' | 'II' | 'III' | 'aVR' | 'aVL' | 'aVF';
  angleDeg: number;
  negLabel: string;
}

const FRONTAL_LEADS: FrontalLeadDef[] = [
  { id: 'I', angleDeg: 0, negLabel: '±180°' },
  { id: 'II', angleDeg: 60, negLabel: '−120°' },
  { id: 'aVF', angleDeg: 90, negLabel: '−90°' },
  { id: 'III', angleDeg: 120, negLabel: '−60°' },
  { id: 'aVR', angleDeg: -150, negLabel: '+30°' },
  { id: 'aVL', angleDeg: -30, negLabel: '+150°' },
];

const AXIS_PRESETS = [
  { label: 'Normal', deg: 60 },
  { label: 'Horizontal', deg: 0 },
  { label: 'Vertical', deg: 90 },
  { label: 'Desv. Izq. / HBAI', deg: -60 },
  { label: 'Desv. Der. / HBPI', deg: 115 },
  { label: 'Extremo / TV', deg: -130 },
];

function normalizeDeg(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return Math.round(d);
}

function formatDeg(deg: number): string {
  if (deg === 0) return '0°';
  if (deg === 180 || deg === -180) return '±180°';
  return deg > 0 ? `+${deg}°` : `−${Math.abs(deg)}°`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSectorPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const sweep = endDeg - startDeg;
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function classifyAxis(deg: number): {
  label: string;
  range: string;
  color: string;
  rule: string;
  causes: string;
} {
  if (deg >= -30 && deg <= 90) {
    return {
      label: 'Eje Eléctrico Normal',
      range: '−30° a +90°',
      color: '#38BDF8',
      rule: 'DI positivo (+) · DII positivo (+) · aVF positivo o isodifásico',
      causes: 'Corazón normal adulto. Entre −30° y 0° se considera normal-horizontal (variante fisiológica; DII sigue siendo positivo).',
    };
  }
  if (deg < -30 && deg >= -90) {
    return {
      label: 'Desviación Izquierda del Eje',
      range: '−30° a −90°',
      color: '#E5B85C',
      rule: 'DI positivo (+) · DII negativo (−) · aVF negativo (−)',
      causes: 'Hemibloqueo anterior izquierdo (HBAI), hipertrofia ventricular izquierda, BRIHH, infarto inferior previo, WPW o marcapasos apical de VD.',
    };
  }
  if (deg > 90 && deg <= 180) {
    return {
      label: 'Desviación Derecha del Eje',
      range: '+90° a +180°',
      color: '#818CF8',
      rule: 'DI negativo (−) · aVF positivo (+)',
      causes: 'Hemibloqueo posterior izquierdo (HBPI), hipertrofia ventricular derecha, TEP agudo, EPOC / cor pulmonale, infarto lateral o inversión de cables RA–LA.',
    };
  }
  return {
    label: 'Eje Extremo (Indeterminado / Tierra de Nadie)',
    range: '−90° a ±180°',
    color: '#E34F55',
    rule: 'DI negativo (−) · aVF negativo (−) · aVR positivo (+)',
    causes: 'Taquicardia ventricular (signo clave), hiperpotasemia severa, enfisema grave, estimulación ventricular ectópica o mala colocación de electrodos.',
  };
}

/** Generate a tiny illustrative QRS complex path proportional to cos(axis - leadAngle) */
function miniQrsPath(projection: number): string {
  // projection in [-1, +1]
  const base = 22;
  const rAmp = projection >= 0 ? 4 + projection * 13 : Math.max(1.5, 4 + projection * 3.2);
  const sAmp = projection <= 0 ? 4 + Math.abs(projection) * 13 : Math.max(1.5, 4 - projection * 3.2);
  if (Math.abs(projection) < 0.14) {
    // Crisp isodifásica (R ≈ S)
    return `M 2 ${base} L 16 ${base} L 20 ${base - 9.5} L 25 ${base + 9.5} L 29 ${base} L 46 ${base}`;
  }
  return `M 2 ${base} L 15 ${base} L 18 ${base + 1.5} L 22 ${(base - rAmp).toFixed(1)} L 27 ${(base + sAmp).toFixed(1)} L 31 ${base} L 46 ${base}`;
}

export const HexaxialAxisCard: React.FC<{ compact?: boolean }> = ({
  compact = false,
}) => {
  const [axisDeg, setAxisDeg] = useState<number>(60);
  const svgRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef(false);
  const annotator = useDiagramAnnotator({
    persistKey: compact ? undefined : 'hexaxial-axis-wheel',
  });

  const cx = 200;
  const cy = 180;
  const R = 122;

  const quadrant = useMemo(() => classifyAxis(axisDeg), [axisDeg]);

  const leadProjections = useMemo(() => {
    return FRONTAL_LEADS.map((ld) => {
      const diffRad = ((axisDeg - ld.angleDeg) * Math.PI) / 180;
      const proj = Math.cos(diffRad);
      return {
        ...ld,
        proj,
        absProj: Math.abs(proj),
        polarity:
          Math.abs(proj) < 0.14
            ? 'Isodif. (±)'
            : proj > 0
              ? 'Positiva (+)'
              : 'Negativa (−)',
      };
    });
  }, [axisDeg]);

  const isodiphasicLead = useMemo(
    () => [...leadProjections].sort((a, b) => a.absProj - b.absProj)[0],
    [leadProjections]
  );

  const mostPositiveLead = useMemo(
    () => [...leadProjections].sort((a, b) => b.proj - a.proj)[0],
    [leadProjections]
  );

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 400;
    const y = ((clientY - rect.top) / rect.height) * 360;
    const rad = Math.atan2(y - cy, x - cx);
    const deg = normalizeDeg((rad * 180) / Math.PI);
    setAxisDeg(deg);
  };

  const tip = polarToCartesian(cx, cy, R - 8, axisDeg);
  const arrowAngle = (axisDeg * Math.PI) / 180;
  const headLen = 13;
  const h1 = {
    x: tip.x - headLen * Math.cos(arrowAngle - Math.PI / 6),
    y: tip.y - headLen * Math.sin(arrowAngle - Math.PI / 6),
  };
  const h2 = {
    x: tip.x - headLen * Math.cos(arrowAngle + Math.PI / 6),
    y: tip.y - headLen * Math.sin(arrowAngle + Math.PI / 6),
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-[#24344D]">
      {/* Left: Interactive 360° Hexaxial Wheel */}
      <div className="xl:col-span-7 p-3 sm:p-4 bg-[#0F172A] space-y-2.5">
        {!compact && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono-tabular text-[#889DBB]">
              Arrastra el vector QRS o usa lupa y pizarra encima
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => annotator.selectTool('loupe')}
                aria-pressed={annotator.tool === 'loupe'}
                className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  annotator.tool === 'loupe'
                    ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-semibold'
                    : 'border-[#24344D] bg-[#0B1220] hover:bg-[#1B2942] text-[#CBD9EC]'
                }`}
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lupa</span>
              </button>
              <button
                type="button"
                onClick={annotator.toggleToolbar}
                aria-pressed={annotator.toolsOpen}
                className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  annotator.toolsOpen
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-semibold'
                    : 'border-[#24344D] bg-[#0B1220] hover:bg-[#1B2942] text-[#CBD9EC]'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pizarra</span>
                {annotator.annotations.length > 0 && (
                  <span className="font-mono-tabular text-[10px] px-1 bg-[#38BDF8] text-[#061221] font-bold">
                    {annotator.annotations.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}
        {!compact && <DiagramAnnotatorToolbar controller={annotator} />}
        <div className="border border-[#24344D] bg-[#080E1A] overflow-hidden select-none">
          {(() => {
            const hexSvg = (
              <svg
                ref={svgRef}
                viewBox="0 0 400 360"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={`Sistema hexaxial de Bailey interactivo. Eje actual: ${formatDeg(axisDeg)}`}
              >
            <g pointerEvents="none">
              {/* Clinical Quadrant Sectors */}
              <path d={describeSectorPath(cx, cy, R, -30, 90)} fill="#38BDF8" fillOpacity="0.16" />
              <path d={describeSectorPath(cx, cy, R, -90, -30)} fill="#E5B85C" fillOpacity="0.16" />
              <path d={describeSectorPath(cx, cy, R, 90, 180)} fill="#818CF8" fillOpacity="0.16" />
              <path d={describeSectorPath(cx, cy, R, 180, 270)} fill="#E34F55" fillOpacity="0.16" />

              {/* Concentric reference rings */}
              <circle cx={cx} cy={cy} r={R * 0.35} fill="none" stroke="#334A6D" strokeWidth="0.7" strokeOpacity="0.55" />
              <circle cx={cx} cy={cy} r={R * 0.68} fill="none" stroke="#334A6D" strokeWidth="0.7" strokeOpacity="0.55" />
              <circle cx={cx} cy={cy} r={R} fill="none" stroke="#BAE6FD" strokeWidth="1.2" strokeOpacity="0.55" />

              {/* 6 Hexaxial Lead Axes */}
              {FRONTAL_LEADS.map((ld) => {
                const pos = polarToCartesian(cx, cy, R, ld.angleDeg);
                const neg = polarToCartesian(cx, cy, R, ld.angleDeg + 180);
                const labelPos = polarToCartesian(cx, cy, R + 24, ld.angleDeg);
                const negPos = polarToCartesian(cx, cy, R + 18, ld.angleDeg + 180);
                const isIso = ld.id === isodiphasicLead.id;
                return (
                  <g key={ld.id}>
                    {/* Negative dashed pole */}
                    <line
                      x1={cx}
                      y1={cy}
                      x2={neg.x}
                      y2={neg.y}
                      stroke="#889DBB"
                      strokeOpacity={isIso ? '0.6' : '0.35'}
                      strokeWidth="1"
                      strokeDasharray="4 3"
                    />
                    {/* Positive solid pole */}
                    <line
                      x1={cx}
                      y1={cy}
                      x2={pos.x}
                      y2={pos.y}
                      stroke={isIso ? '#E5B85C' : '#BAE6FD'}
                      strokeOpacity={isIso ? '0.9' : '0.68'}
                      strokeWidth={isIso ? '1.6' : '1.15'}
                    />
                    <circle cx={pos.x} cy={pos.y} r="2.8" fill="#38BDF8" />

                    {/* Positive lead name + degrees */}
                    <text
                      x={labelPos.x}
                      y={labelPos.y - 4}
                      fill="#38BDF8"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="monospace"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      +{ld.id}
                    </text>
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 7}
                      fill="#CBD9EC"
                      fontSize="7.4"
                      fontFamily="monospace"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      {formatDeg(ld.angleDeg)}
                    </text>

                    {/* Negative pole angle */}
                    <text
                      x={negPos.x}
                      y={negPos.y}
                      fill="#889DBB"
                      fontSize="6.8"
                      fontFamily="monospace"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      {ld.negLabel}
                    </text>
                  </g>
                );
              })}

              {/* Subtle quadrant corner labels */}
              <g fontFamily="monospace" fontSize="6.7" fontWeight="700">
                <text x="12" y="18" fill="#E34F55">EXTREMO (−90° a ±180°)</text>
                <text x="388" y="18" fill="#E5B85C" textAnchor="end">DESV. IZQ. (−30° a −90°)</text>
                <text x="12" y="348" fill="#818CF8">DESV. DER. (+90° a +180°)</text>
                <text x="388" y="348" fill="#38BDF8" textAnchor="end">NORMAL (−30° a +90°)</text>
              </g>

              {/* Draggable QRS Axis Vector */}
              <g>
                <line
                  x1={cx}
                  y1={cy}
                  x2={tip.x}
                  y2={tip.y}
                  stroke={quadrant.color}
                  strokeWidth="5.5"
                  strokeOpacity="0.25"
                  strokeLinecap="round"
                />
                <line
                  x1={cx}
                  y1={cy}
                  x2={tip.x}
                  y2={tip.y}
                  stroke={quadrant.color}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <polygon
                  points={`${tip.x},${tip.y} ${h1.x},${h1.y} ${h2.x},${h2.y}`}
                  fill={quadrant.color}
                />
                {/* Tactile drag handle near tip */}
                <circle
                  cx={tip.x}
                  cy={tip.y}
                  r="8"
                  fill={quadrant.color}
                  fillOpacity="0.24"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
              </g>

              {/* Origin dot */}
              <circle cx={cx} cy={cy} r="4.5" fill="#EDF4FC" stroke="#080E1A" strokeWidth="1.2" />

              {/* Top center degree readout */}
              <rect x="150" y="6" width="100" height="22" fill="rgba(11,20,18,0.9)" stroke={quadrant.color} strokeWidth="1" />
              <text
                x="200"
                y="17.5"
                fill={quadrant.color}
                fontSize="10.5"
                fontWeight="700"
                fontFamily="monospace"
                textAnchor="middle"
                dominantBaseline="central"
              >
                EJE {formatDeg(axisDeg)}
              </text>
            </g>

            {/* Only touches inside the hexaxial circle rotate the axis; touches outside allow panning the whiteboard */}
            <circle
              cx={cx}
              cy={cy}
              r={R + 6}
              fill="transparent"
              data-no-board-pan="true"
              className="touch-none cursor-crosshair"
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore synthetic pointer capture issues
                }
                draggingRef.current = true;
                updateAngleFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current) return;
                updateAngleFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                draggingRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              onPointerCancel={(e) => {
                draggingRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
            />
          </svg>
            );
            return compact ? (
              hexSvg
            ) : (
              <div className="flex flex-row items-stretch w-full">
                {annotator.tool === 'explore' && (
                  <LeftEdgeScrollStrip label="Borde lateral para deslizar la pantalla sobre la rueda hexaxial" />
                )}
                <div className="flex-1 min-w-0">
                  <DiagramAnnotatorStage
                    controller={annotator}
                    coordW={400}
                    coordH={360}
                    className="w-full"
                  >
                    {hexSvg}
                  </DiagramAnnotatorStage>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Angle Slider & Presets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono-tabular">
            <span className="text-[#889DBB]">Arrastra la flecha o ajusta el ángulo QRS:</span>
            <span className="font-bold text-[#38BDF8]">{formatDeg(axisDeg)}</span>
          </div>
          <input
            type="range"
            data-no-board-pan="true"
            aria-label="Ángulo del eje eléctrico QRS"
            min={-180}
            max={180}
            step={5}
            value={axisDeg}
            onChange={(e) => setAxisDeg(Number(e.target.value))}
            className="w-full accent-[#38BDF8] touch-pan-x"
          />
          <div className="flex flex-wrap gap-1.5">
            {AXIS_PRESETS.map((p) => {
              const active = axisDeg === p.deg;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setAxisDeg(p.deg)}
                  className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-mono-tabular transition-colors ${
                    active
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:bg-[#1B2942]'
                  }`}
                >
                  {p.label} ({formatDeg(p.deg)})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Interpretation + Live 6-Lead Frontal QRS Polarities */}
      <div className="xl:col-span-5 p-3.5 sm:p-4 bg-[#131E33] space-y-3.5">
        <div className="border border-[#24344D] bg-[#0B1220] p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-[#EDF4FC]">
              {quadrant.label}
            </span>
            <span className="text-xs font-mono-tabular font-bold text-[#38BDF8]">
              {formatDeg(axisDeg)}
            </span>
          </div>
          <div className="text-[11px] font-mono-tabular text-[#BAE6FD]">
            Rango: {quadrant.range}
          </div>
          <div className="text-[11px] text-[#E5B85C] border-t border-[#24344D] pt-2">
            {quadrant.rule}
          </div>
          <p className="text-xs text-[#CBD9EC] leading-relaxed">
            {quadrant.causes}
          </p>
        </div>

        {/* Método de la isodifásica readout */}
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="border border-[#24344D] bg-[#0F172A] p-2.5">
            <div className="text-[10px] font-mono-tabular text-[#889DBB]">MÁS POSITIVA</div>
            <div className="text-xs font-mono-tabular font-bold text-[#38BDF8]">
              {mostPositiveLead.id} ({formatDeg(mostPositiveLead.angleDeg)})
            </div>
          </div>
          <div className="border border-[#24344D] bg-[#0F172A] p-2.5">
            <div className="text-[10px] font-mono-tabular text-[#889DBB]">MÁS ISODIFÁSICA (⊥)</div>
            <div className="text-xs font-mono-tabular font-bold text-[#E5B85C]">
              {isodiphasicLead.id} ({formatDeg(isodiphasicLead.angleDeg)})
            </div>
          </div>
        </div>

        {/* Live simulated QRS polarity across all 6 frontal leads */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#889DBB]">
            Polaridad QRS proyectada en plano frontal
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {leadProjections.map((ld) => {
              const isIso = ld.id === isodiphasicLead.id;
              return (
                <div
                  key={ld.id}
                  className={`border p-2 bg-[#0B1220] space-y-1 ${
                    isIso ? 'border-[#E5B85C]' : 'border-[#24344D]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular">
                    <span className="font-bold text-[#EDF4FC]">{ld.id}</span>
                    <span className="text-[#889DBB]">{formatDeg(ld.angleDeg)}</span>
                  </div>
                  <svg viewBox="0 0 48 44" className="w-full h-9 bg-[#080E1A] border border-[#24344D]/60">
                    <line x1="0" y1="22" x2="48" y2="22" stroke="#24344D" strokeWidth="0.6" strokeDasharray="2 2" />
                    <path
                      d={miniQrsPath(ld.proj)}
                      fill="none"
                      stroke={isIso ? '#E5B85C' : ld.proj >= 0 ? '#38BDF8' : '#E34F55'}
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="text-[9.5px] font-mono-tabular text-center text-[#CBD9EC]">
                    {ld.polarity}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Compact Quick Rule Table */}
        <div className="border border-[#24344D] bg-[#0B1220] overflow-hidden">
          <table className="w-full text-[11px] font-mono-tabular border-collapse">
            <thead>
              <tr className="bg-[#0F172A] border-b border-[#24344D] text-[#889DBB] text-[10px]">
                <th className="px-2.5 py-1.5 text-left">Cuadrante</th>
                <th className="px-2 py-1.5 text-center">DI</th>
                <th className="px-2 py-1.5 text-center">aVF</th>
                <th className="px-2 py-1.5 text-center">DII</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24344D] text-[#CBD9EC]">
              <tr>
                <td className="px-2.5 py-1 text-[#38BDF8]">Normal</td>
                <td className="text-center">+</td>
                <td className="text-center">+ / ±</td>
                <td className="text-center">+</td>
              </tr>
              <tr>
                <td className="px-2.5 py-1 text-[#E5B85C]">Desv. Izq.</td>
                <td className="text-center">+</td>
                <td className="text-center">−</td>
                <td className="text-center">−</td>
              </tr>
              <tr>
                <td className="px-2.5 py-1 text-[#818CF8]">Desv. Der.</td>
                <td className="text-center">−</td>
                <td className="text-center">+</td>
                <td className="text-center">+/−</td>
              </tr>
              <tr>
                <td className="px-2.5 py-1 text-[#E34F55]">Extremo</td>
                <td className="text-center">−</td>
                <td className="text-center">−</td>
                <td className="text-center">−</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
