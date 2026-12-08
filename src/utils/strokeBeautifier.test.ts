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

test('profiles diagonal highlighter sweeps cleanly', () => {
  const pts = Array.from({ length: 16 }, (_, i) => ({
    x: 80 + i * 10,
    y: 120 + i * 6 + (i % 2 === 0 ? 1.4 : -1.4),
  }));
  const res = beautifyFreehandStroke(pts, { tool: 'highlighter', viewScale: 1 });
  assert.equal(res.kind, 'line');
  assert.equal(res.points.length, 2);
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

test('stylizes compact and larger handwritten letters & clusters with pen and highlighter without turning them into lines/circles', () => {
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
    recentStrokes: [{ bbox: rPen.bbox, timestamp: 1000, kind: rPen.kind, tool: 'pen' }],
  });
  assert.equal(rCluster.kind, 'handwriting');

  const rHi = beautifyFreehandStroke(letterS, { tool: 'highlighter', viewScale: 1, nowMs: 2000 });
  assert.equal(rHi.kind, 'handwriting');
  assert.equal(rHi.label, 'Letras estilizadas (marcador)');
});
