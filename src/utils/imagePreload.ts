const decodedImages = new Set<string>();
const pendingDecodes = new Map<string, Promise<boolean>>();

export function isImageDecoded(src: string): boolean {
  return decodedImages.has(src);
}

export function markImageElementDecoded(
  src: string,
  imgEl: HTMLImageElement | null
): Promise<boolean> {
  if (!src) return Promise.resolve(false);
  if (decodedImages.has(src)) return Promise.resolve(true);

  if (imgEl && typeof imgEl.decode === 'function') {
    const p = imgEl
      .decode()
      .then(() => {
        decodedImages.add(src);
        return true;
      })
      .catch(() => {
        // Fallback if decode() rejects on already-loaded raster
        if (imgEl.complete && imgEl.naturalWidth > 0) {
          decodedImages.add(src);
          return true;
        }
        return false;
      });
    return p;
  }

  if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
    decodedImages.add(src);
    return Promise.resolve(true);
  }
  return Promise.resolve(false);
}

export function ensureImageDecoded(src: string): Promise<boolean> {
  if (!src || typeof Image === 'undefined') return Promise.resolve(false);
  if (decodedImages.has(src)) return Promise.resolve(true);

  const existing = pendingDecodes.get(src);
  if (existing) return existing;

  const promise = new Promise<boolean>((resolve) => {
    const img = new Image();
    let settled = false;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (ok) decodedImages.add(src);
      pendingDecodes.delete(src);
      resolve(ok);
    };

    const runDecode = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finish(true))
          .catch(() => finish(img.complete && img.naturalWidth > 0));
      } else {
        finish(img.complete && img.naturalWidth > 0);
      }
    };

    img.onload = runDecode;
    img.onerror = () => finish(false);
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      runDecode();
    }
  });

  pendingDecodes.set(src, promise);
  return promise;
}
