export interface StrokePoint {
  x: number;
  y: number;
  t?: number;
}

export interface StrokeBBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  diag: number;
}

export interface RecentStrokeHint {
  bbox: StrokeBBox;
  timestamp: number;
  kind?: BeautifiedStrokeKind;
  tool?: 'pen' | 'highlighter';
  start?: StrokePoint;
  end?: StrokePoint;
  isShading?: boolean;
}

export type BeautifiedStrokeKind =
  | 'line'
  | 'polyline'
  | 'circle'
  | 'ellipse'
  | 'arc'
  | 'handwriting'
  | 'raw';

export interface BeautifyStrokeOptions {
  tool: 'pen' | 'highlighter';
  viewScale: number;
  recentStrokes?: RecentStrokeHint[];
  nowMs?: number;
  strokeStartMs?: number;
  releaseMs?: number;
  lastMoveMs?: number;
}

export interface BeautifyStrokeResult {
  points: StrokePoint[];
  kind: BeautifiedStrokeKind;
  bbox: StrokeBBox;
  label: string;
  isShading?: boolean;
}

export function computeStrokeBBox(pts: StrokePoint[]): StrokeBBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0, diag: 0 };
  }
  const width = maxX - minX;
  const height = maxY - minY;
  return { minX, minY, maxX, maxY, width, height, diag: Math.hypot(width, height) };
}

