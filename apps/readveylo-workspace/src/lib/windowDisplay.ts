import { isTauriEnvironment } from '@/lib/tauri';

export type NativeFullscreenRuntime = 'tauri' | 'electron' | 'browser' | 'unsupported';

export interface WindowDisplayBridge {
  isAvailable: boolean;
  platform?: string;
  arch?: string;
  setFullscreen: (fullscreen: boolean) => Promise<{ ok: boolean; isFullscreen: boolean }>;
  isFullscreen: () => Promise<boolean>;
  onFullscreenChange: (callback: (payload: { isFullscreen: boolean }) => void) => () => void;
}

declare global {
  interface Window {
    readveyloWindow?: WindowDisplayBridge;
  }
}

export function getNativeFullscreenRuntime(): NativeFullscreenRuntime {
  if (typeof window === 'undefined') return 'unsupported';
  if (isTauriEnvironment()) return 'tauri';
  if (window.readveyloWindow?.isAvailable) return 'electron';
  if (typeof document !== 'undefined' && document.fullscreenEnabled) return 'browser';
  return 'unsupported';
}

export async function getNativeFullscreen(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  if (window.readveyloWindow?.isAvailable) {
    try {
      return await window.readveyloWindow.isFullscreen();
    } catch {
      return false;
    }
  }

  if (isTauriEnvironment()) {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      return await getCurrentWindow().isFullscreen();
    } catch {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        return await invoke<boolean>('is_main_fullscreen');
      } catch {
        return false;
      }
    }
  }

  if (typeof document !== 'undefined') {
    return Boolean(document.fullscreenElement);
  }
  return false;
}

export interface FullscreenToggleOutcome {
  ok: boolean;
  isFullscreen: boolean;
  runtime: NativeFullscreenRuntime;
  error?: string;
}

/**
 * Transitions the main application window into or out of genuine OS/browser full-screen mode.
 * Never simulates full-screen using CSS alone.
 */
export async function setNativeFullscreen(fullscreen: boolean): Promise<FullscreenToggleOutcome> {
  const runtime = getNativeFullscreenRuntime();

  if (runtime === 'electron' && window.readveyloWindow) {
    try {
      const res = await window.readveyloWindow.setFullscreen(fullscreen);
      return {
        ok: Boolean(res?.ok),
        isFullscreen: Boolean(res?.isFullscreen),
        runtime,
      };
    } catch {
      return {
        ok: false,
        isFullscreen: false,
        runtime,
        error: 'Desktop shell could not update native full-screen state.',
      };
    }
  }

  if (runtime === 'tauri') {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const win = getCurrentWindow();
      await win.setFullscreen(fullscreen);
      const actual = await win.isFullscreen();
      return { ok: true, isFullscreen: actual, runtime };
    } catch {
      try {
        const { invoke } = await import('@tauri-apps/api/core');
        const actual = await invoke<boolean>('set_main_fullscreen', { fullscreen });
        return { ok: true, isFullscreen: actual, runtime };
      } catch (err) {
        return {
          ok: false,
          isFullscreen: await getNativeFullscreen(),
          runtime,
          error:
            err instanceof Error
              ? err.message
              : 'Native window API could not change full-screen mode.',
        };
      }
    }
  }

  if (runtime === 'browser' && typeof document !== 'undefined') {
    try {
      if (fullscreen) {
        if (!document.fullscreenElement) {
          await new Promise<void>((resolve, reject) => {
            let settled = false;
            const cleanup = () => {
              document.removeEventListener('fullscreenchange', onDone);
              document.removeEventListener('fullscreenerror', onFail);
            };
            const onDone = () => {
              if (settled) return;
              settled = true;
              cleanup();
              resolve();
            };
            const onFail = () => {
              if (settled) return;
              settled = true;
              cleanup();
              reject(new Error('Full-screen request declined by browser host.'));
            };
            document.addEventListener('fullscreenchange', onDone);
            document.addEventListener('fullscreenerror', onFail);
            const timer = setTimeout(onDone, 500);
            document.documentElement
              .requestFullscreen()
              .then(() => {
                clearTimeout(timer);
                onDone();
              })
              .catch((err) => {
                clearTimeout(timer);
                if (!settled) {
                  settled = true;
                  cleanup();
                  reject(err);
                }
              });
          });
        }
        const isNowFs = Boolean(document.fullscreenElement);
        return isNowFs
          ? { ok: true, isFullscreen: true, runtime }
          : {
              ok: false,
              isFullscreen: false,
              runtime,
              error:
                'Browser preview host prevented full-screen expansion. Run the standalone Tauri or Electron desktop shell (npm run desktop) for native OS full-screen.',
            };
      }
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
      return {
        ok: true,
        isFullscreen: Boolean(document.fullscreenElement),
        runtime,
      };
    } catch {
      return {
        ok: false,
        isFullscreen: Boolean(document.fullscreenElement),
        runtime,
        error:
          'Browser preview host prevented full-screen expansion. Run the standalone Tauri or Electron desktop shell (npm run desktop) for native OS full-screen.',
      };
    }
  }

  return {
    ok: false,
    isFullscreen: false,
    runtime,
    error: 'Native full-screen mode is unavailable in this environment.',
  };
}

export function subscribeNativeFullscreen(
  onChange: (isFullscreen: boolean) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const cleanups: Array<() => void> = [];

  if (window.readveyloWindow?.onFullscreenChange) {
    cleanups.push(
      window.readveyloWindow.onFullscreenChange((payload) => {
        onChange(Boolean(payload?.isFullscreen));
      })
    );
  }

  if (typeof document !== 'undefined') {
    const handleFsChange = () => {
      if (getNativeFullscreenRuntime() === 'browser') {
        onChange(Boolean(document.fullscreenElement));
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    cleanups.push(() => document.removeEventListener('fullscreenchange', handleFsChange));
  }

  if (isTauriEnvironment()) {
    let active = true;
    let unlistenTauri: (() => void) | undefined;
    void (async () => {
      try {
        const { getCurrentWindow } = await import('@tauri-apps/api/window');
        const win = getCurrentWindow();
        const unlisten = await win.onResized(async () => {
          if (!active) return;
          try {
            onChange(await win.isFullscreen());
          } catch {
            // Ignore resize probe errors during teardown
          }
        });
        if (!active) {
          unlisten();
        } else {
          unlistenTauri = unlisten;
        }
      } catch {
        // Ignore if window events API unavailable
      }
    })();
    cleanups.push(() => {
      active = false;
      unlistenTauri?.();
    });
  }

  return () => {
    for (const fn of cleanups) {
      fn();
    }
  };
}
