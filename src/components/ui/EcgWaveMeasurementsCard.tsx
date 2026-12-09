import React, { useState } from 'react';
import { PenTool, Search } from 'lucide-react';
import { DisplayTheme } from '../../types/ecg';
import {
  DiagramAnnotatorStage,
  DiagramAnnotatorToolbar,
  useDiagramAnnotator,
} from './DiagramAnnotator';

interface WaveMeasurementItem {
  id: string;
  name: string;
  shortLabel: string;
  duration: string;
  squaresH: string;
  amplitude: string;
  event: string;
  abnormalHigh: string;
  abnormalLow: string;
  /** Highlight box in 520x210 SVG coordinate space (1 small square = 10px, baseline y = 135) */
  x1: number;
  x2: number;
  colorMonitor: string;
  colorPaper: string;
  bracketY: number;
  isSegmentOrInterval: boolean;
}

const WAVE_MEASUREMENTS: WaveMeasurementItem[] = [
  {
    id: 'p_wave',
    name: 'Onda P',
    shortLabel: 'P',
    duration: '80 – 110 ms (< 120 ms)',
    squaresH: '2 – 2,5 mm',
    amplitude: '< 0,25 mV (2,5 mm) en DII',
    event: 'Despolarización auricular (derecha → izquierda). Positiva en I, II, aVF y V4–V6; negativa en aVR.',
    abnormalHigh: '≥ 120 ms bimodal (P mitrale): crecimiento AI. ≥ 2,5 mm picuda (P pulmonale): crecimiento AD.',
    abnormalLow: 'Ausente en fibrilación auricular, paro sinusal o hiperpotasemia severa. Invertida en ritmo nodal/ectópico.',
    x1: 120,
    x2: 145,
    colorMonitor: '#38BDF8',
    colorPaper: '#047857',
    bracketY: 74,
    isSegmentOrInterval: false,
  },
  {
    id: 'pr_interval',
    name: 'Intervalo PR',
    shortLabel: 'PR',
    duration: '120 – 200 ms',
    squaresH: '3 – 5 mm',
    amplitude: 'Isoeléctrico en seg. PR',
    event: 'Inicio de onda P hasta inicio de QRS. Mide conducción auricular + retraso fisiológico en nodo AV y Haz de His.',
    abnormalHigh: '> 200 ms: bloqueo AV de 1.er grado (o 2.° grado si alguna P no conduce).',
    abnormalLow: '< 120 ms: síndrome de preexcitación (WPW con onda delta, Lown-Ganong-Levine) o ritmo de la unión.',
    x1: 120,
    x2: 162,
    colorMonitor: '#38BDF8',
    colorPaper: '#1D4ED8',
    bracketY: 168,
    isSegmentOrInterval: true,
  },
  {
    id: 'pr_segment',
    name: 'Segmento PR',
    shortLabel: 'Seg. PR',
    duration: '40 – 100 ms',
    squaresH: '1 – 2,5 mm',
    amplitude: 'Línea basal (0 mV)',
    event: 'Fin de onda P hasta inicio de QRS. Sirve como línea de referencia isoeléctrica para evaluar el segmento ST.',
    abnormalHigh: 'Elevación en aVR con descenso difuso del PR: signo clásico de pericarditis aguda.',
    abnormalLow: 'Descenso del PR en derivaciones inferiores/laterales: pericarditis aguda o infarto auricular.',
    x1: 145,
    x2: 162,
    colorMonitor: '#A78BFA',
    colorPaper: '#6D28D9',
    bracketY: 168,
    isSegmentOrInterval: true,
  },
  {
    id: 'qrs',
    name: 'Complejo QRS',
    shortLabel: 'QRS',
    duration: '70 – 100 ms (< 120 ms)',
    squaresH: '1,8 – 2,5 mm',
    amplitude: '0,5 – 2,5 mV (según deriv.)',
    event: 'Despolarización rápida ventricular (Q = septo, R = masa VI, S = base ventricular).',
    abnormalHigh: '≥ 120 ms: bloqueo de rama (BRDHH/BRIHH), ritmo ventricular, marcapasos, WPW o hiperpotasemia.',
    abnormalLow: 'Bajo voltaje (< 5 mm en miembros o < 10 mm en precordiales): derrame pericárdico, EPOC, obesidad, amiloidosis.',
    x1: 162,
    x2: 186,
    colorMonitor: '#E34F55',
    colorPaper: '#B91C1C',
    bracketY: 175,
    isSegmentOrInterval: false,
  },
  {
    id: 'st_segment',
    name: 'Punto J y Segmento ST',
    shortLabel: 'ST',
    duration: '80 – 120 ms',
    squaresH: '2 – 3 mm',
    amplitude: 'Isoeléctrico (± 0,1 mV)',
    event: 'Fin del QRS (punto J) hasta inicio de onda T. Fase 2 de meseta ventricular.',
    abnormalHigh: 'Elevación ≥ 1 mm (≥ 2 mm en V2–V3 varones): IAMCEST / lesión subepicárdica, pericarditis, Brugada.',
    abnormalLow: 'Descenso ≥ 0,5–1 mm horizontal/descendente: isquemia subendocárdica, sobrecarga o efecto digitálico.',
    x1: 186,
    x2: 215,
    colorMonitor: '#E5B85C',
    colorPaper: '#B45309',
    bracketY: 96,
    isSegmentOrInterval: true,
  },
  {
    id: 't_wave',
    name: 'Onda T',
    shortLabel: 'T',
    duration: '120 – 200 ms',
    squaresH: '3 – 5 mm',
    amplitude: '< 0,5 mV (miemb.) · < 1,0 mV (prec.)',
    event: 'Repolarización ventricular. Morfología normalmente asimétrica (ascenso lento, descenso rápido) y concordante con QRS.',
    abnormalHigh: 'Picuda y simétrica: hiperpotasemia o fase hiperaguda de IAM.',
    abnormalLow: 'Invertida simétrica: isquemia miocárdica (Wellens), sobrecarga ventricular, TEP o miocardiopatía.',
    x1: 215,
    x2: 259,
    colorMonitor: '#38BDF8',
    colorPaper: '#047857',
    bracketY: 66,
    isSegmentOrInterval: false,
  },
  {
    id: 'qt_interval',
    name: 'Intervalo QT / QTc',
    shortLabel: 'QT / QTc',
    duration: 'QTc ≤ 450 ms (H) · ≤ 460 ms (M)',
    squaresH: '8 – 11 mm (según FC)',
    amplitude: 'Inicio Q → fin T',
    event: 'Sístole eléctrica ventricular completa (despolarización + repolarización). Fórmula de Bazett: QTc = QT / √RR.',
    abnormalHigh: 'QTc ≥ 500 ms: alto riesgo de Torsades de Pointes (fármacos, hipoK+, hipoMg2+, hipoCa2+, congénito).',
    abnormalLow: 'QTc < 340–350 ms: hipercalcemia, digoxina o síndrome de QT corto congénito.',
    x1: 162,
    x2: 259,
    colorMonitor: '#F472B6',
    colorPaper: '#BE185D',
    bracketY: 180,
    isSegmentOrInterval: true,
  },
  {
    id: 'u_wave',
    name: 'Onda U',
    shortLabel: 'U',
    duration: '≈ 100 – 200 ms (variable)',
    squaresH: '≈ 2 – 4 mm',
    amplitude: '< 0,15 mV (< 1,5 mm) en V2–V3',
    event: 'Repolarización tardía de fibras de Purkinje / células M. A menudo imperceptible a FC normales.',
    abnormalHigh: 'Prominente (> 1,5 mm o mayor que T): hipopotasemia, bradicardia severa o antiarrítmicos.',
    abnormalLow: 'Onda U invertida: marcador específico de isquemia miocárdica o hipertensión severa.',
    x1: 266,
    x2: 294,
    colorMonitor: '#94A3B8',
    colorPaper: '#475569',
    bracketY: 96,
    isSegmentOrInterval: false,
  },
];

