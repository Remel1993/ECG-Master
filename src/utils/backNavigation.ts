import { useEffect, useRef } from 'react';

type BackInterceptor = () => boolean;

const interceptors: Array<{ id: number; fn: BackInterceptor }> = [];
let nextInterceptorId = 1;
let guardArmer: (() => void) | null = null;

export function setBrowserBackGuardArmer(armer: (() => void) | null): void {
  guardArmer = armer;
}

/**
 * Ensures the browser/PWA/WebView history stack has a fresh user-gesture entry
 * whenever an internal sub-view (detail pane, quiz, modal, tab) is opened.
 */
export function notifySubViewPushed(): void {
  try {
    guardArmer?.();
  } catch {
    // ignore
  }
}

export function registerBackInterceptor(fn: BackInterceptor): () => void {
  const id = nextInterceptorId++;
  interceptors.push({ id, fn });
  return () => {
    const idx = interceptors.findIndex((item) => item.id === id);
    if (idx !== -1) {
      interceptors.splice(idx, 1);
    }
  };
}

/**
 * Executes registered back interceptors in LIFO order (innermost view first).
 * Returns true if an interceptor handled the back action.
 */
export function runBackInterceptors(): boolean {
  for (let i = interceptors.length - 1; i >= 0; i -= 1) {
    try {
      if (interceptors[i].fn()) {
        return true;
      }
    } catch {
      // ignore interceptor errors
    }
  }
  return false;
}

/**
 * Subscribes a module or modal's local back handler without causing re-registration churn.
 * Return true from handler when an internal sub-view/modal was closed; false to let AppShell step back.
 */
export function useBackInterceptor(handler: BackInterceptor): void {
  const handlerRef = useRef<BackInterceptor>(handler);
  handlerRef.current = handler;

  useEffect(() => {
    return registerBackInterceptor(() => handlerRef.current());
  }, []);
}
