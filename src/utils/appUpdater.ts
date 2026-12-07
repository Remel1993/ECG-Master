export interface AppUpdateCheckResult {
  status: 'update-available' | 'up-to-date' | 'no-releases' | 'error';
  currentVersion: string;
  currentBuild: number;
  latestVersion?: string;
  latestBuild?: number;
  publishedAt?: string;
  releaseName?: string;
  releaseNotes?: string;
  apkDownloadUrl?: string;
  apkFileName?: string;
  apkSizeBytes?: number;
  releasePageUrl?: string;
  isSignedRelease?: boolean;
  message: string;
}

type GitHubReleaseAsset = {
  name?: string;
  browser_download_url?: string;
  size?: number;
};

type GitHubReleaseResponse = {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
};

type CapacitorEcgMediaNav = {
  openExternalUrl?: (opts: { url: string }) => Promise<unknown>;
};

const rawEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const CURRENT_APP_VERSION = (rawEnv.VITE_APP_VERSION || '1.0.0').replace(/^v/i, '');
export const CURRENT_BUILD_NUMBER = (() => {
  const parsed = Number.parseInt(rawEnv.VITE_APP_BUILD_NUMBER || '', 10);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  const parts = CURRENT_APP_VERSION.split('.');
  const last = Number.parseInt(parts[parts.length - 1] || '0', 10);
  return Number.isFinite(last) ? last : 0;
})();

export const GITHUB_REPO = (rawEnv.VITE_GITHUB_REPO || 'Remel1993/ECG-Master').trim();

function parseSemverParts(version: string): number[] {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0] ?? '0';
  return cleaned.split('.').map((seg) => {
    const n = Number.parseInt(seg, 10);
    return Number.isFinite(n) ? n : 0;
  });
}

function compareVersions(a: string, b: string): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function isSafeHttpUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export async function checkForAppUpdate(): Promise<AppUpdateCheckResult> {
  const base = {
    currentVersion: CURRENT_APP_VERSION,
    currentBuild: CURRENT_BUILD_NUMBER,
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ...base,
      status: 'error',
      message: 'Sin conexión a internet. Conéctate para buscar actualizaciones.',
    };
  }

  const endpoint = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
  try {
    const resp = await fetch(endpoint, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
    });

    if (resp.status === 404) {
      return {
        ...base,
        status: 'no-releases',
        releasePageUrl: `https://github.com/${GITHUB_REPO}/releases`,
        message: 'Aún no hay ningún Release publicado en GitHub (o el repositorio es privado).',
      };
    }

    if (!resp.ok) {
      return {
        ...base,
        status: 'error',
        releasePageUrl: `https://github.com/${GITHUB_REPO}/releases`,
        message: `No se pudo consultar GitHub (código ${resp.status}). Intenta de nuevo en un momento.`,
      };
    }

    const data = (await resp.json()) as GitHubReleaseResponse;
    const latestTag = (data.tag_name || '').trim();
    const latestVersion = latestTag.replace(/^v/i, '') || '0.0.0';
    const latestParts = parseSemverParts(latestVersion);
    const latestBuild = latestParts[latestParts.length - 1] ?? 0;

    const apkAsset = (data.assets ?? []).find((asset) =>
      (asset.name || '').toLowerCase().endsWith('.apk')
    );
    const apkDownloadUrl = isSafeHttpUrl(apkAsset?.browser_download_url)
      ? apkAsset.browser_download_url
      : undefined;
    const releasePageUrl = isSafeHttpUrl(data.html_url)
      ? data.html_url
      : `https://github.com/${GITHUB_REPO}/releases/latest`;

    const isNewer =
      compareVersions(latestVersion, CURRENT_APP_VERSION) > 0 ||
      (CURRENT_BUILD_NUMBER > 0 && latestBuild > CURRENT_BUILD_NUMBER);

    const isSignedRelease = !(apkAsset?.name || '').toLowerCase().includes('debug');

    if (isNewer) {
      return {
        ...base,
        status: 'update-available',
        latestVersion,
        latestBuild,
        publishedAt: data.published_at,
        releaseName: data.name || `v${latestVersion}`,
        releaseNotes: data.body?.trim() || undefined,
        apkDownloadUrl,
        apkFileName: apkAsset?.name,
        apkSizeBytes: apkAsset?.size,
        releasePageUrl,
        isSignedRelease,
        message: `Nueva versión disponible: v${latestVersion}.`,
      };
    }

    return {
      ...base,
      status: 'up-to-date',
      latestVersion,
      latestBuild,
      publishedAt: data.published_at,
      apkDownloadUrl,
      apkFileName: apkAsset?.name,
      apkSizeBytes: apkAsset?.size,
      releasePageUrl,
      isSignedRelease,
      message: `Ya tienes la versión más reciente (v${CURRENT_APP_VERSION}).`,
    };
  } catch {
    return {
      ...base,
      status: 'error',
      releasePageUrl: `https://github.com/${GITHUB_REPO}/releases`,
      message: 'No se pudo conectar con GitHub. Verifica tu conexión a internet.',
    };
  }
}

export async function openUpdateDownloadUrl(url: string): Promise<boolean> {
  if (!isSafeHttpUrl(url) || typeof window === 'undefined') return false;

  const cap = (
    window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: { EcgMedia?: CapacitorEcgMediaNav };
        registerPlugin?: <T>(name: string) => T;
      };
    }
  ).Capacitor;

  if (cap?.isNativePlatform?.()) {
    const ecgMedia =
      cap.Plugins?.EcgMedia ?? cap.registerPlugin?.<CapacitorEcgMediaNav>('EcgMedia');
    if (ecgMedia?.openExternalUrl) {
      try {
        await ecgMedia.openExternalUrl({ url });
        return true;
      } catch {
        // fall through to anchor click
      }
    }
  }

  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
