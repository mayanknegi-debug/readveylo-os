import { validateWebUrl } from '@/lib/panelSecurity';
import { isTauriEnvironment } from '@/lib/tauri';

export interface EmbeddedBrowserBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EmbeddedBrowserPanelState {
  panelId: string;
  url: string;
  title: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  error?: string | null;
  failedUrl?: string;
}

export interface EmbeddedBrowserBridge {
  isAvailable: boolean;
  mount: (panelId: string, url: string) => Promise<{ ok: boolean; error?: string }>;
  updateBounds: (
    panelId: string,
    bounds: EmbeddedBrowserBounds,
    visible: boolean
  ) => Promise<boolean>;
  navigate: (panelId: string, url: string) => Promise<{ ok: boolean; error?: string }>;
  goBack: (panelId: string) => Promise<boolean>;
  goForward: (panelId: string) => Promise<boolean>;
  reload: (panelId: string) => Promise<boolean>;
  destroy: (panelId: string) => Promise<boolean>;
  hideAll: () => Promise<boolean>;
  onStateChange: (callback: (state: EmbeddedBrowserPanelState) => void) => () => void;
}

declare global {
  interface Window {
    readveyloBrowser?: EmbeddedBrowserBridge;
  }
}

export function getEmbeddedBrowserBridge(): EmbeddedBrowserBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = window.readveyloBrowser;
  return bridge && bridge.isAvailable ? bridge : null;
}

export function isEmbeddedDesktopBrowser(): boolean {
  return getEmbeddedBrowserBridge() !== null;
}

export async function destroyEmbeddedBrowserPanel(panelId: string): Promise<void> {
  const bridge = getEmbeddedBrowserBridge();
  if (!bridge) return;
  try {
    await bridge.destroy(panelId);
  } catch {
    // Best-effort cleanup when closing or deleting a panel.
  }
}

export async function hideAllEmbeddedBrowserPanels(): Promise<void> {
  const bridge = getEmbeddedBrowserBridge();
  if (!bridge) return;
  try {
    await bridge.hideAll();
  } catch {
    // Best-effort cleanup when switching workspaces or pages.
  }
}

export type CompanionWindowResult =
  | {
      ok: true;
      mode: 'tauri-webview' | 'browser-popup';
      label?: string;
    }
  | {
      ok: false;
      error: string;
      popupBlocked?: boolean;
    };

export function isDesktopTauriRuntime(): boolean {
  return isTauriEnvironment();
}

export async function openPanelCompanionWindow(params: {
  panelId: string;
  title: string;
  url: string;
}): Promise<CompanionWindowResult> {
  const check = validateWebUrl(params.url);
  if (!check.ok) {
    return { ok: false, error: check.error };
  }

  if (isDesktopTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const label = await invoke<string>('open_panel_web_window', {
        panelId: params.panelId,
        title: params.title,
        url: check.url,
      });
      return { ok: true, mode: 'tauri-webview', label };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to open companion WebView window.',
      };
    }
  }

  if (typeof window === 'undefined' || typeof window.open !== 'function') {
    return { ok: false, error: 'Browser window opening is unavailable here.' };
  }

  const opened = window.open(
    check.url,
    '_blank',
    'popup=yes,width=1080,height=760,noopener,noreferrer'
  );

  // With `noopener`, browsers return `null` whether the popup opened or was blocked by popup settings.
  void opened;
  return { ok: true, mode: 'browser-popup' };
}

export async function focusPanelCompanionWindow(panelId: string): Promise<boolean> {
  if (!isDesktopTauriRuntime()) return false;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<boolean>('focus_panel_web_window', { panelId });
  } catch {
    return false;
  }
}

export async function closePanelCompanionWindow(panelId: string): Promise<boolean> {
  if (!isDesktopTauriRuntime()) return false;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke<boolean>('close_panel_web_window', { panelId });
  } catch {
    return false;
  }
}

export async function closeAllPanelCompanionWindows(): Promise<void> {
  if (!isDesktopTauriRuntime()) return;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke<number>('close_all_panel_web_windows');
  } catch {
    // Best-effort cleanup when closing or leaving a workspace.
  }
}
