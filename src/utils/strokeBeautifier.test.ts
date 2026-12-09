import assert from 'node:assert/strict';
import test from 'node:test';
import { beautifyFreehandStroke } from './strokeBeautifier.ts';

function sampleClosedPolygon(
  sides: number,
  rx: number,
  ry: number,
  cx: number,
  cy: number,
  ptsPerEdge = 10,
  wobbleAmp = 1.8,
  phaseRad = 0
) {
  const verts = Array.from({ length: sides }, (_, i) => {
    const a = phaseRad + (i / sides) * Math.PI * 2;
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
  });
  const pts: Array<{ x: number; y: number }> = [];
  for (let e = 0; e < sides; e++) {
    const a = verts[e];
    const b = verts[(e + 1) % sides];
    for (let s = 0; s < ptsPerEdge; s++) {
      const t = s / ptsPerEdge;
      pts.push({
        x: a.x + (b.x - a.x) * t + Math.sin((e * ptsPerEdge + s) * 0.9) * wobbleAmp,
        y: a.y + (b.y - a.y) * t + Math.cos((e * ptsPerEdge + s) * 1.1) * wobbleAmp,
      });
    }
  }
  pts.push({ x: verts[0].x + 2, y: verts[0].y - 2 });
  return pts;
}

test('profiles slightly shaky nearly-horizontal straight strokes into crisp flat lines', () => {
  const pts = Array.from({ length: 20 }, (_, i) => ({
    x: 100 + i * 12,
    y: 200 + Math.sin(i * 0.7) * 2.5,
  }));
  const res = beautifyFreehandStroke(pts, { tool: 'pen', viewScale: 1 });
  assert.equal(res.kind, 'line');
  assert.equal(res.points.length, 2);
  assert.equal(res.points[0].y, res.points[1].y);
});

test('never applies AI beautification to highlighter strokes regardless of shape', () => {
  const straightSweep = Array.from({ length: 16 }, (_, i) => ({
    x: 80 + i * 10,
    y: 120 + i * 6 + (i % 2 === 0 ? 1.4 : -1.4),
  }));
  const resLine = beautifyFreehandStroke(straightSweep, { tool: 'highlighter', viewScale: 1 });
  assert.equal(resLine.kind, 'raw');
  assert.equal(resLine.label, '');
  assert.deepEqual(resLine.points, straightSweep);

  const circleHi = Array.from({ length: 30 }, (_, i) => {
    const a = (i / 29) * Math.PI * 1.95;
    return { x: 200 + 50 * Math.cos(a), y: 200 + 50 * Math.sin(a) };
  });
  const resCircle = beautifyFreehandStroke(circleHi, { tool: 'highlighter', viewScale: 1 });
  assert.equal(resCircle.kind, 'raw');
  assert.equal(resCircle.label, '');
  assert.deepEqual(resCircle.points, circleHi);
});

test('rounds shaky freehand loops and bumpy circles into smooth circles or ellipses without polygon misclassification', () => {
  const circlePts = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 35) * Math.PI * 1.92;
    const wobble = Math.sin(i * 1.3) * 3.0;
    return {
      x: 400 + (60 + wobble) * Math.cos(a),
      y: 300 + (58 - wobble) * Math.sin(a),
    };
  });
  const resCircle = beautifyFreehandStroke(circlePts, { tool: 'pen', viewScale: 1 });
  assert.equal(resCircle.kind, 'circle');
  assert.ok(resCircle.points.length >= 40);

  // Even a slightly segmented/angular hand-drawn circle rounds cleanly into a circle instead of a polygon
  const bumpyLoop = sampleClosedPolygon(8, 76, 76, 460, 280, 6, 2.2, Math.PI / 8);
  const resBumpy = beautifyFreehandStroke(bumpyLoop, { tool: 'pen', viewScale: 1 });
  assert.equal(resBumpy.kind, 'circle');

  const ovalPts = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 39) * Math.PI * 1.94;
    return {
      x: 350 + 95 * Math.cos(a) + Math.sin(i * 1.1) * 2.5,
      y: 260 + 50 * Math.sin(a) + Math.cos(i * 0.9) * 2.5,
    };
  });
  const resOval = beautifyFreehandStroke(ovalPts, { tool: 'pen', viewScale: 1 });
  assert.equal(resOval.kind, 'ellipse');
});

