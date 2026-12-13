import React, { useMemo, useState } from 'react';
import {
  crispQrsDeflection,
  gaussian,
  peakedTWave,
  skewWave,
  smoothstep,
} from '../../engine/waveKernels';

export type CriteriaDiagramId =
  | 'bav1'
  | 'bav2_m1'
  | 'bav2_m2'
  | 'bav2_21'
  | 'bav3'
  | 'brdhh'
  | 'brihh'
  | 'sgarbossa'
  | 'hbai'
  | 'hbpi'
  | 'bifascicular'
  | 'hvi'
  | 'hvd'
  | 'auriculas'
  | 'st_territories'
  | 'rv_infarction'
  | 'posterior_stemi'
  | 'omi_equiv'
  | 'aslanger'
  | 'pericarditis'
  | 'wpw'
  | 'lgl_syndrome'
  | 'tsv_algoritmo'
  | 'ashman'
  | 'brugada_pat'
  | 'davd'
  | 'otros_sindromes'
  | 'tv_brugada'
  | 'tv_vereckei'
  | 'tv_pava'
  | 'potasio'
  | 'calcio_hipotermia'
  | 'intoxicaciones'
  | 'tep'
  | 'bajo_voltaje_taponamiento'
  | 'marcapasos_fallos';

type CalloutColor = 'sky' | 'amber' | 'coral' | 'emerald';

interface EcgZoneCallout {
  id: string;
  kind: 'zone';
  x1: number;
  x2: number;
  yTop?: number;
  yBottom?: number;
  label: string;
  detail: string;
  color: CalloutColor;
  labelPlacement?: 'top' | 'bottom';
}

interface EcgPointCallout {
  id: string;
  kind: 'point';
  x: number;
  y: number;
  label: string;
  detail: string;
  color: CalloutColor;
  lx?: number;
  ly?: number;
}

interface EcgXCallout {
  id: string;
  kind: 'x';
  x: number;
  y: number;
  label: string;
  detail: string;
  color?: CalloutColor;
  ly?: number;
}

type EcgCallout = EcgZoneCallout | EcgPointCallout | EcgXCallout;

interface BeatSpec {
  xCenter: number; // R/QRS center in SVG x (0..360)
  baseline?: number; // default 64
  pOffset?: number | null; // px before xCenter (default -24); null = no P
  pAmp?: number; // + upwards (mV-ish px, default 5.5)
  pWidth?: number; // default 4.2
  pBiphasic?: boolean;
  pNotched?: boolean;
  prDepress?: number; // downward PR segment shift in px
  qAmp?: number; // negative px (down)
  qWidth?: number;
  rAmp?: number; // positive px (up)
  rWidth?: number;
  rNotched?: boolean; // M-shape / notched R (LBBB)
  deltaAmp?: number; // slurred upstroke before R
  sAmp?: number; // negative px (down)
  sWidth?: number;
  sSlurred?: boolean; // broad S (RBBB V6)
  sNotchDesc?: boolean; // Vereckei notch on downstroke
  rPrimeAmp?: number; // second R' (RBBB V1)
  rPrimeOffset?: number;
  osbornAmp?: number; // J-wave (hypothermia)
  epsilonAmp?: number; // Epsilon wave after QRS (ARVD)
  stMv?: number; // + up, - down at J point (px)
  stShape?: 'flat' | 'concave' | 'convex' | 'upslope' | 'downslope' | 'digitalis' | 'coved';
  stLen?: number; // px length of ST segment
  tAmp?: number; // + up, - down
  tSymmetric?: boolean;
  tBiphasic?: boolean; // Wellens A (+/-)
  tWidth?: number;
  uAmp?: number; // + up after T
  spikeAt?: number; // absolute x offset relative to xCenter for pacemaker spike
  spikeHeight?: number;
}

interface IsolatedWaveSpec {
  x: number;
  baseline?: number;
  amp: number;
  width: number;
  biphasic?: boolean;
  spikeOnly?: boolean;
}

interface DiagramSpec {
  leadHeader: string;
  subHeader?: string;
  splitDividerX?: number;
  splitRightLabel?: string;
  baselineY?: number;
  showCalPulse?: boolean;
  beats: BeatSpec[];
  isolatedWaves?: IsolatedWaveSpec[];
  baselineRipple?: 'afib' | 'flutter' | 'sine' | 'none';
  rippleRange?: [number, number];
  callouts: EcgCallout[];
}

function evalBeatContribution(x: number, b: BeatSpec, ampScale = 1): number {
  let dy = 0; // positive = UP on screen (we subtract dy from baseline)

  // P wave (physiological asymmetric atrial depolarization + subtle Ta repolarization saucer)
  if (b.pOffset !== null) {
    const pOff = b.pOffset ?? -24;
    const px = x - (b.xCenter + pOff);
    const pAmp = (b.pAmp ?? 5.5) * ampScale;
    const pw = b.pWidth ?? 3.8;
    if (b.pBiphasic) {
      dy +=
        pAmp * skewWave(px, -2.1, pw * 0.72, pw * 0.65) -
        pAmp * 0.88 * skewWave(px, 2.5, pw * 0.68, pw * 0.92);
    } else if (b.pNotched) {
      dy +=
        pAmp *
        (0.92 * skewWave(px, -2.5, pw * 0.75, pw * 0.62) +
          0.96 * skewWave(px, 2.5, pw * 0.62, pw * 0.78));
    } else {
      dy += pAmp * skewWave(px, 0, pw * 1.08, pw * 0.82);
    }
    if (!b.prDepress && pAmp > 1.5) {
      dy -= 0.065 * pAmp * gaussian(x, b.xCenter + pOff + 8.5, 4.2);
    }
  }

  // PR depression (e.g. pericarditis Spodick sign)
  if (b.prDepress && b.pOffset !== null) {
    const pEnd = b.xCenter + (b.pOffset ?? -24) + 3;
    const qStart = b.xCenter - 7;
    if (x >= pEnd && x <= qStart) {
      const env = Math.sin(Math.PI * ((x - pEnd) / Math.max(1, qStart - pEnd)));
      dy -= b.prDepress * env;
    }
  }

  // Delta wave (WPW slurred initial pre-excitation upstroke)
  if (b.deltaAmp) {
    const dxD = x - (b.xCenter - 7);
    if (dxD >= -7.5 && dxD <= 3.5) {
      const ramp = smoothstep(-7.5, 0.8, dxD) * (1 - smoothstep(0.8, 3.5, dxD));
      dy += b.deltaAmp * ampScale * ramp;
    }
  }

  // Q wave (sharp physiological negative onset)
  const dx = x - b.xCenter;
  if (b.qAmp) {
    const qw = b.qWidth ?? 2.0;
    dy += b.qAmp * ampScale * crispQrsDeflection(dx, -4.2, qw * 0.68, qw * 0.82);
  }

  // R wave (sharp clinical recorder-bandwidth QRS deflection)
  const rAmp = (b.rAmp ?? 24) * ampScale;
  const rw = b.rWidth ?? 2.4;
  if (b.rNotched) {
    dy +=
      rAmp *
      (0.92 * crispQrsDeflection(dx, -3.2, rw * 0.92, rw * 1.05) +
        0.96 * crispQrsDeflection(dx, 3.5, rw * 0.95, rw * 1.1) +
        0.34 * gaussian(dx, 0.1, rw * 1.0));
  } else {
    dy += rAmp * crispQrsDeflection(dx, 0, rw * 0.68, rw * 0.88);
  }

  // S wave (crisp negative deflection, or slurred/notched in RBBB/Vereckei)
  if (b.sAmp) {
    const sAmp = b.sAmp * ampScale;
    const sw = b.sWidth ?? 2.6;
    const sCenter = b.sSlurred ? 6.8 : 4.6;
    if (b.sSlurred) {
      dy +=
        sAmp *
        (0.92 * crispQrsDeflection(dx, sCenter, sw * 0.85, sw * 1.45) +
          0.52 * skewWave(dx, sCenter + 5.2, sw * 0.95, sw * 1.85));
    } else if (b.sNotchDesc) {
      // Vereckei downstroke notch on predominantly negative aVR QRS
      dy +=
        sAmp *
        (0.38 * crispQrsDeflection(dx, 2.2, 1.4, 1.8) +
          crispQrsDeflection(dx, 7.8, sw * 0.95, sw * 1.2));
    } else {
      dy += sAmp * crispQrsDeflection(dx, sCenter, sw * 0.72, sw * 0.92);
    }
  }

  // R' wave (RBBB in V1 or TCA in aVR)
  if (b.rPrimeAmp) {
    const rpo = b.rPrimeOffset ?? 8.5;
    dy += b.rPrimeAmp * ampScale * crispQrsDeflection(dx, rpo, 1.85, 2.4);
  }

  // J-point / Osborn J wave
  const jX = b.rPrimeAmp ? 12 : b.sSlurred ? 14 : b.sAmp ? 8 : 5;
  if (b.osbornAmp) {
    dy += b.osbornAmp * ampScale * crispQrsDeflection(dx, jX + 1.5, 1.8, 2.7);
  }

  // Epsilon wave (ARVD/DAVD post-QRS micro-deflection)
  if (b.epsilonAmp) {
    dy += b.epsilonAmp * ampScale * crispQrsDeflection(dx, jX + 5.5, 1.2, 1.4);
  }

  // ST segment & T wave
  const stLen = b.stLen ?? 17;
  const tCenter = jX + stLen + 6;
  const stMv = (b.stMv ?? 0) * ampScale;
  const stShape = b.stShape ?? 'flat';

  if (stMv !== 0 && dx >= jX - 2 && dx <= tCenter + 5) {
    const u = Math.max(0, Math.min(1, (dx - (jX - 1)) / (stLen + 2)));
    const fadeOut = 1 - smoothstep(tCenter - 4, tCenter + 5, dx);
    const fadeIn = smoothstep(jX - 2, jX + 1.5, dx);
    if (stShape === 'concave') {
      dy += stMv * (0.75 + 0.45 * u * u) * fadeIn * fadeOut;
    } else if (stShape === 'convex' || stShape === 'coved') {
      const drop = stShape === 'coved' ? 1 - 0.74 * u : 1 + 0.14 * Math.sin(Math.PI * u);
      dy += stMv * drop * fadeIn * fadeOut;
    } else if (stShape === 'upslope') {
      dy += stMv * (1 - 0.7 * u) * fadeIn * fadeOut;
    } else if (stShape === 'downslope') {
      dy += stMv * (0.65 + 0.45 * u) * fadeIn * fadeOut;
    } else if (stShape === 'digitalis') {
      const scoop = Math.sin(Math.PI * Math.min(1, u * 1.05));
      dy += stMv * (0.45 + 0.75 * scoop) * fadeIn * fadeOut;
    } else {
      dy += stMv * fadeIn * fadeOut;
    }
  }

  // T wave (physiological asymmetric repolarization or symmetric peaked tenting)
  const tAmp = (b.tAmp ?? 7.5) * ampScale;
  const tw = b.tWidth ?? 6.2;
  if (tAmp !== 0) {
    const tdx = dx - tCenter;
    if (b.tBiphasic) {
      dy +=
        Math.abs(tAmp) * 0.8 * skewWave(tdx, -3.5, tw * 0.68, tw * 0.52) -
        Math.abs(tAmp) * 0.95 * skewWave(tdx, 3.8, tw * 0.62, tw * 0.78);
    } else if (b.tSymmetric) {
      dy += tAmp * peakedTWave(tdx, 0, tw * 0.92);
    } else {
      dy += tAmp * skewWave(tdx, 0, tw * 1.24, tw * 0.76);
    }
  }

  // U wave (hypokalemia / LQT7)
  if (b.uAmp) {
    const ux = dx - (tCenter + 13);
    dy += b.uAmp * ampScale * skewWave(ux, 0, 3.8, 4.8);
  }

  return dy;
}