function polylineLength(pts: StrokePoint[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

function resampleByArcLength(pts: StrokePoint[], count: number): StrokePoint[] {
  if (pts.length <= 1 || count <= 1) return pts.map((p) => ({ ...p }));
  const cum: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  const total = cum[cum.length - 1];
  if (total < 1e-4) return [pts[0], pts[pts.length - 1]];

  const out: StrokePoint[] = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const target = (k / (count - 1)) * total;
    while (j < cum.length - 2 && cum[j + 1] < target) j++;
    const segLen = cum[j + 1] - cum[j];
    const t = segLen > 1e-6 ? (target - cum[j]) / segLen : 0;
    out.push({
      x: pts[j].x + (pts[j + 1].x - pts[j].x) * t,
      y: pts[j].y + (pts[j + 1].y - pts[j].y) * t,
    });
  }
  return out;
}

function perpendicularDistance(p: StrokePoint, a: StrokePoint, b: StrokePoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs(dx * (a.y - p.y) - (a.x - p.x) * dy) / len;
}

function rdpSimplify(pts: StrokePoint[], epsilon: number): StrokePoint[] {
  if (pts.length <= 2) return pts.map((p) => ({ ...p }));
  let maxDist = 0;
  let index = 0;
  const first = pts[0];
  const last = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpendicularDistance(pts[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(pts.slice(0, index + 1), epsilon);
    const right = rdpSimplify(pts.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [{ ...first }, { ...last }];
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function computeTurningStats(pts: StrokePoint[]): {
  netAngle: number;
  absAngle: number;
  sharpCorners: number;
  inflections: number;
} {
  if (pts.length < 3) {
    return { netAngle: 0, absAngle: 0, sharpCorners: 0, inflections: 0 };
  }
  let netAngle = 0;
  let absAngle = 0;
  let sharpCorners = 0;
  let inflections = 0;
  let prevSign = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const dx1 = pts[i].x - pts[i - 1].x;
    const dy1 = pts[i].y - pts[i - 1].y;
    const dx2 = pts[i + 1].x - pts[i].x;
    const dy2 = pts[i + 1].y - pts[i].y;
    if (Math.hypot(dx1, dy1) < 1e-4 || Math.hypot(dx2, dy2) < 1e-4) continue;
    const dTheta = normalizeAngle(Math.atan2(dy2, dx2) - Math.atan2(dy1, dx1));
    netAngle += dTheta;
    absAngle += Math.abs(dTheta);
    if (Math.abs(dTheta) >= 0.72) sharpCorners++;
    if (Math.abs(dTheta) >= 0.28) {
      const sign = dTheta > 0 ? 1 : -1;
      if (prevSign !== 0 && sign !== prevSign) {
        inflections++;
      }
      prevSign = sign;
    }
  }
  return { netAngle, absAngle, sharpCorners, inflections };
}

function bboxGap(a: StrokeBBox, b: StrokeBBox): number {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dy = Math.max(0, a.minY - b.maxY, b.minY - a.maxY);
  return Math.hypot(dx, dy);
}

function bboxesOverlap(a: StrokeBBox, b: StrokeBBox, padWorld = 0): boolean {
  return (
    a.minX - padWorld <= b.maxX &&
    a.maxX + padWorld >= b.minX &&
    a.minY - padWorld <= b.maxY &&
    a.maxY + padWorld >= b.minY
  );
}

function bboxOverlapRatio(a: StrokeBBox, b: StrokeBBox): number {
  const ix = Math.max(0, Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX));
  const iy = Math.max(0, Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY));
  const inter = ix * iy;
  if (inter <= 0) return 0;
  const areaA = Math.max(1, a.width * a.height);
  const areaB = Math.max(1, b.width * b.height);
  return inter / Math.min(areaA, areaB);
}

function undirectedOrientDiff(aRad: number, bRad: number): number {
  let d = Math.abs(aRad - bRad) % Math.PI;
  if (d > Math.PI / 2) d = Math.PI - d;
  return d;
}

/**
 * Detects intentional single-stroke shading/scribbling (back-and-forth zigzags,
 * multi-loop fill scribbles, or dense repeated passes inside one region).
 */
function isSingleStrokeShadingScribble(
  rawPoints: StrokePoint[],
  bbox: StrokeBBox,
  scale: number,
  polyLen: number,
  turnStats: { netAngle: number; absAngle: number; sharpCorners: number; inflections: number }
): boolean {
  const screenDiag = bbox.diag * scale;
  if (rawPoints.length < 4 || screenDiag < 12) return false;

  const densityRatio = polyLen / Math.max(1e-4, bbox.diag);

  // Multi-turn spiral/loop shading (>= 1.45 revolutions)
  if (Math.abs(turnStats.netAngle) >= Math.PI * 2.9) return true;
  if (turnStats.absAngle >= Math.PI * 3.4 && densityRatio >= 3.6) return true;

  // Heavy dense ink scribble inside a bounded area
  if (densityRatio >= 4.2 && screenDiag >= 18 && turnStats.absAngle >= 5.5) return true;

  // Macro back-and-forth reversal count (resistant to tiny sensor jitter)
  const minMacroSegWorld = Math.max(3.5 / scale, Math.min(16 / scale, bbox.diag * 0.045));
  const vecs: Array<{ dx: number; dy: number; len: number }> = [];
  let anchor = rawPoints[0];
  for (let i = 1; i < rawPoints.length; i++) {
    const dx = rawPoints[i].x - anchor.x;
    const dy = rawPoints[i].y - anchor.y;
    const len = Math.hypot(dx, dy);
    if (len >= minMacroSegWorld) {
      vecs.push({ dx, dy, len });
      anchor = rawPoints[i];
    }
  }
  if (vecs.length > 0) {
    const tailDx = rawPoints[rawPoints.length - 1].x - anchor.x;
    const tailDy = rawPoints[rawPoints.length - 1].y - anchor.y;
    const tailLen = Math.hypot(tailDx, tailDy);
    if (tailLen >= minMacroSegWorld * 0.55) {
      vecs.push({ dx: tailDx, dy: tailDy, len: tailLen });
    }
  }

  let macroReversals = 0;
  for (let i = 1; i < vecs.length; i++) {
    const a = vecs[i - 1];
    const b = vecs[i];
    const cosTheta = (a.dx * b.dx + a.dy * b.dy) / (a.len * b.len);
    if (cosTheta <= -0.25) {
      macroReversals++;
    }
  }

  if (macroReversals >= 6) return true;
  if (macroReversals >= 4 && densityRatio >= 2.85) return true;

  if (macroReversals >= 3 && densityRatio >= 3.0) {
    let totalAbsDx = 0;
    let totalAbsDy = 0;
    for (let i = 1; i < rawPoints.length; i++) {
      totalAbsDx += Math.abs(rawPoints[i].x - rawPoints[i - 1].x);
      totalAbsDy += Math.abs(rawPoints[i].y - rawPoints[i - 1].y);
    }
    const xPassFactor = totalAbsDx / Math.max(4 / scale, bbox.width);
    const yPassFactor = totalAbsDy / Math.max(4 / scale, bbox.height);
    if (Math.min(xPassFactor, yPassFactor) >= 1.85) return true;
  }

  return false;
}

/**
 * Detects deliberate multi-stroke shading / hatching ("rayando múltiples veces para sombrear"):
 * - Continuation right over/beside an active shading zone
 * - Rapid back-and-forth strokes directly overlapping in opposite/parallel directions
 * - Cross-hatching or repeated overlapping strokes in the same patch
 * - 3+ tightly spaced parallel hatching strokes (excluding short perpendicular-spine letters like 'E')
 * - Dense 5+ rapid strokes clustered in the exact same small/medium patch
 */
function isMultiStrokeShadingPattern(
  rawPoints: StrokePoint[],
  bbox: StrokeBBox,
  scale: number,
  recentStrokes: RecentStrokeHint[] | undefined,
  nowMs: number
): boolean {
  if (!recentStrokes || recentStrokes.length === 0 || rawPoints.length < 2) return false;

  const recentPen = recentStrokes.filter(
    (h) => (!h.tool || h.tool === 'pen') && nowMs - h.timestamp <= 3600
  );
  if (recentPen.length === 0) return false;

  const start = rawPoints[0];
  const end = rawPoints[rawPoints.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const chord = Math.hypot(dx, dy);
  const chordPx = chord * scale;
  const angle = Math.atan2(dy, dx);
  const screenDiag = bbox.diag * scale;
  const cx = (bbox.minX + bbox.maxX) / 2;
  const cy = (bbox.minY + bbox.maxY) / 2;
  const padWorld = 6 / scale;

  // 1. Continuation of an already-detected shading zone right nearby
  for (let i = recentPen.length - 1; i >= 0; i--) {
    const h = recentPen[i];
    if (
      h.isShading &&
      nowMs - h.timestamp <= 2800 &&
      bboxGap(bbox, h.bbox) * scale <= Math.max(30, Math.min(72, screenDiag * 0.65))
    ) {
      return true;
    }
  }

  // Gather nearby & overlapping strokes
  const overlapping: RecentStrokeHint[] = [];
  const parallelNearby: RecentStrokeHint[] = [];
  const tightCluster: RecentStrokeHint[] = [];

  for (let i = 0; i < recentPen.length; i++) {
    const h = recentPen[i];
    const ageMs = nowMs - h.timestamp;
    const gapPx = bboxGap(bbox, h.bbox) * scale;
    const hCx = (h.bbox.minX + h.bbox.maxX) / 2;
    const hCy = (h.bbox.minY + h.bbox.maxY) / 2;
    const centroidDistPx = Math.hypot(cx - hCx, cy - hCy) * scale;

    if (gapPx <= 22 && centroidDistPx <= Math.max(52, screenDiag * 1.15)) {
      tightCluster.push(h);
    }

    const overlaps = bboxesOverlap(bbox, h.bbox, padWorld);
    if (overlaps) {
      overlapping.push(h);

      // Immediate rapid back-and-forth double scrub directly on top of the previous stroke
      if (ageMs <= 1300 && h.start && h.end && chordPx >= 14) {
        const hdx = h.end.x - h.start.x;
        const hdy = h.end.y - h.start.y;
        const hChord = Math.hypot(hdx, hdy);
        const hChordPx = hChord * scale;
        if (hChordPx >= 14 && Math.min(chord, hChord) / Math.max(chord, hChord) >= 0.4) {
          const dotCos = (dx * hdx + dy * hdy) / (chord * hChord);
          const overlapFrac = bboxOverlapRatio(bbox, h.bbox);
          if (
            (dotCos <= -0.58 && (overlapFrac >= 0.3 || centroidDistPx <= 20)) ||
            (Math.abs(dotCos) >= 0.9 && centroidDistPx <= 14 && overlapFrac >= 0.35)
          ) {
            return true;
          }
        }
      }
    }

    // Parallel hatching check (e.g., ///, \\\, ---, ||| strokes close together)
    if (
      ageMs <= 3200 &&
      h.start &&
      h.end &&
      chordPx >= 12 &&
      gapPx <= 28 &&
      centroidDistPx <= Math.max(46, screenDiag * 0.95)
    ) {
      const hdx = h.end.x - h.start.x;
      const hdy = h.end.y - h.start.y;
      const hChord = Math.hypot(hdx, hdy);
      if (
        hChord * scale >= 12 &&
        Math.min(chord, hChord) / Math.max(chord, hChord) >= 0.42
      ) {
        const hAngle = Math.atan2(hdy, hdx);
        if (undirectedOrientDiff(angle, hAngle) <= 0.48) {
          parallelNearby.push(h);
        }
      }
    }
  }

  // 2. Heavy overlapping fill / cross-hatching (>= 4 strokes overlapping in the same box)
  if (overlapping.length >= 3) return true;

  // 3+ strokes overlapping where prior strokes also overlap each other or aren't perpendicular ('H' safe)
  if (overlapping.length >= 2 && chordPx >= 14) {
    let nonPerpCount = 0;
    let mutuallyOverlapping = false;
    for (let i = 0; i < overlapping.length; i++) {
      const hi = overlapping[i];
      if (hi.start && hi.end) {
        const hdx = hi.end.x - hi.start.x;
        const hdy = hi.end.y - hi.start.y;
        const hLen = Math.hypot(hdx, hdy);
        if (hLen * scale >= 10) {
          if (undirectedOrientDiff(angle, Math.atan2(hdy, hdx)) <= 0.65) {
            nonPerpCount++;
          }
        }
      }
      for (let j = i + 1; j < overlapping.length; j++) {
        if (bboxesOverlap(overlapping[i].bbox, overlapping[j].bbox, padWorld)) {
          mutuallyOverlapping = true;
        }
      }
    }
    if (nonPerpCount >= 2 || (mutuallyOverlapping && overlapping.length >= 2)) {
      return true;
    }
  }

  // 3. Parallel hatching (3rd+ closely spaced parallel stroke, or 4th+ in wider cluster)
  if (parallelNearby.length >= 3) return true;
  if (parallelNearby.length === 2) {
    // Check if the last 2 consecutive strokes were parallel (e.g., ///) and check against small 'E' glyph
    const lastTwo = recentPen.slice(-2);
    const lastTwoAreParallel =
      lastTwo.length === 2 && parallelNearby.includes(lastTwo[0]) && parallelNearby.includes(lastTwo[1]);
    if (lastTwoAreParallel) {
      const hasSmallPerpendicularSpine =
        bbox.height * scale <= 70 &&
        recentPen.some((h) => {
          if (!h.start || !h.end) return false;
          const hdx = h.end.x - h.start.x;
          const hdy = h.end.y - h.start.y;
          if (Math.hypot(hdx, hdy) * scale < 14) return false;
          const isPerp = undirectedOrientDiff(angle, Math.atan2(hdy, hdx)) >= 1.05;
          return isPerp && bboxesOverlap(bbox, h.bbox, padWorld * 1.5);
        });
      if (!hasSmallPerpendicularSpine) return true;
    }
  }

  // 4. Dense random scribble cluster (5th+ stroke inside the exact same tight patch)
  if (tightCluster.length >= 4) return true;

  return false;
}

/**
 * Calligraphic handwriting stylizer:
 * - Resamples evenly to remove velocity clumps
 * - Preserves true structural letter corners (A, E, F, H, K, L, M, N, T, V, W, Z, 2, 4, 7)
 * - Straightens straight letter stems slightly for crisp legibility
 * - Runs Taubin anti-shrinkage curve fairing on curved letter arcs (S, C, O, P, R, B, a, e, s, 8)
 */
function stylizeHandwritingPoints(pts: StrokePoint[], viewScale: number): StrokePoint[] {
  if (pts.length <= 3) return pts.map((p) => ({ ...p }));
  const scale = Math.max(0.15, viewScale);
  const totalLen = polylineLength(pts);
  const stepWorld = Math.max(0.7, 3.2 / scale);
  const count = Math.max(6, Math.min(220, Math.round(totalLen / stepWorld) + 1));
  const resampled = resampleByArcLength(pts, count);
  if (resampled.length <= 4) return resampled;

  // Detect true structural corners using a +-2 point tangent window to ignore micro-tremor
  const cornerIndices: number[] = [0];
  const win = resampled.length >= 12 ? 2 : 1;
  for (let i = win; i < resampled.length - win; i++) {
    const a = resampled[i - win];
    const b = resampled[i];
    const c = resampled[i + win];
    const v1x = b.x - a.x;
    const v1y = b.y - a.y;
    const v2x = c.x - b.x;
    const v2y = c.y - b.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 > 1e-4 && l2 > 1e-4) {
      const dot = (v1x * v2x + v1y * v2y) / (l1 * l2);
      const turn = Math.acos(Math.max(-1, Math.min(1, dot)));
      if (turn >= 0.72) {
        const lastCorner = cornerIndices[cornerIndices.length - 1];
        if (i - lastCorner >= 3) {
          cornerIndices.push(i);
        }
      }
    }
  }
  if (cornerIndices[cornerIndices.length - 1] !== resampled.length - 1) {
    cornerIndices.push(resampled.length - 1);
  }

  const stylized: StrokePoint[] = [];

  for (let s = 0; s < cornerIndices.length - 1; s++) {
    const startIdx = cornerIndices[s];
    const endIdx = cornerIndices[s + 1];
    const seg = resampled.slice(startIdx, endIdx + 1).map((p) => ({ ...p }));

    if (seg.length >= 3) {
      const segStart = seg[0];
      const segEnd = seg[seg.length - 1];
      const segChord = Math.hypot(segEnd.x - segStart.x, segEnd.y - segStart.y);
      const segLen = polylineLength(seg);
      let maxDev = 0;
      for (let k = 1; k < seg.length - 1; k++) {
        maxDev = Math.max(maxDev, perpendicularDistance(seg[k], segStart, segEnd));
      }
      const segStraight = segLen > 1e-4 ? segChord / segLen : 0;

      // Straighten crisp letter stems/bars (I, T, H, L, A, 7, 1) without snapping diagonally distorted curves
      if (
        segChord * scale >= 10 &&
        segStraight >= 0.955 &&
        maxDev * scale <= Math.max(3.2, segChord * scale * 0.075)
      ) {
        const [snappedA, snappedB] = snapStraightSegment(segStart, segEnd);
        for (let k = 0; k < seg.length; k++) {
          const t = k / (seg.length - 1);
          const lx = snappedA.x + (snappedB.x - snappedA.x) * t;
          const ly = snappedA.y + (snappedB.y - snappedA.y) * t;
          seg[k] = {
            x: seg[k].x * 0.15 + lx * 0.85,
            y: seg[k].y * 0.15 + ly * 0.85,
          };
        }
      } else {
        // Taubin bi-phase smoothing: eliminates wobble while preserving loop volume (zero shrinkage)
        const taubinStep = (arr: StrokePoint[], factor: number): StrokePoint[] => {
          const next = arr.map((p) => ({ ...p }));
          for (let i = 1; i < arr.length - 1; i++) {
            const avgX = 0.5 * (arr[i - 1].x + arr[i + 1].x);
            const avgY = 0.5 * (arr[i - 1].y + arr[i + 1].y);
            next[i] = {
              x: arr[i].x + factor * (avgX - arr[i].x),
              y: arr[i].y + factor * (avgY - arr[i].y),
            };
          }
          return next;
        };

        let cur = seg;
        for (let pass = 0; pass < 6; pass++) {
          cur = taubinStep(cur, 0.48);
          cur = taubinStep(cur, -0.495);
        }
        // Gentle final polish
        cur = taubinStep(cur, 0.24);
        for (let k = 0; k < seg.length; k++) seg[k] = cur[k];
      }
    }

    if (s === 0) {
      stylized.push(...seg);
    } else {
      // Duplicate corner slightly around vertex so quadraticCurveTo keeps a crisp letter corner
      const prevEnd = stylized[stylized.length - 1];
      const nextPt = seg[1] ?? seg[0];
      const d1 = Math.hypot(seg[0].x - prevEnd.x, seg[0].y - prevEnd.y);
      const d2 = Math.hypot(nextPt.x - seg[0].x, nextPt.y - seg[0].y);
      if (d1 > 0.4 && d2 > 0.4) {
        stylized.push({ ...seg[0] });
      }
      stylized.push(...seg.slice(1));
    }
  }

  return stylized;
}

/** Smooths open curved strokes (rounded arcs, curved brackets, C/U shapes) */
function smoothOpenArc(pts: StrokePoint[], viewScale: number): StrokePoint[] {
  if (pts.length <= 3) return pts.map((p) => ({ ...p }));
  const totalLen = polylineLength(pts);
  const stepWorld = Math.max(1.2, 6.0 / Math.max(0.15, viewScale));
  const targetCount = Math.max(12, Math.min(72, Math.round(totalLen / stepWorld) + 1));
  let cur = resampleByArcLength(pts, targetCount);

  for (let pass = 0; pass < 4; pass++) {
    const next: StrokePoint[] = [{ ...cur[0] }];
    for (let i = 1; i < cur.length - 1; i++) {
      next.push({
        x: cur[i - 1].x * 0.25 + cur[i].x * 0.5 + cur[i + 1].x * 0.25,
        y: cur[i - 1].y * 0.25 + cur[i].y * 0.5 + cur[i + 1].y * 0.25,
      });
    }
    next.push({ ...cur[cur.length - 1] });
    cur = next;
  }
  return cur;
}

function snapStraightSegment(p0: StrokePoint, p1: StrokePoint): [StrokePoint, StrokePoint] {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return [{ ...p0 }, { ...p1 }];

  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const absAngle = Math.abs(angleDeg);
  if (absAngle <= 5.5 || Math.abs(180 - absAngle) <= 5.5) {
    const avgY = (p0.y + p1.y) / 2;
    return [
      { x: p0.x, y: avgY },
      { x: p1.x, y: avgY },
    ];
  }
  if (Math.abs(90 - absAngle) <= 5.5) {
    const avgX = (p0.x + p1.x) / 2;
    return [
      { x: avgX, y: p0.y },
      { x: avgX, y: p1.y },
    ];
  }
  return [{ ...p0 }, { ...p1 }];
}

/** Inserts tight collinear anchor points around interior vertices so quadraticCurveTo keeps sharp corners */
function sharpenPolylineVertices(verts: StrokePoint[], closed = false): StrokePoint[] {
  if (verts.length <= 2) return verts.map((p) => ({ ...p }));
  const src = closed ? [...verts, verts[0], verts[1]] : verts;
  const out: StrokePoint[] = [{ ...src[0] }];
  const limit = closed ? verts.length : src.length - 1;
  for (let i = 1; i < limit; i++) {
    const prev = src[i - 1];
    const curr = src[i];
    const next = src[i + 1];
    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
    if (d1 > 0.5) {
      const k = Math.min(0.04, 0.2 / d1);
      out.push({ x: curr.x - (curr.x - prev.x) * k, y: curr.y - (curr.y - prev.y) * k });
    }
    out.push({ ...curr });
    if (d2 > 0.5) {
      const k = Math.min(0.04, 0.2 / d2);
      out.push({ x: curr.x + (next.x - curr.x) * k, y: curr.y + (next.y - curr.y) * k });
    }
  }
  if (closed) {
    // End cleanly back at start vertex
    const prev = verts[verts.length - 1];
    const curr = verts[0];
    const next = verts[1];
    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
    if (d1 > 0.5) {
      const k = Math.min(0.04, 0.2 / d1);
      out.push({ x: curr.x - (curr.x - prev.x) * k, y: curr.y - (curr.y - prev.y) * k });
    }
    out.push({ ...curr });
    if (d2 > 0.5) {
      const k = Math.min(0.04, 0.2 / d2);
      out.push({ x: curr.x + (next.x - curr.x) * k, y: curr.y + (next.y - curr.y) * k });
    }
  } else {
    out.push({ ...src[src.length - 1] });
  }
  return out;
}

function tryFitCircleOrEllipse(
  pts: StrokePoint[],
  bbox: StrokeBBox,
  viewScale: number
): { kind: 'circle' | 'ellipse'; points: StrokePoint[] } | null {
  const scale = Math.max(0.15, viewScale);
  const screenDiag = bbox.diag * scale;
  if (screenDiag < 30 || pts.length < 7) return null;

  const start = pts[0];
  const end = pts[pts.length - 1];
  const gapWorld = Math.hypot(end.x - start.x, end.y - start.y);
  if (gapWorld > Math.max(36 / scale, bbox.diag * 0.4)) return null;

  const uniform = resampleByArcLength(pts, 44);
  const stats = computeTurningStats(uniform);
  if (Math.abs(stats.netAngle) < 3.65 || Math.abs(stats.netAngle) > Math.PI * 2.85) return null;

  const ring = uniform.slice(0, -1);
  const n = ring.length;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; i++) {
    cx += ring[i].x;
    cy += ring[i].y;
  }
  cx /= n;
  cy /= n;

  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = ring[i].x - cx;
    const dy = ring[i].y - cy;
    cxx += dx * dx;
    cyy += dy * dy;
    cxy += dx * dy;
  }
  cxx /= n;
  cyy /= n;
  cxy /= n;

  const theta = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  let uSq = 0;
  let vSq = 0;
  for (let i = 0; i < n; i++) {
    const dx = ring[i].x - cx;
    const dy = ring[i].y - cy;
    const u = dx * cosT + dy * sinT;
    const v = -dx * sinT + dy * cosT;
    uSq += u * u;
    vSq += v * v;
  }

  let rx = Math.sqrt((2 * uSq) / n);
  let ry = Math.sqrt((2 * vSq) / n);
  if (rx < 4 / scale || ry < 4 / scale) return null;

  const ratio = Math.min(rx, ry) / Math.max(rx, ry);
  const isCircle = ratio >= 0.78;
  if (isCircle) {
    const rMean = (rx + ry) / 2;
    rx = rMean;
    ry = rMean;
  }

  let errSum = 0;
  for (let i = 0; i < n; i++) {
    const dx = ring[i].x - cx;
    const dy = ring[i].y - cy;
    const u = (dx * cosT + dy * sinT) / rx;
    const v = (-dx * sinT + dy * cosT) / ry;
    errSum += Math.abs(Math.hypot(u, v) - 1);
  }
  const meanErr = errSum / n;
  if (meanErr > 0.28) return null;

  const outCount = 40;
  const generated: StrokePoint[] = [];
  for (let i = 0; i < outCount; i++) {
    const a = (i / outCount) * Math.PI * 2;
    const lu = rx * Math.cos(a);
    const lv = ry * Math.sin(a);
    generated.push({
      x: cx + lu * cosT - lv * sinT,
      y: cy + lu * sinT + lv * cosT,
    });
  }
  generated.push({ ...generated[0] }, { ...generated[1] });

  return {
    kind: isCircle ? 'circle' : 'ellipse',
    points: generated,
  };
}

