import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AppWindow,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Home,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { EMBED_FRIENDLY_WEB_PRESETS } from '@/lib/panelCatalog';
import {
  getEmbeddedBrowserBridge,
  isDesktopTauriRuntime,
  openPanelCompanionWindow,
  type EmbeddedBrowserPanelState,
} from '@/lib/nativeWebWindow';
import {
  SEARCH_ENGINES,
  getSearchEngineSpec,
  parseOmniboxInput,
  type SearchEngineId,
} from '@/lib/panelSecurity';
import type { PanelData, WorkspacePanelConfig } from '@/types/workspace';

interface WebPanelContentProps {
  panel: WorkspacePanelConfig;
  onUpdateData: (patch: Partial<PanelData>) => void;
}

interface EmbedBlockInfo {
  hostname: string;
  reasonCode?: 'x-frame-options' | 'csp-frame-ancestors' | 'unreachable';
  policy?: string;
  message: string;
}

interface SearchResultItem {
  title: string;
  description: string;
  url: string;
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'this website';
  }
}

export function WebPanelContent({ panel, onUpdateData }: WebPanelContentProps) {
  const inputId = useId();
  const engineSelectId = useId();
  const errorId = `${inputId}-error`;
  const viewportRef = useRef<HTMLDivElement>(null);

  const embeddedBridge = getEmbeddedBrowserBridge();
  const isEmbeddedDesktop = embeddedBridge !== null;
  const isDesktopTauri = isDesktopTauriRuntime();

  const savedUrl = panel.data.url ?? '';
  const searchEngine: SearchEngineId = panel.data.searchEngine ?? 'duckduckgo';

  const [addressInput, setAddressInput] = useState(savedUrl);
  const [history, setHistory] = useState<string[]>(() => (savedUrl ? [savedUrl] : []));
  const [historyIndex, setHistoryIndex] = useState<number>(() => (savedUrl ? 0 : -1));
  const [reloadNonce, setReloadNonce] = useState(0);
  const [forceEmbedUrl, setForceEmbedUrl] = useState<string | null>(null);
  const [blockInfo, setBlockInfo] = useState<EmbedBlockInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [companionNotice, setCompanionNotice] = useState<{
    tone: 'info' | 'error';
    message: string;
  } | null>(null);

  // Embedded Electron Chromium state
  const [nativeState, setNativeState] = useState<EmbeddedBrowserPanelState | null>(null);
  const lastSubmittedUrlRef = useRef<string>(savedUrl);
  const lastSentBoundsRef = useRef<{
    x: number;
    y: number;
    width: number;
    height: number;
    visible: boolean;
  } | null>(null);

  const pushBounds = useCallback(
    (bounds: { x: number; y: number; width: number; height: number }, visible: boolean) => {
      if (!embeddedBridge) return;
      const rx = Math.round(bounds.x);
      const ry = Math.round(bounds.y);
      const rw = Math.max(0, Math.round(bounds.width));
      const rh = Math.max(0, Math.round(bounds.height));
      const vis = Boolean(visible);
      const prev = lastSentBoundsRef.current;
      if (
        prev &&
        prev.x === rx &&
        prev.y === ry &&
        prev.width === rw &&
        prev.height === rh &&
        prev.visible === vis
      ) {
        return;
      }
      lastSentBoundsRef.current = { x: rx, y: ry, width: rw, height: rh, visible: vis };
      void embeddedBridge.updateBounds(panel.id, { x: rx, y: ry, width: rw, height: rh }, vis);
    },
    [embeddedBridge, panel.id]
  );

  // In-panel browser-mode Search view state (for non-Electron web preview)
  const [searchQuery, setSearchQuery] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [loadState, setLoadState] = useState<
    'idle' | 'checking' | 'blocked' | 'loading' | 'loaded' | 'slow' | 'search' | 'native'
  >(() => {
    if (!savedUrl) return 'idle';
    return isEmbeddedDesktop ? 'native' : 'checking';
  });
  const stallTimerRef = useRef<number | null>(null);

  const currentUrl =
    isEmbeddedDesktop
      ? nativeState?.url || (historyIndex >= 0 ? history[historyIndex] ?? '' : '')
      : historyIndex >= 0
        ? history[historyIndex] ?? ''
        : '';

  // Sync if panel url changes externally (e.g., workspace switch)
  useEffect(() => {
    if (isEmbeddedDesktop) {
      if (savedUrl && savedUrl !== lastSubmittedUrlRef.current) {
        lastSubmittedUrlRef.current = savedUrl;
        setAddressInput(savedUrl);
        setHistory([savedUrl]);
        setHistoryIndex(0);
        setSearchQuery(null);
        setLoadState('native');
        setError(null);
      } else if (!savedUrl && history.length > 0 && !nativeState?.url) {
        setAddressInput('');
        setHistory([]);
        setHistoryIndex(-1);
        setSearchQuery(null);
        setLoadState('idle');
      }
      return;
    }

    setAddressInput(savedUrl);
    setCompanionNotice(null);
    setSearchQuery(null);
    if (savedUrl && savedUrl !== (history[historyIndex] ?? '')) {
      setHistory([savedUrl]);
      setHistoryIndex(0);
      setForceEmbedUrl(null);
      setBlockInfo(null);
      setLoadState('checking');
    } else if (!savedUrl) {
      setHistory([]);
      setHistoryIndex(-1);
      setForceEmbedUrl(null);
      setBlockInfo(null);
      setLoadState('idle');
    }
    setError(null);
  }, [panel.id, savedUrl, isEmbeddedDesktop]);

  // Embedded Electron Chromium lifecycle: mount + listen to live navigation state
  useEffect(() => {
    if (!embeddedBridge) return;
    if (loadState !== 'native') {
      pushBounds({ x: 0, y: 0, width: 0, height: 0 }, false);
      return;
    }

    const targetUrl = currentUrl || savedUrl;
    if (!targetUrl) return;

    let active = true;
    const unsubscribe = embeddedBridge.onStateChange((state) => {
      if (!active || state.panelId !== panel.id) return;
      setNativeState(state);
      if (state.url && state.url !== lastSubmittedUrlRef.current) {
        lastSubmittedUrlRef.current = state.url;
        setAddressInput(state.url);
        onUpdateData({ url: state.url });
      }
      if (state.error) {
        setError(state.error);
      }
    });

    void embeddedBridge.mount(panel.id, targetUrl).then((res) => {
      if (active && res && !res.ok && res.error) {
        setError(res.error);
      }
    });

    return () => {
      active = false;
      unsubscribe();
      lastSentBoundsRef.current = null;
      void embeddedBridge.updateBounds(panel.id, { x: 0, y: 0, width: 0, height: 0 }, false);
    };
  }, [embeddedBridge, panel.id, loadState, pushBounds]);

  // Embedded Electron Chromium viewport bounds & modal clipping observer
  const syncNativeBounds = useCallback(() => {
    if (!embeddedBridge) return;
    const viewport = viewportRef.current;
    if (!viewport || loadState !== 'native') {
      pushBounds({ x: 0, y: 0, width: 0, height: 0 }, false);
      return;
    }

    const hasModal = Boolean(
      document.querySelector('dialog[open], [role="dialog"], [aria-modal="true"]')
    );
    const panelLocked = Boolean(viewport.closest('[data-rv-panel-locked="true"]'));
    if (hasModal || panelLocked || document.hidden) {
      pushBounds({ x: 0, y: 0, width: 0, height: 0 }, false);
      return;
    }

    const rect = viewport.getBoundingClientRect();
    const scrollHost = viewport.closest('main');
    const hostRect = scrollHost
      ? scrollHost.getBoundingClientRect()
      : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };

    const left = Math.max(rect.left, hostRect.left, 0);
    const top = Math.max(rect.top, hostRect.top, 0);
    const right = Math.min(rect.right, hostRect.right, window.innerWidth);
    const bottom = Math.min(rect.bottom, hostRect.bottom, window.innerHeight);

    const width = right - left;
    const height = bottom - top;
    const visible = width >= 60 && height >= 60 && rect.top >= hostRect.top - 24;

    pushBounds(
      { x: left, y: top, width: Math.max(0, width), height: Math.max(0, height) },
      visible
    );
  }, [embeddedBridge, loadState, pushBounds]);

  useEffect(() => {
    if (!embeddedBridge || loadState !== 'native') return;

    let rafId = 0;
    let settleTimerId = 0;
    let settleTimerLateId = 0;

    const scheduleSync = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        syncNativeBounds();
      });
    };

    const scheduleSettleSync = () => {
      scheduleSync();
      if (settleTimerId) window.clearTimeout(settleTimerId);
      if (settleTimerLateId) window.clearTimeout(settleTimerLateId);
      settleTimerId = window.setTimeout(() => {
        settleTimerId = 0;
        syncNativeBounds();
      }, 150);
      settleTimerLateId = window.setTimeout(() => {
        settleTimerLateId = 0;
        syncNativeBounds();
      }, 420);
    };

    scheduleSettleSync();

    const resizeObserver = new ResizeObserver(scheduleSettleSync);
    if (viewportRef.current) resizeObserver.observe(viewportRef.current);
    resizeObserver.observe(document.body);

    const mutationObserver = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === 'attributes') {
          scheduleSync();
          return;
        }
        if (record.type === 'childList') {
          for (const node of [...record.addedNodes, ...record.removedNodes]) {
            if (node instanceof Element) {
              if (
                node.matches('dialog, aside, [role="dialog"], [aria-modal="true"]') ||
                node.querySelector('dialog, [role="dialog"], [aria-modal="true"]')
              ) {
                scheduleSync();
                return;
              }
            }
          }
        }
      }
    });
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'aria-modal', 'data-rv-panel-locked'],
    });

    window.addEventListener('resize', scheduleSettleSync);
    document.addEventListener('scroll', scheduleSync, true);
    document.addEventListener('visibilitychange', scheduleSettleSync);
    document.addEventListener('fullscreenchange', scheduleSettleSync);
    const unsubFullscreen = window.readveyloWindow?.onFullscreenChange?.(scheduleSettleSync);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (settleTimerId) window.clearTimeout(settleTimerId);
      if (settleTimerLateId) window.clearTimeout(settleTimerLateId);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener('resize', scheduleSettleSync);
      document.removeEventListener('scroll', scheduleSync, true);
      document.removeEventListener('visibilitychange', scheduleSettleSync);
      document.removeEventListener('fullscreenchange', scheduleSettleSync);
      unsubFullscreen?.();
    };
  }, [embeddedBridge, loadState, syncNativeBounds]);

  // Browser-mode X-Frame-Options precheck so blocked sites render clean cards instead of sad icons
  useEffect(() => {
    if (isEmbeddedDesktop) return;
    if (loadState === 'search') return;

    const targetUrl = historyIndex >= 0 ? history[historyIndex] ?? '' : '';
    if (!targetUrl) {
      setBlockInfo(null);
      setLoadState('idle');
      return;
    }

    if (forceEmbedUrl === targetUrl) {
      setBlockInfo(null);
      setLoadState('loading');
      return;
    }

    const controller = new AbortController();
    let active = true;
    setBlockInfo(null);
    setLoadState('checking');

    (async () => {
      try {
        const res = await fetch(
          `/api/panel-embed-check?url=${encodeURIComponent(targetUrl)}`,
          { signal: controller.signal }
        );
        const contentType = res.headers.get('content-type') ?? '';
        if (res.ok && contentType.includes('application/json')) {
          const data = (await res.json()) as {
            checked?: boolean;
            embeddable?: boolean;
            hostname?: string;
            reasonCode?: 'x-frame-options' | 'csp-frame-ancestors' | 'unreachable';
            policy?: string;
            message?: string;
          };
          if (!active) return;
          if (data.checked && data.embeddable === false) {
            const host = data.hostname ?? getHostname(targetUrl);
            setBlockInfo({
              hostname: host,
              reasonCode: data.reasonCode,
              policy: data.policy,
              message:
                data.message ??
                `${host} does not allow loading inside embedded browser iframes.`,
            });
            setLoadState('blocked');
            return;
          }
        }
      } catch {
        if (!active || controller.signal.aborted) return;
      }

      if (active) {
        setBlockInfo(null);
        setLoadState('loading');
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [isEmbeddedDesktop, historyIndex, history, reloadNonce, forceEmbedUrl, loadState === 'search']);

  // Browser-mode iframe stall timer
  useEffect(() => {
    if (isEmbeddedDesktop) return;
    if (stallTimerRef.current) {
      window.clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
    if (loadState === 'loading' && currentUrl) {
      stallTimerRef.current = window.setTimeout(() => {
        setLoadState((prev) => (prev === 'loading' ? 'slow' : prev));
      }, 4500);
    }
    return () => {
      if (stallTimerRef.current) {
        window.clearTimeout(stallTimerRef.current);
      }
    };
  }, [isEmbeddedDesktop, loadState, currentUrl, reloadNonce]);

  const runBrowserModeSearch = async (query: string) => {
    setSearchQuery(query);
    setLoadState('search');
    setSearchLoading(true);
    setSearchResults([]);
    setBlockInfo(null);

    try {
      const res = await fetch(`/api/panel-search?q=${encodeURIComponent(query)}`);
      const contentType = res.headers.get('content-type') ?? '';
      if (res.ok && contentType.includes('application/json')) {
        const payload = (await res.json()) as {
          ok?: boolean;
          results?: SearchResultItem[];
        };
        setSearchResults(Array.isArray(payload.results) ? payload.results : []);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const navigateDirectUrl = (validatedUrl: string) => {
    setError(null);
    setCompanionNotice(null);
    setSearchQuery(null);
    setAddressInput(validatedUrl);
    setForceEmbedUrl(null);
    setBlockInfo(null);
    lastSubmittedUrlRef.current = validatedUrl;

    const nextHistory = history.slice(0, historyIndex + 1);
    if (nextHistory[nextHistory.length - 1] !== validatedUrl) {
      nextHistory.push(validatedUrl);
    }
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    onUpdateData({ url: validatedUrl });

    if (embeddedBridge) {
      const wasAlreadyNative = loadState === 'native';
      setLoadState('native');
      if (wasAlreadyNative) {
        void embeddedBridge.navigate(panel.id, validatedUrl).then((res) => {
          if (res && !res.ok && res.error) {
            setError(res.error);
          }
        });
      }
    } else {
      setLoadState('checking');
      setReloadNonce((n) => n + 1);
    }
  };

  const submitOmnibox = (rawInput: string, overrideEngine?: SearchEngineId) => {
    const parsed = parseOmniboxInput(rawInput, overrideEngine ?? searchEngine);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    if (parsed.kind === 'url') {
      navigateDirectUrl(parsed.url);
      return;
    }

    // Search query handling:
    if (embeddedBridge) {
      // Embedded Chromium opens live DuckDuckGo / Google / Bing / Wikipedia directly inside the panel!
      navigateDirectUrl(parsed.searchUrl);
    } else {
      // Browser preview renders clickable open-search results + direct engine launchers inside the panel.
      setError(null);
      setCompanionNotice(null);
      setAddressInput(parsed.query);
      void runBrowserModeSearch(parsed.query);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitOmnibox(addressInput);
  };

  const handleBack = () => {
    if (embeddedBridge) {
      void embeddedBridge.goBack(panel.id);
      return;
    }
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    const targetUrl = history[nextIdx];
    setHistoryIndex(nextIdx);
    setAddressInput(targetUrl);
    setSearchQuery(null);
    setError(null);
    setCompanionNotice(null);
    setForceEmbedUrl(null);
    setBlockInfo(null);
    setLoadState('checking');
    onUpdateData({ url: targetUrl });
  };

  const handleForward = () => {
    if (embeddedBridge) {
      void embeddedBridge.goForward(panel.id);
      return;
    }
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    const targetUrl = history[nextIdx];
    setHistoryIndex(nextIdx);
    setAddressInput(targetUrl);
    setSearchQuery(null);
    setError(null);
    setCompanionNotice(null);
    setForceEmbedUrl(null);
    setBlockInfo(null);
    setLoadState('checking');
    onUpdateData({ url: targetUrl });
  };

  const handleReload = () => {
    if (loadState === 'search' && searchQuery) {
      void runBrowserModeSearch(searchQuery);
      return;
    }
    if (!currentUrl) return;
    setError(null);
    setCompanionNotice(null);
    if (embeddedBridge) {
      void embeddedBridge.reload(panel.id);
      return;
    }
    setForceEmbedUrl(null);
    setBlockInfo(null);
    setLoadState('checking');
    setReloadNonce((n) => n + 1);
  };

  const handleShowHome = () => {
    setError(null);
    setCompanionNotice(null);
    setSearchQuery(null);
    setAddressInput('');
    setHistory([]);
    setHistoryIndex(-1);
    lastSubmittedUrlRef.current = '';
    onUpdateData({ url: '' });
    if (embeddedBridge) {
      void embeddedBridge.updateBounds(panel.id, { x: 0, y: 0, width: 0, height: 0 }, false);
    }
    setLoadState('idle');
  };

  const handleOpenCompanionWindow = async (urlOverride?: string) => {
    const target = urlOverride ?? currentUrl;
    if (!target) return;
    setCompanionNotice(null);
    const result = await openPanelCompanionWindow({
      panelId: panel.id,
      title: panel.title,
      url: target,
    });
    if (!result.ok) {
      setCompanionNotice({ tone: 'error', message: result.error });
      return;
    }
    setCompanionNotice({
      tone: 'info',
      message:
        result.mode === 'tauri-webview'
          ? 'Opened in an isolated ReadVeylo WebView2 App Window.'
          : 'Popup requested (if blocked by your browser, use Open in New Tab).',
    });
  };

  const canGoBack = isEmbeddedDesktop
    ? Boolean(nativeState?.canGoBack)
    : historyIndex > 0;
  const canGoForward = isEmbeddedDesktop
    ? Boolean(nativeState?.canGoForward)
    : historyIndex < history.length - 1;
  const isBusy = isEmbeddedDesktop
    ? Boolean(nativeState?.isLoading)
    : loadState === 'loading' || loadState === 'checking' || searchLoading;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Omnibox & Browser Navigation Bar */}
      <div
        className="flex shrink-0 flex-wrap items-center gap-1.5 px-2.5 py-2"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleBack}
            disabled={!canGoBack}
            aria-label="Back"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-primary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleForward}
            disabled={!canGoForward}
            aria-label="Forward"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-primary)' }}
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReload}
            disabled={!currentUrl && loadState !== 'search'}
            aria-label="Reload page"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-primary)' }}
          >
            <RefreshCw
              className={['h-3.5 w-3.5', isBusy ? 'animate-spin' : ''].join(' ')}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={handleShowHome}
            aria-label="Browser home and search"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex min-w-[180px] flex-1 basis-[240px] items-center gap-1">
          <label htmlFor={engineSelectId} className="visually-hidden">
            Search engine for {panel.title}
          </label>
          <select
            id={engineSelectId}
            value={searchEngine}
            onChange={(event) =>
              onUpdateData({ searchEngine: event.target.value as SearchEngineId })
            }
            aria-label="Search engine"
            className="h-7 shrink-0 rounded-[var(--radius-sm)] px-1.5 text-[11px] font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-control)',
            }}
          >
            {SEARCH_ENGINES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          <label htmlFor={inputId} className="visually-hidden">
            Search web or enter website URL for {panel.title}
          </label>
          <input
            id={inputId}
            type="text"
            inputMode="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={addressInput}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) => {
              setAddressInput(event.target.value);
              if (error) setError(null);
            }}
            placeholder="Search or enter URL (e.g. readveylo.site)"
            className="min-w-0 flex-1 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: error
                ? '1px solid var(--danger-primary)'
                : '1px solid var(--border-control)',
            }}
          />
          <button
            type="submit"
            className="rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-foreground)',
            }}
          >
            Go
          </button>
        </form>

        {currentUrl && (
          <div className="flex shrink-0 items-center gap-1">
            {!isEmbeddedDesktop && (
              <button
                type="button"
                onClick={() => void handleOpenCompanionWindow()}
                aria-label={
                  isDesktopTauri
                    ? `Open ${currentUrl} in ReadVeylo App Window`
                    : `Open ${currentUrl} in companion window`
                }
                className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--bg-surface)]"
                style={{
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <AppWindow className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {isDesktopTauri ? 'App Window' : 'Window'}
                </span>
              </button>
            )}

            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${currentUrl} in external browser tab`}
              className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-xs font-medium no-underline transition-colors hover:bg-[var(--bg-surface)]"
              style={{
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              <span className="hidden sm:inline">External</span>
            </a>
          </div>
        )}
      </div>

      {error && (
        <div
          id={errorId}
          role="alert"
          className="flex shrink-0 items-center gap-2 px-3 py-2 text-xs font-medium"
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-primary)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Viewport Area */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {loadState === 'idle' ? (
          <div className="app-scroll flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
            <div className="my-auto flex flex-col items-center gap-3 text-center">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
                style={{
                  backgroundColor: 'var(--accent-tint)',
                  color: 'var(--accent-primary)',
                }}
              >
                {isEmbeddedDesktop ? (
                  <Search className="h-4.5 w-4.5" />
                ) : (
                  <Globe className="h-4.5 w-4.5" />
                )}
              </div>
              <div className="max-w-md space-y-1">
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {isEmbeddedDesktop
                    ? `Lightweight Browser in ${panel.title}`
                    : `Search or Open Websites in ${panel.title}`}
                </p>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {isEmbeddedDesktop
                    ? 'Powered by an isolated Chromium WebContentsView. Search anything or open any website directly inside this panel.'
                    : 'Type any search query to browse open results, or enter a URL. Launch the desktop shell (npm run desktop) to embed every website directly inside panels.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => submitOmnibox('readveylo.site')}
                  className="rounded-[var(--radius-pill)] px-3 py-1 text-xs font-medium transition-colors cursor-pointer hover:border-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--accent-tint)',
                    color: 'var(--accent-primary)',
                    border: '1px solid color-mix(in oklab, var(--accent-primary) 30%, transparent)',
                  }}
                >
                  Open readveylo.site
                </button>
                <button
                  type="button"
                  onClick={() => submitOmnibox('open source desktop workspace')}
                  className="rounded-[var(--radius-pill)] px-3 py-1 text-xs font-medium transition-colors cursor-pointer hover:border-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  Sample Search
                </button>
                {EMBED_FRIENDLY_WEB_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => navigateDirectUrl(preset.url)}
                    className="rounded-[var(--radius-pill)] px-3 py-1 text-xs font-medium transition-colors cursor-pointer hover:border-[var(--accent-primary)]"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    Open {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : loadState === 'native' && isEmbeddedDesktop ? (
          <>
            <div
              ref={viewportRef}
              aria-label={`Embedded browser view for ${panel.title}`}
              className="relative flex min-h-0 w-full flex-1 items-center justify-center bg-white"
            >
              {nativeState?.isLoading && (
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Loading {getHostname(currentUrl)}...
                </span>
              )}
            </div>
            <div
              className="flex shrink-0 flex-nowrap items-center justify-between gap-2 px-3 py-1 text-[11px]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <span className="inline-flex min-w-0 flex-1 items-center gap-1.5">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--success-fg)' }}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {nativeState?.title
                    ? `${nativeState.title} — ${getHostname(currentUrl)}`
                    : `Embedded Chromium panel · ${getHostname(currentUrl)}`}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {isBusy ? 'Loading...' : 'Isolated WebContentsView'}
              </span>
            </div>
          </>
        ) : loadState === 'search' && searchQuery ? (
          <div className="app-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h4 className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Search: &ldquo;{searchQuery}&rdquo;
                </h4>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Click a Wikipedia result to open inline, or launch a full web search engine:
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {SEARCH_ENGINES.map((engine) => {
                  const target = engine.buildSearchUrl(searchQuery);
                  if (engine.id === 'wikipedia') {
                    return (
                      <button
                        key={engine.id}
                        type="button"
                        onClick={() => navigateDirectUrl(target)}
                        className="rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium cursor-pointer"
                        style={{
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-foreground)',
                        }}
                      >
                        Wikipedia Search
                      </button>
                    );
                  }
                  return (
                    <button
                      key={engine.id}
                      type="button"
                      onClick={() => void handleOpenCompanionWindow(target)}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium cursor-pointer hover:bg-[var(--bg-subtle)]"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Search className="h-3 w-3" aria-hidden="true" />
                      <span>{engine.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {companionNotice && (
              <p
                role="status"
                className="text-xs font-medium"
                style={{
                  color:
                    companionNotice.tone === 'error'
                      ? 'var(--danger-primary)'
                      : 'var(--success-fg)',
                }}
              >
                {companionNotice.message}
              </p>
            )}

            {searchLoading ? (
              <div className="flex items-center gap-2 py-6 text-xs" style={{ color: 'var(--text-muted)' }}>
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Searching Wikipedia OpenSearch...</span>
              </div>
            ) : searchResults.length > 0 ? (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {searchResults.map((item) => (
                  <li key={item.url}>
                    <button
                      type="button"
                      onClick={() => navigateDirectUrl(item.url)}
                      className="w-full rounded-[var(--radius-md)] px-3 py-2 text-left transition-colors cursor-pointer hover:border-[var(--accent-primary)]"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                        {item.title}
                      </div>
                      <div className="mt-0.5 truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {item.url}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div
                className="rounded-[var(--radius-md)] px-3 py-3 text-xs"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                No instant Wikipedia topic matched &ldquo;{searchQuery}&rdquo;. Choose{' '}
                {getSearchEngineSpec(searchEngine).name} above to search the open web, or run{' '}
                <code className="font-mono">npm run desktop:dev</code> to render DuckDuckGo and Google
                directly inside this panel.
              </div>
            )}
          </div>
        ) : loadState === 'checking' ? (
          <div className="app-scroll flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
            <div className="my-auto flex flex-col items-center gap-2.5 text-center">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
                style={{
                  backgroundColor: 'var(--accent-tint)',
                  color: 'var(--accent-primary)',
                }}
              >
                <RefreshCw className="h-4.5 w-4.5 animate-spin" />
              </div>
              <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Checking framing policy for {getHostname(currentUrl)}...
              </p>
            </div>
          </div>
        ) : loadState === 'blocked' && blockInfo ? (
          <div
            role="status"
            className="app-scroll flex min-h-0 flex-1 flex-col overflow-y-auto p-4"
          >
            <div className="my-auto flex flex-col items-center gap-3 text-center">
              <div
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
                style={{
                  backgroundColor: 'var(--cat-amber-bg)',
                  color: 'var(--cat-amber-fg)',
                }}
              >
                <ShieldAlert className="h-5 w-5" />
              </div>

              <div className="max-w-md space-y-1">
                <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {blockInfo.reasonCode === 'unreachable'
                    ? `Unable to reach ${blockInfo.hostname}`
                    : `${blockInfo.hostname} restricts browser iframe embedding`}
                </h4>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {blockInfo.message} Because you are viewing in a web browser tab, Chrome/Edge
                  blocks iframe embedding. To open every site directly inside panels, run{' '}
                  <code className="font-mono">npm run desktop:dev</code> or double-click{' '}
                  <code className="font-mono">Launch ReadVeylo Desktop.bat</code>.
                </p>
                {blockInfo.policy && (
                  <p
                    className="inline-block rounded-[var(--radius-sm)] px-2 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-muted)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {blockInfo.policy}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {isDesktopTauri ? (
                  <button
                    type="button"
                    onClick={() => void handleOpenCompanionWindow()}
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-foreground)',
                    }}
                  >
                    <AppWindow className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open in App Window</span>
                  </button>
                ) : (
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-semibold no-underline transition-colors"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-foreground)',
                    }}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open in New Tab</span>
                  </a>
                )}

                {!isDesktopTauri && (
                  <button
                    type="button"
                    onClick={() => void handleOpenCompanionWindow()}
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <AppWindow className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Popup Window</span>
                  </button>
                )}

                {isDesktopTauri && (
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-2.5 py-1.5 text-xs font-medium no-underline transition-colors hover:bg-[var(--bg-subtle)]"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open in New Tab</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setForceEmbedUrl(currentUrl)}
                  className="rounded-[var(--radius-md)] px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  Try Frame Anyway
                </button>
              </div>

              {companionNotice && (
                <p
                  role="status"
                  className="text-xs font-medium"
                  style={{
                    color:
                      companionNotice.tone === 'error'
                        ? 'var(--danger-primary)'
                        : 'var(--success-fg)',
                  }}
                >
                  {companionNotice.message}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Embed-friendly sites:
                </span>
                {EMBED_FRIENDLY_WEB_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => navigateDirectUrl(preset.url)}
                    className="rounded-[var(--radius-pill)] px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer hover:border-[var(--accent-primary)]"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {loadState === 'slow' && (
              <div
                role="status"
                className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--cat-amber-bg)',
                  color: 'var(--cat-amber-fg)',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <span>
                  Taking a while or blocked from embedding (X-Frame-Options / CSP)?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReload}
                    className="font-semibold underline cursor-pointer"
                  >
                    Retry
                  </button>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold underline"
                    style={{ color: 'inherit' }}
                  >
                    Open in Browser
                  </a>
                </div>
              </div>
            )}

            <iframe
              key={`${panel.id}-${currentUrl}-${reloadNonce}`}
              title={panel.title}
              src={currentUrl}
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => setLoadState('loaded')}
              onError={() => setLoadState('slow')}
              className="min-h-0 w-full flex-1 border-0 bg-white"
            />

            <div
              role="note"
              className="flex shrink-0 flex-nowrap items-center justify-between gap-2 px-3 py-1.5 text-[11px]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <span className="inline-flex min-w-0 flex-1 items-center gap-1.5">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {companionNotice
                    ? companionNotice.message
                    : 'Blank or refused? Site restricts framing (X-Frame-Options / CSP).'}
                </span>
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleOpenCompanionWindow()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors hover:bg-[var(--bg-surface)]"
                  style={{
                    color: 'var(--accent-primary)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <AppWindow className="h-3 w-3" aria-hidden="true" />
                  <span>{isDesktopTauri ? 'App Window' : 'Companion Window'}</span>
                </button>
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-medium no-underline transition-colors hover:bg-[var(--bg-surface)]"
                  style={{
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span>Open in Browser</span>
                </a>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