function buildStripPath(
  spec: DiagramSpec,
  xStart: number,
  xEnd: number,
  seed = 17
): { d: string; spikes: Array<{ x: number; y1: number; y2: number }> } {
  const baseDefault = spec.baselineY ?? 64;
  const pts: string[] = [];
  const spikes: Array<{ x: number; y1: number; y2: number }> = [];
  const spikeCenters: number[] = [];

  for (const b of spec.beats) {
    if (b.spikeAt !== undefined) {
      const sx = b.xCenter + b.spikeAt;
      const by = b.baseline ?? baseDefault;
      spikes.push({ x: sx, y1: by, y2: by - (b.spikeHeight ?? 20) });
      spikeCenters.push(sx);
    }
  }
  if (spec.isolatedWaves) {
    for (const iw of spec.isolatedWaves) {
      if (iw.spikeOnly) {
        const by = iw.baseline ?? baseDefault;
        spikes.push({ x: iw.x, y1: by, y2: by - Math.abs(iw.amp) });
        spikeCenters.push(iw.x);
      }
    }
  }

  const step = 0.35;
  for (let x = xStart; x <= xEnd + 0.001; x += step) {
    const clampedX = Math.min(xEnd, x);
    let base = baseDefault;
    let dy = 0;

    for (let bi = 0; bi < spec.beats.length; bi += 1) {
      const b = spec.beats[bi];
      if (Math.abs(clampedX - b.xCenter) <= 95) {
        if (b.baseline !== undefined) base = b.baseline;
        const respScale = b.spikeAt !== undefined ? 1 : 1 + 0.022 * Math.sin(bi * 1.9 + seed * 0.3);
        dy += evalBeatContribution(clampedX, b, respScale);
      }
    }

    if (spec.isolatedWaves) {
      for (const iw of spec.isolatedWaves) {
        if (!iw.spikeOnly && Math.abs(clampedX - iw.x) <= 22) {
          if (iw.biphasic) {
            dy +=
              iw.amp * skewWave(clampedX, iw.x - 2, iw.width * 0.72, iw.width * 0.62) -
              iw.amp * 0.7 * skewWave(clampedX, iw.x + 2.5, iw.width * 0.65, iw.width * 0.8);
          } else {
            dy += iw.amp * skewWave(clampedX, iw.x, iw.width * 1.06, iw.width * 0.84);
          }
        }
      }
    }

    // Subtle capacitive post-spike polarization recovery tail on trace
    for (const sx of spikeCenters) {
      const dt = clampedX - sx;
      if (dt >= 0 && dt <= 6) {
        dy += 2.2 * Math.exp(-dt * 0.85) - 0.8 * gaussian(dt, 1.4, 0.7);
      }
    }

    // Optional baseline rhythm (chaotic AFib f-waves, continuous sawtooth Flutter F-waves, hyperK sine)
    if (spec.baselineRipple && spec.baselineRipple !== 'none') {
      const [rx0, rx1] = spec.rippleRange ?? [xStart, xEnd];
      if (clampedX >= rx0 && clampedX <= rx1) {
        if (spec.baselineRipple === 'afib') {
          const env = 0.78 + 0.32 * Math.sin(clampedX * 0.09 + seed);
          dy +=
            env *
            (1.15 * Math.sin(clampedX * 0.41 + seed) +
              0.85 * Math.cos(clampedX * 0.67 + seed * 1.3) +
              0.55 * Math.sin(clampedX * 1.07 + 0.9) +
              0.35 * Math.cos(clampedX * 1.49));
        } else if (spec.baselineRipple === 'flutter') {
          // Smooth asymmetric sawtooth F-waves without vertical jumps
          const w = 2 * Math.PI * ((clampedX - rx0) / 16);
          dy += -3.6 * (Math.sin(w) + 0.44 * Math.sin(2 * w) + 0.18 * Math.sin(3 * w));
        } else if (spec.baselineRipple === 'sine') {
          dy += 15 * Math.sin((clampedX - rx0) * 0.14);
        }
      }
    }

    // Physiological low-frequency respiratory baseline wander + subtle organic myopotential texture
    const edgeFade = smoothstep(xStart, xStart + 2.5, clampedX);
    const wander =
      0.38 * Math.sin(clampedX * 0.031 + seed * 0.7) +
      0.21 * Math.cos(clampedX * 0.016 + seed * 1.3);
    const tremor =
      0.14 * Math.sin(clampedX * 1.65 + seed) +
      0.10 * Math.cos(clampedX * 2.75 + seed * 1.9) +
      0.08 * Math.sin(clampedX * 4.2 + 0.5);
    dy += edgeFade * (wander + tremor);

    const y = Math.max(8, Math.min(108, base - dy));
    pts.push(`${pts.length === 0 ? 'M' : 'L'}${clampedX.toFixed(2)} ${y.toFixed(2)}`);
  }

  return { d: pts.join(' '), spikes };
}

