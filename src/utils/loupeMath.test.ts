import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLoupeLensPosition } from './loupeMath';

test('Desktop pointer centers loupe directly on cursor within canvas bounds', () => {
  const pos = computeLoupeLensPosition(200, 180, false, 600, 400, 86);
  assert.equal(pos.lensX, 200);
  assert.equal(pos.lensY, 180);
});

test('Touch loupe floats well above thumb in mid/lower canvas', () => {
  const radius = 64;
  const pos = computeLoupeLensPosition(180, 280, true, 360, 440, radius);
  const bottomRimY = pos.lensY + radius;
  assert.ok(bottomRimY <= 280 - 60, `Expected >=60px clearance above touch, got ${280 - bottomRimY}px`);
  assert.ok(Math.hypot(pos.lensX - 180, pos.lensY - 280) >= radius + 48);
});

test('Touch loupe shifts to opposite side or flips below when touching near top edge so thumb never hides lens', () => {
  const radius = 64;
  // Top-right touch (right-handed thumb) -> shifts left
  const topRight = computeLoupeLensPosition(280, 95, true, 360, 440, radius);
  assert.ok(topRight.lensX < 280 - radius, 'Expected lens to shift left of top-right thumb');
  assert.ok(Math.hypot(topRight.lensX - 280, topRight.lensY - 95) >= radius + 48);

  // Top-left touch -> shifts right
  const topLeft = computeLoupeLensPosition(75, 95, true, 360, 440, radius);
  assert.ok(topLeft.lensX > 75 + radius, 'Expected lens to shift right of top-left thumb');
  assert.ok(Math.hypot(topLeft.lensX - 75, topLeft.lensY - 95) >= radius + 48);

  // Top-center touch -> flips below when top and sides are tight
  const topCenter = computeLoupeLensPosition(180, 80, true, 360, 440, radius);
  assert.ok(
    Math.hypot(topCenter.lensX - 180, topCenter.lensY - 80) >= radius + 48,
    'Expected top-center lens to clear thumb cleanly'
  );
});
