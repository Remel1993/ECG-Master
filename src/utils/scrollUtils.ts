/**
 * Forces immediate and post-frame scroll reset to the top (0, 0) across
 * window, documentElement, body, scrollingElement, and any inner containers.
 * Using both synchronous + requestAnimationFrame passes prevents Android
 * WebView / mobile browser scroll anchoring from snapping back to old offsets
 * after conditional pane swaps.
 */
export function resetScrollToTop(extraContainers: Array<HTMLElement | null | undefined> = []): void {
  const apply = () => {
    if (typeof window !== 'undefined') {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      } catch {
        window.scrollTo(0, 0);
      }
    }
    if (typeof document !== 'undefined') {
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
    }
    for (const el of extraContainers) {
      if (el) {
        el.scrollTop = 0;
        el.scrollLeft = 0;
      }
    }
  };

  apply();
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      apply();
    });
  }
}
