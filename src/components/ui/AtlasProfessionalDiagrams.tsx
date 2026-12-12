import React from 'react';
import { AtlasDiagramKind, AtlasHotspot } from '../../data/visualAtlases';

const FONT_SANS = "'IBM Plex Sans', system-ui, -apple-system, sans-serif";
const FONT_MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace";

/** Samples an (x, y) position along a multi-point pathway for t in [0, 1] */
export function samplePolyline(
  pts: Array<{ x: number; y: number }>,
  t: number
): { x: number; y: number } {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];
  const clamped = Math.max(0, Math.min(1, t));
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1].x - pts[i].x;
    const dy = pts[i + 1].y - pts[i].y;
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    total += len;
  }
  if (total <= 0.001) return pts[0];
  let dist = clamped * total;
  for (let i = 0; i < segLengths.length; i++) {
    const seg = segLengths[i];
    if (dist <= seg || i === segLengths.length - 1) {
      const ratio = seg > 0 ? dist / seg : 0;
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * ratio,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * ratio,
      };
    }
    dist -= seg;
  }
  return pts[pts.length - 1];
}

/** Smooth asymmetric Gaussian kernel for textbook-grade synthetic waveforms */
function asymGauss(x: number, mu: number, sLeft: number, sRight: number): number {
  const s = x < mu ? sLeft : sRight;
  const d = (x - mu) / s;
  return Math.exp(-0.5 * d * d);
}

/** Converts sampled (x, y) coordinates into a smooth SVG polyline path */
function pointsToPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  return pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

interface BeatOptions {
  x0: number;
  x1: number;
  baseY: number;
  pAmp?: number;
  pBiphasicNeg?: number;
  pBimodal?: boolean;
  qAmp?: number;
  rAmp?: number;
  rPrimeAmp?: number;
  sAmp?: number;
  stMv?: number;
  tAmp?: number;
  tSymmetric?: boolean;
  uAmp?: number;
  pCenter?: number;
  qrsCenter?: number;
  tCenter?: number;
  qrsWidth?: number;
  samples?: number;
  extraFn?: (u: number, x: number) => number;
}

/** Generates a mathematically smooth clinical ECG trace (in pixels) */
function sampleSmoothEcgTrace(opts: BeatOptions): Array<{ x: number; y: number }> {
  const {
    x0,
    x1,
    baseY,
    pAmp = 24,
    pBiphasicNeg = 0,
    pBimodal = false,
    qAmp = -14,
    rAmp = 108,
    rPrimeAmp = 0,
    sAmp = -28,
    stMv = 0,
    tAmp = 48,
    tSymmetric = false,
    uAmp = 0,
    pCenter = 0.20,
    qrsCenter = 0.42,
    tCenter = 0.72,
    qrsWidth = 1.0,
    samples = 180,
    extraFn,
  } = opts;

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = x0 + u * (x1 - x0);
    let val = 0;

    // P wave
    if (pBiphasicNeg !== 0) {
      val += pAmp * asymGauss(u, pCenter - 0.018, 0.024, 0.018);
      val += pBiphasicNeg * asymGauss(u, pCenter + 0.022, 0.018, 0.024);
    } else if (pBimodal) {
      val += pAmp * asymGauss(u, pCenter - 0.022, 0.020, 0.016);
      val += pAmp * 0.92 * asymGauss(u, pCenter + 0.022, 0.016, 0.020);
    } else if (pAmp !== 0) {
      val += pAmp * asymGauss(u, pCenter, 0.028, 0.024);
    }

    // QRS complex
    const qw = qrsWidth;
    val += qAmp * asymGauss(u, qrsCenter - 0.024 * qw, 0.008 * qw, 0.007 * qw);
    val += rAmp * asymGauss(u, qrsCenter, 0.009 * qw, 0.009 * qw);
    val += sAmp * asymGauss(u, qrsCenter + 0.022 * qw, 0.008 * qw, 0.010 * qw);
    if (rPrimeAmp !== 0) {
      val += rPrimeAmp * asymGauss(u, qrsCenter + 0.044 * qw, 0.009 * qw, 0.011 * qw);
    }

    // Smooth ST segment takeoff (from J-point to T peak)
    if (stMv !== 0) {
      const jStart = qrsCenter + 0.030 * qw;
      const stRise = 1 / (1 + Math.exp(-(u - jStart) / 0.008));
      const stFall = 1 - 1 / (1 + Math.exp(-(u - (tCenter - 0.02)) / 0.022));
      val += stMv * stRise * stFall;
    }

    // T wave
    if (tAmp !== 0) {
      val += tSymmetric
        ? tAmp * asymGauss(u, tCenter, 0.042, 0.042)
        : tAmp * asymGauss(u, tCenter, 0.056, 0.036);
    }

    // U wave
    if (uAmp !== 0) {
      val += uAmp * asymGauss(u, tCenter + 0.13, 0.026, 0.028);
    }

    if (extraFn) {
      val += extraFn(u, x);
    }

    pts.push({ x, y: baseY - val });
  }
  return pts;
}

