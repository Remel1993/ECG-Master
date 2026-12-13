export interface LoupeLensPosition {
  lensX: number;
  lensY: number;
}

/**
 * Computes screen coordinates for the optical magnifier lens center.
 * On touch input, offsets the lens well clear of the user's thumb (preferring above,
 * then horizontally opposite to the thumb side, then below) so neither the thumb tip
 * nor the bezel obscures the magnified waveform anywhere on screen.
 */
export function computeLoupeLensPosition(
  screenX: number,
  screenY: number,
  isTouch: boolean,
  canvasWidth: number,
  canvasHeight: number,
  radius: number
): LoupeLensPosition {
  const pad = 10;
  const minX = radius + pad;
  const maxX = Math.max(minX, canvasWidth - radius - pad);
  const minY = radius + pad;
  const maxY = Math.max(minY, canvasHeight - radius - pad);

  const clampX = (x: number) => Math.max(minX, Math.min(maxX, x));
  const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));

  if (!isTouch) {
    return {
      lensX: clampX(screenX),
      lensY: clampY(screenY),
    };
  }

  const gapPx = 66;
  const minClearDist = radius + 48;

  const preferLeft = screenX >= canvasWidth * 0.48;
  const sideOffset = radius + gapPx;

  const candidates: Array<{ x: number; y: number }> = [
    // 1. Directly above the thumb (ideal when not near the top edge)
    { x: clampX(screenX), y: clampY(screenY - radius - gapPx) },
    // 2. Opposite horizontal side (slightly raised) when touching near top edge
    preferLeft
      ? { x: clampX(screenX - sideOffset), y: clampY(screenY - 22) }
      : { x: clampX(screenX + sideOffset), y: clampY(screenY - 22) },
    // 3. Other horizontal side
    preferLeft
      ? { x: clampX(screenX + sideOffset), y: clampY(screenY - 22) }
      : { x: clampX(screenX - sideOffset), y: clampY(screenY - 22) },
    // 4. Below the touch point (last resort when pinned at top-center)
    { x: clampX(screenX), y: clampY(screenY + radius + gapPx + 4) },
  ];

  let best = candidates[0];
  let bestDist = -1;

  for (const cand of candidates) {
    const dist = Math.hypot(cand.x - screenX, cand.y - screenY);
    if (dist >= minClearDist) {
      return { lensX: cand.x, lensY: cand.y };
    }
    if (dist > bestDist) {
      bestDist = dist;
      best = cand;
    }
  }

  return { lensX: best.x, lensY: best.y };
}
