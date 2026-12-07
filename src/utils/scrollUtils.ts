let activeCleanup: (() => void) | null = null;

function shouldPreserveFocus(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

/**
 * Forces immediate and multi-frame scroll reset to (0, 0) across window,
 * documentElement, body, scrollingElement, #root, and any inner containers.
 * Cancels pending delayed resets as soon as the user begins scrolling manually.
 */
export function resetScrollToTop(extraContainers: Array<HTMLElement | null | undefined> = []): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  if (typeof document !== 'undefined') {
    const active = document.activeElement;
    if (active instanceof HTMLElement && !shouldPreserveFocus(active)) {
      try {
        active.blur();
      } catch {
        // ignore
      }
    }
  }

  const apply = () => {
    if (typeof document !== 'undefined') {
      const rootEl = document.getElementById('root');
      const prevHtmlBehavior = document.documentElement.style.scrollBehavior;
      if (prevHtmlBehavior && prevHtmlBehavior !== 'auto') {
        document.documentElement.style.scrollBehavior = 'auto';
      }

      document.documentElement.scrollTop = 0;
      document.documentElement.scrollLeft = 0;
      if (document.body) {
        document.body.scrollTop = 0;
        document.body.scrollLeft = 0;
      }
      if (document.scrollingElement) {
        document.scrollingElement.scrollTop = 0;
        document.scrollingElement.scrollLeft = 0;
      }
      if (rootEl) {
        rootEl.scrollTop = 0;
        rootEl.scrollLeft = 0;
      }

      if (prevHtmlBehavior && prevHtmlBehavior !== 'auto') {
        document.documentElement.style.scrollBehavior = prevHtmlBehavior;
      }
    }

    if (typeof window !== 'undefined') {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      } catch {
        window.scrollTo(0, 0);
      }
    }

    for (const el of extraContainers) {
      if (el) {
        el.scrollTop = 0;
        el.scrollLeft = 0;
      }
    }
  };

  apply();

  if (typeof window === 'undefined') return;

  let cancelled = false;
  let raf1 = 0;
  let raf2 = 0;
  const timers: number[] = [];

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    if (raf1) window.cancelAnimationFrame(raf1);
    if (raf2) window.cancelAnimationFrame(raf2);
    for (const t of timers) {
      window.clearTimeout(t);
    }
    window.removeEventListener('touchstart', cancel, true);
    window.removeEventListener('wheel', cancel, true);
    if (activeCleanup === cancel) {
      activeCleanup = null;
    }
  };

  activeCleanup = cancel;
  window.addEventListener('touchstart', cancel, { passive: true, capture: true });
  window.addEventListener('wheel', cancel, { passive: true, capture: true });

  if (typeof window.requestAnimationFrame === 'function') {
    raf1 = window.requestAnimationFrame(() => {
      if (cancelled) return;
      apply();
      raf2 = window.requestAnimationFrame(() => {
        if (cancelled) return;
        apply();
      });
    });
  }

  // Catch late layout shifts on Android WebView / canvas mount
  timers.push(
    window.setTimeout(() => {
      if (!cancelled) apply();
    }, 60)
  );
  timers.push(
    window.setTimeout(() => {
      if (!cancelled) {
        apply();
        cancel();
      }
    }, 160)
  );
}