function getDiagramSpec(id: CriteriaDiagramId): DiagramSpec {
  switch (id) {
    case 'bav1':
      return {
        leadHeader: 'DERIVACIÓN II · 25 mm/s',
        beats: [
          { xCenter: 86, pOffset: -34, qAmp: -2, rAmp: 25, sAmp: -4, tAmp: 7 },
          { xCenter: 192, pOffset: -34, qAmp: -2, rAmp: 25, sAmp: -4, tAmp: 7 },
          { xCenter: 298, pOffset: -34, qAmp: -2, rAmp: 25, sAmp: -4, tAmp: 7 },
        ],
        callouts: [
          {
            id: 'pr_long',
            kind: 'zone',
            x1: 52,
            x2: 83,
            yTop: 42,
            yBottom: 74,
            label: 'PR > 200 ms',
            detail: 'Zona PR constante > 5 cuadros pequeños antes de cada QRS',
            color: 'amber',
            labelPlacement: 'top',
          },
          {
            id: 'p_cond',
            kind: 'point',
            x: 158,
            y: 58,
            label: 'P 1:1',
            detail: 'Cada onda P conduce y genera su QRS (relación 1:1)',
            color: 'sky',
            ly: 22,
          },
          {
            id: 'qrs_narrow',
            kind: 'zone',
            x1: 292,
            x2: 306,
            yTop: 32,
            yBottom: 74,
            label: 'QRS <120ms',
            detail: 'QRS estrecho (salvo bloqueo de rama asociado)',
            color: 'emerald',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'bav2_m1':
      return {
        leadHeader: 'DERIVACIÓN II · WENCKEBACH',
        beats: [
          { xCenter: 74, pOffset: -20, qAmp: -2, rAmp: 24, sAmp: -4, tAmp: 6.5 },
          { xCenter: 160, pOffset: -29, qAmp: -2, rAmp: 24, sAmp: -4, tAmp: 6.5 },
          { xCenter: 244, pOffset: -38, qAmp: -2, rAmp: 24, sAmp: -4, tAmp: 6.5 },
        ],
        isolatedWaves: [{ x: 288, amp: 5.5, width: 3.8 }],
        callouts: [
          {
            id: 'pr1',
            kind: 'zone',
            x1: 54,
            x2: 71,
            yTop: 46,
            yBottom: 72,
            label: 'PR1',
            detail: 'PR inicial normal (más corto tras la pausa)',
            color: 'sky',
            labelPlacement: 'bottom',
          },
          {
            id: 'pr2',
            kind: 'zone',
            x1: 131,
            x2: 157,
            yTop: 46,
            yBottom: 72,
            label: 'PR2 ↑',
            detail: 'El PR se alarga progresivamente (R–R se acorta)',
            color: 'amber',
            labelPlacement: 'bottom',
          },
          {
            id: 'pr3',
            kind: 'zone',
            x1: 206,
            x2: 241,
            yTop: 46,
            yBottom: 72,
            label: 'PR3 ↑↑',
            detail: 'Máximo alargamiento del PR justo antes de la P bloqueada',
            color: 'amber',
            labelPlacement: 'bottom',
          },
          {
            id: 'p_drop',
            kind: 'x',
            x: 288,
            y: 59,
            label: 'P bloqueada',
            detail: 'La onda P cae a tiempo pero NO genera complejo QRS',
            color: 'coral',
            ly: 26,
          },
        ],
      };

    case 'bav2_m2':
      return {
        leadHeader: 'DERIVACIÓN II · MOBITZ II',
        beats: [
          { xCenter: 76, pOffset: -22, qAmp: -2, rAmp: 24, rWidth: 3.5, sAmp: -6, tAmp: 6 },
          { xCenter: 158, pOffset: -22, qAmp: -2, rAmp: 24, rWidth: 3.5, sAmp: -6, tAmp: 6 },
          { xCenter: 320, pOffset: -22, qAmp: -2, rAmp: 24, rWidth: 3.5, sAmp: -6, tAmp: 6 },
        ],
        isolatedWaves: [{ x: 218, amp: 5.5, width: 3.8 }],
        callouts: [
          {
            id: 'pr_fixed1',
            kind: 'zone',
            x1: 54,
            x2: 72,
            yTop: 46,
            yBottom: 72,
            label: 'PR fijo',
            detail: 'PR idéntico antes y después de la pausa (sin alargarse)',
            color: 'sky',
            labelPlacement: 'bottom',
          },
          {
            id: 'pr_fixed2',
            kind: 'zone',
            x1: 136,
            x2: 154,
            yTop: 46,
            yBottom: 72,
            label: 'PR fijo',
            detail: 'Los latidos conducidos mantienen exactamente el mismo PR',
            color: 'sky',
            labelPlacement: 'bottom',
          },
          {
            id: 'm2_drop',
            kind: 'x',
            x: 218,
            y: 59,
            label: 'Fallo súbito',
            detail: 'Onda P bloqueada de forma súbita (lesión His-Purkinje)',
            color: 'coral',
            ly: 24,
          },
        ],
      };

    case 'bav2_21':
      return {
        leadHeader: 'DERIVACIÓN II · BLOQUEO 2:1',
        beats: [
          { xCenter: 86, pOffset: -24, qAmp: -2, rAmp: 24, sAmp: -4, tAmp: 6 },
          { xCenter: 222, pOffset: -24, qAmp: -2, rAmp: 24, sAmp: -4, tAmp: 6 },
        ],
        isolatedWaves: [
          { x: 132, amp: 5.5, width: 3.8 },
          { x: 268, amp: 5.5, width: 3.8 },
        ],
        callouts: [
          {
            id: 'p_ok',
            kind: 'point',
            x: 62,
            y: 58,
            label: 'P conducida',
            detail: 'Una onda P conduce con PR constante',
            color: 'emerald',
            ly: 22,
          },
          {
            id: 'p_blk1',
            kind: 'x',
            x: 132,
            y: 59,
            label: 'P bloqueada',
            detail: 'La siguiente P cae a mitad del ciclo sin QRS (2 ondas P por 1 QRS)',
            color: 'coral',
            ly: 24,
          },
          {
            id: 'p_blk2',
            kind: 'x',
            x: 268,
            y: 59,
            label: 'P bloqueada',
            detail: 'Con solo 1 latido conducido entre bloqueos no se distingue Mobitz I vs II',
            color: 'coral',
            ly: 24,
          },
        ],
      };

    case 'bav3':
      return {
        leadHeader: 'DERIVACIÓN II · DISOCIACIÓN AV',
        beats: [
          { xCenter: 98, pOffset: null, qAmp: -2, rAmp: 23, rWidth: 3.8, sAmp: -7, tAmp: 5.5 },
          { xCenter: 244, pOffset: null, qAmp: -2, rAmp: 23, rWidth: 3.8, sAmp: -7, tAmp: 5.5 },
        ],
        isolatedWaves: [
          { x: 52, amp: 5.5, width: 3.8 },
          { x: 118, amp: 5.5, width: 3.8 },
          { x: 184, amp: 5.5, width: 3.8 },
          { x: 250, amp: 5.5, width: 3.8 },
          { x: 316, amp: 5.5, width: 3.8 },
        ],
        callouts: [
          {
            id: 'pp_march',
            kind: 'point',
            x: 52,
            y: 58,
            label: 'P–P regular',
            detail: 'Ondas P rápidas y regulares marchando por su cuenta (compás P–P)',
            color: 'amber',
            ly: 22,
          },
          {
            id: 'p_hidden',
            kind: 'point',
            x: 118,
            y: 52,
            label: 'P oculta',
            detail: 'Onda P escondida dentro del ST/T (frecuencia P > frecuencia QRS)',
            color: 'amber',
            ly: 22,
          },
          {
            id: 'no_rel',
            kind: 'x',
            x: 228,
            y: 63,
            label: 'PR disociado',
            detail: 'Ninguna onda P se relaciona con los complejos QRS de escape',
            color: 'coral',
            ly: 88,
          },
        ],
      };

    case 'brdhh':
      return {
        leadHeader: 'V1 (rSR’) · CORAZÓN DERECHO',
        splitDividerX: 184,
        splitRightLabel: 'I / V6 (S ANCHA)',
        beats: [
          {
            xCenter: 96,
            pOffset: -22,
            rAmp: 12,
            rWidth: 1.9,
            sAmp: -11,
            sWidth: 2.0,
            rPrimeAmp: 24,
            rPrimeOffset: 8.5,
            stMv: -2.5,
            stShape: 'downslope',
            tAmp: -7.5,
          },
          {
            xCenter: 264,
            pOffset: -22,
            qAmp: -2,
            rAmp: 23,
            rWidth: 2.3,
            sAmp: -12,
            sSlurred: true,
            sWidth: 3.4,
            tAmp: 7,
          },
        ],
        callouts: [
          {
            id: 'rsr',
            kind: 'point',
            x: 105,
            y: 39,
            label: 'rSR’ (R’ alta)',
            detail: 'Morfología "orejas de conejo" en V1–V2 con R’ terminal más alta',
            color: 'sky',
            lx: 128,
            ly: 20,
          },
          {
            id: 'qrs_w',
            kind: 'zone',
            x1: 88,
            x2: 112,
            yTop: 28,
            yBottom: 80,
            label: 'QRS ≥120ms',
            detail: 'Ensanchamiento terminal del QRS ≥ 120 ms (≥ 3 cuadros pequeños)',
            color: 'amber',
            labelPlacement: 'bottom',
          },
          {
            id: 's_broad',
            kind: 'point',
            x: 274,
            y: 77,
            label: 'S empastada',
            detail: 'Onda S ancha y empastada (> 40 ms) en derivaciones I y V6',
            color: 'coral',
            lx: 300,
            ly: 92,
          },
        ],
      };

    case 'brihh':
      return {
        leadHeader: 'V1–V2 (QS / rS)',
        splitDividerX: 184,
        splitRightLabel: 'I / V6 (R MELLADA)',
        beats: [
          {
            xCenter: 96,
            pOffset: -22,
            rAmp: 3,
            rWidth: 1.6,
            sAmp: -27,
            sWidth: 4.5,
            stMv: 3.5,
            stShape: 'concave',
            tAmp: 7.5,
          },
          {
            xCenter: 266,
            pOffset: -22,
            qAmp: 0,
            rAmp: 24,
            rWidth: 3.2,
            rNotched: true,
            sAmp: 0,
            stMv: -3.5,
            stShape: 'downslope',
            tAmp: -8,
          },
        ],
        callouts: [
          {
            id: 'qs_v1',
            kind: 'point',
            x: 101,
            y: 90,
            label: 'QS / rS ancho',
            detail: 'Complejo QS o rS profundo y ancho en V1–V2',
            color: 'amber',
            lx: 125,
            ly: 96,
          },
          {
            id: 'no_q',
            kind: 'x',
            x: 249,
            y: 64,
            label: 'Sin Q septal',
            detail: 'Ausencia de ondas Q septales fisiológicas en I, V5 y V6',
            color: 'coral',
            ly: 90,
          },
          {
            id: 'r_notched',
            kind: 'point',
            x: 266,
            y: 38,
            label: 'R en meseta',
            detail: 'Onda R ancha mellada/empastada + ST-T discordante en I, aVL, V5–V6',
            color: 'sky',
            lx: 294,
            ly: 18,
          },
        ],
      };

    case 'sgarbossa':
      return {
        leadHeader: 'CONCORDANCIA (+) · BRIHH',
        splitDividerX: 184,
        splitRightLabel: 'DISCORDANCIA ST/S ≥25%',
        beats: [
          {
            xCenter: 90,
            pOffset: -22,
            rAmp: 21,
            rWidth: 3.2,
            rNotched: true,
            stMv: 7.5,
            stShape: 'convex',
            tAmp: 9,
          },
          {
            xCenter: 262,
            pOffset: -22,
            rAmp: 3,
            sAmp: -26,
            sWidth: 4.2,
            stMv: 10.5,
            stShape: 'convex',
            tAmp: 10,
          },
        ],
        callouts: [
          {
            id: 'conc_st',
            kind: 'zone',
            x1: 98,
            x2: 122,
            yTop: 42,
            yBottom: 68,
            label: '↑ST ≥1mm conc.',
            detail: 'Elevación concordante del ST ≥ 1 mm en derivación con QRS positivo',
            color: 'coral',
            labelPlacement: 'top',
          },
          {
            id: 's_depth',
            kind: 'point',
            x: 267,
            y: 90,
            label: 'Onda S',
            detail: 'Mide la profundidad de S para calcular la proporción ST / S',
            color: 'sky',
            lx: 230,
            ly: 96,
          },
          {
            id: 'disc_ratio',
            kind: 'point',
            x: 274,
            y: 52,
            label: 'ST/S ≥ 25%',
            detail: 'Elevación discordante excesiva (ST / S ≤ −0.25) → IAMCEST en BRIHH',
            color: 'coral',
            lx: 304,
            ly: 22,
          },
        ],
      };

    case 'hbai':
      return {
        leadHeader: 'I / aVL (qR · EJE −45° A −90°)',
        splitDividerX: 184,
        splitRightLabel: 'II, III, aVF (rS)',
        beats: [
          { xCenter: 96, pOffset: -22, qAmp: -4.5, rAmp: 26, rWidth: 2.3, sAmp: -2, tAmp: 5.5 },
          { xCenter: 266, pOffset: -22, rAmp: 8.5, rWidth: 1.9, sAmp: -25, sWidth: 2.6, tAmp: 5 },
        ],
        callouts: [
          {
            id: 'qr_avl',
            kind: 'point',
            x: 96,
            y: 38,
            label: 'qR en aVL',
            detail: 'Onda q pequeña + R alta (pico ≥ 45 ms) en I y aVL',
            color: 'sky',
            lx: 126,
            ly: 20,
          },
          {
            id: 'rs_inf',
            kind: 'point',
            x: 271,
            y: 89,
            label: 'S III > S II',
            detail: 'Patrón rS profundo en II, III y aVF (S III más profunda que S II)',
            color: 'coral',
            lx: 298,
            ly: 96,
          },
          {
            id: 'qrs_n',
            kind: 'zone',
            x1: 258,
            x2: 276,
            yTop: 46,
            yBottom: 92,
            label: 'QRS <120ms',
            detail: 'QRS estrecho (si el HBAI es aislado)',
            color: 'emerald',
            labelPlacement: 'top',
          },
        ],
      };

    case 'hbpi':
      return {
        leadHeader: 'I / aVL (rS · EJE +90° A +180°)',
        splitDividerX: 184,
        splitRightLabel: 'II, III, aVF (qR)',
        beats: [
          { xCenter: 96, pOffset: -22, rAmp: 8, rWidth: 1.9, sAmp: -24, sWidth: 2.6, tAmp: 5 },
          { xCenter: 266, pOffset: -22, qAmp: -4.5, rAmp: 26, rWidth: 2.3, sAmp: -2, tAmp: 5.5 },
        ],
        callouts: [
          {
            id: 'rs_i',
            kind: 'point',
            x: 101,
            y: 88,
            label: 'rS en I/aVL',
            detail: 'Patrón rS profundo en I y aVL (descartar antes HVD, EPOC y TEP)',
            color: 'coral',
            lx: 128,
            ly: 95,
          },
          {
            id: 'qr_iii',
            kind: 'point',
            x: 266,
            y: 38,
            label: 'qR inferior',
            detail: 'Patrón qR en II, III y aVF con desviación del eje a la derecha',
            color: 'sky',
            lx: 295,
            ly: 20,
          },
        ],
      };

    case 'bifascicular':
      return {
        leadHeader: 'V1 (BRDHH)',
        splitDividerX: 184,
        splitRightLabel: 'II (HBAI + PR LARGO)',
        beats: [
          {
            xCenter: 96,
            pOffset: -30,
            rAmp: 10,
            rWidth: 1.9,
            sAmp: -9,
            rPrimeAmp: 22,
            rPrimeOffset: 8.5,
            tAmp: -6.5,
          },
          {
            xCenter: 274,
            pOffset: -34,
            rAmp: 7,
            rWidth: 1.9,
            sAmp: -24,
            sWidth: 2.8,
            tAmp: 5,
          },
        ],
        callouts: [
          {
            id: 'bi_v1',
            kind: 'point',
            x: 105,
            y: 41,
            label: 'BRDHH (rSR’)',
            detail: 'Bloqueo completo de rama derecha en V1',
            color: 'sky',
            lx: 126,
            ly: 20,
          },
          {
            id: 'bi_pr',
            kind: 'zone',
            x1: 240,
            x2: 270,
            yTop: 46,
            yBottom: 72,
            label: 'PR >200ms',
            detail: 'Si añade BAV 1.º/2.º sugiere enfermedad trifascicular',
            color: 'amber',
            labelPlacement: 'top',
          },
          {
            id: 'bi_hbai',
            kind: 'point',
            x: 279,
            y: 88,
            label: 'HBAI (rS II)',
            detail: 'Eje izquierdo extremo por hemibloqueo anterior asociado',
            color: 'coral',
            lx: 304,
            ly: 95,
          },
        ],
      };

    case 'hvi':
      return {
        leadHeader: 'V1 (S PROFUNDA)',
        splitDividerX: 184,
        splitRightLabel: 'V5 / V6 (R ALTA + STRAIN)',
        beats: [
          { xCenter: 96, pOffset: -22, rAmp: 4, sAmp: -29, sWidth: 2.6, tAmp: 5 },
          {
            xCenter: 264,
            pOffset: -22,
            qAmp: -2.5,
            rAmp: 34,
            rWidth: 2.6,
            sAmp: -3,
            stMv: -5,
            stShape: 'downslope',
            tAmp: -9,
          },
        ],
        callouts: [
          {
            id: 'sv1',
            kind: 'point',
            x: 101,
            y: 93,
            label: 'S V1 profunda',
            detail: 'Sokolow-Lyon: S(V1) + R(V5 o V6) ≥ 35 mm',
            color: 'sky',
            lx: 132,
            ly: 96,
          },
          {
            id: 'rv5',
            kind: 'point',
            x: 264,
            y: 30,
            label: 'R V5/V6 alta',
            detail: 'Onda R prominente (+ Cornell: R aVL + S V3 > 28 H / > 20 M)',
            color: 'sky',
            lx: 294,
            ly: 16,
          },
          {
            id: 'strain',
            kind: 'zone',
            x1: 272,
            x2: 298,
            yTop: 62,
            yBottom: 86,
            label: 'Strain ST-T',
            detail: 'Descenso ST + T invertida asimétrica (aumenta especificidad)',
            color: 'amber',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'hvd':
      return {
        leadHeader: 'V1 (R DOMINANTE)',
        splitDividerX: 184,
        splitRightLabel: 'V5–V6 (S PROFUNDA)',
        beats: [
          {
            xCenter: 96,
            pOffset: -22,
            rAmp: 25,
            rWidth: 2.4,
            sAmp: -4,
            stMv: -4.5,
            stShape: 'downslope',
            tAmp: -8,
          },
          { xCenter: 264, pOffset: -22, rAmp: 9, sAmp: -23, sWidth: 2.6, tAmp: 5.5 },
        ],
        callouts: [
          {
            id: 'hvd_r',
            kind: 'point',
            x: 96,
            y: 39,
            label: 'R/S V1 > 1',
            detail: 'Onda R dominante en V1 (≥ 7 mm o R/S > 1) con eje derecho > +100°',
            color: 'sky',
            lx: 126,
            ly: 18,
          },
          {
            id: 'hvd_strain',
            kind: 'zone',
            x1: 104,
            x2: 128,
            yTop: 60,
            yBottom: 82,
            label: 'Strain VD',
            detail: 'Descenso ST y T invertida en V1–V3 por sobrecarga derecha',
            color: 'amber',
            labelPlacement: 'bottom',
          },
          {
            id: 'hvd_s',
            kind: 'point',
            x: 269,
            y: 87,
            label: 'S V5–V6',
            detail: 'Onda S profunda en precordiales izquierdas (Sokolow der. > 10.5 mm)',
            color: 'coral',
            lx: 298,
            ly: 94,
          },
        ],
      };

    case 'auriculas':
      return {
        leadHeader: 'II (P MITRALE / PULMONALE)',
        splitDividerX: 184,
        splitRightLabel: 'V1 (ÍNDICE MORRIS)',
        beats: [
          { xCenter: 86, pOffset: -26, pAmp: 6.5, pWidth: 4.5, pNotched: true, rAmp: 20, sAmp: -4, tAmp: 6 },
          { xCenter: 152, pOffset: -23, pAmp: 12.5, pWidth: 2.8, rAmp: 20, sAmp: -4, tAmp: 6 },
          { xCenter: 274, pOffset: -24, pAmp: 5.5, pWidth: 4.0, pBiphasic: true, rAmp: 8, sAmp: -20, tAmp: 5 },
        ],
        callouts: [
          {
            id: 'p_mit',
            kind: 'point',
            x: 60,
            y: 54,
            label: 'P mellada (CAI)',
            detail: 'CAI (P mitrale): P ≥ 120 ms con doble lomo ≥ 40 ms en DII',
            color: 'sky',
            lx: 48,
            ly: 22,
          },
          {
            id: 'p_pulm',
            kind: 'point',
            x: 129,
            y: 51,
            label: 'P picuda (CAD)',
            detail: 'CAD (P pulmonale): P ≥ 2.5 mm picuda en II, III, aVF',
            color: 'amber',
            lx: 142,
            ly: 22,
          },
          {
            id: 'morris',
            kind: 'zone',
            x1: 249,
            x2: 260,
            yTop: 55,
            yBottom: 74,
            label: 'Morris V1 (-)',
            detail: 'Porción negativa terminal de P en V1 ≥ 1 mm × ≥ 40 ms (CAI)',
            color: 'coral',
            labelPlacement: 'top',
          },
        ],
      };

    case 'st_territories':
      return {
        leadHeader: 'IAMCEST · SUPRA-ST CONVEXO',
        splitDividerX: 184,
        splitRightLabel: 'IMAGEN ESPECULAR',
        beats: [
          { xCenter: 90, pOffset: -22, qAmp: -5, rAmp: 21, stMv: 11.5, stShape: 'convex', tAmp: 11 },
          { xCenter: 262, pOffset: -22, rAmp: 21, sAmp: -4, stMv: -7.5, stShape: 'downslope', tAmp: -4 },
        ],
        callouts: [
          {
            id: 'j_pt',
            kind: 'point',
            x: 97,
            y: 52,
            label: 'Punto J ↑',
            detail: 'Supra-ST ≥ 1 mm (≥ 1.5–2.5 mm en V2–V3) en ≥ 2 deriv. contiguas',
            color: 'coral',
            lx: 126,
            ly: 18,
          },
          {
            id: 'st_dome',
            kind: 'zone',
            x1: 95,
            x2: 120,
            yTop: 42,
            yBottom: 66,
            label: 'Convexo',
            detail: 'Elevación convexa / en lomo de delfín hacia la onda T',
            color: 'coral',
            labelPlacement: 'bottom',
          },
          {
            id: 'recip',
            kind: 'zone',
            x1: 269,
            x2: 294,
            yTop: 62,
            yBottom: 78,
            label: '↓ST especular',
            detail: 'Descenso recíproco en territorio opuesto (confirma OMI)',
            color: 'amber',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'rv_infarction':
      return {
        leadHeader: 'DERIVACIÓN V4R (VD)',
        splitDividerX: 184,
        splitRightLabel: 'DIII vs DII (INFERIOR)',
        beats: [
          { xCenter: 90, pOffset: -20, rAmp: 6, sAmp: -12, stMv: 8.5, stShape: 'convex', tAmp: 7 },
          { xCenter: 262, pOffset: -22, qAmp: -4, rAmp: 18, stMv: 10.5, stShape: 'convex', tAmp: 9 },
        ],
        callouts: [
          {
            id: 'v4r_st',
            kind: 'point',
            x: 97,
            y: 55,
            label: '↑ST V4R ≥ 0.5mm',
            detail: 'Elevación directa en V3R–V4R confirma compromiso del ventrículo derecho',
            color: 'coral',
            lx: 112,
            ly: 18,
          },
          {
            id: 'diii_gt_dii',
            kind: 'zone',
            x1: 268,
            x2: 296,
            yTop: 46,
            yBottom: 66,
            label: '↑ST III > II',
            detail: 'Supra-ST mayor en DIII que en DII + ↓ST I/aVL orienta a CD proximal',
            color: 'amber',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'posterior_stemi':
      return {
        leadHeader: 'POSTERIORES V7–V9',
        splitDividerX: 184,
        splitRightLabel: 'ESPEJO EN V1–V3',
        beats: [
          { xCenter: 90, pOffset: -20, qAmp: -7, rAmp: 14, stMv: 7.5, stShape: 'convex', tAmp: 7 },
          { xCenter: 262, pOffset: -20, rAmp: 17, sAmp: -3, stMv: -8.5, stShape: 'flat', tAmp: 8.5 },
        ],
        callouts: [
          {
            id: 'v79_st',
            kind: 'point',
            x: 97,
            y: 56,
            label: '↑ST V7–V9 ≥ 0.5mm',
            detail: 'Elevación directa + onda Q posterior en derivaciones dorsales V7–V9',
            color: 'coral',
            lx: 114,
            ly: 18,
          },
          {
            id: 'v13_mirror',
            kind: 'zone',
            x1: 268,
            x2: 296,
            yTop: 62,
            yBottom: 80,
            label: '↓ST V1–V3 + R↑',
            detail: 'Imagen en espejo: descenso ST horizontal, R alta y T positiva en V1–V3',
            color: 'sky',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'omi_equiv':
      return {
        leadHeader: 'WELLENS A / B (V2–V3)',
        splitDividerX: 184,
        splitRightLabel: 'DE WINTER (V1–V6)',
        beats: [
          { xCenter: 74, pOffset: -20, rAmp: 16, sAmp: -8, tAmp: 9.5, tBiphasic: true },
          { xCenter: 136, pOffset: -20, rAmp: 16, sAmp: -8, tAmp: -13, tSymmetric: true },
          {
            xCenter: 262,
            pOffset: -22,
            rAmp: 17,
            sAmp: -7,
            stMv: -7.5,
            stShape: 'upslope',
            tAmp: 19,
            tSymmetric: true,
          },
        ],
        callouts: [
          {
            id: 'wel_a',
            kind: 'point',
            x: 105,
            y: 72,
            label: 'Wellens A (+/-)',
            detail: 'Tipo A: onda T bifásica (+/-) en V2–V3 (estenosis DA proximal)',
            color: 'amber',
            lx: 78,
            ly: 96,
          },
          {
            id: 'wel_b',
            kind: 'point',
            x: 164,
            y: 77,
            label: 'Tipo B',
            detail: 'Tipo B: onda T invertida profunda y simétrica sin onda Q',
            color: 'coral',
            lx: 146,
            ly: 96,
          },
          {
            id: 'dw_j',
            kind: 'point',
            x: 271,
            y: 71,
            label: '↓J ascendente',
            detail: 'de Winter: descenso ST 1–3 mm ascendente en el punto J',
            color: 'sky',
            lx: 244,
            ly: 96,
          },
          {
            id: 'dw_t',
            kind: 'point',
            x: 292,
            y: 44,
            label: 'T picuda',
            detail: 'Ondas T altas, picudas y simétricas en precordiales',
            color: 'coral',
            lx: 315,
            ly: 20,
          },
        ],
      };

    case 'aslanger':
      return {
        leadHeader: 'DIII (↑ST AISLADO) vs DII/aVF',
        splitDividerX: 184,
        splitRightLabel: 'V4–V6 (↓ST + T+)',
        beats: [
          { xCenter: 72, pOffset: -20, qAmp: -3, rAmp: 18, stMv: 8.5, stShape: 'convex', tAmp: 8 },
          { xCenter: 144, pOffset: -20, rAmp: 18, sAmp: -4, stMv: 0, tAmp: 5.5 },
          { xCenter: 266, pOffset: -22, rAmp: 20, sAmp: -4, stMv: -7.5, stShape: 'flat', tAmp: 9.5 },
        ],
        callouts: [
          {
            id: 'asl_iii',
            kind: 'point',
            x: 80,
            y: 55,
            label: '↑ST solo DIII',
            detail: 'Elevación del ST aislada en DIII (+ ↑ST V1 > V2)',
            color: 'coral',
            lx: 58,
            ly: 20,
          },
          {
            id: 'asl_no_ii',
            kind: 'x',
            x: 152,
            y: 64,
            label: 'Sin ↑ST DII/aVF',
            detail: 'La isquemia subendocárdica cancela la elevación en DII y aVF',
            color: 'sky',
            ly: 24,
          },
          {
            id: 'asl_v5',
            kind: 'zone',
            x1: 273,
            x2: 298,
            yTop: 52,
            yBottom: 78,
            label: '↓ST + T(+) V4–V6',
            detail: 'Descenso ST en V4–V6 con onda T positiva terminal',
            color: 'amber',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'pericarditis':
      return {
        leadHeader: 'DERIVACIÓN II / V5 · PERICARDITIS AGUDA',
        beats: [
          {
            xCenter: 96,
            pOffset: -24,
            prDepress: 3.5,
            rAmp: 23,
            sAmp: -2,
            stMv: 6.5,
            stShape: 'concave',
            tAmp: 8.5,
          },
          {
            xCenter: 246,
            pOffset: -24,
            prDepress: 3.5,
            rAmp: 23,
            sAmp: -2,
            stMv: 6.5,
            stShape: 'concave',
            tAmp: 8.5,
          },
        ],
        callouts: [
          {
            id: 'pr_dep',
            kind: 'point',
            x: 80,
            y: 67,
            label: '↓PR (Spodick)',
            detail: 'Descenso del segmento PR (↑PR en aVR) y pendiente TP descendente',
            color: 'amber',
            lx: 54,
            ly: 92,
          },
          {
            id: 'st_conc',
            kind: 'zone',
            x1: 102,
            x2: 126,
            yTop: 46,
            yBottom: 68,
            label: 'ST cóncavo difuso',
            detail: 'Elevación cóncava "en guirnalda" (ST/T en V6 > 0.25)',
            color: 'sky',
            labelPlacement: 'top',
          },
          {
            id: 'no_rec',
            kind: 'x',
            x: 246,
            y: 84,
            label: 'Sin especular',
            detail: 'Sin descenso especular salvo aVR y V1 (diferencial clave vs IAMCEST)',
            color: 'emerald',
            ly: 96,
          },
        ],
      };

    case 'wpw':
      return {
        leadHeader: 'DERIVACIÓN V5 / II · PREEXCITACIÓN WPW',
        beats: [
          {
            xCenter: 102,
            pOffset: -16,
            deltaAmp: 8.5,
            rAmp: 25,
            rWidth: 3.2,
            sAmp: -4,
            tAmp: -6.5,
          },
          {
            xCenter: 248,
            pOffset: -16,
            deltaAmp: 8.5,
            rAmp: 25,
            rWidth: 3.2,
            sAmp: -4,
            tAmp: -6.5,
          },
        ],
        callouts: [
          {
            id: 'wpw_pr',
            kind: 'zone',
            x1: 84,
            x2: 96,
            yTop: 48,
            yBottom: 72,
            label: 'PR <120ms',
            detail: 'Intervalo PR corto (< 3 cuadros pequeños) por conducción por haz de Kent',
            color: 'amber',
            labelPlacement: 'bottom',
          },
          {
            id: 'delta',
            kind: 'point',
            x: 96,
            y: 56,
            label: 'Onda δ (delta)',
            detail: 'Empastamiento inicial ascendente del QRS que lo ensancha (≥ 110–120 ms)',
            color: 'coral',
            lx: 128,
            ly: 22,
          },
          {
            id: 'wpw_t',
            kind: 'zone',
            x1: 266,
            x2: 288,
            yTop: 60,
            yBottom: 78,
            label: 'ST-T secundario',
            detail: 'Repolarización discordante secundaria a la preexcitación',
            color: 'sky',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'lgl_syndrome':
      return {
        leadHeader: 'DERIVACIÓN II · LOWN-GANONG-LEVINE (LGL)',
        beats: [
          { xCenter: 100, pOffset: -15, qAmp: -2, rAmp: 25, rWidth: 2.0, sAmp: -4, tAmp: 7 },
          { xCenter: 244, pOffset: -15, qAmp: -2, rAmp: 25, rWidth: 2.0, sAmp: -4, tAmp: 7 },
        ],
        callouts: [
          {
            id: 'lgl_pr',
            kind: 'zone',
            x1: 83,
            x2: 95,
            yTop: 48,
            yBottom: 72,
            label: 'PR <120ms',
            detail: 'Intervalo PR corto con onda P sinusal normal',
            color: 'amber',
            labelPlacement: 'bottom',
          },
          {
            id: 'lgl_no_delta',
            kind: 'x',
            x: 96,
            y: 63,
            label: 'Sin onda δ',
            detail: 'Inicio rápido y limpio del QRS: SIN onda Delta (diferencia con WPW)',
            color: 'coral',
            ly: 22,
          },
          {
            id: 'lgl_qrs',
            kind: 'zone',
            x1: 238,
            x2: 252,
            yTop: 32,
            yBottom: 74,
            label: 'QRS estrecho',
            detail: 'Complejo QRS normal (< 120 ms) con TSV paroxística asociada',
            color: 'emerald',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'tsv_algoritmo':
      return {
        leadHeader: 'FA (SIN P · R–R IRREG.)',
        splitDividerX: 184,
        splitRightLabel: 'FLÚTER (ONDAS F) / TRIN',
        baselineRipple: 'afib',
        rippleRange: [28, 178],
        beats: [
          { xCenter: 64, pOffset: null, rAmp: 24, sAmp: -4, tAmp: 6 },
          { xCenter: 112, pOffset: null, rAmp: 24, sAmp: -4, tAmp: 6 },
          { xCenter: 168, pOffset: null, rAmp: 24, sAmp: -4, tAmp: 6 },
          { xCenter: 256, pOffset: null, rAmp: 23, sAmp: -5, tAmp: 4 },
          { xCenter: 320, pOffset: null, rAmp: 23, sAmp: -5, tAmp: 4 },
        ],
        isolatedWaves: [
          { x: 204, amp: -5.5, width: 3.4 },
          { x: 220, amp: -5.5, width: 3.4 },
          { x: 236, amp: -5.5, width: 3.4 },
          { x: 280, amp: -5.5, width: 3.4 },
          { x: 296, amp: -5.5, width: 3.4 },
        ],
        callouts: [
          {
            id: 'fa_no_p',
            kind: 'x',
            x: 136,
            y: 63,
            label: 'Sin onda P (f)',
            detail: 'FA: línea basal fibrilatoria con ondas f y R–R irregularmente irregular',
            color: 'coral',
            ly: 22,
          },
          {
            id: 'fl_saw',
            kind: 'zone',
            x1: 196,
            x2: 244,
            yTop: 55,
            yBottom: 76,
            label: 'Ondas F sierra',
            detail: 'Flúter auricular típico: dientes de sierra a ~300 lpm (TAM: ≥3 P distintas)',
            color: 'amber',
            labelPlacement: 'bottom',
          },
          {
            id: 'trin_rp',
            kind: 'point',
            x: 263,
            y: 69,
            label: 'RP corto',
            detail: 'TRIN típica: pseudo-S en II / pseudo-r’ en V1 por P retrógrada pegada',
            color: 'sky',
            lx: 292,
            ly: 92,
          },
        ],
      };

    case 'ashman':
      return {
        leadHeader: 'V1 · FENÓMENO DE ASHMAN (EN FA)',
        baselineRipple: 'afib',
        rippleRange: [28, 354],
        beats: [
          { xCenter: 64, pOffset: null, rAmp: 15, sAmp: -10, tAmp: 4 },
          { xCenter: 176, pOffset: null, rAmp: 15, sAmp: -10, tAmp: 4 },
          {
            xCenter: 226,
            pOffset: null,
            rAmp: 10,
            rWidth: 1.9,
            sAmp: -9,
            rPrimeAmp: 23,
            rPrimeOffset: 8.5,
            tAmp: -6.5,
          },
          { xCenter: 306, pOffset: null, rAmp: 15, sAmp: -10, tAmp: 4 },
        ],
        callouts: [
          {
            id: 'ash_long',
            kind: 'zone',
            x1: 68,
            x2: 172,
            yTop: 22,
            yBottom: 42,
            label: 'Ciclo largo',
            detail: 'Un R–R largo alarga el período refractario de la rama derecha',
            color: 'sky',
            labelPlacement: 'top',
          },
          {
            id: 'ash_short',
            kind: 'zone',
            x1: 178,
            x2: 224,
            yTop: 76,
            yBottom: 92,
            label: 'Corto',
            detail: 'Secuencia Largo → Corto dispara conducción aberrante',
            color: 'amber',
            labelPlacement: 'bottom',
          },
          {
            id: 'ash_rbbb',
            kind: 'point',
            x: 234,
            y: 41,
            label: 'Aberrancia BRDHH',
            detail: 'Latido ancho tipo rSR’ en V1 sin pausa compensadora completa (no es EV)',
            color: 'coral',
            lx: 274,
            ly: 20,
          },
        ],
      };

    case 'brugada_pat':
      return {
        leadHeader: 'V1–V2 (BRUGADA TIPO 1)',
        splitDividerX: 184,
        splitRightLabel: 'II (QTc LARGO)',
        beats: [
          {
            xCenter: 90,
            pOffset: -22,
            rAmp: 22,
            rWidth: 2.4,
            stMv: 11.5,
            stShape: 'coved',
            stLen: 12,
            tAmp: -8.5,
          },
          {
            xCenter: 244,
            pOffset: -20,
            rAmp: 22,
            sAmp: -3,
            stMv: 0,
            stLen: 36,
            tAmp: 7.5,
          },
        ],
        callouts: [
          {
            id: 'brug_coved',
            kind: 'point',
            x: 97,
            y: 51,
            label: '↑ST "aleta" ≥2mm',
            detail: 'Brugada Tipo 1: elevación convexa descendente + T negativa en V1–V2',
            color: 'coral',
            lx: 128,
            ly: 20,
          },
          {
            id: 'qtc_zone',
            kind: 'zone',
            x1: 238,
            x2: 300,
            yTop: 34,
            yBottom: 78,
            label: 'QTc ≥ 500 ms',
            detail: 'QT > ½ del intervalo R–R → alto riesgo de Torsades de Pointes',
            color: 'amber',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'davd':
      return {
        leadHeader: 'V1–V3 · DISPLASIA ARRITMOGÉNICA DEL VD (DAVD)',
        beats: [
          {
            xCenter: 96,
            pOffset: -22,
            rAmp: 12,
            sAmp: -15,
            sWidth: 3.4,
            epsilonAmp: 5.8,
            tAmp: -8.5,
          },
          {
            xCenter: 246,
            pOffset: -22,
            rAmp: 12,
            sAmp: -15,
            sWidth: 3.4,
            epsilonAmp: 5.8,
            tAmp: -8.5,
          },
        ],
        callouts: [
          {
            id: 'eps',
            kind: 'point',
            x: 110,
            y: 58,
            label: 'Onda Épsilon (ε)',
            detail: 'Muesca de baja amplitud al final del QRS en V1–V3 (despolarización tardía VD)',
            color: 'coral',
            lx: 138,
            ly: 22,
          },
          {
            id: 'davd_t',
            kind: 'point',
            x: 129,
            y: 73,
            label: 'T invertida V1–V3',
            detail: 'Ondas T invertidas en precordiales derechas en > 14 años sin BRDHH',
            color: 'amber',
            lx: 152,
            ly: 94,
          },
          {
            id: 'davd_loc',
            kind: 'zone',
            x1: 240,
            x2: 263,
            yTop: 44,
            yBottom: 82,
            label: 'QRS >110ms V1–V3',
            detail: 'Prolongación localizada del QRS con ascenso lento de S (> 55 ms)',
            color: 'sky',
            labelPlacement: 'top',
          },
        ],
      };

    case 'otros_sindromes':
      return {
        leadHeader: 'BAYÉS (P +/-) · LQT7 (U GIGANTE)',
        splitDividerX: 184,
        splitRightLabel: 'HAÏSSAGUERRE (J) · HSA (T)',
        beats: [
          {
            xCenter: 88,
            pOffset: -24,
            pAmp: 6.5,
            pBiphasic: true,
            rAmp: 20,
            sAmp: -3,
            tAmp: 6.5,
            uAmp: 9,
          },
          {
            xCenter: 256,
            pOffset: -22,
            rAmp: 21,
            osbornAmp: 7.5,
            stMv: -1.5,
            stShape: 'downslope',
            tAmp: -13,
            tSymmetric: true,
          },
        ],
        callouts: [
          {
            id: 'bayes',
            kind: 'point',
            x: 64,
            y: 59,
            label: 'Bayés P +/-',
            detail: 'BIA avanzado: P ≥ 120 ms bifásica (+/-) en II, III, aVF',
            color: 'sky',
            lx: 54,
            ly: 20,
          },
          {
            id: 'lqt7_u',
            kind: 'point',
            x: 129,
            y: 54,
            label: 'Onda U gigante',
            detail: 'Andersen-Tawil (LQT7): onda U prominente + QU largo',
            color: 'amber',
            lx: 146,
            ly: 22,
          },
          {
            id: 'j_mal',
            kind: 'point',
            x: 263,
            y: 57,
            label: 'Onda J ≥2mm',
            detail: 'Haïssaguerre: onda J inferior/lateral + ST horizontal/descendente',
            color: 'coral',
            lx: 292,
            ly: 20,
          },
          {
            id: 'hsa_t',
            kind: 'point',
            x: 284,
            y: 77,
            label: 'T cerebral (HSA)',
            detail: 'Ondas T negativas gigantes y anchas con QTc > 520 ms',
            color: 'amber',
            lx: 306,
            ly: 96,
          },
        ],
      };

    case 'tv_brugada':
      return {
        leadHeader: 'V1–V6 · CONCORDANCIA / R–S >100ms',
        splitDividerX: 184,
        splitRightLabel: 'DISOCIACIÓN AV (CAPTURA)',
        beats: [
          { xCenter: 66, pOffset: null, rAmp: 24, rWidth: 5.0, sAmp: 0, tAmp: -7 },
          { xCenter: 132, pOffset: null, rAmp: 12, rWidth: 2.6, sAmp: -20, sWidth: 5.5, tAmp: 5 },
          { xCenter: 238, pOffset: null, rAmp: 22, rWidth: 4.8, tAmp: -6 },
          { xCenter: 288, pOffset: -18, rAmp: 26, rWidth: 2.0, sAmp: -4, tAmp: 7 },
          { xCenter: 334, pOffset: null, rAmp: 22, rWidth: 4.8, tAmp: -6 },
        ],
        callouts: [
          {
            id: 'brug_nors',
            kind: 'x',
            x: 66,
            y: 64,
            label: 'Sin RS (Paso 1)',
            detail: 'Ausencia de complejo RS en todas las precordiales → TV',
            color: 'coral',
            ly: 92,
          },
          {
            id: 'brug_rs100',
            kind: 'zone',
            x1: 125,
            x2: 141,
            yTop: 46,
            yBottom: 88,
            label: 'R–S >100ms',
            detail: 'Inicio de R hasta nadir de S > 100 ms → TV',
            color: 'amber',
            labelPlacement: 'top',
          },
          {
            id: 'brug_cap',
            kind: 'point',
            x: 288,
            y: 38,
            label: 'Latido captura',
            detail: 'QRS estrecho aislado por conducción sinusal (confirma disociación AV = TV)',
            color: 'emerald',
            lx: 294,
            ly: 18,
          },
        ],
      };

    case 'tv_vereckei':
      return {
        leadHeader: 'aVR · R INICIAL (PASO 1)',
        splitDividerX: 184,
        splitRightLabel: 'aVR · MUESCA / Vi≤Vt',
        beats: [
          { xCenter: 96, pOffset: null, rAmp: 25, rWidth: 4.0, sAmp: -8, tAmp: -6 },
          {
            xCenter: 264,
            pOffset: null,
            rAmp: 2,
            sAmp: -25,
            sWidth: 4.2,
            sNotchDesc: true,
            tAmp: 6,
          },
        ],
        callouts: [
          {
            id: 'ver_r',
            kind: 'point',
            x: 96,
            y: 39,
            label: 'R inicial aVR',
            detail: 'Paso 1: Onda R inicial dominante en aVR → TV',
            color: 'coral',
            lx: 126,
            ly: 18,
          },
          {
            id: 'ver_notch',
            kind: 'point',
            x: 266,
            y: 72,
            label: 'Muesca desc.',
            detail: 'Paso 3: Muesca en rama descendente de QRS negativo en aVR → TV',
            color: 'amber',
            lx: 224,
            ly: 95,
          },
          {
            id: 'ver_vivt',
            kind: 'zone',
            x1: 256,
            x2: 279,
            yTop: 52,
            yBottom: 92,
            label: 'Vi / Vt ≤ 1',
            detail: 'Paso 2 y 4: r/q > 40 ms o voltaje inicial (Vi) ≤ terminal (Vt) → TV',
            color: 'sky',
            labelPlacement: 'top',
          },
        ],
      };

    case 'tv_pava':
      return {
        leadHeader: 'DERIVACIÓN II · CRITERIO DE PAVA (RWPT)',
        beats: [
          { xCenter: 100, pOffset: null, rAmp: 24, rWidth: 6.2, sAmp: -6, tAmp: -7 },
          { xCenter: 248, pOffset: null, rAmp: 24, rWidth: 6.2, sAmp: -6, tAmp: -7 },
        ],
        callouts: [
          {
            id: 'pava_onset',
            kind: 'point',
            x: 84,
            y: 63,
            label: 'Inicio QRS',
            detail: 'Inicio de la deflexión QRS en derivación II',
            color: 'sky',
            lx: 58,
            ly: 24,
          },
          {
            id: 'pava_rwpt',
            kind: 'zone',
            x1: 84,
            x2: 101,
            yTop: 34,
            yBottom: 74,
            label: 'RWPT ≥ 50 ms',
            detail: 'Tiempo desde inicio del QRS hasta el primer pico R o nadir S ≥ 50 ms → TV',
            color: 'coral',
            labelPlacement: 'bottom',
          },
          {
            id: 'pava_peak',
            kind: 'point',
            x: 248,
            y: 40,
            label: '1.er pico R/S',
            detail: 'Conducción lenta miocárdica inicial frente a activación rápida His-Purkinje',
            color: 'amber',
            lx: 282,
            ly: 20,
          },
        ],
      };

    case 'potasio':
      return {
        leadHeader: 'HIPERKALEMIA (T PICUDA)',
        splitDividerX: 184,
        splitRightLabel: 'HIPOKALEMIA (ST↓ + U)',
        beats: [
          {
            xCenter: 88,
            pOffset: -22,
            pAmp: 1.5,
            rAmp: 20,
            rWidth: 3.5,
            sAmp: -5,
            tAmp: 23,
            tSymmetric: true,
            tWidth: 4.0,
          },
          {
            xCenter: 256,
            pOffset: -22,
            rAmp: 21,
            sAmp: -3,
            stMv: -5.5,
            stShape: 'flat',
            tAmp: 2.2,
            uAmp: 9.5,
          },
        ],
        callouts: [
          {
            id: 'hk_p',
            kind: 'x',
            x: 66,
            y: 62,
            label: 'P aplanada/aus.',
            detail: 'K+ > 6.5: P se aplana o desaparece y el QRS se ensancha hasta onda sinusoidal',
            color: 'amber',
            ly: 92,
          },
          {
            id: 'hk_t',
            kind: 'point',
            x: 114,
            y: 41,
            label: 'T en tienda',
            detail: 'K+ > 5.5: onda T picuda, estrecha, simétrica y de base angosta',
            color: 'coral',
            lx: 142,
            ly: 18,
          },
          {
            id: 'lk_st',
            kind: 'zone',
            x1: 263,
            x2: 282,
            yTop: 62,
            yBottom: 76,
            label: '↓ST + T plana',
            detail: 'K+ < 3.5: descenso del ST y aplanamiento o inversión de T',
            color: 'sky',
            labelPlacement: 'bottom',
          },
          {
            id: 'lk_u',
            kind: 'point',
            x: 296,
            y: 54,
            label: 'Onda U >1mm',
            detail: 'Onda U prominente tras la T (mayor que la T en V2–V4) → QU largo',
            color: 'amber',
            lx: 320,
            ly: 20,
          },
        ],
      };

    case 'calcio_hipotermia':
      return {
        leadHeader: 'HIPOCALCEMIA (ST PLANO LARGO)',
        splitDividerX: 184,
        splitRightLabel: 'HIPOTERMIA (ONDA J OSBORN)',
        beats: [
          {
            xCenter: 74,
            pOffset: -20,
            rAmp: 21,
            sAmp: -3,
            stMv: 0,
            stLen: 36,
            tAmp: 7.5,
          },
          {
            xCenter: 262,
            pOffset: -24,
            rAmp: 22,
            sAmp: -3,
            osbornAmp: 11.5,
            tAmp: 5.5,
          },
        ],
        callouts: [
          {
            id: 'ca_st',
            kind: 'zone',
            x1: 80,
            x2: 114,
            yTop: 50,
            yBottom: 72,
            label: 'ST plano largo',
            detail: 'Hipocalcemia: alarga el segmento ST isoeléctrico (HiperCa: lo borra, QT corto)',
            color: 'sky',
            labelPlacement: 'bottom',
          },
          {
            id: 'osb_j',
            kind: 'point',
            x: 270,
            y: 52,
            label: 'Onda J Osborn',
            detail: 'Hipotermia (< 32 °C): deflexión positiva en el punto J + bradicardia',
            color: 'coral',
            lx: 300,
            ly: 20,
          },
        ],
      };

    case 'intoxicaciones':
      return {
        leadHeader: 'ATC (aVR · QRS >100 · R’ >3mm)',
        splitDividerX: 184,
        splitRightLabel: 'DIGOXINA (CUBETA DIGITÁLICA)',
        beats: [
          {
            xCenter: 96,
            pOffset: -19,
            rAmp: 2,
            sAmp: -11,
            sWidth: 2.8,
            rPrimeAmp: 17,
            rPrimeOffset: 8.5,
            tAmp: -5,
          },
          {
            xCenter: 262,
            pOffset: -22,
            rAmp: 22,
            sAmp: -2,
            stMv: -8.5,
            stShape: 'digitalis',
            tAmp: 3,
          },
        ],
        callouts: [
          {
            id: 'tca_r',
            kind: 'point',
            x: 105,
            y: 47,
            label: 'R’ aVR >3mm',
            detail: 'Toxicidad por tricíclicos: R > 3 mm o R/S > 0.7 en aVR + QRS > 100 ms',
            color: 'coral',
            lx: 132,
            ly: 20,
          },
          {
            id: 'dig_scoop',
            kind: 'zone',
            x1: 268,
            x2: 294,
            yTop: 62,
            yBottom: 80,
            label: 'Cubeta cóncava',
            detail: 'Impregnación digitálica: descenso ST cóncavo ("bigote de Dalí") + QT corto',
            color: 'amber',
            labelPlacement: 'bottom',
          },
        ],
      };

    case 'tep':
      return {
        leadHeader: 'I (S1 PROFUNDA)',
        splitDividerX: 184,
        splitRightLabel: 'III (Q3 · T3 INV.) + V1–V4',
        beats: [
          { xCenter: 94, pOffset: -18, rAmp: 16, sAmp: -15, sWidth: 2.4, tAmp: 5.5 },
          {
            xCenter: 264,
            pOffset: -18,
            qAmp: -8.5,
            rAmp: 19,
            sAmp: -2,
            tAmp: -10,
            tSymmetric: true,
          },
        ],
        callouts: [
          {
            id: 'tep_s1',
            kind: 'point',
            x: 99,
            y: 79,
            label: 'S1',
            detail: 'S1 profunda en DI (componente de S1Q3T3 por sobrecarga derecha)',
            color: 'sky',
            lx: 122,
            ly: 92,
          },
          {
            id: 'tep_q3',
            kind: 'point',
            x: 260,
            y: 72,
            label: 'Q3',
            detail: 'Onda Q patológica en DIII (sin Q en DII)',
            color: 'amber',
            lx: 232,
            ly: 92,
          },
          {
            id: 'tep_t3',
            kind: 'point',
            x: 286,
            y: 74,
            label: 'T3 invertida',
            detail: 'T invertida en DIII y V1–V4 (signo más específico junto a taquicardia)',
            color: 'coral',
            lx: 312,
            ly: 92,
          },
        ],
      };

    case 'bajo_voltaje_taponamiento':
      return {
        leadHeader: 'BAJO VOLTAJE (<5mm / <10mm) + ALTERNANCIA ELÉCTRICA',
        beats: [
          { xCenter: 74, pOffset: -18, rAmp: 8.5, sAmp: -2.5, tAmp: 2.5 },
          { xCenter: 138, pOffset: -18, rAmp: 4.5, sAmp: -1.5, tAmp: 1.5 },
          { xCenter: 202, pOffset: -18, rAmp: 8.5, sAmp: -2.5, tAmp: 2.5 },
          { xCenter: 266, pOffset: -18, rAmp: 4.5, sAmp: -1.5, tAmp: 1.5 },
          { xCenter: 326, pOffset: -18, rAmp: 8.5, sAmp: -2.5, tAmp: 2.5 },
        ],
        callouts: [
          {
            id: 'bv_amp',
            kind: 'zone',
            x1: 66,
            x2: 84,
            yTop: 52,
            yBottom: 68,
            label: '< 5 mm',
            detail: 'QRS < 5 mm en todas las de miembros o < 10 mm en todas las precordiales',
            color: 'sky',
            labelPlacement: 'top',
          },
          {
            id: 'alt_hi',
            kind: 'point',
            x: 202,
            y: 55,
            label: 'QRS alto',
            detail: 'Oscilación pendular del corazón dentro del derrame pericárdico',
            color: 'amber',
            lx: 202,
            ly: 22,
          },
          {
            id: 'alt_lo',
            kind: 'point',
            x: 266,
            y: 59,
            label: 'QRS bajo',
            detail: 'Alternancia de amplitud latido a latido + taquicardia = Taponamiento',
            color: 'coral',
            lx: 274,
            ly: 90,
          },
        ],
      };

    case 'marcapasos_fallos':
      return {
        leadHeader: 'MARCAPASOS · CAPTURA OK vs FALLO DE CAPTURA / SENSADO',
        beats: [
          {
            xCenter: 72,
            pOffset: null,
            spikeAt: -8,
            spikeHeight: 24,
            rAmp: 18,
            rWidth: 4.5,
            sAmp: -12,
            tAmp: -6,
          },
          {
            xCenter: 256,
            pOffset: -20,
            rAmp: 22,
            sAmp: -4,
            tAmp: 7,
          },
        ],
        isolatedWaves: [
          { x: 146, amp: 24, width: 1, spikeOnly: true },
          { x: 282, amp: 24, width: 1, spikeOnly: true },
        ],
        callouts: [
          {
            id: 'pm_ok',
            kind: 'point',
            x: 64,
            y: 44,
            label: 'Captura OK',
            detail: 'Espiga seguida inmediatamente de QRS ancho despolarizado',
            color: 'emerald',
            lx: 68,
            ly: 18,
          },
          {
            id: 'pm_nocap',
            kind: 'x',
            x: 146,
            y: 56,
            label: 'Fallo captura',
            detail: 'Espiga entregada SIN complejo QRS ni onda P después (urgente si bradicardia)',
            color: 'coral',
            ly: 22,
          },
          {
            id: 'pm_nosense',
            kind: 'x',
            x: 282,
            y: 56,
            label: 'Fallo sensado',
            detail: 'No detecta latido propio y dispara sobre la onda T (riesgo R sobre T / FV)',
            color: 'amber',
            ly: 22,
          },
        ],
      };
  }
}

const PAPER_CALLOUT_COLORS: Record<
  CalloutColor,
  { stroke: string; fill: string; text: string; zone: string; pillBg: string }
> = {
  sky: {
    stroke: '#0284C7',
    fill: '#0284C7',
    text: '#0369A1',
    zone: 'rgba(2, 132, 199, 0.14)',
    pillBg: 'rgba(255, 255, 255, 0.94)',
  },
  amber: {
    stroke: '#B45309',
    fill: '#B45309',
    text: '#92400E',
    zone: 'rgba(180, 83, 9, 0.14)',
    pillBg: 'rgba(255, 255, 255, 0.94)',
  },
  coral: {
    stroke: '#C62832',
    fill: '#C62832',
    text: '#9F1239',
    zone: 'rgba(198, 40, 50, 0.15)',
    pillBg: 'rgba(255, 255, 255, 0.94)',
  },
  emerald: {
    stroke: '#047857',
    fill: '#047857',
    text: '#065F46',
    zone: 'rgba(4, 120, 87, 0.14)',
    pillBg: 'rgba(255, 255, 255, 0.94)',
  },
};

const WAVE_Y_OFFSET = 20;

interface PositionedCallout {
  callout: EcgCallout;
  placement: 'top' | 'bottom';
  pillX: number;
  pillW: number;
  targetX: number;
  targetY: number;
}

function layoutMarginCallouts(callouts: EcgCallout[]): PositionedCallout[] {
  const raw: PositionedCallout[] = callouts.map((c) => {
    const pillW = Math.max(44, Math.min(132, c.label.length * 4.45 + 18));
    if (c.kind === 'zone') {
      const placement = c.labelPlacement ?? 'top';
      const midX = (c.x1 + c.x2) / 2;
      return {
        callout: c,
        placement,
        pillX: midX,
        pillW,
        targetX: midX,
        targetY: placement === 'top' ? 31 : 127,
      };
    }
    if (c.kind === 'point') {
      const placement = (c.ly ?? (c.y > 58 ? 94 : 20)) < 58 ? 'top' : 'bottom';
      return {
        callout: c,
        placement,
        pillX: c.lx ?? c.x,
        pillW,
        targetX: c.x,
        targetY: c.y + WAVE_Y_OFFSET,
      };
    }
    const placement = (c.ly ?? 22) < 58 ? 'top' : 'bottom';
    return {
      callout: c,
      placement,
      pillX: c.x,
      pillW,
      targetX: c.x,
      targetY: c.y + WAVE_Y_OFFSET,
    };
  });

  const spreadGroup = (items: PositionedCallout[]) => {
    items.sort((a, b) => a.pillX - b.pillX);
    for (const item of items) {
      item.pillX = Math.max(item.pillW / 2 + 4, Math.min(356 - item.pillW / 2, item.pillX));
    }
    for (let i = 1; i < items.length; i += 1) {
      const prev = items[i - 1];
      const curr = items[i];
      const minCenter = prev.pillX + prev.pillW / 2 + 4 + curr.pillW / 2;
      if (curr.pillX < minCenter) {
        curr.pillX = minCenter;
      }
    }
    if (items.length > 0) {
      const last = items[items.length - 1];
      const maxLast = 356 - last.pillW / 2;
      if (last.pillX > maxLast) {
        last.pillX = maxLast;
        for (let i = items.length - 2; i >= 0; i -= 1) {
          const next = items[i + 1];
          const curr = items[i];
          const maxCenter = next.pillX - next.pillW / 2 - 4 - curr.pillW / 2;
          if (curr.pillX > maxCenter) {
            curr.pillX = Math.max(curr.pillW / 2 + 4, maxCenter);
          }
        }
      }
    }
  };

  const topItems = raw.filter((item) => item.placement === 'top');
  const bottomItems = raw.filter((item) => item.placement === 'bottom');
  spreadGroup(topItems);
  spreadGroup(bottomItems);

  return raw;
}

export const AnnotatedEcgDiagram: React.FC<{
  kind: CriteriaDiagramId;
  compact?: boolean;
}> = ({ kind, compact = false }) => {
  const [activeCalloutId, setActiveCalloutId] = useState<string | null>(null);

  const spec = useMemo(() => getDiagramSpec(kind), [kind]);

  const { paths, spikes } = useMemo(() => {
    const seed = kind.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 11);
    if (spec.splitDividerX) {
      const left = buildStripPath(spec, 30, spec.splitDividerX - 4, seed);
      const right = buildStripPath(spec, spec.splitDividerX + 6, 354, seed + 29);
      return {
        paths: [left.d, right.d],
        spikes: [...left.spikes, ...right.spikes],
      };
    }
    const full = buildStripPath(spec, 30, 354, seed);
    return { paths: [full.d], spikes: full.spikes };
  }, [kind, spec]);

  const positionedCallouts = useMemo(
    () => layoutMarginCallouts(spec.callouts),
    [spec.callouts]
  );

  // Authentic clinical ECG paper palette (aligned with ecgCanvasTheme PAPER_PALETTE)
  const bg = '#FFF6F5';
  const minorGrid = 'rgba(220, 62, 62, 0.21)';
  const majorGrid = 'rgba(190, 32, 32, 0.43)';
  const traceColor = '#111827';
  const headerText = '#4B5563';
  const paletteMap = PAPER_CALLOUT_COLORS;
  const baseY = spec.baselineY ?? 64;
  const patternPrefix = `ecg_paper_grid_${kind}`;
  const gridOffsetY = (baseY + WAVE_Y_OFFSET) % 15;

  return (
    <div className="space-y-1.5">
      <div className="rounded-lg border border-[#D8A39D] bg-[#FFF6F5] overflow-hidden shadow-inner">
        <svg
          viewBox="0 0 360 152"
          className={`w-full block ${compact ? 'h-[112px]' : 'h-[154px] sm:h-[168px]'}`}
          role="img"
          aria-label={`Electrocardiograma comentado en papel: ${spec.leadHeader}`}
        >
          <defs>
            <pattern id={`${patternPrefix}_minor`} width="3" height="3" patternUnits="userSpaceOnUse">
              <path d="M 3 0 L 0 0 0 3" fill="none" stroke={minorGrid} strokeWidth="0.45" />
            </pattern>
            <pattern
              id={`${patternPrefix}_major`}
              width="15"
              height="15"
              patternUnits="userSpaceOnUse"
              patternTransform={`translate(10, ${gridOffsetY})`}
            >
              <rect width="15" height="15" fill={`url(#${patternPrefix}_minor)`} />
              <path d="M 15 0 L 0 0 0 15" fill="none" stroke={majorGrid} strokeWidth="0.75" />
            </pattern>
          </defs>

          {/* Calibrated 1mm (3px) / 5mm (15px) pink ECG millimeter paper aligned to baseline */}
          <rect width="360" height="152" fill={bg} />
          <rect width="360" height="152" fill={`url(#${patternPrefix}_major)`} />

          {/* Whisper-soft zone tint bands behind waveform (no border cutting across trace) */}
          {positionedCallouts
            .filter((p) => p.callout.kind === 'zone')
            .map((p) => {
              const z = p.callout as EcgZoneCallout;
              const col = paletteMap[z.color];
              const isFocus = activeCalloutId === z.id;
              return (
                <rect
                  key={`band_${z.id}`}
                  x={z.x1}
                  y={34}
                  width={Math.max(4, z.x2 - z.x1)}
                  height={92}
                  rx="2"
                  fill={col.zone}
                  fillOpacity={isFocus ? 1 : 0.42}
                />
              );
            })}

          {/* Split divider if comparative dual-lead strip */}
          {spec.splitDividerX && (
            <>
              <line
                x1={spec.splitDividerX}
                y1="14"
                x2={spec.splitDividerX}
                y2="146"
                stroke="rgba(185, 28, 28, 0.36)"
                strokeWidth="1.05"
                strokeDasharray="3 3"
              />
              {spec.splitRightLabel && (
                <text
                  x={spec.splitDividerX + 6}
                  y="10.5"
                  fill={headerText}
                  fontSize="7.2"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {spec.splitRightLabel}
                </text>
              )}
            </>
          )}

          {/* Lead label header */}
          <text
            x="6"
            y="10.5"
            fill={headerText}
            fontSize="7.2"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
          >
            {spec.leadHeader}
          </text>

          {/* Leader lines behind the ECG trace so black ink stays 100% crisp */}
          {positionedCallouts
            .filter((p) => p.callout.kind !== 'zone')
            .map((p) => {
              const c = p.callout as EcgPointCallout | EcgXCallout;
              const col = paletteMap[c.color ?? 'coral'];
              const isFocus = activeCalloutId === c.id;
              const startY = p.placement === 'top' ? 27 : 133;
              const dx = p.targetX - p.pillX;
              const dy = p.targetY - startY;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;
              const stopDist = Math.max(0, dist - 5.2);
              const endX = p.pillX + ux * stopDist;
              const endY = startY + uy * stopDist;

              return (
                <line
                  key={`line_${c.id}`}
                  x1={p.pillX}
                  y1={startY}
                  x2={endX}
                  y2={endY}
                  stroke={col.stroke}
                  strokeWidth={isFocus ? 1.35 : 0.9}
                  strokeDasharray={c.kind === 'x' ? '2.5 2' : '2 1.8'}
                  strokeOpacity={isFocus ? 1 : 0.85}
                />
              );
            })}

          {/* Unobstructed high-resolution ECG waveform band */}
          <g transform={`translate(0, ${WAVE_Y_OFFSET})`}>
            {/* Standard calibrated 1.0 mV (30px = 10mm) x 200 ms (15px = 5mm) pulse */}
            {spec.showCalPulse !== false && (
              <path
                d={`M4 ${baseY} L10 ${baseY} L10 ${baseY - 30} L25 ${baseY - 30} L25 ${baseY} L30 ${baseY}`}
                fill="none"
                stroke={traceColor}
                strokeWidth="1.05"
                opacity="0.92"
              />
            )}

            {/* Pacemaker spikes */}
            {spikes.map((sp, i) => (
              <line
                key={i}
                x1={sp.x}
                y1={sp.y1}
                x2={sp.x}
                y2={sp.y2}
                stroke="#1D4ED8"
                strokeWidth="1.15"
                strokeLinecap="round"
              />
            ))}

            {/* Razor-sharp clinical thermal paper ECG trace */}
            {paths.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke={traceColor}
                strokeWidth="1.05"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Non-occluding arrowheads (stop 4.2px shy of wave), external brackets & margin pills */}
          {positionedCallouts.map((p) => {
            const c = p.callout;
            const isFocus = activeCalloutId === c.id;
            const pillY = p.placement === 'top' ? 14.5 : 133;
            const pillH = 12;
            const pillLeft = p.pillX - p.pillW / 2;

            if (c.kind === 'zone') {
              const col = paletteMap[c.color];
              const bracketY = p.placement === 'top' ? 30.5 : 128;
              const tickY = p.placement === 'top' ? 33 : 125.5;
              const midX = (c.x1 + c.x2) / 2;
              const stemFromY = p.placement === 'top' ? pillY + pillH : pillY;
              return (
                <g
                  key={c.id}
                  onMouseEnter={() => setActiveCalloutId(c.id)}
                  onMouseLeave={() => setActiveCalloutId(null)}
                  className="cursor-pointer"
                >
                  {/* External caliper bracket */}
                  <path
                    d={`M${c.x1} ${tickY} L${c.x1} ${bracketY} L${c.x2} ${bracketY} L${c.x2} ${tickY}`}
                    fill="none"
                    stroke={col.stroke}
                    strokeWidth={isFocus ? 1.55 : 1.15}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Connector from bracket midpoint to pill if shifted */}
                  <line
                    x1={midX}
                    y1={bracketY}
                    x2={p.pillX}
                    y2={stemFromY}
                    stroke={col.stroke}
                    strokeWidth="0.9"
                  />
                  {/* Margin pill */}
                  <rect
                    x={pillLeft}
                    y={pillY}
                    width={p.pillW}
                    height={pillH}
                    rx="3"
                    fill={col.pillBg}
                    stroke={col.stroke}
                    strokeWidth={isFocus ? 1.35 : 0.85}
                  />
                  <rect
                    x={pillLeft + 4}
                    y={pillY + 3}
                    width="3"
                    height="6"
                    rx="0.8"
                    fill={col.fill}
                  />
                  <text
                    x={pillLeft + 9.5}
                    y={pillY + 8.3}
                    fill={col.text}
                    fontSize="6.7"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {c.label}
                  </text>
                </g>
              );
            }

            const col = paletteMap[c.color ?? 'coral'];
            const startY = p.placement === 'top' ? pillY + pillH : pillY;
            const dx = p.targetX - p.pillX;
            const dy = p.targetY - startY;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;

            // Arrowhead tip stops 4.0px short of the waveform so zero ink is covered
            const tipX = p.targetX - ux * 4.0;
            const tipY = p.targetY - uy * 4.0;
            const baseAx = tipX - ux * 4.2;
            const baseAy = tipY - uy * 4.2;
            const px = -uy * 2.3;
            const py = ux * 2.3;

            // For 'x' callouts, place mini X cleanly along the shaft 10.5px away from the wave
            const xMarkX = p.targetX - ux * 10.5;
            const xMarkY = p.targetY - uy * 10.5;

            return (
              <g
                key={c.id}
                onMouseEnter={() => setActiveCalloutId(c.id)}
                onMouseLeave={() => setActiveCalloutId(null)}
                className="cursor-pointer"
              >
                {/* Hollow focus ring only when hovered/selected (never hides ink) */}
                {isFocus && (
                  <circle
                    cx={p.targetX}
                    cy={p.targetY}
                    r="5"
                    fill="none"
                    stroke={col.stroke}
                    strokeWidth="1.25"
                    strokeDasharray="2 1.5"
                  />
                )}

                {/* Precision arrowhead */}
                <polygon
                  points={`${tipX.toFixed(1)},${tipY.toFixed(1)} ${(baseAx + px).toFixed(1)},${(baseAy + py).toFixed(1)} ${(baseAx - px).toFixed(1)},${(baseAy - py).toFixed(1)}`}
                  fill={col.fill}
                />

                {/* Offset mini X marker hovering in clear paper space */}
                {c.kind === 'x' && (
                  <g>
                    <path
                      d={`M${xMarkX - 2.6} ${xMarkY - 2.6} L${xMarkX + 2.6} ${xMarkY + 2.6} M${xMarkX + 2.6} ${xMarkY - 2.6} L${xMarkX - 2.6} ${xMarkY + 2.6}`}
                      stroke="#FFF6F5"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M${xMarkX - 2.6} ${xMarkY - 2.6} L${xMarkX + 2.6} ${xMarkY + 2.6} M${xMarkX + 2.6} ${xMarkY - 2.6} L${xMarkX - 2.6} ${xMarkY + 2.6}`}
                      stroke={col.stroke}
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Margin badge */}
                <rect
                  x={pillLeft}
                  y={pillY}
                  width={p.pillW}
                  height={pillH}
                  rx="3"
                  fill={col.pillBg}
                  stroke={col.stroke}
                  strokeWidth={isFocus ? 1.35 : 0.85}
                />
                {c.kind === 'point' ? (
                  <circle cx={pillLeft + 5.5} cy={pillY + 6} r="2.2" fill={col.fill} />
                ) : (
                  <path
                    d={`M${pillLeft + 3.8} ${pillY + 4} L${pillLeft + 7.2} ${pillY + 8} M${pillLeft + 7.2} ${pillY + 4} L${pillLeft + 3.8} ${pillY + 8}`}
                    stroke={col.stroke}
                    strokeWidth="1.35"
                    strokeLinecap="round"
                  />
                )}
                <text
                  x={pillLeft + 10}
                  y={pillY + 8.3}
                  fill={col.text}
                  fontSize="6.7"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {c.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Concise "Qué ver en este electro" callout bar */}
      <div className="flex flex-wrap gap-1.5">
        {spec.callouts.map((c) => {
          const active = activeCalloutId === c.id;
          const badgeBorder =
            c.color === 'coral'
              ? 'border-[#E34F55]/40 bg-[#E34F55]/10 text-[#EDF4FC]'
              : c.color === 'amber'
                ? 'border-[#E5B85C]/40 bg-[#E5B85C]/10 text-[#EDF4FC]'
                : c.color === 'emerald'
                  ? 'border-[#20D69A]/40 bg-[#20D69A]/10 text-[#EDF4FC]'
                  : 'border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#EDF4FC]';
          const symbolColor =
            c.color === 'coral'
              ? 'text-[#E34F55]'
              : c.color === 'amber'
                ? 'text-[#E5B85C]'
                : c.color === 'emerald'
                  ? 'text-[#20D69A]'
                  : 'text-[#38BDF8]';
          const symbol = c.kind === 'zone' ? '▮' : c.kind === 'x' ? '✕' : '●';
          return (
            <button
              key={c.id}
              type="button"
              onMouseEnter={() => setActiveCalloutId(c.id)}
              onMouseLeave={() => setActiveCalloutId(null)}
              onClick={() => setActiveCalloutId((prev) => (prev === c.id ? null : c.id))}
              title={c.detail}
              className={`text-left px-2 py-1 rounded-md border text-[10.5px] leading-snug transition-colors ${badgeBorder} ${
                active ? 'ring-1 ring-[#38BDF8]' : ''
              }`}
            >
              <span className={`font-bold mr-1 ${symbolColor}`}>{symbol}</span>
              <span className="font-semibold">{c.label}</span>
              {!compact && (
                <>
                  <span>: </span>
                  <span className="text-[#CBD9EC]">{c.detail}</span>
                </>
              )}
            </button>
          );
        })}
      </div>

      {compact && activeCalloutId && (
        <div className="rounded-md border border-[#24344D] bg-[#0B1220] px-2 py-1 text-[10px] text-[#CBD9EC] leading-snug">
          {spec.callouts.find((c) => c.id === activeCalloutId)?.detail}
        </div>
      )}
    </div>
  );
};
