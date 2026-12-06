import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pointerXToSteppedValue,
  snapToStep,
  stepValueByDelta,
  valueToPercent,
} from './sliderMath.ts';

test('valueToPercent normalizes and clamps within [0, 100]', () => {
  assert.equal(valueToPercent(72, 20, 220), ((72 - 20) / 200) * 100);
  assert.equal(valueToPercent(10, 20, 220), 0);
  assert.equal(valueToPercent(500, 20, 220), 100);
});

test('snapToStep handles integer and fine floating-point steps cleanly', () => {
  assert.equal(snapToStep(73.4, 20, 220, 1), 73);
  assert.equal(snapToStep(0.037, 0, 0.18, 0.005), 0.035);
  assert.equal(snapToStep(0.038, 0, 0.18, 0.005), 0.04);
  assert.equal(snapToStep(-0.123, -0.35, 0.5, 0.01), -0.12);
});

test('pointerXToSteppedValue maps dragged pointer X across track width', () => {
  const rect = { left: 100, width: 200 };
  assert.equal(pointerXToSteppedValue(100, rect, 20, 220, 1), 20);
  assert.equal(pointerXToSteppedValue(200, rect, 20, 220, 1), 120);
  assert.equal(pointerXToSteppedValue(300, rect, 20, 220, 1), 220);
  assert.equal(pointerXToSteppedValue(40, rect, 20, 220, 1), 20);
  assert.equal(pointerXToSteppedValue(420, rect, 20, 220, 1), 220);
});

test('stepValueByDelta increments and decrements accurately with clamping', () => {
  assert.equal(stepValueByDelta(72, 1, 20, 220, 1), 73);
  assert.equal(stepValueByDelta(220, 1, 20, 220, 1), 220);
  assert.equal(stepValueByDelta(0.04, -1, 0, 0.18, 0.005), 0.035);
  assert.equal(stepValueByDelta(0, -1, 0, 0.18, 0.005), 0);
});