const MAX_STROKE_DURATION_MS = 1050;
const MAX_SHORT_STROKE_DURATION_MS = 320;
const MAX_RELEASE_GAP_MS = 190;
const MAX_TRAILING_DWELL_MS = 230;
const MAX_MID_STROKE_PAUSE_MS = 280;
const MIN_DRAWING_SPEED_PX_PER_SEC = 250;
const MIN_SHORT_STROKE_SPEED_PX_PER_SEC = 140;
const TAIL_WINDOW_MS = 220;
const MIN_TAIL_TRAVEL_PX = 18;

/**
 * Evaluates stroke velocity and finger-release timing.
 * AI beautification activates ONLY for fast strokes with an immediate release:
 * slow drawing, mid-stroke pauses, or holding/delaying before lifting the finger disable AI.
 */
function isFastQuickReleaseStroke(
  rawPoints: StrokePoint[],
  screenLen: number,
  scale: number,
  options: BeautifyStrokeOptions
): boolean {
  const firstPtT = rawPoints[0]?.t;
  const lastPtT = rawPoints[rawPoints.length - 1]?.t;
  const startT = options.strokeStartMs ?? firstPtT;
  const endT = options.releaseMs;

  if (startT === undefined || endT === undefined) {
    return true;
  }

  const totalDurationMs = Math.max(1, endT - startT);
  const effectiveLastMoveT = lastPtT ?? options.lastMoveMs ?? endT;
  const releaseGapMs = Math.max(0, endT - effectiveLastMoveT);

  if (releaseGapMs > MAX_RELEASE_GAP_MS) {
    return false;
  }

  if (lastPtT !== undefined && screenLen > 12) {
    const endPt = rawPoints[rawPoints.length - 1];
    let dwellStartT = lastPtT;
    for (let i = rawPoints.length - 2; i >= 1; i--) {
      const pt = rawPoints[i];
      if (pt.t === undefined) break;
      const distScreen = Math.hypot(pt.x - endPt.x, pt.y - endPt.y) * scale;
      if (distScreen > 6) break;
      dwellStartT = pt.t;
    }
    if (endT - dwellStartT > MAX_TRAILING_DWELL_MS) {
      return false;
    }
  }

  if (totalDurationMs > MAX_STROKE_DURATION_MS) {
    return false;
  }

  for (let i = 1; i < rawPoints.length; i++) {
    const prevT = rawPoints[i - 1].t;
    const currT = rawPoints[i].t;
    if (prevT !== undefined && currT !== undefined && currT - prevT > MAX_MID_STROKE_PAUSE_MS) {
      return false;
    }
  }

  // Catch slow deceleration / lingering at the end of a stroke before finger lift
  if (totalDurationMs > TAIL_WINDOW_MS + 20 && screenLen >= 40) {
    const cutoffT = endT - TAIL_WINDOW_MS;
    let tailLenWorld = 0;
    let hasTimedTail = false;
    for (let i = rawPoints.length - 1; i >= 1; i--) {
      const curr = rawPoints[i];
      const prev = rawPoints[i - 1];
      if (curr.t === undefined || prev.t === undefined) break;
      hasTimedTail = true;
      if (curr.t <= cutoffT) break;
      tailLenWorld += Math.hypot(curr.x - prev.x, curr.y - prev.y);
    }
    if (hasTimedTail && tailLenWorld * scale < MIN_TAIL_TRAVEL_PX) {
      return false;
    }
  }

  const overallSpeedPxPerSec = screenLen / (totalDurationMs / 1000);
  if (screenLen < 45) {
    if (totalDurationMs > MAX_SHORT_STROKE_DURATION_MS) return false;
    if (overallSpeedPxPerSec < MIN_SHORT_STROKE_SPEED_PX_PER_SEC) return false;
  } else {
    if (overallSpeedPxPerSec < MIN_DRAWING_SPEED_PX_PER_SEC) return false;
  }

  return true;
}