const QUICK_HR_RULE = [
  { boxes: '1', bpm: '300' },
  { boxes: '2', bpm: '150' },
  { boxes: '3', bpm: '100' },
  { boxes: '4', bpm: '75' },
  { boxes: '5', bpm: '60' },
  { boxes: '6', bpm: '50' },
];

interface EcgWaveMeasurementsCardProps {
  compact?: boolean;
}

export const EcgWaveMeasurementsCard: React.FC<EcgWaveMeasurementsCardProps> = ({
  compact = false,
}) => {
  const [selectedId, setSelectedId] = useState<string>('pr_interval');
  const [plateTheme, setPlateTheme] = useState<DisplayTheme>('paper');
  const annotator = useDiagramAnnotator({
    persistKey: compact ? undefined : 'ecg-wave-measurements',
  });

  const selected =
    WAVE_MEASUREMENTS.find((w) => w.id === selectedId) ?? WAVE_MEASUREMENTS[0];

  const isPaper = plateTheme === 'paper';
  const activeColor = isPaper ? selected.colorPaper : selected.colorMonitor;
  const traceStroke = isPaper ? '#111827' : '#38BDF8';
  const bgFill = isPaper ? '#FFF6F5' : '#080E1A';
  const minorGrid = isPaper ? 'rgba(220,62,62,0.20)' : 'rgba(38,68,60,0.34)';
  const majorGrid = isPaper ? 'rgba(185,28,28,0.44)' : 'rgba(54,96,84,0.62)';
  const labelMuted = isPaper ? '#4B5563' : '#94ABA3';

  // Exact SVG path on 10px = 1mm scale (baseline y = 135)
  // Calibration pulse: x=20..45 (25px? standard 5mm = 50px, height 10mm = 100px -> scale down to y=135..55 for 0.8 scale or 8px/mm? Let's use 10px = 1mm horizontal & 8px = 1mm vertical? Keeping 10px = 1mm exact square grid!)
  // With 10px = 1mm: 5mm large square = 50px.
  // Calibration pulse: x=20..70 (5mm = 200ms), height 10mm = 100px (y=135 -> y=35).
  // P wave: x=120..145 (2.5mm = 100ms), height 1.8mm = 18px (y=117).
  // PR seg: x=145..162 (1.7mm = 68ms). Total PR = 4.2mm = 168ms.
  // Q: x=162..166 (y=145, -1.0mm), R: x=166..174 (y=48, +8.7mm), S: x=174..186 (y=156, -2.1mm -> baseline 135). Total QRS = 2.4mm = 96ms.
  // ST seg: x=186..215 (2.9mm = 116ms).
  // T wave: x=215..259 (4.4mm = 176ms), asymmetric peak at x=241 (y=102, +3.3mm).
  // U wave: x=266..294 (2.8mm), low peak y=126 (+0.9mm).
  // Second subtle beat start at x=360 to show RR context (RR = 20mm = 800ms = 75 lpm!)
  const beatPath = [
    'M 0 135',
    'L 20 135 L 20 35 L 70 35 L 70 135',
    'L 120 135',
    // P wave
    'C 126 135, 128 117, 132.5 117',
    'C 137 117, 139 135, 145 135',
    // PR segment
    'L 162 135',
    // QRS complex
    'L 165.5 144',
    'L 172.5 46',
    'L 179.5 156',
    'L 186 135',
    // ST segment
    'L 215 135',
    // T wave (asymmetric)
    'C 226 135, 234 102, 241 102',
    'C 248 102, 253 135, 259 135',
    // TP / U wave
    'L 266 135',
    'C 272 135, 275 126, 280 126',
    'C 285 126, 288 135, 294 135',
    'L 320 135',
    // Second reference beat (RR = 200px = 20mm = 4 cuadros grandes = 75 lpm)
    'C 326 135, 328 117, 332.5 117',
    'C 337 117, 339 135, 345 135',
    'L 362 135',
    'L 365.5 144',
    'L 372.5 46',
    'L 379.5 156',
    'L 386 135',
    'L 415 135',
    'C 426 135, 434 102, 441 102',
    'C 448 102, 453 135, 459 135',
    'L 520 135',
  ].join(' ');

  return (
    <div className="space-y-3">
      {/* Header bar with Paper/Monitor toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs sm:text-sm font-semibold text-[#EDF4FC]">
            Esquema Calibrado P–QRS–T y Valores Normales (25 mm/s · 10 mm/mV)
          </h4>
          <p className="text-[11px] text-[#889DBB]">
            Toca cualquier onda, intervalo o fila de la tabla para resaltar su duración, cuadritos y alertas clínicas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {!compact && (
            <>
              <button
                type="button"
                onClick={() => annotator.selectTool('loupe')}
                aria-pressed={annotator.tool === 'loupe'}
                title="Inspeccionar trazado con lupa óptica"
                className={`min-h-[32px] px-2.5 py-1 border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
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
                title="Herramientas de pizarra: lápiz, regla calibrada (ms/mm), flechas y texto"
                className={`min-h-[32px] px-2.5 py-1 border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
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
            </>
          )}
          <div className="flex items-center border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
            <button
              type="button"
              onClick={() => setPlateTheme('paper')}
              className={`min-h-[32px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                isPaper ? 'bg-[#1B2942] text-[#BAE6FD]' : 'text-[#889DBB] hover:text-[#EDF4FC]'
              }`}
            >
              Papel ECG
            </button>
            <button
              type="button"
              onClick={() => setPlateTheme('monitor')}
              className={`min-h-[32px] px-2.5 py-1 text-[11px] font-medium transition-colors ${
                !isPaper ? 'bg-[#1B2942] text-[#38BDF8]' : 'text-[#889DBB] hover:text-[#EDF4FC]'
              }`}
            >
              Monitor OLED
            </button>
          </div>
        </div>
      </div>

      {!compact && <DiagramAnnotatorToolbar controller={annotator} />}

      {/* Interactive SVG Complex on calibrated millimeter grid */}
      <div className="border border-[#24344D] overflow-hidden bg-[#080E1A]">
        {(() => {
          const svgEl = (
            <svg
              viewBox="0 0 520 210"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Esquema interactivo de complejo P-QRS-T con cuadrícula milimetrada calibrada"
            >
          <defs>
            <pattern id="ecgSmallGrid" width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M 10 0 L 0 0 0 10" fill="none" stroke={minorGrid} strokeWidth="0.6" />
            </pattern>
            <pattern id="ecgLargeGrid" width="50" height="50" patternUnits="userSpaceOnUse">
              <rect width="50" height="50" fill="url(#ecgSmallGrid)" />
              <path d="M 50 0 L 0 0 0 50" fill="none" stroke={majorGrid} strokeWidth="1.05" />
            </pattern>
          </defs>

          <rect x="0" y="0" width="520" height="210" fill={bgFill} />
          <rect x="0" y="0" width="520" height="210" fill="url(#ecgLargeGrid)" />

          {/* Active vertical shaded band */}
          <rect
            x={selected.x1}
            y={22}
            width={Math.max(8, selected.x2 - selected.x1)}
            height={176}
            fill={activeColor}
            fillOpacity={isPaper ? 0.16 : 0.18}
          />
          <line
            x1={selected.x1}
            y1={22}
            x2={selected.x1}
            y2={198}
            stroke={activeColor}
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <line
            x1={selected.x2}
            y1={22}
            x2={selected.x2}
            y2={198}
            stroke={activeColor}
            strokeWidth="1"
            strokeDasharray="3 2"
          />

          {/* RR Interval subtle reference on second beat */}
          <g stroke={labelMuted} strokeOpacity="0.65" strokeWidth="0.85">
            <line x1="172.5" y1="20" x2="372.5" y2="20" strokeDasharray="3 2" />
            <line x1="172.5" y1="16" x2="172.5" y2="24" />
            <line x1="372.5" y1="16" x2="372.5" y2="24" />
          </g>
          <text
            x="272.5"
            y="14"
            fill={labelMuted}
            fontSize="8.5"
            fontFamily="monospace"
            textAnchor="middle"
            fontWeight="600"
          >
            R–R = 4 cuadros grandes (800 ms · 75 lpm)
          </text>

          {/* Calibration pulse annotation */}
          <text
            x="45"
            y="29"
            fill={labelMuted}
            fontSize="7.5"
            fontFamily="monospace"
            textAnchor="middle"
          >
            1,0 mV · 200 ms
          </text>

          {/* Waveform trace */}
          <path
            d={beatPath}
            fill="none"
            stroke={traceStroke}
            strokeWidth="2.1"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Static peak letters */}
          <g
            fontFamily="monospace"
            fontWeight="700"
            fontSize="10"
            textAnchor="middle"
            fill={isPaper ? '#1F2937' : '#EDF4FC'}
          >
            <text x="132.5" y="111">P</text>
            <text x="163" y="156" fontSize="8.5">Q</text>
            <text x="172.5" y="40">R</text>
            <text x="180" y="167" fontSize="8.5">S</text>
            <text x="241" y="95">T</text>
            <text x="280" y="121" fontSize="8.5">U</text>
          </g>

          {/* Interactive bracket bar for active selection */}
          {(() => {
            const isBelow = selected.bracketY > 135;
            const pillW = Math.max(26, Math.round(selected.shortLabel.length * 6.5 + 14));
            const cx = (selected.x1 + selected.x2) / 2;
            const pillY = isBelow ? selected.bracketY + 5 : selected.bracketY - 19;
            return (
              <g>
                <line
                  x1={selected.x1}
                  y1={selected.bracketY}
                  x2={selected.x2}
                  y2={selected.bracketY}
                  stroke={activeColor}
                  strokeWidth="2.2"
                />
                <line
                  x1={selected.x1}
                  y1={selected.bracketY - 5}
                  x2={selected.x1}
                  y2={selected.bracketY + 5}
                  stroke={activeColor}
                  strokeWidth="2"
                />
                <line
                  x1={selected.x2}
                  y1={selected.bracketY - 5}
                  x2={selected.x2}
                  y2={selected.bracketY + 5}
                  stroke={activeColor}
                  strokeWidth="2"
                />
                <rect
                  x={cx - pillW / 2}
                  y={pillY}
                  width={pillW}
                  height="14"
                  rx="2"
                  fill={activeColor}
                />
                <text
                  x={cx}
                  y={pillY + 7.5}
                  fill={isPaper ? '#FFFFFF' : '#061221'}
                  fontSize="7.8"
                  fontWeight="700"
                  fontFamily="monospace"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {selected.shortLabel}
                </text>
              </g>
            );
          })()}

          {/* Clickable hit zones for waves directly on the diagram */}
          {WAVE_MEASUREMENTS.filter((w) => !w.isSegmentOrInterval).map((w) => (
            <rect
              key={w.id}
              x={w.x1}
              y={35}
              width={Math.max(16, w.x2 - w.x1)}
              height={120}
              fill="transparent"
              className="cursor-pointer"
              onClick={() => setSelectedId(w.id)}
            />
          ))}

          {/* Scale legend bottom-right */}
          <g fontFamily="monospace" fontSize="7.5" fill={labelMuted}>
            <text x="510" y="191" textAnchor="end">
              1 cuadro pequeño (1 mm) = 40 ms × 0,1 mV
            </text>
            <text x="510" y="202" textAnchor="end">
              1 cuadro grande (5 mm) = 200 ms × 0,5 mV
            </text>
          </g>
        </svg>
          );
          return compact ? (
            svgEl
          ) : (
            <DiagramAnnotatorStage
              controller={annotator}
              coordW={520}
              coordH={210}
              mmWidth={52}
              className="w-full"
            >
              {svgEl}
            </DiagramAnnotatorStage>
          );
        })()}
      </div>

      {/* Selected Wave Detail Callout */}
      <div className="border border-[#24344D] bg-[#0B1220] p-3 sm:p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-mono-tabular font-bold border border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]">
              {selected.shortLabel}
            </span>
            <span className="text-xs sm:text-sm font-semibold text-[#EDF4FC]">
              {selected.name}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular">
            <span className="text-[#38BDF8]">{selected.duration}</span>
            <span className="text-[#889DBB]">·</span>
            <span className="text-[#BAE6FD]">{selected.squaresH}</span>
            <span className="text-[#889DBB]">·</span>
            <span className="text-[#E5B85C]">{selected.amplitude}</span>
          </div>
        </div>
        <p className="text-xs text-[#CBD9EC] leading-relaxed">{selected.event}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
          <div className="border border-[#24344D] bg-[#0F172A] p-2">
            <span className="text-[#E34F55] font-semibold">↑ Aumentado / Elevado: </span>
            <span className="text-[#CBD9EC]">{selected.abnormalHigh}</span>
          </div>
          <div className="border border-[#24344D] bg-[#0F172A] p-2">
            <span className="text-[#E5B85C] font-semibold">↓ Disminuido / Alterado: </span>
            <span className="text-[#CBD9EC]">{selected.abnormalLow}</span>
          </div>
        </div>
      </div>

      {/* Reference Table */}
      <div className={`border border-[#24344D] bg-[#0B1220] ${compact ? 'overflow-hidden' : 'overflow-x-auto'}`}>
        <table className={`w-full text-left border-collapse ${compact ? '' : 'min-w-[540px]'}`}>
          <thead>
            <tr className="border-b border-[#24344D] bg-[#0F172A] text-[10px] font-mono-tabular uppercase tracking-wider text-[#889DBB]">
              <th className={compact ? 'px-2 py-1.5' : 'px-3 py-2'}>Onda / Intervalo</th>
              <th className={compact ? 'px-2 py-1.5' : 'px-3 py-2'}>Duración normal</th>
              <th className={compact ? 'px-2 py-1.5' : 'px-3 py-2'}>Cuadritos (1 mm)</th>
              <th className={compact ? 'px-2 py-1.5' : 'px-3 py-2'}>Amplitud / Nivel</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#24344D] text-xs">
            {WAVE_MEASUREMENTS.map((row) => {
              const active = row.id === selected.id;
              return (
                <tr
                  key={row.id}
                  onClick={() => setSelectedId(row.id)}
                  className={`cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#1B2942] text-[#EDF4FC]'
                      : 'text-[#CBD9EC] hover:bg-[#131E33]'
                  }`}
                >
                  <td className={`${compact ? 'px-2 py-1.5 text-[11px]' : 'px-3 py-2 whitespace-nowrap'} font-semibold`}>
                    <span className={active ? 'text-[#38BDF8]' : 'text-[#EDF4FC]'}>
                      {row.name}
                    </span>
                  </td>
                  <td className={`${compact ? 'px-2 py-1.5 text-[10px]' : 'px-3 py-2 text-[11px]'} font-mono-tabular text-[#38BDF8]`}>
                    {row.duration}
                  </td>
                  <td className={`${compact ? 'px-2 py-1.5 text-[10px]' : 'px-3 py-2 text-[11px]'} font-mono-tabular text-[#BAE6FD]`}>
                    {row.squaresH}
                  </td>
                  <td className={`${compact ? 'px-2 py-1.5 text-[10px]' : 'px-3 py-2 text-[11px]'} font-mono-tabular text-[#E5B85C]`}>
                    {row.amplitude}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Quick Paper & HR 300 Rule Cheat Strip */}
      {!compact && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div className="border border-[#24344D] bg-[#0F172A] p-3 space-y-1.5">
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#BAE6FD]">
              Regla del 300 (Ritmos Regulares · 25 mm/s)
            </div>
            <div className="grid grid-cols-6 gap-1 text-center font-mono-tabular">
              {QUICK_HR_RULE.map((r) => (
                <div key={r.boxes} className="border border-[#24344D] bg-[#0B1220] py-1.5">
                  <div className="text-[10px] text-[#889DBB]">{r.boxes} cg</div>
                  <div className="text-xs font-bold text-[#38BDF8]">{r.bpm}</div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-[#889DBB]">
              Ritmos irregulares: cuenta los complejos QRS en <strong>6 s (30 cuadros grandes)</strong> y multiplica × 10.
            </p>
          </div>
          <div className="border border-[#24344D] bg-[#0F172A] p-3 space-y-1.5">
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#BAE6FD]">
              Eje Eléctrico Normal y Calibración
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="border border-[#24344D] bg-[#0B1220] p-2">
                <div className="text-[#889DBB]">Eje QRS normal</div>
                <div className="font-mono-tabular font-semibold text-[#38BDF8]">−30° a +90°</div>
                <div className="text-[10px] text-[#889DBB]">(DI + y aVF +/isodif.)</div>
              </div>
              <div className="border border-[#24344D] bg-[#0B1220] p-2">
                <div className="text-[#889DBB]">Papel estándar</div>
                <div className="font-mono-tabular font-semibold text-[#E5B85C]">25 mm/s · 10 mm/mV</div>
                <div className="text-[10px] text-[#889DBB]">1 s = 5 cuadros grandes</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