/** Shared clinical oscilloscope phosphor stroke (glow + crisp core) */
const PhosphorTrace: React.FC<{
  d: string;
  color: string;
  width?: number;
}> = ({ d, color, width = 3.2 }) => (
  <g>
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeOpacity="0.24"
      strokeWidth={width * 2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
);

/** Glowing traveling electrical spark */
export const ElectricSpark: React.FC<{
  x: number;
  y: number;
  color?: string;
  radius?: number;
}> = ({ x, y, color = '#38BDF8', radius = 9 }) => (
  <g pointerEvents="none">
    <circle cx={x} cy={y} r={radius * 2.2} fill={color} fillOpacity="0.22" />
    <circle cx={x} cy={y} r={radius * 1.35} fill={color} fillOpacity="0.52" />
    <circle cx={x} cy={y} r={radius * 0.65} fill="#FFFFFF" />
  </g>
);

/** Precision clinical monitor background (fine millimeter + macro 5mm grids + subtle vignette) */
const ClinicalMonitorBackdrop: React.FC<{ idPrefix: string; title: string; subtitle?: string }> = ({
  idPrefix,
  title,
  subtitle,
}) => (
  <g>
    <defs>
      <radialGradient id={`${idPrefix}-vig`} cx="50%" cy="48%" r="65%">
        <stop offset="0%" stopColor="#0A1628" />
        <stop offset="100%" stopColor="#050B09" />
      </radialGradient>
      <pattern id={`${idPrefix}-g1`} width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#0F2138" strokeWidth="0.75" />
      </pattern>
      <pattern id={`${idPrefix}-g5`} width="80" height="80" patternUnits="userSpaceOnUse">
        <rect width="80" height="80" fill={`url(#${idPrefix}-g1)`} />
        <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#172E4D" strokeWidth="1.25" />
      </pattern>
    </defs>
    <rect x="0" y="0" width="800" height="600" fill={`url(#${idPrefix}-vig)`} />
    <rect x="0" y="0" width="800" height="600" fill={`url(#${idPrefix}-g5)`} fillOpacity="0.72" />
    <line x1="20" y1="48" x2="780" y2="48" stroke="#1E3A5F" strokeWidth="1.2" />
    <text x="24" y="32" fill="#EDF4FC" fontSize="19" fontWeight="700" fontFamily={FONT_SANS} letterSpacing="0.03em">
      {title}
    </text>
    {subtitle && (
      <text x="776" y="32" fill="#7DD3FC" fontSize="13.5" fontWeight="600" fontFamily={FONT_MONO} textAnchor="end">
        {subtitle}
      </text>
    )}
  </g>
);

interface AtlasDiagramProps {
  kind: AtlasDiagramKind;
  hybridView: 'diagram' | 'plate';
  electrodeView?: 'standard' | 'right' | 'posterior';
  isPlaying: boolean;
  hasAnimated?: boolean;
  phaseProgress: number;
  animStepIdx: number;
  activeHotspot?: AtlasHotspot;
}

export const AtlasProfessionalDiagram: React.FC<AtlasDiagramProps> = ({
  kind,
  hybridView,
  electrodeView = 'standard',
  isPlaying,
  hasAnimated,
  phaseProgress,
  animStepIdx,
  activeHotspot,
}) => {
  const showAnim = isPlaying || (hasAnimated ?? (phaseProgress > 0 || animStepIdx > 0));

  // 1. Conduction plate overlay
  if (kind === 'conduction_plate') {
    const t = phaseProgress;
    const trunkPts = [
      { x: 228, y: 206 },
      { x: 276, y: 228 },
      { x: 298, y: 272 },
      { x: 372, y: 282 },
    ];
    const bachmannPts = [
      { x: 228, y: 206 },
      { x: 324, y: 184 },
      { x: 438, y: 214 },
    ];
    const rbbPts = [
      { x: 372, y: 282 },
      { x: 442, y: 378 },
      { x: 472, y: 422 },
    ];
    const lbbPts = [
      { x: 372, y: 282 },
      { x: 474, y: 342 },
      { x: 608, y: 400 },
    ];
    const trunkSpark = samplePolyline(trunkPts, Math.min(1, t / 0.5));
    const bachSpark = samplePolyline(bachmannPts, Math.min(1, t / 0.34));
    const rbbSpark = samplePolyline(rbbPts, Math.max(0, (t - 0.45) / 0.55));
    const lbbSpark = samplePolyline(lbbPts, Math.max(0, (t - 0.45) / 0.55));
    const flowOffset = -phaseProgress * 44;

    return (
      <g transform="scale(0.5)" pointerEvents="none">
        <path
          d="M 228 206 Q 268 232 298 272 L 372 282"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.72"
          strokeWidth="4.5"
          strokeDasharray="10 6"
          strokeDashoffset={flowOffset}
        />
        <path
          d="M 228 206 Q 324 180 438 214"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.65"
          strokeWidth="3.8"
          strokeDasharray="8 6"
          strokeDashoffset={flowOffset}
        />
        <path
          d="M 372 282 Q 418 338 472 422"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.72"
          strokeWidth="4.5"
          strokeDasharray="10 6"
          strokeDashoffset={flowOffset}
        />
        <path
          d="M 372 282 Q 484 342 608 400"
          fill="none"
          stroke="#E5B85C"
          strokeOpacity="0.8"
          strokeWidth="4.5"
          strokeDasharray="10 6"
          strokeDashoffset={flowOffset}
        />

        {t < 0.36 && <ElectricSpark x={bachSpark.x} y={bachSpark.y} color="#38BDF8" radius={8} />}
        {t < 0.52 && <ElectricSpark x={trunkSpark.x} y={trunkSpark.y} color="#38BDF8" radius={10} />}
        {t >= 0.45 && (
          <>
            <ElectricSpark x={rbbSpark.x} y={rbbSpark.y} color="#38BDF8" radius={9} />
            <ElectricSpark x={lbbSpark.x} y={lbbSpark.y} color="#E5B85C" radius={10} />
          </>
        )}
      </g>
    );
  }

  // 2. Anatomy plate overlay
  if (kind === 'anatomy_plate') {
    const isAtrial = phaseProgress < 0.42;
    const pulseR = 24 + (phaseProgress % 0.5) * 32;
    return (
      <g transform="scale(0.5)" pointerEvents="none">
        {showAnim && (
          <>
            <circle
              cx={isAtrial ? 276 : 370}
              cy={isAtrial ? 296 : 444}
              r={pulseR}
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.8"
              strokeWidth="3.6"
            />
            <circle
              cx={isAtrial ? 496 : 512}
              cy={isAtrial ? 236 : 430}
              r={pulseR}
              fill="none"
              stroke="#FB7185"
              strokeOpacity="0.8"
              strokeWidth="3.6"
            />
          </>
        )}
      </g>
    );
  }

  // 3. Action Potential (Clinical Oscilloscope + Synchronized Surface P-QRS-ST-T ECG)
  if (kind === 'action_potential_hybrid' && hybridView === 'diagram') {
    const t = phaseProgress;

    // Smooth ventricular AP sampled analytically (Phase 0 starts at u=0.135 right after atrial P wave)
    const apPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 180; i++) {
      const u = i / 180;
      const x = 96 + u * 664;
      let mv = -90;
      if (u < 0.135) {
        mv = -90;
      } else if (u < 0.155) {
        const k = (u - 0.135) / 0.02;
        mv = -90 + 115 * (1 - Math.pow(1 - k, 2.5)); // Phase 0 up to +25 mV
      } else if (u < 0.185) {
        const k = (u - 0.155) / 0.03;
        mv = 25 - 17 * Math.sin(k * Math.PI * 0.5); // Phase 1 Ito notch to +8 mV
      } else if (u < 0.47) {
        const k = (u - 0.185) / 0.285;
        mv = 8 - 18 * Math.pow(k, 1.35); // Phase 2 plateau (+8 -> -10 mV)
      } else if (u < 0.67) {
        const k = (u - 0.47) / 0.20;
        const sig = 0.5 - 0.5 * Math.cos(k * Math.PI);
        mv = -10 - 80 * sig; // Phase 3 repolarization (-10 -> -90 mV)
      } else {
        mv = -90; // Phase 4 resting
      }
      // Map mv in [+30, -100] -> y in [96, 354]
      const y = 96 + ((30 - mv) / 130) * 258;
      apPts.push({ x, y });
    }

    // Smooth nodal slow-response curve
    const nodalPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 140; i++) {
      const u = i / 140;
      const x = 96 + u * 664;
      const cyc = (u * 2.1) % 1;
      let mv = -60;
      if (cyc < 0.32) {
        mv = -60 + (cyc / 0.32) * 20; // If pacemaker slope -60 -> -40
      } else if (cyc < 0.48) {
        const k = (cyc - 0.32) / 0.16;
        mv = -40 + 48 * Math.sin(k * Math.PI * 0.5); // Slow Ca2+ upstroke to +8
      } else {
        const k = (cyc - 0.48) / 0.52;
        mv = 8 - 68 * (0.5 - 0.5 * Math.cos(k * Math.PI));
      }
      const y = 96 + ((30 - mv) / 130) * 258;
      nodalPts.push({ x, y });
    }

    // Complete synchronized surface ECG (P -> QRS at F0 -> ST at F2 -> T at F3)
    const ecgPts = sampleSmoothEcgTrace({
      x0: 96,
      x1: 760,
      baseY: 516,
      pAmp: 18,
      qAmp: -11,
      rAmp: 74,
      sAmp: -20,
      tAmp: 46,
      pCenter: 0.055,
      qrsCenter: 0.145,
      tCenter: 0.57,
      qrsWidth: 0.68,
      samples: 200,
    });

    const apSpark = samplePolyline(apPts, t);
    const ecgSpark = samplePolyline(ecgPts, t);

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="ap"
          title="POTENCIAL DE ACCIÓN TRANSMEMBRANA · FASES 0–4"
          subtitle="INa · ICa-L · IKr/IKs · If"
        />
        <defs>
          <linearGradient id="apAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Subtle refractory bands along top axis */}
        <rect x="184" y="60" width="224" height="22" fill="#E34F55" fillOpacity="0.16" stroke="#E34F55" strokeOpacity="0.65" strokeWidth="1" />
        <text x="296" y="75" fill="#FCA5A5" fontSize="13.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          PRE (ABSOLUTO)
        </text>
        <rect x="410" y="60" width="126" height="22" fill="#E5B85C" fillOpacity="0.14" stroke="#E5B85C" strokeOpacity="0.65" strokeWidth="1" />
        <text x="473" y="75" fill="#FDE68A" fontSize="13.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          PRR (VULNERABLE)
        </text>

        {/* Legend top-right (borderless hairline telemetry style) */}
        <g fontFamily={FONT_MONO} fontSize="13.5" fontWeight="600">
          <line x1="554" y1="68" x2="584" y2="68" stroke="#38BDF8" strokeWidth="3.2" />
          <text x="592" y="72" fill="#EDF4FC">Respuesta rápida (Na⁺)</text>
          <line x1="554" y1="88" x2="584" y2="88" stroke="#E5B85C" strokeWidth="2.4" strokeDasharray="6 4" />
          <text x="592" y="92" fill="#FDE68A">Respuesta lenta nodal (Ca²⁺)</text>
        </g>

        {/* Calibrated Voltage & Time Axes */}
        <line x1="92" y1="90" x2="92" y2="366" stroke="#5D8074" strokeWidth="1.6" />
        <line x1="92" y1="366" x2="764" y2="366" stroke="#5D8074" strokeWidth="1.6" />
        {[
          { mv: '+20', y: 116 },
          { mv: '0 mV', y: 156 },
          { mv: '−55', y: 265 },
          { mv: '−90', y: 334 },
        ].map((tk) => (
          <g key={tk.mv}>
            <line x1="86" y1={tk.y} x2="92" y2={tk.y} stroke="#889DBB" strokeWidth="1.4" />
            <line x1="92" y1={tk.y} x2="764" y2={tk.y} stroke="#1B362E" strokeDasharray="4 5" strokeWidth="1" />
            <text x="80" y={tk.y + 4} fill="#CBD9EC" fontSize="14" fontWeight="600" fontFamily={FONT_MONO} textAnchor="end">
              {tk.mv}
            </text>
          </g>
        ))}

        {/* Under-curve shading */}
        <path d={`${pointsToPath(apPts)} L 760 366 L 96 366 Z`} fill="url(#apAreaGrad)" />

        {/* Nodal slow-response dashed curve */}
        <path
          d={pointsToPath(nodalPts)}
          fill="none"
          stroke="#E5B85C"
          strokeOpacity="0.72"
          strokeWidth="2.4"
          strokeDasharray="7 4"
        />

        {/* Main ventricular AP curve */}
        <PhosphorTrace d={pointsToPath(apPts)} color="#38BDF8" width={3.8} />

        {/* Precision Phase Callouts (leader ticks, zero clunky boxes, clear of hotspots 190,330 / 412,280 / 630,260 / 596,470) */}
        <g fontFamily={FONT_MONO} fontSize="14.5" fontWeight="700">
          <line x1="186" y1="216" x2="152" y2="216" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="146" y="212" fill="#7DD3FC" textAnchor="end">FASE 0</text>
          <text x="146" y="229" fill="#CBD9EC" fontSize="12.5" fontFamily={FONT_SANS} textAnchor="end">INa↑</text>

          <text x="234" y="106" fill="#BAE6FD" textAnchor="middle">F1 (Ito)</text>

          <line x1="316" y1="142" x2="316" y2="114" stroke="#E5B85C" strokeWidth="1.2" />
          <text x="324" y="114" fill="#FDE68A">FASE 2 · Meseta (Ca²⁺ ↔ K⁺)</text>

          <line x1="494" y1="204" x2="528" y2="188" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="534" y="186" fill="#7DD3FC">FASE 3</text>
          <text x="534" y="203" fill="#CBD9EC" fontSize="12.5" fontFamily={FONT_SANS}>Salida K⁺ (IKr/IKs)</text>

          <text x="692" y="320" fill="#CBD9EC" textAnchor="middle">FASE 4 (−90 mV)</text>
          <text x="692" y="250" fill="#FDE68A" fontSize="13" textAnchor="middle">Nodal If</text>
        </g>

        {/* Bottom ECG Channel */}
        <line x1="92" y1="398" x2="764" y2="398" stroke="#1E3A5F" strokeWidth="1.2" />
        <text x="98" y="420" fill="#7DD3FC" fontSize="14.5" fontWeight="700" fontFamily={FONT_MONO}>
          DERIVACIÓN ECG SINCRONIZADA · P → QRS (F0) → ST (F2) → ONDA T (F3)
        </text>
        <line x1="96" y1="516" x2="760" y2="516" stroke="#223B61" strokeDasharray="4 4" strokeWidth="1.1" />
        <PhosphorTrace d={pointsToPath(ecgPts)} color="#38BDF8" width={3.6} />

        <g fontFamily={FONT_MONO} fontSize="14.5" fontWeight="700" textAnchor="middle">
          <text x="132" y="568" fill="#BAE6FD">P</text>
          <text x="192" y="568" fill="#FCA5A5">QRS</text>
          <text x="316" y="568" fill="#FDE68A">Segmento ST</text>
          <text x="474" y="568" fill="#7DD3FC">Onda T</text>
        </g>

        {/* Synchronized sweep cursor */}
        <line x1={apSpark.x} y1="86" x2={apSpark.x} y2="574" stroke="#E34F55" strokeOpacity="0.65" strokeWidth="1.8" strokeDasharray="5 4" />
        <ElectricSpark x={apSpark.x} y={apSpark.y} color="#38BDF8" radius={8} />
        <ElectricSpark x={ecgSpark.x} y={ecgSpark.y} color="#38BDF8" radius={7} />
      </g>
    );
  }

  // 4. Vectors plate overlay
  if (kind === 'vectors_plate') {
    const prog = phaseProgress;
    const x1 = 370;
    const y1 = 280;
    const x2 = 370 + 132 * (0.25 + 0.75 * prog);
    const y2 = 280 + 114 * (0.25 + 0.75 * prog);
    return (
      <g transform="scale(0.5)" pointerEvents="none">
        <defs>
          <marker id="vecArrowPro" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#38BDF8" />
          </marker>
        </defs>
        <circle cx={x1} cy={y1} r={55 * prog + 24} fill="none" stroke="#38BDF8" strokeOpacity={0.45 * (1 - prog)} strokeWidth="2.2" />
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#38BDF8" strokeWidth="5.5" strokeLinecap="round" markerEnd="url(#vecArrowPro)" />
        <ElectricSpark x={x2} y={y2} color="#38BDF8" radius={8} />
      </g>
    );
  }

  // 5. Waves, Segments & Intervals SVG (High-Resolution Analytical Trace + Precision Calipers)
  if (kind === 'waves_intervals_svg') {
    const wavePts = sampleSmoothEcgTrace({
      x0: 44,
      x1: 756,
      baseY: 312,
      pAmp: 50,
      qAmp: -26,
      rAmp: 168,
      sAmp: -54,
      tAmp: 92,
      uAmp: 26,
      pCenter: 0.225,
      qrsCenter: 0.382,
      tCenter: 0.608,
      qrsWidth: 1.0,
      samples: 220,
    });
    const spark = samplePolyline(wavePts, phaseProgress);

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="waves"
          title="MORFOLOGÍA DEL CICLO ELECTROCARDIOGRÁFICO"
          subtitle="25 mm/s · 10 mm/mV"
        />

        {/* Subtle Translucent Phase Zones */}
        <rect x="162" y="90" width="90" height="278" fill="#38BDF8" fillOpacity="0.05" />
        <rect x="282" y="90" width="76" height="278" fill="#E34F55" fillOpacity="0.06" />
        <rect x="424" y="90" width="110" height="278" fill="#38BDF8" fillOpacity="0.05" />

        {/* Isoelectric Baseline */}
        <line x1="36" y1="312" x2="764" y2="312" stroke="#4D7569" strokeWidth="1.4" strokeDasharray="6 4" />
        <text x="760" y="298" fill="#889DBB" fontSize="13.5" fontWeight="600" fontFamily={FONT_MONO} textAnchor="end">
          Línea isoeléctrica (TP / PR)
        </text>

        {/* Smooth Synthesized Waveform */}
        <PhosphorTrace d={pointsToPath(wavePts)} color="#38BDF8" width={4} />

        {/* Precision J-Point Callout (above seg-st hotspot 384,296) */}
        <circle cx="352" cy="312" r="5.5" fill="#E5B85C" stroke="#FFFFFF" strokeWidth="1.6" />
        <polyline points="352,312 378,242 448,242" fill="none" stroke="#E5B85C" strokeWidth="1.4" strokeDasharray="4 3" />
        <text x="412" y="232" fill="#FDE68A" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          Punto J
        </text>

        {/* Crisp Anatomical Wave Designations */}
        <g fontFamily={FONT_MONO} fontSize="20" fontWeight="700" textAnchor="middle">
          <text x="204" y="218" fill="#EDF4FC">P</text>
          <text x="288" y="360" fill="#FCA5A5">Q</text>
          <text x="316" y="118" fill="#FB7185" fontSize="22">R</text>
          <text x="344" y="392" fill="#FCA5A5">S</text>
          <text x="476" y="182" fill="#7DD3FC">T</text>
          <text x="584" y="244" fill="#7DD3FC">U</text>
        </g>

        {/* Precision Caliper Measurements */}
        <g fontFamily={FONT_MONO} fontSize="15" fontWeight="700">
          {/* QRS Caliper above R */}
          <line x1="286" y1="92" x2="348" y2="92" stroke="#E34F55" strokeWidth="2.2" />
          <line x1="286" y1="84" x2="286" y2="100" stroke="#E34F55" strokeWidth="1.8" />
          <line x1="348" y1="84" x2="348" y2="100" stroke="#E34F55" strokeWidth="1.8" />
          <text x="274" y="96" fill="#FCA5A5" textAnchor="end">QRS &lt; 120 ms</text>

          {/* Seg PR note top-right */}
          <text x="760" y="96" fill="#CBD9EC" textAnchor="end">
            Seg. PR = Pausa nodal AV · Seg. ST = Meseta (F2)
          </text>

          {/* PR Interval Caliper (cleanly below interval-pr@252,410) */}
          <line x1="162" y1="442" x2="286" y2="442" stroke="#38BDF8" strokeWidth="2.4" />
          <line x1="162" y1="432" x2="162" y2="452" stroke="#38BDF8" strokeWidth="2" />
          <line x1="286" y1="432" x2="286" y2="452" stroke="#38BDF8" strokeWidth="2" />
          <text x="224" y="472" fill="#7DD3FC" textAnchor="middle">Intervalo PR · 120–200 ms</text>

          {/* QT Interval Caliper (cleanly below interval-qt@400,476) */}
          <line x1="286" y1="518" x2="534" y2="518" stroke="#F472B6" strokeWidth="2.4" />
          <line x1="286" y1="508" x2="286" y2="528" stroke="#F472B6" strokeWidth="2" />
          <line x1="534" y1="508" x2="534" y2="528" stroke="#F472B6" strokeWidth="2" />
          <text x="410" y="550" fill="#F9A8D4" textAnchor="middle">Intervalo QT / QTc · ≤ 450–460 ms</text>
        </g>

        {showAnim && <ElectricSpark x={spark.x} y={spark.y} color="#38BDF8" radius={8} />}
      </g>
    );
  }

  // 6. Millimeter Paper & Calibration SVG (Authentic Thermal ECG Paper + Dimension Calipers + Magnified Loupe)
  if (kind === 'millimeter_grid_svg') {
    const beat1 = sampleSmoothEcgTrace({
      x0: 210,
      x1: 480,
      baseY: 320,
      pAmp: 26,
      qAmp: -14,
      rAmp: 132,
      sAmp: -26,
      tAmp: 52,
      pCenter: 0.16,
      qrsCenter: 0.378,
      tCenter: 0.72,
      qrsWidth: 0.78,
      samples: 120,
    });
    const beat2 = sampleSmoothEcgTrace({
      x0: 530,
      x1: 780,
      baseY: 320,
      pAmp: 26,
      qAmp: -14,
      rAmp: 132,
      sAmp: -26,
      tAmp: 52,
      pCenter: 0.16,
      qrsCenter: 0.408,
      tCenter: 0.75,
      qrsWidth: 0.84,
      samples: 120,
    });

    return (
      <g transform="scale(0.5)">
        <rect x="0" y="0" width="800" height="600" fill="#FFFDF9" />
        <defs>
          <pattern id="ecgPaper1mm" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(220,38,38,0.18)" strokeWidth="0.9" />
          </pattern>
          <pattern id="ecgPaper5mm" width="80" height="80" patternUnits="userSpaceOnUse">
            <rect width="80" height="80" fill="url(#ecgPaper1mm)" />
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="rgba(185,28,28,0.48)" strokeWidth="1.6" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="800" height="600" fill="url(#ecgPaper5mm)" />

        {/* Header Calibration Strip */}
        <rect x="0" y="0" width="800" height="52" fill="#070C17" />
        <text x="24" y="33" fill="#EDF4FC" fontSize="18" fontWeight="700" fontFamily={FONT_SANS}>
          PAPEL MILIMETRADO Y CALIBRACIÓN ESTÁNDAR
        </text>
        <text x="776" y="33" fill="#6EE7B7" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="end">
          25 mm/s · 10 mm/mV · 4 cuadros = 800 ms (75 lpm)
        </text>

        {/* Calibration Square Pulse + Dual Sinus Beats */}
        <path
          d={`M 24 320 L 72 320 L 72 160 L 152 160 L 152 320 L 210 320 ${beat1
            .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' ')} L 530 320 ${beat2.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')}`}
          fill="none"
          stroke="#0F172A"
          strokeWidth="3.6"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Engineering Calipers on Calibration Pulse */}
        <g stroke="#991B1B" strokeWidth="1.8" fontFamily={FONT_MONO} fontSize="15" fontWeight="700">
          <line x1="50" y1="160" x2="50" y2="320" />
          <line x1="42" y1="160" x2="58" y2="160" />
          <line x1="42" y1="320" x2="58" y2="320" />
          <rect x="24" y="112" width="142" height="28" rx="3" fill="#7F1D1D" stroke="none" />
          <text x="95" y="131" fill="#FFFFFF" textAnchor="middle">10 mm = 1 mV</text>

          <line x1="72" y1="340" x2="152" y2="340" />
          <line x1="72" y1="332" x2="72" y2="348" />
          <line x1="152" y1="332" x2="152" y2="348" />
          <rect x="42" y="356" width="146" height="28" rx="3" fill="#7F1D1D" stroke="none" />
          <text x="115" y="375" fill="#FFFFFF" textAnchor="middle">5 mm = 200 ms</text>
        </g>

        {/* Sequence 300-150-100-75 Rule R-R Calipers */}
        <line x1="312" y1="126" x2="632" y2="126" stroke="#065F46" strokeWidth="2.2" />
        {[
          { x: 312, lbl: 'R₁' },
          { x: 392, lbl: '300' },
          { x: 472, lbl: '150' },
          { x: 552, lbl: '100' },
          { x: 632, lbl: '75 lpm' },
        ].map((m, idx) => (
          <g key={m.lbl}>
            <line x1={m.x} y1="118" x2={m.x} y2="320" stroke="#047857" strokeOpacity={idx === 0 || idx === 4 ? 0.65 : 0.4} strokeWidth="1.6" strokeDasharray="5 4" />
            <rect x={m.x - (idx === 4 ? 38 : 26)} y="86" width={idx === 4 ? 76 : 52} height="26" rx="3" fill={idx === 4 ? '#064E3B' : '#065F46'} />
            <text x={m.x} y="104" fill="#FFFFFF" fontSize="14.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
              {m.lbl}
            </text>
          </g>
        ))}

        {/* Magnified 1mm micro-grid callout near small-box@290,384 */}
        <rect x="240" y="384" width="16" height="16" fill="#10B981" fillOpacity="0.25" stroke="#047857" strokeWidth="2" />
        <text x="248" y="424" fill="#064E3B" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          1 mm = 40 ms × 0,1 mV
        </text>

        {/* Active Animated Scan Highlight */}
        {showAnim && (
          <rect
            x={312 + Math.floor(phaseProgress * 4) * 80}
            y="160"
            width="80"
            height="160"
            fill="#10B981"
            fillOpacity="0.16"
            stroke="#047857"
            strokeWidth="2"
          />
        )}

        {/* Footer Rule Strip (below one-second@636,484) */}
        <rect x="0" y="534" width="800" height="66" fill="#070C17" />
        <text x="400" y="560" fill="#6EE7B7" fontSize="16.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          1 cuadro pequeño (1 mm) = 40 ms × 0,1 mV   |   1 cuadro grande (5 mm) = 200 ms × 0,5 mV
        </text>
        <text x="400" y="584" fill="#FDE68A" fontSize="15" fontWeight="600" fontFamily={FONT_SANS} textAnchor="middle">
          5 cuadros grandes horizontales = 1 segundo · 30 cuadros = 6 segundos (conteo R × 10 en ritmo irregular)
        </text>
      </g>
    );
  }

  // 7. Electrodes plate overlay
  if (kind === 'electrodes_plate') {
    if (electrodeView === 'right') {
      return (
        <g transform="scale(0.5)" pointerEvents="none">
          <g stroke="#BAE6FD" strokeOpacity="0.42" strokeWidth="1.4" strokeDasharray="6 5">
            <line x1="308" y1="108" x2="308" y2="356" />
            <line x1="274" y1="156" x2="274" y2="356" />
            <line x1="242" y1="180" x2="242" y2="356" />
          </g>
          <g fill="#BAE6FD" fillOpacity="0.88" fontSize="10.5" fontFamily={FONT_MONO} textAnchor="middle">
            <text x="308" y="372">LMC der</text>
            <text x="274" y="372">LAA der</text>
            <text x="242" y="372">LAM der</text>
          </g>
          <g fill="#CBD9EC" fillOpacity="0.78" fontSize="12" fontFamily={FONT_MONO}>
            <text x="28" y="36">DER. PACIENTE</text>
            <text x="772" y="36" textAnchor="end">IZQ. PACIENTE</text>
          </g>
          <path
            d="M 368 228 L 338 252 L 308 276 L 242 276"
            fill="none"
            stroke="#38BDF8"
            strokeOpacity="0.7"
            strokeWidth="2.4"
            strokeDasharray="6 4"
          />
          {showAnim && (
            <circle
              cx={308}
              cy={276}
              r={22 + phaseProgress * 22}
              fill="none"
              stroke="#38BDF8"
              strokeOpacity={Math.max(0.25, 1 - phaseProgress * 0.75)}
              strokeWidth="3.5"
            />
          )}
        </g>
      );
    }

    if (electrodeView === 'posterior') {
      return (
        <g transform="scale(0.5)" pointerEvents="none">
          <g stroke="#BAE6FD" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="6 5">
            <line x1="248" y1="176" x2="248" y2="356" />
            <line x1="308" y1="136" x2="308" y2="356" />
            <line x1="368" y1="116" x2="368" y2="356" />
          </g>
          <line x1="220" y1="276" x2="392" y2="276" stroke="#38BDF8" strokeOpacity="0.38" strokeWidth="1.4" strokeDasharray="4 4" />
          <g fill="#BAE6FD" fillOpacity="0.88" fontSize="10.5" fontFamily={FONT_MONO} textAnchor="middle">
            <text x="248" y="372">LAP</text>
            <text x="308" y="372">LME</text>
            <text x="368" y="372">LPV</text>
          </g>
          <text x="308" y="246" fill="#E5B85C" fillOpacity="0.85" fontSize="9.5" fontFamily={FONT_MONO} textAnchor="middle">
            ÁNG. ESCAPULAR
          </text>
          <g fill="#CBD9EC" fillOpacity="0.78" fontSize="12" fontFamily={FONT_MONO}>
            <text x="28" y="36">IZQ. PACIENTE (DORSO)</text>
            <text x="772" y="36" textAnchor="end">DER. PACIENTE (DORSO)</text>
          </g>
          <path
            d="M 248 276 L 308 276 L 368 276"
            fill="none"
            stroke="#E5B85C"
            strokeOpacity="0.75"
            strokeWidth="2.4"
            strokeDasharray="6 4"
          />
          {showAnim && (
            <circle
              cx={308}
              cy={276}
              r={22 + phaseProgress * 22}
              fill="none"
              stroke="#E5B85C"
              strokeOpacity={Math.max(0.25, 1 - phaseProgress * 0.75)}
              strokeWidth="3.5"
            />
          )}
        </g>
      );
    }

    return (
      <g transform="scale(0.5)" pointerEvents="none">
        <g stroke="#BAE6FD" strokeOpacity="0.36" strokeWidth="1.3" strokeDasharray="6 5">
          <line x1="492" y1="108" x2="492" y2="356" />
          <line x1="526" y1="156" x2="526" y2="356" />
          <line x1="558" y1="180" x2="558" y2="356" />
        </g>
        <g fill="#BAE6FD" fillOpacity="0.82" fontSize="10.5" fontFamily={FONT_MONO} textAnchor="middle">
          <text x="492" y="372">LMC</text>
          <text x="526" y="372">LAA</text>
          <text x="558" y="372">LAM</text>
        </g>
        <g fill="#CBD9EC" fillOpacity="0.76" fontSize="12" fontFamily={FONT_MONO}>
          <text x="28" y="36">DER. PACIENTE</text>
          <text x="772" y="36" textAnchor="end">IZQ. PACIENTE</text>
        </g>
        <path
          d="M 368 228 L 432 228 Q 462 252 492 276 L 558 276"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.55"
          strokeWidth="2.4"
          strokeDasharray="6 4"
        />
        {showAnim && (
          <circle
            cx={animStepIdx === 0 ? 164 : animStepIdx === 1 ? 462 : 368}
            cy={animStepIdx === 0 ? 484 : animStepIdx === 1 ? 252 : 228}
            r={22 + phaseProgress * 22}
            fill="none"
            stroke="#38BDF8"
            strokeOpacity={Math.max(0.25, 1 - phaseProgress * 0.75)}
            strokeWidth="3.5"
          />
        )}
      </g>
    );
  }

  // 8 & 10. Hexaxial System & Electric Axis (Precision Medical Goniometer + QRS Vector Loop)
  if (kind === 'hexaxial_svg' || kind === 'electric_axis_svg') {
    const cx = 400;
    const cy = 304;
    const r = 192;
    const sweepDeg =
      kind === 'electric_axis_svg'
        ? [60, -60, 120, -130][animStepIdx % 4]
        : 60;
    const rad = (sweepDeg * Math.PI) / 180;
    const ax = cx + (r - 22) * Math.cos(rad);
    const ay = cy + (r - 22) * Math.sin(rad);

    const leads = [
      { id: 'I', deg: 0 },
      { id: 'II', deg: 60 },
      { id: 'aVF', deg: 90 },
      { id: 'III', deg: 120 },
      { id: 'aVR', deg: -150 },
      { id: 'aVL', deg: -30 },
    ];

    const axisClass =
      sweepDeg >= -30 && sweepDeg <= 90
        ? { lbl: 'NORMAL', col: '#38BDF8', qrs: 'I(+) · II(+) · aVF(+)' }
        : sweepDeg < -30 && sweepDeg >= -90
          ? { lbl: 'DESV. IZQ', col: '#E5B85C', qrs: 'I(+) · II(−) · aVF(−)' }
          : sweepDeg > 90 && sweepDeg <= 180
            ? { lbl: 'DESV. DER', col: '#38BDF8', qrs: 'I(−) · II(+) · aVF(+)' }
            : { lbl: 'EXTREMO', col: '#E34F55', qrs: 'I(−) · aVF(−) · aVR(+)' };

    // Fine 10-degree goniometer ticks
    const ticks = Array.from({ length: 36 }).map((_, i) => i * 10 - 180);

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="hex"
          title={kind === 'hexaxial_svg' ? 'SISTEMA HEXAXIAL DE BAILEY · PLANO FRONTAL' : 'CUADRANTES DEL EJE ELÉCTRICO QRS'}
          subtitle={`${axisClass.lbl} ${sweepDeg > 0 ? `+${sweepDeg}°` : `${sweepDeg}°`}`}
        />
        <defs>
          <marker id="axisTip" markerWidth="9" markerHeight="9" refX="6" refY="4.5" orient="auto">
            <path d="M 0 1 L 8 4.5 L 0 8 Z" fill={axisClass.col} />
          </marker>
        </defs>

        {/* Quadrant Sectors */}
        <path d={`M ${cx} ${cy} L ${cx + r * Math.cos((-30 * Math.PI) / 180)} ${cy + r * Math.sin((-30 * Math.PI) / 180)} A ${r} ${r} 0 0 1 ${cx} ${cy + r} Z`} fill="#38BDF8" fillOpacity="0.11" />
        <path d={`M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx + r * Math.cos((-30 * Math.PI) / 180)} ${cy + r * Math.sin((-30 * Math.PI) / 180)} Z`} fill="#E5B85C" fillOpacity="0.11" />
        <path d={`M ${cx} ${cy} L ${cx} ${cy + r} A ${r} ${r} 0 0 1 ${cx - r} ${cy} Z`} fill="#38BDF8" fillOpacity="0.11" />
        <path d={`M ${cx} ${cy} L ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx} ${cy - r} Z`} fill="#E34F55" fillOpacity="0.11" />

        {/* Concentric Goniometer Rings */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#334A6D" strokeWidth="2.2" />
        <circle cx={cx} cy={cy} r={r * 0.68} fill="none" stroke="#223D35" strokeWidth="1.2" strokeDasharray="3 4" />
        <circle cx={cx} cy={cy} r={r * 0.36} fill="none" stroke="#182C47" strokeWidth="1" />

        {/* Precision 10° Protractor Ticks */}
        {ticks.map((deg) => {
          const tr = (deg * Math.PI) / 180;
          const major = deg % 30 === 0;
          const rIn = major ? r - 10 : r - 5;
          return (
            <line
              key={deg}
              x1={cx + rIn * Math.cos(tr)}
              y1={cy + rIn * Math.sin(tr)}
              x2={cx + r * Math.cos(tr)}
              y2={cy + r * Math.sin(tr)}
              stroke={major ? '#889DBB' : '#334A6D'}
              strokeWidth={major ? 1.8 : 1}
            />
          );
        })}

        {/* 6 Hexaxial Lead Axes */}
        {leads.map((l) => {
          const lr = (l.deg * Math.PI) / 180;
          const px = cx + r * Math.cos(lr);
          const py = cy + r * Math.sin(lr);
          const nx = cx - r * Math.cos(lr);
          const ny = cy - r * Math.sin(lr);
          const lx = cx + 132 * Math.cos(lr);
          const ly = cy + 132 * Math.sin(lr);
          return (
            <g key={l.id}>
              <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#647A99" strokeOpacity="0.32" strokeDasharray="5 5" strokeWidth="1.2" />
              <line x1={cx} y1={cy} x2={px} y2={py} stroke="#BAE6FD" strokeOpacity="0.72" strokeWidth="2" />
              <circle cx={lx} cy={ly} r="22" fill="#070C17" fillOpacity="0.88" stroke="#223B61" strokeWidth="1.2" />
              <text x={lx} y={ly - 4} fill="#FFFFFF" fontSize="13.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle" dominantBaseline="central">
                {l.id}
              </text>
              <text x={lx} y={ly + 10} fill="#7DD3FC" fontSize="11.5" fontWeight="600" fontFamily={FONT_MONO} textAnchor="middle" dominantBaseline="central">
                {l.deg > 0 ? `+${l.deg}°` : `${l.deg}°`}
              </text>
            </g>
          );
        })}

        {/* Vectorcardiographic QRS Loop Silhouette */}
        <path
          d={`M ${cx} ${cy} C ${cx + 22 * Math.cos(rad - 0.5)} ${cy + 22 * Math.sin(rad - 0.5)}, ${cx + 95 * Math.cos(rad - 0.15)} ${cy + 95 * Math.sin(rad - 0.15)}, ${cx + 104 * Math.cos(rad)} ${cy + 104 * Math.sin(rad)} C ${cx + 88 * Math.cos(rad + 0.25)} ${cy + 88 * Math.sin(rad + 0.25)}, ${cx + 20 * Math.cos(rad + 0.7)} ${cy + 20 * Math.sin(rad + 0.7)}, ${cx} ${cy}`}
          fill={axisClass.col}
          fillOpacity="0.14"
          stroke={axisClass.col}
          strokeOpacity="0.55"
          strokeWidth="1.6"
        />

        {/* Mean QRS Vector Arrow */}
        <line x1={cx} y1={cy} x2={ax} y2={ay} stroke={axisClass.col} strokeWidth="5" strokeLinecap="round" markerEnd="url(#axisTip)" />
        <ElectricSpark x={ax} y={ay} color={axisClass.col} radius={7} />
        <circle cx={cx} cy={cy} r="5.5" fill="#FFFFFF" />

        {/* Clean Corner Sector Headers (borderless telemetry style) */}
        <g fontFamily={FONT_MONO} fontSize="14.5" fontWeight="700">
          <text x="24" y="84" fill="#FCA5A5">EXTREMO (−90° / ±180°)</text>
          <text x="24" y="104" fill="#CBD9EC" fontSize="13" fontFamily={FONT_SANS}>TV · Hiperkalemia severa</text>

          <text x="776" y="84" fill="#FDE68A" textAnchor="end">DESV. IZQUIERDA (−30° / −90°)</text>
          <text x="776" y="104" fill="#CBD9EC" fontSize="13" fontFamily={FONT_SANS} textAnchor="end">HBAI · BRIHH · IAM inferior</text>

          <text x="24" y="544" fill="#7DD3FC">DESV. DERECHA (+90° / +180°)</text>
          <text x="24" y="564" fill="#CBD9EC" fontSize="13" fontFamily={FONT_SANS}>HVD · HBPI · TEP agudo</text>

          <text x="776" y="544" fill="#7DD3FC" textAnchor="end">EJE NORMAL (−30° / +90°)</text>
          <text x="776" y="564" fill="#CBD9EC" fontSize="13" fontFamily={FONT_MONO} textAnchor="end">{axisClass.qrs}</text>
        </g>

        <text x="400" y="582" fill={axisClass.col} fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          VECTOR MEDIO ACTUAL: {axisClass.lbl} ({sweepDeg > 0 ? `+${sweepDeg}°` : `${sweepDeg}°`}) · {axisClass.qrs}
        </text>
      </g>
    );
  }

  // 9. Territories SVG (Anatomical Sculpted Heart Cross-Section + Coronary Overlay + Posterior Mirror)
  if (kind === 'territories_svg') {
    const isSel = (id: string) => activeHotspot?.id === id;
    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="ter"
          title="TERRITORIOS ANATÓMICOS DEL MIOCARDIO"
          subtitle="Coronarias · Derivaciones contiguas"
        />
        <defs>
          <radialGradient id="heartWallGrad" cx="45%" cy="45%" r="58%">
            <stop offset="0%" stopColor="#1B352D" />
            <stop offset="100%" stopColor="#0B1729" />
          </radialGradient>
        </defs>

        {/* Great Vessels Base (Aorta & Pulmonary Trunk stubs) */}
        <path d="M 326 146 C 326 98, 376 76, 412 104 L 416 148 Z" fill="#2A1216" stroke="#E34F55" strokeOpacity="0.6" strokeWidth="2" />
        <path d="M 272 162 C 266 118, 306 106, 336 130 L 340 164 Z" fill="#102530" stroke="#38BDF8" strokeOpacity="0.6" strokeWidth="2" />

        {/* Organic Anatomical Heart Epicardial Contour */}
        <path
          d="M 380 124 C 280 124, 198 206, 206 324 C 214 432, 302 518, 418 532 C 516 532, 608 432, 608 298 C 608 192, 504 124, 380 124 Z"
          fill="url(#heartWallGrad)"
          stroke="#4D7569"
          strokeWidth="2.8"
        />

        {/* RV Crescentic Territory (ter-rv@240,372) */}
        <path
          d="M 212 308 C 210 392, 260 468, 326 500 L 334 268 C 276 266, 224 282, 212 308 Z"
          fill="#BAE6FD"
          fillOpacity={isSel('ter-rv') ? 0.36 : 0.14}
          stroke="#BAE6FD"
          strokeWidth={isSel('ter-rv') ? 2.8 : 1.6}
        />

        {/* Interventricular Septum (ter-septal@350,276) */}
        <path
          d="M 334 218 C 354 214, 374 214, 390 222 L 388 446 C 368 452, 348 450, 332 442 Z"
          fill="#E34F55"
          fillOpacity={isSel('ter-septal') ? 0.38 : 0.16}
          stroke="#E34F55"
          strokeWidth={isSel('ter-septal') ? 2.8 : 1.6}
        />

        {/* Anterior LV Wall (ter-anterior@430,340) */}
        <path
          d="M 390 242 L 496 244 C 504 316, 496 376, 484 422 L 388 422 Z"
          fill="#E5B85C"
          fillOpacity={isSel('ter-anterior') ? 0.38 : 0.16}
          stroke="#E5B85C"
          strokeWidth={isSel('ter-anterior') ? 2.8 : 1.6}
        />

        {/* Lateral LV Wall (ter-lateral@556,290) */}
        <path
          d="M 498 206 C 566 226, 602 294, 588 386 L 492 386 C 502 320, 502 262, 498 206 Z"
          fill="#38BDF8"
          fillOpacity={isSel('ter-lateral') ? 0.38 : 0.16}
          stroke="#38BDF8"
          strokeWidth={isSel('ter-lateral') ? 2.8 : 1.6}
        />

        {/* Inferior Diaphragmatic Wall (ter-inferior@420,470) */}
        <path
          d="M 332 426 L 526 426 C 500 494, 444 528, 392 526 C 352 518, 332 486, 332 426 Z"
          fill="#38BDF8"
          fillOpacity={isSel('ter-inferior') ? 0.38 : 0.16}
          stroke="#38BDF8"
          strokeWidth={isSel('ter-inferior') ? 2.8 : 1.6}
        />

        {/* Epicardial Coronary Artery Branches */}
        <path d="M 372 152 Q 378 264 388 446" fill="none" stroke="#FCA5A5" strokeOpacity="0.65" strokeWidth="3.2" />
        <path d="M 378 164 Q 492 192 560 326" fill="none" stroke="#7DD3FC" strokeOpacity="0.6" strokeWidth="2.8" />
        <path d="M 310 176 Q 232 288 264 446" fill="none" stroke="#6EE7B7" strokeOpacity="0.6" strokeWidth="2.8" />

        {/* Anatomical Territory Callout Labels */}
        <g fontFamily={FONT_MONO} fontSize="15.5" fontWeight="700" textAnchor="middle">
          <text x="278" y="428" fill="#BAE6FD">VD · V3R–V4R</text>
          <text x="360" y="346" fill="#FCA5A5">V1–V2</text>
          <text x="444" y="396" fill="#FDE68A">V3–V4</text>
          <text x="544" y="352" fill="#7DD3FC">I, aVL, V5–V6</text>
          <text x="424" y="504" fill="#7DD3FC">II, III, aVF</text>
        </g>

        {/* Left Clinical Artery Map (borderless telemetry style) */}
        <g fontFamily={FONT_SANS} fontSize="14.5">
          <text x="24" y="92" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO}>IRRIGACIÓN ARTERIAL</text>
          <line x1="24" y1="100" x2="188" y2="100" stroke="#1E3A5F" strokeWidth="1.2" />
          <text x="24" y="124" fill="#FCA5A5" fontWeight="600">Septal / Ant → DA (LAD)</text>
          <text x="24" y="150" fill="#7DD3FC" fontWeight="600">Lateral → Circunfleja (Cx)</text>
          <text x="24" y="176" fill="#7DD3FC" fontWeight="600">Inferior → ACD (85%) / Cx</text>
          <text x="24" y="202" fill="#BAE6FD" fontWeight="600">VD → ACD proximal</text>
        </g>

        {/* Top-Right Reciprocal Mirror Concept */}
        <g fontFamily={FONT_SANS} fontSize="14.5" textAnchor="end">
          <text x="776" y="92" fill="#FDE68A" fontSize="15" fontWeight="700" fontFamily={FONT_MONO}>IMAGEN EN ESPEJO</text>
          <line x1="596" y1="100" x2="776" y2="100" stroke="#4D3D1C" strokeWidth="1.2" />
          <text x="776" y="124" fill="#EDF4FC">IAM Inferior (↑II, III, aVF)</text>
          <text x="776" y="148" fill="#7DD3FC" fontFamily={FONT_MONO}>→ ↓ST recíproco en aVL / I</text>
        </g>

        {/* Posterior Wall Projection Arc (frames ter-posterior@650,384 cleanly) */}
        <path
          d="M 608 296 C 696 312, 720 432, 618 476"
          fill="#F472B6"
          fillOpacity={isSel('ter-posterior') ? 0.24 : 0.08}
          stroke="#F472B6"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <text x="692" y="346" fill="#F9A8D4" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          POSTERIOR
        </text>
        <text x="692" y="428" fill="#FFFFFF" fontSize="14.5" fontFamily={FONT_MONO} textAnchor="middle">↑ST V7–V9</text>
        <text x="692" y="452" fill="#FDE68A" fontSize="14.5" fontFamily={FONT_MONO} textAnchor="middle">↓ST V1–V3 (espejo)</text>
      </g>
    );
  }

  // 11. Wiggers Cardiac Cycle (Multi-Channel Polygraph)
  if (kind === 'cardiac_cycle_hybrid' && hybridView === 'diagram') {
    const t = phaseProgress;
    const cx = 96 + t * 648;
    const ecgPts = sampleSmoothEcgTrace({
      x0: 96,
      x1: 744,
      baseY: 472,
      pAmp: 28,
      qAmp: -10,
      rAmp: 76,
      sAmp: -20,
      tAmp: 40,
      pCenter: 0.165,
      qrsCenter: 0.312,
      tCenter: 0.578,
      qrsWidth: 0.65,
      samples: 180,
    });

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="wig"
          title="CICLO CARDÍACO DE WIGGERS · ACOPLAMIENTO MECÁNICO-ELÉCTRICO"
          subtitle="Sístole (QT) · Diástole"
        />

        {/* Phase Vertical Bands */}
        <rect x="282" y="54" width="46" height="476" fill="#E5B85C" fillOpacity="0.07" />
        <rect x="328" y="54" width="164" height="476" fill="#E34F55" fillOpacity="0.07" />
        <rect x="492" y="54" width="52" height="476" fill="#38BDF8" fillOpacity="0.07" />
        <text x="305" y="72" fill="#FDE68A" fontSize="13" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">CIV</text>
        <text x="410" y="72" fill="#FCA5A5" fontSize="13" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">EYECCIÓN</text>
        <text x="518" y="72" fill="#7DD3FC" fontSize="13" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">RIV</text>

        {/* Pressure Axes */}
        <line x1="88" y1="64" x2="88" y2="254" stroke="#5D8074" strokeWidth="1.5" />
        <line x1="88" y1="254" x2="758" y2="254" stroke="#1E3A5F" strokeWidth="1.2" />
        {[
          { lbl: '120', y: 92 },
          { lbl: '80', y: 152 },
          { lbl: '0', y: 248 },
        ].map((tk) => (
          <g key={tk.lbl}>
            <line x1="82" y1={tk.y} x2="758" y2={tk.y} stroke="#152842" strokeDasharray="4 5" strokeWidth="1" />
            <text x="76" y={tk.y + 4} fill="#CBD9EC" fontSize="13.5" fontFamily={FONT_MONO} textAnchor="end">{tk.lbl}</text>
          </g>
        ))}

        {/* Pressure Curves: Aortic, LV, LA */}
        <PhosphorTrace
          d="M 96 144 L 314 162 C 338 162, 368 84, 412 84 C 454 84, 474 114, 492 130 L 506 118 L 744 158"
          color="#E34F55"
          width={3}
        />
        <PhosphorTrace
          d="M 96 244 L 200 244 C 222 232, 238 244, 260 244 L 308 154 C 340 80, 448 80, 492 130 L 536 244 L 744 244"
          color="#E5B85C"
          width={3.6}
        />
        <path
          d="M 96 236 L 180 236 C 194 218, 210 218, 224 236 L 280 236 C 292 222, 304 222, 314 236 L 430 232 C 468 228, 490 214, 506 214 C 520 214, 536 236, 560 236 L 744 236"
          fill="none"
          stroke="#BAE6FD"
          strokeWidth="2"
        />

        <g fontFamily={FONT_MONO} fontSize="13" fontWeight="600" textAnchor="end">
          <text x="768" y="84" fill="#FCA5A5">— P. Aorta (incisura dícrota)</text>
          <text x="768" y="104" fill="#FDE68A">— P. Ventrículo Izq.</text>
          <text x="768" y="124" fill="#BAE6FD">— P. Aurícula Izq. (a, c, v)</text>
        </g>

        {/* LV Volume Channel */}
        <line x1="88" y1="362" x2="758" y2="362" stroke="#1E3A5F" strokeWidth="1.2" />
        <PhosphorTrace
          d="M 96 292 L 190 288 L 244 274 L 314 274 C 370 348, 444 350, 494 354 L 536 354 C 566 304, 616 292, 744 288"
          color="#38BDF8"
          width={3.4}
        />
        <text x="102" y="344" fill="#7DD3FC" fontSize="14.5" fontWeight="700" fontFamily={FONT_MONO}>
          Volumen VI (120 → 50 mL)
        </text>

        {/* ECG Channel */}
        <line x1="88" y1="472" x2="758" y2="472" stroke="#1E3A5F" strokeWidth="1.2" />
        <PhosphorTrace d={pointsToPath(ecgPts)} color="#38BDF8" width={3.6} />

        {/* Phonocardiogram bursts for S1 and S2 */}
        <path
          d="M 288 514 L 294 498 L 299 526 L 304 494 L 309 528 L 314 504 L 320 514"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2"
        />
        <text x="304" y="544" fill="#7DD3FC" fontSize="14.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          S1 (Cierre AV)
        </text>

        <path
          d="M 480 514 L 486 502 L 491 524 L 496 498 L 501 524 L 506 504 L 512 514"
          fill="none"
          stroke="#E5B85C"
          strokeWidth="2"
        />
        <text x="496" y="544" fill="#FDE68A" fontSize="14.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          S2 (Cierre Ao/Pulm)
        </text>

        <text x="424" y="578" fill="#CBD9EC" fontSize="14.5" fontWeight="600" fontFamily={FONT_SANS} textAnchor="middle">
          Sístole eléctrica = QT · Diástole = Llenado ventricular + 80% de la perfusión coronaria del VI
        </text>

        <line x1={cx} y1="54" x2={cx} y2="532" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="2.2" strokeDasharray="5 4" />
        <ElectricSpark x={cx} y={472} color="#38BDF8" radius={7} />
      </g>
    );
  }

  // 12. Coronary plate overlay
  if (kind === 'coronary_plate') {
    const ladFlow = samplePolyline(
      [
        { x: 232, y: 244 },
        { x: 266, y: 318 },
        { x: 280, y: 370 },
        { x: 294, y: 446 },
      ],
      phaseProgress
    );
    const rcaFlow = samplePolyline(
      [
        { x: 472, y: 248 },
        { x: 504, y: 310 },
        { x: 586, y: 392 },
        { x: 684, y: 440 },
      ],
      phaseProgress
    );
    return (
      <g transform="scale(0.5)" pointerEvents="none">
        <line x1="232" y1="244" x2="184" y2="206" stroke="#FCA5A5" strokeWidth="1.4" />
        <text x="178" y="200" fill="#FCA5A5" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="end">
          TCI / LMCA
        </text>
        {showAnim && (
          <>
            <ElectricSpark x={ladFlow.x} y={ladFlow.y} color="#E34F55" radius={8} />
            <ElectricSpark x={rcaFlow.x} y={rcaFlow.y} color="#E5B85C" radius={8} />
          </>
        )}
      </g>
    );
  }

  // 13. Anatomic Correlation Axial CT/MRI Slice (Precordial V1-V6 R/S Progression)
  if (kind === 'anatomic_correlation_svg') {
    const miniLeads = [
      { l: 'V1', x: 266, y: 150, rowY: 112, rAmp: 12, sAmp: -38, qAmp: 0, tag: 'rS' },
      { l: 'V2', x: 356, y: 150, rowY: 186, rAmp: 18, sAmp: -36, qAmp: 0, tag: 'rS' },
      { l: 'V3', x: 432, y: 186, rowY: 260, rAmp: 26, sAmp: -24, qAmp: 0, tag: 'RS' },
      { l: 'V4', x: 488, y: 248, rowY: 334, rAmp: 36, sAmp: -15, qAmp: -4, tag: 'Rs' },
      { l: 'V5', x: 524, y: 322, rowY: 432, rAmp: 42, sAmp: -7, qAmp: -6, tag: 'qR' },
      { l: 'V6', x: 544, y: 396, rowY: 508, rAmp: 38, sAmp: -5, qAmp: -6, tag: 'qRs' },
    ];

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="corr"
          title="CORRELACIÓN TORÁCICA AXIAL · PROGRESIÓN PRECORDIAL R/S"
          subtitle="Plano Horizontal · V1 → V6"
        />
        <defs>
          <marker id="corrVec" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M 0 0 L 8 4 L 0 8 Z" fill="#E5B85C" />
          </marker>
          <radialGradient id="thoraxFill" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#112036" />
            <stop offset="100%" stopColor="#091310" />
          </radialGradient>
        </defs>

        {/* Axial Thorax Wall Contour (shifted slightly left to leave clean right column for V1-V6 traces) */}
        <path
          d="M 316 134 C 176 134, 82 214, 84 320 C 86 426, 180 500, 316 498 C 454 500, 548 426, 550 320 C 552 214, 458 134, 316 134 Z"
          fill="url(#thoraxFill)"
          stroke="#3E6157"
          strokeWidth="2.8"
        />

        {/* Lung Parenchyma Contours */}
        <path
          d="M 122 276 C 118 206, 184 166, 240 194 C 252 268, 252 368, 234 434 C 158 444, 126 374, 122 276 Z"
          fill="#091426"
          stroke="#1F3759"
          strokeWidth="1.5"
        />
        <path
          d="M 510 276 C 514 206, 448 166, 392 194 C 384 264, 408 374, 428 438 C 484 428, 514 364, 510 276 Z"
          fill="#091426"
          stroke="#1F3759"
          strokeWidth="1.5"
        />

        {/* Sternum & Thoracic Vertebra */}
        <rect x="292" y="126" width="48" height="14" rx="4" fill="#94B3A8" />
        <text x="316" y="112" fill="#CBD9EC" fontSize="14" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          ESTERNÓN (ANTERIOR)
        </text>
        <path d="M 294 484 C 294 464, 338 464, 338 484 L 330 512 L 316 522 L 302 512 Z" fill="#29423B" stroke="#78968B" strokeWidth="1.6" />
        <text x="316" y="546" fill="#CBD9EC" fontSize="14" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          VÉRTEBRA TORÁCICA (POSTERIOR)
        </text>

        {/* Anatomical Oblique Heart Cross-Section */}
        <g transform="rotate(28 346 306)">
          <path
            d="M 248 306 C 248 242, 464 236, 464 306 C 464 374, 248 368, 248 306 Z"
            fill="#1A304F"
            stroke="#38BDF8"
            strokeWidth="2.8"
          />
          <path d="M 336 254 L 336 356" stroke="#38BDF8" strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" />
        </g>
        <text x="308" y="294" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO}>VD</text>
        <text x="378" y="330" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO}>VI</text>

        {/* Resultant Mean QRS Vector Arrow */}
        <line x1="342" y1="304" x2="474" y2="378" stroke="#E5B85C" strokeWidth="4.6" markerEnd="url(#corrVec)" />

        {/* Precordial Electrode Pins on Chest Wall (no overlapping trace boxes!) */}
        {miniLeads.map((v, idx) => {
          const lit = showAnim && animStepIdx % 3 === Math.floor(idx / 2);
          return (
            <g key={`pin-${v.l}`}>
              <circle cx={v.x} cy={v.y} r="15.5" fill={lit ? '#38BDF8' : '#08120F'} stroke="#38BDF8" strokeWidth="2" />
              <text x={v.x} y={v.y + 0.5} fill={lit ? '#070C17' : '#FFFFFF'} fontSize="13.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle" dominantBaseline="central">
                {v.l}
              </text>
            </g>
          );
        })}

        {/* Clean Unobstructed Right-Column Precordial Oscillogram (V1 -> V6, clear of corr-apex@636,410) */}
        <line x1="654" y1="60" x2="654" y2="572" stroke="#1E3A5F" strokeWidth="1.2" />
        <text x="720" y="76" fill="#7DD3FC" fontSize="13.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          V1 → V6
        </text>
        {miniLeads.map((v, idx) => {
          const lit = showAnim && animStepIdx % 3 === Math.floor(idx / 2);
          const tx = 684;
          const miniPts = sampleSmoothEcgTrace({
            x0: tx,
            x1: tx + 58,
            baseY: v.rowY + 12,
            pAmp: 0,
            qAmp: v.qAmp,
            rAmp: v.rAmp,
            sAmp: v.sAmp,
            tAmp: 0,
            qrsCenter: 0.48,
            qrsWidth: 1.45,
            samples: 40,
          });
          return (
            <g key={`trace-${v.l}`}>
              <line x1={tx} y1={v.rowY + 12} x2={tx + 58} y2={v.rowY + 12} stroke="#1F3D34" strokeWidth="1" />
              <path d={pointsToPath(miniPts)} fill="none" stroke={lit ? '#FDE68A' : '#38BDF8'} strokeWidth="2.4" />
              <text x={tx - 16} y={v.rowY + 14} fill="#EDF4FC" fontSize="13" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
                {v.l}
              </text>
              <text x={tx + 72} y={v.rowY + 14} fill="#FDE68A" fontSize="13" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
                {v.tag}
              </text>
            </g>
          );
        })}

        {/* Progression Summary Legend (bottom-left clear space) */}
        <g fontFamily={FONT_SANS} fontSize="14.5">
          <text x="24" y="476" fill="#7DD3FC" fontFamily={FONT_MONO} fontWeight="700">PROGRESIÓN R/S</text>
          <text x="24" y="502" fill="#EDF4FC">• R crece de V1 → V5</text>
          <text x="24" y="526" fill="#FDE68A">• Transición (R = S): V3–V4</text>
          <text x="24" y="550" fill="#7DD3FC">• Base cardíaca → aVR (−)</text>
        </g>
      </g>
    );
  }

  // 14. Atrial Depolarization (Anatomical Bilateral Atria + Bachmann Wavefront + Synchronized P Strips)
  if (kind === 'atrial_depolarization_svg') {
    const t = phaseProgress;
    const raWave = samplePolyline(
      [
        { x: 210, y: 192 },
        { x: 248, y: 248 },
        { x: 274, y: 332 },
      ],
      Math.min(1, t / 0.65)
    );
    const bachWave = samplePolyline(
      [
        { x: 210, y: 192 },
        { x: 320, y: 184 },
        { x: 392, y: 216 },
        { x: 486, y: 256 },
        { x: 532, y: 296 },
      ],
      t
    );
    const flowOffset = -phaseProgress * 40;

    const pDiiPts = sampleSmoothEcgTrace({ x0: 44, x1: 238, baseY: 530, pAmp: 46, qAmp: 0, rAmp: 0, sAmp: 0, tAmp: 0, pCenter: 0.5, samples: 80 });
    const pV1Pts = sampleSmoothEcgTrace({ x0: 300, x1: 500, baseY: 516, pAmp: 34, pBiphasicNeg: -34, qAmp: 0, rAmp: 0, sAmp: 0, tAmp: 0, pCenter: 0.48, samples: 80 });
    const pPathPts = sampleSmoothEcgTrace({
      x0: 556,
      x1: 760,
      baseY: 534,
      pAmp: 0,
      qAmp: 0,
      rAmp: 0,
      sAmp: 0,
      tAmp: 0,
      samples: 90,
      extraFn: (u) => {
        // Left sub-beat: CAD P pulmonale (peaked)
        const cad = 58 * Math.exp(-0.5 * Math.pow((u - 0.28) / 0.05, 2));
        // Right sub-beat: CAI P mitrale (bimodal)
        const cai =
          38 * Math.exp(-0.5 * Math.pow((u - 0.68) / 0.045, 2)) +
          38 * Math.exp(-0.5 * Math.pow((u - 0.80) / 0.045, 2));
        return cad + cai;
      },
    });

    const pDiiWave = samplePolyline(pDiiPts, t);
    const pV1Wave = samplePolyline(pV1Pts, t);

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="atr"
          title="DESPOLARIZACIÓN AURICULAR · GÉNESIS DE LA ONDA P"
          subtitle="Nodo SA → AD → Haz de Bachmann → AI"
        />
        <defs>
          <radialGradient id="raGrad" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#16353D" />
            <stop offset="100%" stopColor="#0C1C20" />
          </radialGradient>
          <radialGradient id="laGrad" cx="55%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#351822" />
            <stop offset="100%" stopColor="#1A0D12" />
          </radialGradient>
        </defs>

        {/* SVC & IVC Ostia on Right Atrium */}
        <path d="M 192 104 L 242 104 L 246 164 L 194 164 Z" fill="#102930" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="1.8" />
        <path d="M 244 366 L 288 366 L 288 402 L 244 402 Z" fill="#102930" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.6" />

        {/* Right Atrium Sculpted Contour */}
        <path
          d="M 192 162 C 148 212, 152 332, 224 374 C 294 398, 368 358, 368 272 C 368 192, 294 152, 246 162 Z"
          fill="url(#raGrad)"
          stroke="#38BDF8"
          strokeWidth="2.6"
        />

        {/* Pulmonary Vein Ostia on Left Atrium */}
        <path d="M 594 196 L 642 184 L 646 212 L 598 222 Z" fill="#2A1219" stroke="#E34F55" strokeOpacity="0.55" strokeWidth="1.6" />
        <path d="M 598 276 L 646 286 L 642 314 L 594 304 Z" fill="#2A1219" stroke="#E34F55" strokeOpacity="0.55" strokeWidth="1.6" />

        {/* Left Atrium Sculpted Contour */}
        <path
          d="M 382 252 C 382 178, 464 154, 548 178 C 618 202, 628 312, 574 358 C 516 392, 408 372, 382 252 Z"
          fill="url(#laGrad)"
          stroke="#E34F55"
          strokeWidth="2.6"
        />

        {/* Wavefront Arcs from SA Node */}
        {[34, 62, 90].map((rr) => (
          <circle key={rr} cx="210" cy="192" r={rr} fill="none" stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="5 4" />
        ))}

        {/* Internodal & Bachmann Conduction Pathways */}
        <path d="M 210 192 C 242 232, 260 278, 274 332" fill="none" stroke="#38BDF8" strokeWidth="4.2" strokeDasharray="8 5" strokeDashoffset={flowOffset} />
        <path d="M 210 192 C 304 176, 404 198, 532 296" fill="none" stroke="#E5B85C" strokeWidth="4.5" strokeDasharray="9 5" strokeDashoffset={flowOffset} />

        {showAnim && (
          <>
            <ElectricSpark x={raWave.x} y={raWave.y} color="#38BDF8" radius={8} />
            <ElectricSpark x={bachWave.x} y={bachWave.y} color="#E5B85C" radius={9} />
          </>
        )}

        <text x="264" y="254" fill="#7DD3FC" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          AD (1.ª mitad)
        </text>
        <text x="516" y="242" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          AI (2.ª mitad)
        </text>
        <text x="398" y="138" fill="#FDE68A" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          Haz de Bachmann
        </text>

        {/* Bottom 3 Clinical P-Wave Oscilloscope Channels */}
        <line x1="24" y1="422" x2="776" y2="422" stroke="#1E3A5F" strokeWidth="1.2" />

        <text x="141" y="450" fill="#7DD3FC" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          DII Normal (&lt; 120 ms)
        </text>
        <line x1="40" y1="530" x2="242" y2="530" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(pDiiPts)} color="#38BDF8" width={3.4} />
        {showAnim && <ElectricSpark x={pDiiWave.x} y={pDiiWave.y} color="#38BDF8" radius={6.5} />}

        <line x1="270" y1="432" x2="270" y2="578" stroke="#172E4D" strokeWidth="1" />
        <text x="400" y="450" fill="#FDE68A" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          V1 Bifásica (+AD / −AI)
        </text>
        <line x1="296" y1="516" x2="504" y2="516" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(pV1Pts)} color="#E5B85C" width={3.4} />
        {showAnim && <ElectricSpark x={pV1Wave.x} y={pV1Wave.y} color="#E5B85C" radius={6.5} />}

        <line x1="530" y1="432" x2="530" y2="578" stroke="#172E4D" strokeWidth="1" />
        <text x="658" y="450" fill="#7DD3FC" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          CAD (≥2,5 mm) vs CAI (Bimodal)
        </text>
        <line x1="552" y1="534" x2="764" y2="534" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(pPathPts)} color="#38BDF8" width={3.4} />
      </g>
    );
  }

  // 15. Ventricular Depolarization (3 Sequential QRS Vectors + Smooth V1/V6 Oscilloscopes)
  if (kind === 'ventricular_depolarization_svg') {
    const t = phaseProgress;
    const v1Pt = samplePolyline([{ x: 364, y: 280 }, { x: 438, y: 306 }], Math.min(1, t / 0.34));
    const v2Pt = samplePolyline([{ x: 420, y: 322 }, { x: 546, y: 412 }], Math.max(0, Math.min(1, (t - 0.32) / 0.38)));
    const v3Pt = samplePolyline([{ x: 392, y: 242 }, { x: 322, y: 188 }], Math.max(0, (t - 0.68) / 0.32));

    const v1Trace = sampleSmoothEcgTrace({ x0: 36, x1: 204, baseY: 482, pAmp: 0, qAmp: 0, rAmp: 34, sAmp: -86, tAmp: 0, qrsCenter: 0.44, qrsWidth: 1.25, samples: 80 });
    const v6Trace = sampleSmoothEcgTrace({ x0: 592, x1: 760, baseY: 500, pAmp: 0, qAmp: -20, rAmp: 98, sAmp: -18, tAmp: 0, qrsCenter: 0.48, qrsWidth: 1.25, samples: 80 });

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="vq"
          title="DESPOLARIZACIÓN VENTRICULAR · SECUENCIA DE 3 VECTORES"
          subtitle="Septal (1) → Pared Libre VI (2) → Basal (3)"
        />
        <defs>
          <marker id="vqArr1" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#E5B85C" />
          </marker>
          <marker id="vqArr2" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#38BDF8" />
          </marker>
          <marker id="vqArr3" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="#38BDF8" />
          </marker>
        </defs>

        {/* Biventricular Coronal Cross-Section (Thick LV wall vs thinner crescentic RV) */}
        <path
          d="M 244 166 C 218 298, 288 446, 450 486 C 552 466, 610 356, 570 172 L 496 172 C 516 298, 476 394, 430 404 C 370 388, 330 294, 330 172 Z"
          fill="#13243B"
          stroke="#4D7569"
          strokeWidth="2.8"
        />
        {/* Muscular Interventricular Septum */}
        <path d="M 382 184 Q 396 294 408 406" stroke="#2D4A42" strokeWidth="18" strokeLinecap="round" />

        {/* Subendocardial Purkinje arborization */}
        <path d="M 398 378 Q 444 434 510 398 M 368 380 Q 320 406 292 350" fill="none" stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="2" strokeDasharray="3 3" />

        {/* 3 Physiological Vectors */}
        <line x1="364" y1="280" x2="438" y2="306" stroke="#E5B85C" strokeWidth={animStepIdx === 0 ? 7 : 4.8} markerEnd="url(#vqArr1)" />
        <line x1="420" y1="322" x2="546" y2="412" stroke="#38BDF8" strokeWidth={animStepIdx === 1 ? 7.5 : 5} markerEnd="url(#vqArr2)" />
        <line x1="392" y1="242" x2="322" y2="188" stroke="#38BDF8" strokeWidth={animStepIdx === 2 ? 7 : 4.8} markerEnd="url(#vqArr3)" />

        {showAnim && (
          <>
            {t < 0.36 && <ElectricSpark x={v1Pt.x} y={v1Pt.y} color="#E5B85C" radius={8.5} />}
            {t >= 0.32 && t < 0.72 && <ElectricSpark x={v2Pt.x} y={v2Pt.y} color="#38BDF8" radius={9.5} />}
            {t >= 0.68 && <ElectricSpark x={v3Pt.x} y={v3Pt.y} color="#38BDF8" radius={8.5} />}
          </>
        )}

        {/* Top Vector Descriptions (clean telemetry blocks) */}
        <g fontFamily={FONT_SANS} fontSize="14.5">
          <text x="24" y="88" fill="#FDE68A" fontFamily={FONT_MONO} fontWeight="700">1. VECTOR SEPTAL (0–20 ms)</text>
          <text x="24" y="110" fill="#EDF4FC">Izquierda → Derecha</text>
          <text x="24" y="132" fill="#CBD9EC">Origina r inicial V1 y q septal V6</text>

          <text x="776" y="88" fill="#7DD3FC" fontFamily={FONT_MONO} fontWeight="700" textAnchor="end">2. PARED LIBRE VI + 3. BASAL</text>
          <text x="776" y="110" fill="#EDF4FC" textAnchor="end">Masa VI domina → S V1 y R alta V6</text>
          <text x="776" y="132" fill="#7DD3FC" textAnchor="end">3. Basal tardío → s final en V6</text>
        </g>

        {/* Bottom V1 & V6 Smooth Oscilloscopes */}
        <g fontFamily={FONT_MONO} fontSize="15" fontWeight="700">
          <text x="36" y="396" fill="#7DD3FC">V1 (rS)</text>
          <line x1="36" y1="482" x2="204" y2="482" stroke="#1E3A5F" strokeWidth="1" />
          <PhosphorTrace d={pointsToPath(v1Trace)} color="#38BDF8" width={3.4} />
          <text x="120" y="566" fill="#CBD9EC" textAnchor="middle">r (1) · S profunda (2)</text>

          <text x="592" y="396" fill="#7DD3FC">V6 (qRs)</text>
          <line x1="592" y1="500" x2="760" y2="500" stroke="#1E3A5F" strokeWidth="1" />
          <PhosphorTrace d={pointsToPath(v6Trace)} color="#38BDF8" width={3.4} />
          <text x="676" y="566" fill="#CBD9EC" textAnchor="middle">q (1) · R (2) · s (3)</text>
        </g>
      </g>
    );
  }

  // 16. Ventricular Repolarization (Curved Anatomical Myocardial Wall Transmural Gradient + Smooth T Waves)
  if (kind === 'ventricular_repolarization_svg') {
    const waveX = 610 - phaseProgress * 390;

    const tNorm = sampleSmoothEcgTrace({ x0: 40, x1: 244, baseY: 534, pAmp: 0, qAmp: 0, rAmp: 0, sAmp: 0, tAmp: 74, pCenter: 0.2, qrsCenter: 0.3, tCenter: 0.56, samples: 80 });
    const tHyperK = sampleSmoothEcgTrace({
      x0: 298,
      x1: 502,
      baseY: 538,
      pAmp: 0,
      qAmp: 0,
      rAmp: 0,
      sAmp: 0,
      tAmp: 0,
      samples: 80,
      extraFn: (u) => 84 * Math.exp(-0.5 * Math.pow((u - 0.5) / 0.085, 2)),
    });
    const tIsch = sampleSmoothEcgTrace({ x0: 556, x1: 760, baseY: 472, pAmp: 0, qAmp: 0, rAmp: 0, sAmp: 0, tAmp: -72, tSymmetric: true, samples: 80, tCenter: 0.5 });

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="rep"
          title="REPOLARIZACIÓN VENTRICULAR TRANSMURAL · ONDA T"
          subtitle="Gradiente Epicardio → Endocardio"
        />
        <defs>
          <linearGradient id="wallTransmural" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#E5B85C" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#162B25" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.24" />
          </linearGradient>
          <marker id="repVec" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M 0 0 L 8 4 L 0 8 Z" fill="#38BDF8" />
          </marker>
        </defs>

        {/* Curved Anatomical Myocardial Wall Slice (Endocardium Left -> M-Cells -> Epicardium Right) */}
        <path
          d="M 88 92 C 118 184, 118 272, 88 346 L 692 346 C 722 272, 722 184, 692 92 Z"
          fill="url(#wallTransmural)"
          stroke="#4D7569"
          strokeWidth="2.4"
        />
        {/* Subendocardial Purkinje trabeculae texture */}
        <path d="M 102 120 Q 124 148 106 184 Q 128 228 108 272 Q 122 308 98 336" fill="none" stroke="#E5B85C" strokeOpacity="0.55" strokeWidth="3" />
        {/* Zone dividers */}
        <line x1="290" y1="92" x2="290" y2="346" stroke="#334A6D" strokeDasharray="5 5" strokeWidth="1.2" />
        <line x1="504" y1="92" x2="504" y2="346" stroke="#334A6D" strokeDasharray="5 5" strokeWidth="1.2" />

        <g fontFamily={FONT_MONO} fontSize="15" fontWeight="700" textAnchor="middle">
          <text x="196" y="122" fill="#FDE68A">ENDOCARDIO</text>
          <text x="196" y="144" fill="#EDF4FC" fontSize="13.5" fontFamily={FONT_SANS}>APD largo (último)</text>

          <text x="398" y="122" fill="#CBD9EC">CÉLULAS M</text>
          <text x="398" y="144" fill="#889DBB" fontSize="13.5" fontFamily={FONT_SANS}>APD máximo (QT)</text>

          <text x="600" y="122" fill="#7DD3FC">EPICARDIO</text>
          <text x="600" y="144" fill="#BAE6FD" fontSize="13.5" fontFamily={FONT_SANS}>1.° en repolarizar</text>
        </g>

        {/* Mini APD overlay waveforms comparing Endo vs Epi duration */}
        <path d="M 134 218 L 140 164 L 222 168 C 240 176, 250 206, 258 218" fill="none" stroke="#FDE68A" strokeWidth="2.2" />
        <path d="M 556 218 L 562 164 L 610 168 C 624 176, 632 206, 638 218" fill="none" stroke="#7DD3FC" strokeWidth="2.2" />

        {/* Repolarization Wavefront Arrow (placed cleanly clear of rep-epi@560,184 and rep-endo@260,324) */}
        <line x1="600" y1="242" x2="210" y2="242" stroke="#38BDF8" strokeWidth="4.5" markerEnd="url(#repVec)" />
        {showAnim && <ElectricSpark x={waveX} y={242} color="#38BDF8" radius={8.5} />}

        <text x="410" y="284" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          Frente repolarizante (−): Epicardio → Endocardio
        </text>
        <text x="410" y="308" fill="#7DD3FC" fontSize="14.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          Vector neto (+) apunta a V5 / DII → Onda T concordante (+)
        </text>

        {/* Bottom 3 T-Wave Morphologies on Clean Oscilloscope Baselines */}
        <line x1="24" y1="392" x2="776" y2="392" stroke="#1E3A5F" strokeWidth="1.2" />

        <text x="142" y="420" fill="#7DD3FC" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">T Normal (Asimétrica)</text>
        <line x1="36" y1="534" x2="248" y2="534" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(tNorm)} color="#38BDF8" width={3.6} />

        <line x1="270" y1="402" x2="270" y2="574" stroke="#172E4D" strokeWidth="1" />
        <text x="400" y="420" fill="#FDE68A" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">Hiperkalemia (Picuda)</text>
        <line x1="294" y1="538" x2="506" y2="538" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(tHyperK)} color="#E5B85C" width={3.6} />

        <line x1="530" y1="402" x2="530" y2="574" stroke="#172E4D" strokeWidth="1" />
        <text x="658" y="420" fill="#FCA5A5" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">Isquemia (T− Simétrica)</text>
        <line x1="552" y1="472" x2="764" y2="472" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(tIsch)} color="#E34F55" width={3.6} />
      </g>
    );
  }

  // 17. Normal vs Abnormal Conduction (Anatomical Heart Silhouette + Mini Wenckebach/Mobitz/BBB Traces)
  if (kind === 'normal_abnormal_conduction_svg') {
    const t = phaseProgress;
    const trunkSpark = samplePolyline(
      [
        { x: 316, y: 128 },
        { x: 316, y: 224 },
        { x: 392, y: 296 },
      ],
      Math.min(1, t / 0.5)
    );
    const rbbSpark = samplePolyline([{ x: 392, y: 296 }, { x: 304, y: 430 }], Math.max(0, (t - 0.45) / 0.55));
    const lbbSpark = samplePolyline([{ x: 392, y: 296 }, { x: 530, y: 410 }], Math.max(0, (t - 0.45) / 0.55));
    const flowOffset = -phaseProgress * 40;

    // Mini RBBB & LBBB traces at bottom
    const rbbbTrace = sampleSmoothEcgTrace({ x0: 210, x1: 356, baseY: 558, pAmp: 12, qAmp: 0, rAmp: 30, sAmp: -18, rPrimeAmp: 44, tAmp: -16, qrsWidth: 1.5, samples: 65 });
    const lbbbTrace = sampleSmoothEcgTrace({ x0: 590, x1: 736, baseY: 558, pAmp: 12, qAmp: 0, rAmp: 44, rPrimeAmp: 40, sAmp: 0, tAmp: -16, qrsWidth: 1.5, samples: 65 });

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="cond"
          title="NIVELES DE BLOQUEO · SUPRAHISIANO VS INFRAHISIANO"
          subtitle="Nodal AV · Haz de His · Ramas"
        />

        {/* Subtle Anatomical Heart Ghost Framing the Conduction Tree */}
        <path
          d="M 356 88 C 254 96, 198 182, 224 316 C 244 416, 332 496, 456 502 C 542 496, 588 396, 566 260 C 552 164, 464 88, 356 88 Z"
          fill="#0D1C30"
          fillOpacity="0.65"
          stroke="#2A4C42"
          strokeWidth="2.2"
        />

        {/* Anatomical Conduction Curves */}
        <path d="M 316 128 Q 302 176 316 224" fill="none" stroke="#38BDF8" strokeWidth="4.4" strokeDasharray="8 5" strokeDashoffset={flowOffset} />
        <path d="M 316 224 Q 354 256 392 296" fill="none" stroke="#E5B85C" strokeWidth="4.4" strokeDasharray="8 5" strokeDashoffset={flowOffset} />
        <path d="M 392 296 Q 348 368 304 430" fill="none" stroke="#38BDF8" strokeWidth="4.8" strokeDasharray="8 5" strokeDashoffset={flowOffset} />
        <path d="M 392 296 Q 468 350 530 410" fill="none" stroke="#38BDF8" strokeWidth="4.8" strokeDasharray="8 5" strokeDashoffset={flowOffset} />

        {/* Conduction Nodes */}
        <circle cx="316" cy="128" r="24" fill="#091426" stroke="#38BDF8" strokeWidth="2.6" />
        <text x="316" y="134" fill="#7DD3FC" fontSize="16.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">SA</text>

        <circle cx="316" cy="224" r="24" fill="#091426" stroke="#E5B85C" strokeWidth="2.6" />
        <text x="316" y="230" fill="#FDE68A" fontSize="16.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">AV</text>

        <circle cx="392" cy="296" r="22" fill="#091426" stroke="#E34F55" strokeWidth="2.6" />
        <text x="392" y="302" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">HIS</text>

        {showAnim && (
          <>
            {t < 0.52 && <ElectricSpark x={trunkSpark.x} y={trunkSpark.y} color="#38BDF8" radius={8.5} />}
            {t >= 0.45 && (
              <>
                <ElectricSpark x={rbbSpark.x} y={rbbSpark.y} color="#38BDF8" radius={8.5} />
                <ElectricSpark x={lbbSpark.x} y={lbbSpark.y} color="#38BDF8" radius={8.5} />
              </>
            )}
          </>
        )}

        {/* Left Prognostic Annotations */}
        <g fontFamily={FONT_SANS} fontSize="14.5">
          <line x1="252" y1="224" x2="290" y2="224" stroke="#E5B85C" strokeWidth="1.4" />
          <text x="242" y="218" fill="#FDE68A" fontFamily={FONT_MONO} fontWeight="700" textAnchor="end">SUPRAHISIANO</text>
          <text x="242" y="238" fill="#EDF4FC" textAnchor="end">QRS estrecho · Respuesta a atropina</text>

          <line x1="252" y1="296" x2="368" y2="296" stroke="#E34F55" strokeWidth="1.4" />
          <text x="242" y="290" fill="#FCA5A5" fontFamily={FONT_MONO} fontWeight="700" textAnchor="end">INFRAHISIANO</text>
          <text x="242" y="310" fill="#EDF4FC" textAnchor="end">QRS ancho · Riesgo de asistolia</text>
        </g>

        <text x="276" y="470" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">Rama Der.</text>
        <text x="536" y="446" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">Rama Izq.</text>

        {/* Right Telemetry Cards */}
        <g fontFamily={FONT_SANS} fontSize="14.5">
          <text x="582" y="88" fill="#FDE68A" fontFamily={FONT_MONO} fontWeight="700">MOBITZ I (WENCKEBACH)</text>
          <text x="582" y="112" fill="#EDF4FC">• PR creciente hasta P bloqueada</text>
          <text x="582" y="134" fill="#CBD9EC">• Asiento nodal AV (benigno)</text>

          <line x1="582" y1="164" x2="776" y2="164" stroke="#1E3A5F" strokeWidth="1.2" />
          <text x="582" y="192" fill="#FCA5A5" fontFamily={FONT_MONO} fontWeight="700">MOBITZ II / BAV 3.°</text>
          <text x="582" y="216" fill="#EDF4FC">• PR constante o disociación AV</text>
          <text x="582" y="238" fill="#FCA5A5" fontWeight="700">• Indicación de marcapasos</text>
        </g>

        {/* Bottom BBB Mini-Traces */}
        <line x1="24" y1="504" x2="776" y2="504" stroke="#1E3A5F" strokeWidth="1.2" />
        <text x="28" y="544" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO}>BRDHH V1 (rSR&apos;):</text>
        <line x1="206" y1="558" x2="360" y2="558" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(rbbbTrace)} color="#38BDF8" width={2.8} />

        <text x="412" y="544" fill="#7DD3FC" fontSize="15" fontWeight="700" fontFamily={FONT_MONO}>BRIHH V6 (R mellada):</text>
        <line x1="586" y1="558" x2="740" y2="558" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(lbbbTrace)} color="#38BDF8" width={2.8} />
      </g>
    );
  }

  // 18. Hypertrophy Hybrid (Anatomical Cross-Section Wall Comparison + Real Sokolow/Atrial Waveforms)
  if (kind === 'hypertrophy_hybrid' && hybridView === 'diagram') {
    const lvhV5 = sampleSmoothEcgTrace({ x0: 44, x1: 316, baseY: 224, pAmp: 16, qAmp: -8, rAmp: 106, sAmp: -12, stMv: -22, tAmp: -34, tSymmetric: true, qrsWidth: 1.05, samples: 100 });
    const pCompare = sampleSmoothEcgTrace({
      x0: 406,
      x1: 604,
      baseY: 212,
      pAmp: 0,
      qAmp: 0,
      rAmp: 0,
      sAmp: 0,
      tAmp: 0,
      samples: 85,
      extraFn: (u) =>
        36 * Math.exp(-0.5 * Math.pow((u - 0.25) / 0.045, 2)) +
        36 * Math.exp(-0.5 * Math.pow((u - 0.40) / 0.045, 2)) +
        58 * Math.exp(-0.5 * Math.pow((u - 0.78) / 0.055, 2)),
    });

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="hyp"
          title="REMODELADO MIOCÁRDICO · HIPERTROFIA Y CRECIMIENTO"
          subtitle="Sokolow ≥ 35 mm · P Mitrale / Pulmonale"
        />

        {/* Top-Left: LVH Strain Pattern Oscilloscope */}
        <text x="28" y="84" fill="#FCA5A5" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO}>
          HVI CON SOBRECARGA SISTÓLICA (V5–V6)
        </text>
        <line x1="36" y1="224" x2="324" y2="224" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(lvhV5)} color="#E34F55" width={3.4} />
        <text x="180" y="274" fill="#EDF4FC" fontSize="14.5" fontFamily={FONT_MONO} textAnchor="middle">
          S V1 + R V5/V6 ≥ 35 mm · ST↓ / T− asim.
        </text>

        {/* Bottom-Left: Normal Anatomical Reference Heart (aligned to hyp-norm@272,360) */}
        <line x1="24" y1="296" x2="356" y2="296" stroke="#1E3A5F" strokeWidth="1.2" />
        <text x="28" y="324" fill="#7DD3FC" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO}>
          CORAZÓN NORMAL (PARED VI ≤ 10 mm)
        </text>
        {/* Cross-section rings: Normal LV & RV */}
        <circle cx="272" cy="360" r="36" fill="#091426" stroke="#38BDF8" strokeWidth="8" />
        <path d="M 222 332 C 198 346, 198 378, 222 392" fill="none" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
        <text x="28" y="440" fill="#CBD9EC" fontSize="14.5" fontFamily={FONT_SANS}>• Vector VI equilibrado (eje normal)</text>
        <text x="28" y="468" fill="#CBD9EC" fontSize="14.5" fontFamily={FONT_SANS}>• Aurículas sin sobrecarga en P</text>
        <text x="28" y="496" fill="#7DD3FC" fontSize="14.5" fontFamily={FONT_SANS}>• R crece progresivamente V1 → V5</text>

        {/* Vertical Divider */}
        <line x1="376" y1="64" x2="376" y2="574" stroke="#1E3A5F" strokeWidth="1.2" />

        {/* Top-Right: Atrial Enlargement (frames hyp-la@660,184) */}
        <text x="398" y="84" fill="#FDE68A" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO}>
          CRECIMIENTO AURICULAR (CAI / CAD)
        </text>
        <line x1="402" y1="212" x2="608" y2="212" stroke="#1E3A5F" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(pCompare)} color="#E5B85C" width={3.2} />
        <text x="466" y="250" fill="#FDE68A" fontSize="14" fontFamily={FONT_MONO} textAnchor="middle">CAI ≥ 120 ms</text>
        <text x="564" y="250" fill="#7DD3FC" fontSize="14" fontFamily={FONT_MONO} textAnchor="middle">CAD ≥ 2,5 mm</text>
        {/* Enlarged LA Chamber Icon on far right around 660,184 */}
        <circle cx="660" cy="184" r="44" fill="#E5B85C" fillOpacity="0.14" stroke="#E5B85C" strokeWidth="2.4" strokeDasharray="5 3" />

        {/* Bottom-Right: RVH (hyp-rvh@480,336) & Concentric LVH (hyp-lvh@664,390) Cross-Sections */}
        <line x1="398" y1="274" x2="776" y2="274" stroke="#1E3A5F" strokeWidth="1.2" />
        <text x="398" y="302" fill="#7DD3FC" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO}>
          HVD (R/S &gt; 1 V1) &amp; HVI CONCÉNTRICA
        </text>

        {/* Thickened RV crescent around hyp-rvh@480,336 */}
        <path d="M 448 312 C 420 336, 420 384, 448 408" fill="none" stroke="#38BDF8" strokeWidth="14" strokeLinecap="round" />
        <text x="456" y="454" fill="#7DD3FC" fontSize="14.5" fontFamily={FONT_MONO} textAnchor="middle">HVD · Eje &gt; +100°</text>

        {/* Concentric thick-walled LV ring around hyp-lvh@664,390 */}
        <circle cx="664" cy="390" r="44" fill="#091426" stroke="#E34F55" strokeWidth="20" />
        <text x="664" y="472" fill="#FCA5A5" fontSize="14.5" fontFamily={FONT_MONO} textAnchor="middle">HVI Concéntrica (Cornell)</text>

        <text x="586" y="544" fill="#EDF4FC" fontSize="14.5" fontFamily={FONT_SANS} textAnchor="middle">
          A mayor masa parietal, mayor amplitud del dipolo registrado en derivaciones contiguas
        </text>
      </g>
    );
  }

  // 19. Artifacts & Filter Bandwidth (4-Channel Synthesized Clinical Monitor)
  if (kind === 'artifacts_svg') {
    // 1. EMG tremor (high-frequency irregular muscle interference + regular R spikes)
    const emgPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 140; i++) {
      const u = i / 140;
      const x = 36 + u * 336;
      const hf = 9 * Math.sin(u * 130) + 6 * Math.cos(u * 215);
      const r1 = 68 * Math.exp(-0.5 * Math.pow((u - 0.28) / 0.014, 2));
      const r2 = 68 * Math.exp(-0.5 * Math.pow((u - 0.72) / 0.014, 2));
      emgPts.push({ x, y: 222 - hf - r1 - r2 });
    }

    // 2. 50/60 Hz AC mains interference (dense pure sinusoidal ripple envelope)
    const acPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      const x = 426 + u * 336;
      const mains = 11 * Math.sin(u * Math.PI * 64);
      const r1 = 64 * Math.exp(-0.5 * Math.pow((u - 0.28) / 0.014, 2));
      const r2 = 64 * Math.exp(-0.5 * Math.pow((u - 0.72) / 0.014, 2));
      acPts.push({ x, y: 222 - mains - r1 - r2 });
    }

    // 3. Baseline wander (< 0.5 Hz respiratory drift carrying clean QRS)
    const wanderPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 140; i++) {
      const u = i / 140;
      const x = 36 + u * 336;
      const drift = 42 * Math.sin(u * Math.PI * 2.1);
      const r1 = 64 * Math.exp(-0.5 * Math.pow((u - 0.30) / 0.016, 2));
      const r2 = 64 * Math.exp(-0.5 * Math.pow((u - 0.74) / 0.016, 2));
      wanderPts.push({ x, y: 478 - drift - r1 - r2 });
    }

    // 4. Loose electrode (abrupt flatline dropout + erratic high-voltage spike)
    const loosePts = sampleSmoothEcgTrace({ x0: 426, x1: 546, baseY: 478, pAmp: 12, qAmp: -8, rAmp: 62, sAmp: -14, tAmp: 20, qrsWidth: 1.4, samples: 40 });
    const looseTail = ' L 548 394 L 556 534 L 564 478 L 762 478';

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="art"
          title="ARTEFACTOS TÉCNICOS Y ANCHO DE BANDA"
          subtitle="Diagnóstico: 0,05–150 Hz · Monitor: 0,5–40 Hz"
        />

        {/* Subtle 2x2 Quadrant Dividers */}
        <line x1="400" y1="60" x2="400" y2="578" stroke="#1E3A5F" strokeWidth="1.2" />
        <line x1="20" y1="322" x2="780" y2="322" stroke="#1E3A5F" strokeWidth="1.2" />

        {/* Quadrant 1: EMG (art-emg@220,172) */}
        <text x="28" y="88" fill="#FDE68A" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>1. TEMBLOR MUSCULAR (EMG)</text>
        <line x1="36" y1="222" x2="372" y2="222" stroke="#1A3152" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(emgPts)} color="#E5B85C" width={2.2} />
        <text x="28" y="298" fill="#EDF4FC" fontSize="14.5" fontFamily={FONT_SANS}>Alta frecuencia (20–200 Hz) · Simula FA; verificar R–R regular</text>

        {/* Quadrant 2: 50/60 Hz Mains (art-ac@590,172) */}
        <text x="418" y="88" fill="#7DD3FC" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>2. INTERFERENCIA DE RED (50/60 Hz)</text>
        <line x1="426" y1="222" x2="762" y2="222" stroke="#1A3152" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(acPts)} color="#38BDF8" width={2} />
        <text x="418" y="298" fill="#EDF4FC" fontSize="14.5" fontFamily={FONT_SANS}>Banda gruesa sinusoidal · Corregir tierra y filtro Notch</text>

        {/* Quadrant 3: Baseline Wander (art-wander@220,410) */}
        <text x="28" y="352" fill="#7DD3FC" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>3. DERIVA DE LÍNEA BASAL (&lt; 0,5 Hz)</text>
        <line x1="36" y1="478" x2="372" y2="478" stroke="#1A3152" strokeWidth="1" strokeDasharray="4 4" />
        <PhosphorTrace d={pointsToPath(wanderPts)} color="#38BDF8" width={3.2} />
        <text x="28" y="562" fill="#EDF4FC" fontSize="14.5" fontFamily={FONT_SANS}>Respiración o sudor · Simula falso desnivel del ST</text>

        {/* Quadrant 4: Loose Electrode (art-loose@590,410) */}
        <text x="418" y="352" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_MONO}>4. ELECTRODO DESCONECTADO</text>
        <line x1="426" y1="478" x2="762" y2="478" stroke="#1A3152" strokeWidth="1" />
        <PhosphorTrace d={`${pointsToPath(loosePts)}${looseTail}`} color="#E34F55" width={3.2} />
        <text x="418" y="562" fill="#EDF4FC" fontSize="14.5" fontFamily={FONT_SANS}>Pérdida súbita de señal → Falsa asistolia (revisar paciente)</text>
      </g>
    );
  }

  // 20. Electrode Placement Errors (Synchronized Normal vs Swapped Waveforms + Mini Diagnostic Traces)
  if (kind === 'electrode_errors_svg') {
    const diNorm = sampleSmoothEcgTrace({ x0: 48, x1: 312, baseY: 168, pAmp: 22, qAmp: -10, rAmp: 62, sAmp: -16, tAmp: 28, qrsWidth: 1.0, samples: 90 });
    const diSwap = sampleSmoothEcgTrace({ x0: 474, x1: 738, baseY: 146, pAmp: -22, qAmp: 10, rAmp: -62, sAmp: 16, tAmp: -28, qrsWidth: 1.0, samples: 90 });

    const raLlTrace = sampleSmoothEcgTrace({ x0: 44, x1: 238, baseY: 368, pAmp: -18, qAmp: -48, rAmp: 28, sAmp: 0, tAmp: -20, qrsWidth: 1.1, samples: 70 });
    const v1HighTrace = sampleSmoothEcgTrace({ x0: 300, x1: 494, baseY: 374, pAmp: -18, qAmp: 0, rAmp: 24, sAmp: -34, rPrimeAmp: 30, tAmp: -18, qrsWidth: 1.25, samples: 70 });
    const vSwapTrace = sampleSmoothEcgTrace({
      x0: 556,
      x1: 750,
      baseY: 382,
      pAmp: 0,
      qAmp: 0,
      rAmp: 0,
      sAmp: 0,
      tAmp: 0,
      samples: 90,
      extraFn: (u) => {
        // Simulates V1 (low R) -> V2 (tall R) -> V3 (drops back!) -> V4 (tall)
        const b1 = 22 * Math.exp(-0.5 * Math.pow((u - 0.16) / 0.025, 2));
        const b2 = 66 * Math.exp(-0.5 * Math.pow((u - 0.42) / 0.025, 2));
        const b3 = 20 * Math.exp(-0.5 * Math.pow((u - 0.68) / 0.025, 2));
        const b4 = 72 * Math.exp(-0.5 * Math.pow((u - 0.90) / 0.025, 2));
        return b1 + b2 + b3 + b4;
      },
    });

    return (
      <g transform="scale(0.5)">
        <ClinicalMonitorBackdrop
          idPrefix="err"
          title="ERRORES DE CONEXIÓN Y POSICIÓN DE ELECTRODOS"
          subtitle="Inversión de cables · Precordiales altas"
        />

        {/* Top Comparison: Normal DI vs Swapped RA <-> LA (ends cleanly at y=224 above err-v12high@430,264) */}
        <text x="28" y="80" fill="#7DD3FC" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO}>DI NORMAL (RA → LA)</text>
        <line x1="48" y1="168" x2="312" y2="168" stroke="#1A3152" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(diNorm)} color="#38BDF8" width={3.4} />

        {/* Center Exchange Indicator (cleanly around err-rala@400,184) */}
        <text x="400" y="136" fill="#FCA5A5" fontSize="16" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          RA ⇄ LA
        </text>
        <text x="400" y="156" fill="#FDE68A" fontSize="13.5" fontFamily={FONT_MONO} textAnchor="middle">
          aVR (+) · V1–V6 normales
        </text>

        <text x="772" y="80" fill="#FCA5A5" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="end">
          DI INVERTIDA (P− QRS− T−)
        </text>
        <line x1="474" y1="146" x2="738" y2="146" stroke="#1A3152" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(diSwap)} color="#E34F55" width={3.4} />

        {/* Divider leaving err-v12high@430,264 completely unobstructed */}
        <line x1="20" y1="232" x2="780" y2="232" stroke="#1E3A5F" strokeWidth="1.2" />

        {/* Bottom 3 Columns with Real Mini Traces (keeping hotspots 240,380 and 556,430 clear) */}
        <line x1="268" y1="232" x2="268" y2="532" stroke="#172E4D" strokeWidth="1.2" />
        <line x1="528" y1="232" x2="528" y2="532" stroke="#172E4D" strokeWidth="1.2" />

        {/* Col 1: RA <-> LL */}
        <text x="142" y="314" fill="#FDE68A" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          1. CRUCE RA ↔ LL
        </text>
        <line x1="44" y1="368" x2="238" y2="368" stroke="#1A3152" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(raLlTrace)} color="#E5B85C" width={2.8} />
        <g fontFamily={FONT_SANS} fontSize="14.5" fill="#EDF4FC">
          <text x="36" y="454">• Invierte I, II, III y aVF</text>
          <text x="36" y="482">• Falsa Q profunda inferior</text>
          <text x="36" y="510" fill="#FDE68A">• aVR se torna positiva</text>
        </g>

        {/* Col 2: V1-V2 High */}
        <text x="398" y="314" fill="#7DD3FC" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          2. V1–V2 ALTAS (2.° EIC)
        </text>
        <line x1="300" y1="374" x2="494" y2="374" stroke="#1A3152" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(v1HighTrace)} color="#38BDF8" width={2.8} />
        <g fontFamily={FONT_SANS} fontSize="14.5" fill="#EDF4FC">
          <text x="292" y="454">• Onda P negativa en V1–V2</text>
          <text x="292" y="482">• Patrón rSr&apos; / Pseudo-Brugada</text>
          <text x="292" y="510" fill="#FCA5A5">• Bajar al 4.° espacio IC</text>
        </g>

        {/* Col 3: Precordial Swap */}
        <text x="654" y="314" fill="#7DD3FC" fontSize="15.5" fontWeight="700" fontFamily={FONT_MONO} textAnchor="middle">
          3. CRUCE V1–V6
        </text>
        <line x1="556" y1="382" x2="750" y2="382" stroke="#1A3152" strokeWidth="1" />
        <PhosphorTrace d={pointsToPath(vSwapTrace)} color="#38BDF8" width={2.8} />
        <g fontFamily={FONT_SANS} fontSize="14.5" fill="#EDF4FC">
          <text x="548" y="454">• Salto paradójico de R</text>
          <text x="548" y="482">• R cae entre derivaciones</text>
          <text x="548" y="510" fill="#7DD3FC">• Verificar orden V1 → V6</text>
        </g>

        {/* Clean Bottom Rule Strip */}
        <line x1="20" y1="534" x2="780" y2="534" stroke="#1E3A5F" strokeWidth="1.2" />
        <text x="400" y="566" fill="#7DD3FC" fontSize="14.5" fontWeight="600" fontFamily={FONT_MONO} textAnchor="middle">
          Regla clave: si DI es toda negativa pero V1–V6 son normales → Cables RA/LA cruzados
        </text>
      </g>
    );
  }

  return null;
};