test('stylizes compact and larger handwritten letters & clusters with pen without turning them into lines/circles', () => {
  const letterS = Array.from({ length: 24 }, (_, i) => {
    const t = i / 23;
    return {
      x: 200 + Math.sin(t * Math.PI * 2) * 14 + (i % 2 === 0 ? 1.2 : -1.2),
      y: 150 + t * 38,
    };
  });
  const rPen = beautifyFreehandStroke(letterS, { tool: 'pen', viewScale: 1, nowMs: 1000 });
  assert.equal(rPen.kind, 'handwriting');
  assert.equal(rPen.label, 'Letras estilizadas (lápiz)');
  assert.ok(rPen.points.length >= 6);

  // Larger ~100px handwritten letter 'S' drawn on whiteboard
  const largeS = Array.from({ length: 32 }, (_, i) => {
    const t = i / 31;
    return {
      x: 320 + Math.sin(t * Math.PI * 2) * 28 + Math.sin(i * 1.7) * 1.6,
      y: 120 + t * 102,
    };
  });
  const rLargeS = beautifyFreehandStroke(largeS, { tool: 'pen', viewScale: 1, nowMs: 1200 });
  assert.equal(rLargeS.kind, 'handwriting');

  const stemT = Array.from({ length: 10 }, (_, i) => ({
    x: 228 + (i % 2) * 0.6,
    y: 152 + i * 3.8,
  }));
  const rCluster = beautifyFreehandStroke(stemT, {
    tool: 'pen',
    viewScale: 1,
    nowMs: 1400,
    recentStrokes: [
      {
        bbox: rPen.bbox,
        timestamp: 1000,
        kind: rPen.kind,
        tool: 'pen',
        start: letterS[0],
        end: letterS[letterS.length - 1],
      },
    ],
  });
  assert.equal(rCluster.kind, 'handwriting');
});

test('never activates AI stylization when purposefully scribbling or hatching multiple times with pen to shade', () => {
  // 1. Single-stroke zigzag shading
  const zigzagPts: Array<{ x: number; y: number }> = [];
  for (let pass = 0; pass < 8; pass++) {
    const x0 = pass % 2 === 0 ? 100 : 190;
    const x1 = pass % 2 === 0 ? 190 : 100;
    const y0 = 200 + pass * 7;
    const y1 = 200 + (pass + 0.5) * 7;
    for (let s = 0; s < 5; s++) {
      const t = s / 4;
      zigzagPts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t });
    }
  }
  const rZigzag = beautifyFreehandStroke(zigzagPts, { tool: 'pen', viewScale: 1, nowMs: 5000 });
  assert.equal(rZigzag.kind, 'raw');
  assert.equal(rZigzag.isShading, true);
  assert.equal(rZigzag.label, '');
  assert.deepEqual(rZigzag.points, zigzagPts);

  // 2. Rapid back-and-forth overlapping strokes to shade
  const pass1 = Array.from({ length: 12 }, (_, i) => ({ x: 300 + i * 7, y: 180 + i * 2 }));
  const pass2 = Array.from({ length: 12 }, (_, i) => ({ x: 377 - i * 7, y: 204 - i * 1.5 }));
  const r1 = beautifyFreehandStroke(pass1, { tool: 'pen', viewScale: 1, nowMs: 6000 });
  const r2 = beautifyFreehandStroke(pass2, {
    tool: 'pen',
    viewScale: 1,
    nowMs: 6250,
    recentStrokes: [
      {
        bbox: r1.bbox,
        timestamp: 6000,
        kind: r1.kind,
        tool: 'pen',
        start: pass1[0],
        end: pass1[pass1.length - 1],
      },
    ],
  });
  assert.equal(r2.kind, 'raw');
  assert.equal(r2.isShading, true);
  assert.deepEqual(r2.points, pass2);

  // 3. Multiple parallel hatching strokes (///) to shade an area
  const makeHatch = (offsetY: number) =>
    Array.from({ length: 10 }, (_, i) => ({
      x: 450 + i * 6,
      y: 240 + offsetY - i * 4,
    }));
  const h1 = makeHatch(0);
  const h2 = makeHatch(10);
  const h3 = makeHatch(20);
  const h4 = makeHatch(30);
  const rh1 = beautifyFreehandStroke(h1, { tool: 'pen', viewScale: 1, nowMs: 8000 });
  const rh2 = beautifyFreehandStroke(h2, {
    tool: 'pen',
    viewScale: 1,
    nowMs: 8250,
    recentStrokes: [
      { bbox: rh1.bbox, timestamp: 8000, kind: rh1.kind, tool: 'pen', start: h1[0], end: h1[h1.length - 1] },
    ],
  });
  const rh3 = beautifyFreehandStroke(h3, {
    tool: 'pen',
    viewScale: 1,
    nowMs: 8500,
    recentStrokes: [
      { bbox: rh1.bbox, timestamp: 8000, kind: rh1.kind, tool: 'pen', start: h1[0], end: h1[h1.length - 1] },
      { bbox: rh2.bbox, timestamp: 8250, kind: rh2.kind, tool: 'pen', start: h2[0], end: h2[h2.length - 1] },
    ],
  });
  assert.equal(rh3.kind, 'raw');
  assert.equal(rh3.isShading, true);
  assert.deepEqual(rh3.points, h3);

  const rh4 = beautifyFreehandStroke(h4, {
    tool: 'pen',
    viewScale: 1,
    nowMs: 8750,
    recentStrokes: [
      { bbox: rh1.bbox, timestamp: 8000, kind: rh1.kind, tool: 'pen', start: h1[0], end: h1[h1.length - 1] },
      { bbox: rh2.bbox, timestamp: 8250, kind: rh2.kind, tool: 'pen', start: h2[0], end: h2[h2.length - 1] },
      {
        bbox: rh3.bbox,
        timestamp: 8500,
        kind: rh3.kind,
        tool: 'pen',
        start: h3[0],
        end: h3[h3.length - 1],
        isShading: rh3.isShading,
      },
    ],
  });
  assert.equal(rh4.kind, 'raw');
  assert.equal(rh4.isShading, true);
  assert.deepEqual(rh4.points, h4);
});

