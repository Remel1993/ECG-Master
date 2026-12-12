import React, { useEffect, useRef, useState } from 'react';

function isScrollableElement(el: HTMLElement): boolean {
  if (typeof window === 'undefined') return false;
  const style = window.getComputedStyle(el);
  const overflowY = style.overflowY;
  const allowsScroll =
    overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay';
  return allowsScroll && el.scrollHeight > el.clientHeight + 2;
}

function getDocumentScroller(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

function findScrollableAncestor(startEl: HTMLElement): HTMLElement | null {
  let curr = startEl.parentElement;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    if (isScrollableElement(curr)) {
      return curr;
    }
    curr = curr.parentElement;
  }
  return getDocumentScroller();
}

function getScrollTop(el: HTMLElement): number {
  if (
    el === document.documentElement ||
    el === document.body ||
    el === document.scrollingElement
  ) {
    return window.scrollY || el.scrollTop || 0;
  }
  return el.scrollTop;
}

function scrollElementBy(el: HTMLElement, deltaY: number): void {
  if (
    el === document.documentElement ||
    el === document.body ||
    el === document.scrollingElement
  ) {
    window.scrollBy({ top: deltaY, behavior: 'auto' });
    return;
  }
  el.scrollTop += deltaY;
}

function getScrollableChainBetween(
  fromTarget: EventTarget | null,
  boundaryEl: HTMLElement
): HTMLElement[] {
  const list: HTMLElement[] = [];
  let curr = fromTarget instanceof HTMLElement ? fromTarget : null;
  while (curr && curr !== boundaryEl) {
    if (isScrollableElement(curr)) {
      list.push(curr);
    }
    curr = curr.parentElement;
  }
  if (isScrollableElement(boundaryEl)) {
    list.push(boundaryEl);
  }
  return list;
}

function canAnyScrollInDirection(chain: HTMLElement[], deltaY: number): boolean {
  if (Math.abs(deltaY) < 0.5) return false;
  for (const node of chain) {
    if (node.scrollHeight <= node.clientHeight + 2) continue;
    if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 2) {
      return true;
    }
    if (deltaY < 0 && node.scrollTop > 2) {
      return true;
    }
  }
  return false;
}

/**
 * Ensures an inline scrollable container:
 * 1. Only activates `overflow-y: auto` when its content actually overflows (`hasOverflow`),
 *    so non-overflowing containers never trap touch or wheel gestures.
 * 2. Scrolls exclusively by itself whenever it has room to scroll in the swipe/wheel
 *    direction (never moving the main screen at the same time).
 * 3. Chains cleanly to the nearest scrollable parent / main screen when a gesture starts
 *    at a top/bottom boundary or when the inner box cannot scroll in that direction.
 */
