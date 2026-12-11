import { BRAND_INFO } from '@/lib/brand';
import type { AppRuntimeMetadata } from '@/types/workspace';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export function isTauriEnvironment(): boolean {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

export async function getRuntimeMetadata(): Promise<AppRuntimeMetadata> {
  if (isTauriEnvironment()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const metadata = await invoke<Omit<AppRuntimeMetadata, 'runtimeSource'>>(
        'get_app_metadata'
      );
      return {
        ...metadata,
        runtimeSource: 'tauri',
      };
    } catch {
      // Fallback cleanly if IPC is unavailable during initialization.
    }
  }

  const isElectronDesktop =
    typeof window !== 'undefined' && Boolean(window.readveyloBrowser?.isAvailable);
  const rawPlatform =
    typeof window !== 'undefined' ? window.readveyloWindow?.platform : undefined;
  const rawArch =
    typeof window !== 'undefined' ? window.readveyloWindow?.arch : undefined;

  let platformLabel = 'Desktop (Web Preview)';
  if (isElectronDesktop) {
    if (rawPlatform === 'linux') {
      platformLabel = 'Linux (Electron Chromium)';
    } else if (rawPlatform === 'darwin') {
      platformLabel = 'macOS (Electron Chromium)';
    } else {
      platformLabel = 'Windows (Electron Chromium)';
    }
  } else if (typeof navigator !== 'undefined' && /Linux/i.test(navigator.userAgent)) {
    platformLabel = 'Linux (Browser Preview)';
  } else {
    platformLabel = 'Windows (WebView2 target)';
  }

  return {
    productName: BRAND_INFO.productName,
    version: BRAND_INFO.version,
    manufacturer: BRAND_INFO.manufacturer,
    brand: BRAND_INFO.brand,
    attribution: BRAND_INFO.attribution,
    stage: BRAND_INFO.stageLabel,
    platform: platformLabel,
    arch: rawArch || 'x64',
    runtimeSource: isElectronDesktop ? 'electron' : 'web-preview',
  };
}