test('activates AI only for fast quick-release strokes and skips slow or delayed-release strokes', () => {
  // 1. Fast straight line (228 px in 180 ms, lifted 15 ms later) -> AI activates
  const fastLine = Array.from({ length: 20 }, (_, i) => ({
    x: 100 + i * 12,
    y: 200 + Math.sin(i * 0.7) * 2.5,
    t: 1000 + i * 9,
  }));
  const resFastLine = beautifyFreehandStroke(fastLine, {
    tool: 'pen',
    viewScale: 1,
    strokeStartMs: 1000,
    releaseMs: 1186,
  });
  assert.equal(resFastLine.kind, 'line');
  assert.equal(resFastLine.points.length, 2);

  // 2. Fast circle (circumference ~360 px in 430 ms, lifted immediately) -> AI activates
  const fastCircle = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 35) * Math.PI * 1.92;
    return {
      x: 400 + 60 * Math.cos(a),
      y: 300 + 58 * Math.sin(a),
      t: 2000 + i * 12,
    };
  });
  const resFastCircle = beautifyFreehandStroke(fastCircle, {
    tool: 'pen',
    viewScale: 1,
    strokeStartMs: 2000,
    releaseMs: 2440,
  });
  assert.equal(resFastCircle.kind, 'circle');

  // 3. Slow straight line (228 px over 1020 ms -> ~223 px/s) -> AI must NOT activate
  const slowLine = Array.from({ length: 20 }, (_, i) => ({
    x: 100 + i * 12,
    y: 200 + Math.sin(i * 0.7) * 2.5,
    t: 3000 + i * 52,
  }));
  const resSlowLine = beautifyFreehandStroke(slowLine, {
    tool: 'pen',
    viewScale: 1,
    strokeStartMs: 3000,
    releaseMs: 4020,
  });
  assert.equal(resSlowLine.kind, 'raw');
  assert.equal(resSlowLine.label, '');
  assert.deepEqual(resSlowLine.points, slowLine);

  // 4. Fast line, but user held finger still for 260 ms before lifting -> AI must NOT activate
  const resDelayedRelease = beautifyFreehandStroke(fastLine, {
    tool: 'pen',
    viewScale: 1,
    strokeStartMs: 1000,
    releaseMs: 1431,
  });
  assert.equal(resDelayedRelease.kind, 'raw');
  assert.equal(resDelayedRelease.label, '');
  assert.deepEqual(resDelayedRelease.points, fastLine);

  // 5. Fast line with micro-jitter dwell at endpoint for 280 ms before release -> AI must NOT activate
  const jitterHoldLine = [
    ...fastLine,
    { x: fastLine[fastLine.length - 1].x + 2, y: fastLine[fastLine.length - 1].y + 1, t: 1320 },
    { x: fastLine[fastLine.length - 1].x + 1, y: fastLine[fastLine.length - 1].y + 2, t: 1440 },
  ];
  const resJitterHold = beautifyFreehandStroke(jitterHoldLine, {
    tool: 'pen',
    viewScale: 1,
    strokeStartMs: 1000,
    releaseMs: 1460,
  });
  assert.equal(resJitterHold.kind, 'raw');
  assert.equal(resJitterHold.label, '');
  assert.deepEqual(resJitterHold.points, jitterHoldLine);

  // 6. Mid-stroke pause (> 280 ms) -> AI must NOT activate
  const pausedLine = Array.from({ length: 20 }, (_, i) => ({
    x: 100 + i * 12,
    y: 200,
    t: 5000 + i * 10 + (i >= 10 ? 340 : 0),
  }));
  const resPaused = beautifyFreehandStroke(pausedLine, {
    tool: 'pen',
    viewScale: 1,
    strokeStartMs: 5000,
    releaseMs: 5545,
  });
  assert.equal(resPaused.kind, 'raw');
  assert.equal(resPaused.label, '');
  assert.deepEqual(resPaused.points, pausedLine);
});