export function useScrollChain<T extends HTMLElement = HTMLDivElement>(
  enabled = true,
  watchKey?: unknown,
  externalRef?: React.RefObject<T | null>
) {
  const internalRef = useRef<T | null>(null);
  const containerRef = externalRef ?? internalRef;
  const [hasOverflow, setHasOverflow] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!enabled || !el) {
      setHasOverflow(false);
      return;
    }

    const measure = () => {
      const next = el.scrollHeight > el.clientHeight + 2;
      setHasOverflow((prev) => (prev === next ? prev : next));
    };

    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
      if (el.firstElementChild) {
        ro.observe(el.firstElementChild);
      }
    }

    let mo: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(measure);
      mo.observe(el, { childList: true, subtree: true });
    }

    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [enabled, watchKey, containerRef]);

  useEffect(() => {
    const el = containerRef.current;
    if (!enabled || !el) return;

    let touchStartX = 0;
    let touchLastY = 0;
    let axisLock: 'none' | 'x' | 'y' = 'none';
    let gestureUsedInnerScroll = false;
    let gestureNativeChained = false;
    let timerId: number | null = null;
    let pendingDeltaY = 0;
    let pendingTarget: HTMLElement | null = null;
    let pendingAncestorBefore = 0;
    let pendingInnerSnap: { node: HTMLElement; top: number }[] = [];

    const isInteractiveControl = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest(
          'input[type="range"], [role="slider"], [data-slider-thumb], canvas'
        )
      );
    };

    const onInnerScroll = () => {
      gestureUsedInnerScroll = true;
    };

    const onWindowOrParentScroll = () => {
      gestureNativeChained = true;
    };

    const clearPending = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      pendingDeltaY = 0;
      pendingTarget = null;
    };

    const scheduleEdgeFallback = (
      deltaY: number,
      eventTarget: EventTarget | null
    ) => {
      if (Math.abs(deltaY) < 2) return;

      const innerChain = getScrollableChainBetween(eventTarget, el);
      // If any inner container can still scroll in this direction, NEVER move the main screen
      if (canAnyScrollInDirection(innerChain, deltaY)) {
        gestureUsedInnerScroll = true;
        clearPending();
        return;
      }

      // If this swipe already scrolled inside the inner drawer, don't hijack the main screen mid-swipe
      if (gestureUsedInnerScroll || gestureNativeChained) {
        return;
      }

      const ancestor = findScrollableAncestor(el);
      if (!ancestor) return;

      if (timerId === null) {
        pendingTarget = ancestor;
        pendingAncestorBefore = getScrollTop(ancestor);
        pendingInnerSnap = innerChain.map((node) => ({
          node,
          top: node.scrollTop,
        }));
        pendingDeltaY = deltaY;

        // Wait ~48ms so compositor-driven native scroll or overscroll-auto runs first
        timerId = window.setTimeout(() => {
          timerId = null;
          const target = pendingTarget;
          const delta = pendingDeltaY;
          pendingTarget = null;
          pendingDeltaY = 0;

          if (!target || Math.abs(delta) < 3 || gestureUsedInnerScroll) return;

          const anyInnerMoved = pendingInnerSnap.some(
            ({ node, top }) => Math.abs(node.scrollTop - top) >= 1
          );
          const ancestorMoved =
            gestureNativeChained ||
            Math.abs(getScrollTop(target) - pendingAncestorBefore) >= 1;

          if (!anyInnerMoved && !ancestorMoved) {
            scrollElementBy(target, delta);
          }
        }, 48);
      } else {
        pendingDeltaY += deltaY;
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      clearPending();
      gestureUsedInnerScroll = false;
      gestureNativeChained = false;
      if (e.touches.length !== 1 || isInteractiveControl(e.target)) {
        axisLock = 'x';
        return;
      }
      touchStartX = e.touches[0].clientX;
      touchLastY = e.touches[0].clientY;
      axisLock = 'none';
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1 || axisLock === 'x') return;
      const touch = e.touches[0];
      const dy = touchLastY - touch.clientY;
      const dxTotal = Math.abs(touch.clientX - touchStartX);

      if (axisLock === 'none') {
        if (dxTotal > Math.abs(dy) + 5) {
          axisLock = 'x';
          return;
        }
        if (Math.abs(dy) >= 4) {
          axisLock = 'y';
        }
      }

      touchLastY = touch.clientY;
      if (axisLock !== 'y') return;

      // Snap fractional HiDPI edge offsets so subpixels never stall scrolling
      if (dy < 0 && el.scrollTop > 0 && el.scrollTop <= 1.5) {
        el.scrollTop = 0;
      } else if (
        dy > 0 &&
        el.scrollHeight > el.clientHeight + 2 &&
        el.scrollHeight - (el.scrollTop + el.clientHeight) <= 1.5
      ) {
        el.scrollTop = el.scrollHeight;
      }

      scheduleEdgeFallback(dy, e.target);
    };

    const onTouchEnd = () => {
      clearPending();
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) return;

      const deltaPx =
        e.deltaMode === 1
          ? e.deltaY * 18
          : e.deltaMode === 2
          ? e.deltaY * window.innerHeight
          : e.deltaY;

      if (deltaPx < 0 && el.scrollTop > 0 && el.scrollTop <= 1.5) {
        el.scrollTop = 0;
      } else if (
        deltaPx > 0 &&
        el.scrollHeight > el.clientHeight + 2 &&
        el.scrollHeight - (el.scrollTop + el.clientHeight) <= 1.5
      ) {
        el.scrollTop = el.scrollHeight;
      }

      // Reset per-wheel-burst flags only when at edge
      const innerChain = getScrollableChainBetween(e.target, el);
      if (canAnyScrollInDirection(innerChain, deltaPx)) {
        clearPending();
        return;
      }
      gestureUsedInnerScroll = false;
      gestureNativeChained = false;
      scheduleEdgeFallback(deltaPx, e.target);
    };

    el.addEventListener('scroll', onInnerScroll, { passive: true, capture: true });
    window.addEventListener('scroll', onWindowOrParentScroll, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      clearPending();
      el.removeEventListener('scroll', onInnerScroll, true);
      window.removeEventListener('scroll', onWindowOrParentScroll);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('wheel', onWheel);
    };
  }, [enabled, containerRef]);

  return { containerRef, hasOverflow };
}