export function beautifyFreehandStroke(
  rawPoints: StrokePoint[],
  options: BeautifyStrokeOptions
): BeautifyStrokeResult {
  const bbox = computeStrokeBBox(rawPoints);

  // El marcador nunca utiliza la IA de estilizado
  if (options.tool === 'highlighter') {
    return {
      points: rawPoints.map((p) => ({ ...p })),
      kind: 'raw',
      bbox,
      label: '',
    };
  }

  if (rawPoints.length < 3) {
    return {
      points: rawPoints.map((p) => ({ ...p })),
      kind: 'raw',
      bbox,
      label: '',
    };
  }

  const scale = Math.max(0.15, options.viewScale);
  const nowMs = options.nowMs ?? Date.now();
  const polyLen = polylineLength(rawPoints);
  const start = rawPoints[0];
  const end = rawPoints[rawPoints.length - 1];
  const chord = Math.hypot(end.x - start.x, end.y - start.y);
  const screenLen = polyLen * scale;
  const screenChord = chord * scale;
  const screenW = bbox.width * scale;
  const screenH = bbox.height * scale;
  const screenDiag = bbox.diag * scale;
  const straightness = polyLen > 1e-4 ? chord / polyLen : 0;

  const uniform = resampleByArcLength(rawPoints, Math.min(40, Math.max(14, rawPoints.length)));
  const turnStats = computeTurningStats(uniform);

  // Si el usuario está rayando/sombreando adrede (en un solo trazo de vaivén o múltiples trazos seguidos),
  // nunca activar la IA de estilizado y conservar el trazo intacto.
  if (
    isSingleStrokeShadingScribble(rawPoints, bbox, scale, polyLen, turnStats) ||
    isMultiStrokeShadingPattern(rawPoints, bbox, scale, options.recentStrokes, nowMs)
  ) {
    return {
      points: rawPoints.map((p) => ({ ...p })),
      kind: 'raw',
      bbox,
      label: '',
      isShading: true,
    };
  }

  // La IA de estilizado solo debe usarse cuando el trazo es rápido y se suelta pronto el dedo;
  // si el trazo es lento o se tarda en soltar el dedo, conservar el dibujo libre intacto.
  if (!isFastQuickReleaseStroke(rawPoints, screenLen, scale, options)) {
    return {
      points: rawPoints.map((p) => ({ ...p })),
      kind: 'raw',
      bbox,
      label: '',
    };
  }

  let maxDev = 0;
  for (let i = 1; i < rawPoints.length - 1; i++) {
    const d = perpendicularDistance(rawPoints[i], start, end);
    if (d > maxDev) maxDev = d;
  }
  const maxDevScreen = maxDev * scale;

  const isLongStraightUnderline =
    screenChord >= 68 &&
    straightness >= 0.94 &&
    maxDevScreen <= Math.max(6.5, screenChord * 0.055);

  // Detect handwriting cluster & glyph morphology
  const recentHints = (options.recentStrokes ?? []).filter(
    (h) =>
      nowMs - h.timestamp <= 2400 &&
      !h.isShading &&
      (!h.tool || h.tool === 'pen' || h.kind === 'handwriting')
  );
  const nearRecentTextCluster = recentHints.some((h) => {
    const hScreenH = h.bbox.height * scale;
    const hScreenDiag = h.bbox.diag * scale;
    if (hScreenH > 96 && h.kind !== 'handwriting') return false;
    if (hScreenDiag > 260 && h.kind !== 'handwriting') return false;
    const gapPx = bboxGap(bbox, h.bbox) * scale;
    const sameLineBand =
      Math.abs((bbox.minY + bbox.maxY) / 2 - (h.bbox.minY + h.bbox.maxY) / 2) * scale <= 72;
    return gapPx <= 95 || (sameLineBand && gapPx <= 140);
  });

  // Check if closed circular loop
  const startEndGapPx = Math.hypot(end.x - start.x, end.y - start.y) * scale;
  const isClosedLoop =
    screenDiag >= 34 &&
    startEndGapPx <= Math.max(36, screenDiag * 0.4) &&
    Math.abs(turnStats.netAngle) >= 3.65;

  const compactGlyphShape =
    screenH <= 135 &&
    screenW <= 165 &&
    (turnStats.inflections >= 1 ||
      turnStats.sharpCorners >= 2 ||
      screenDiag <= 52 ||
      (turnStats.absAngle >= 1.1 && screenH <= 105 && screenW <= 140));

  const cursiveWordShape =
    screenH <= 125 &&
    screenW <= 560 &&
    turnStats.inflections >= 3 &&
    turnStats.absAngle >= 3.0;

  const isStandaloneCircle =
    isClosedLoop &&
    screenDiag >= 48 &&
    !nearRecentTextCluster;

  const looksLikeHandwriting =
    !isLongStraightUnderline &&
    !isStandaloneCircle &&
    (cursiveWordShape ||
      compactGlyphShape ||
      (nearRecentTextCluster && screenH <= 130 && screenW <= 220));

  // 1. Single straight stroke rectification
  if (
    screenChord >= 24 &&
    (straightness >= 0.942 || maxDevScreen <= Math.max(6.2, screenChord * 0.055)) &&
    (!nearRecentTextCluster || screenChord >= 92)
  ) {
    const snapped = snapStraightSegment(start, end);
    return {
      points: snapped,
      kind: 'line',
      bbox: computeStrokeBBox(snapped),
      label: 'Trazo recto perfilado',
    };
  }

  // 2. Closed circular / elliptical rounding (every closed loop rounds cleanly to a circle/oval)
  if (isClosedLoop && (!looksLikeHandwriting || (screenDiag >= 64 && !nearRecentTextCluster))) {
    const roundFit = tryFitCircleOrEllipse(rawPoints, bbox, scale);
    if (roundFit && (!nearRecentTextCluster || screenDiag >= 64)) {
      return {
        points: roundFit.points,
        kind: roundFit.kind,
        bbox: computeStrokeBBox(roundFit.points),
        label: roundFit.kind === 'circle' ? 'Círculo redondeado' : 'Óvalo redondeado',
      };
    }
  }

  // 3. Multi-segment straight open polyline / right-angle corner (L, V, [, ]) when NOT handwriting
  if (!looksLikeHandwriting && screenDiag >= 58 && screenLen >= 65) {
    const simplified = rdpSimplify(rawPoints, Math.max(6 / scale, bbox.diag * 0.045));
    if (simplified.length >= 3 && simplified.length <= 4) {
      let segLenTotal = 0;
      let minSegScreen = Infinity;
      for (let i = 1; i < simplified.length; i++) {
        const sl = Math.hypot(
          simplified[i].x - simplified[i - 1].x,
          simplified[i].y - simplified[i - 1].y
        );
        segLenTotal += sl;
        minSegScreen = Math.min(minSegScreen, sl * scale);
      }
      if (minSegScreen >= 18 && polyLen / Math.max(1e-4, segLenTotal) <= 1.09) {
        const alignedVerts = simplified.map((v) => ({ ...v }));
        for (let i = 1; i < alignedVerts.length; i++) {
          const [a, b] = snapStraightSegment(alignedVerts[i - 1], alignedVerts[i]);
          alignedVerts[i - 1] = a;
          alignedVerts[i] = b;
        }
        const sharpPts = sharpenPolylineVertices(alignedVerts, false);
        return {
          points: sharpPts,
          kind: 'polyline',
          bbox: computeStrokeBBox(sharpPts),
          label: 'Ángulo recto perfilado',
        };
      }
    }
  }

  // 4. Handwriting stylization (letters & numbers with pen)
  if (looksLikeHandwriting) {
    const stylized = stylizeHandwritingPoints(rawPoints, scale);
    return {
      points: stylized,
      kind: 'handwriting',
      bbox,
      label: 'Letras estilizadas (lápiz)',
    };
  }

  // 5. Open round curve smoothing (C-arcs, smooth brackets, curved lines)
  if (
    screenDiag >= 36 &&
    turnStats.sharpCorners <= 1 &&
    Math.abs(turnStats.netAngle) >= 0.55
  ) {
    const smoothedArc = smoothOpenArc(rawPoints, scale);
    return {
      points: smoothedArc,
      kind: 'arc',
      bbox: computeStrokeBBox(smoothedArc),
      label: 'Curva redondeada',
    };
  }

  // Fallback gentle calligraphic stabilization
  const stabilized = stylizeHandwritingPoints(rawPoints, scale);
  return {
    points: stabilized,
    kind: 'raw',
    bbox,
    label: 'Trazo estilizado',
  };
}

/** Converts points into a smooth quadratic Bézier SVG path string matching canvas quadraticCurveTo */
export function pointsToSmoothSvgPath(pts: StrokePoint[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} l 0.1 0.1`;
  }
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }
  const parts: string[] = [`M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`];
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    parts.push(`Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`);
  }
  const last = pts[pts.length - 1];
  parts.push(`L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`);
  return parts.join(' ');
}
