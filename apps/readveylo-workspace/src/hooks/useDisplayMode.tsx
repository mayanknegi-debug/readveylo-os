import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePreferences } from '@/hooks/usePreferences';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import {
  type NativeFullscreenRuntime,
  getNativeFullscreen,
  getNativeFullscreenRuntime,
  setNativeFullscreen,
  subscribeNativeFullscreen,
} from '@/lib/windowDisplay';

export interface ShortcutSpec {
  id: string;
  keys: string;
  label: string;
  description: string;
  category: 'Display' | 'Navigation' | 'Help';
}

export const KEYBOARD_SHORTCUTS: ShortcutSpec[] = [
  {
    id: 'toggle-fullscreen',
    keys: 'F11 / Alt+Enter',
    label: 'Toggle Full-Screen Workspace Mode',
    description:
      'Hide app chrome and expand workspace panels to fill the entire display.',
    category: 'Display',
  },
  {
    id: 'exit-fullscreen',
    keys: 'Esc',
    label: 'Exit Full-Screen Workspace Mode',
    description:
      'Restore normal sidebar and workspace header when no dialog or maximized panel is active.',
    category: 'Display',
  },
  {
    id: 'switch-workspace-index',
    keys: 'Alt+1 .. Alt+9',
    label: 'Switch Workspace by Slot',
    description: 'Jump directly between saved workspaces while staying in your current display mode.',
    category: 'Navigation',
  },
  {
    id: 'cycle-workspaces',
    keys: 'Alt+[ / Alt+]',
    label: 'Previous / Next Workspace',
    description: 'Cycle through your workspace library in order.',
    category: 'Navigation',
  },
  {
    id: 'nav-pages',
    keys: 'Alt+H / W / ,',
    label: 'Open Home / Workspaces / Settings',
    description: 'Quickly open primary sections in normal mode.',
    category: 'Navigation',
  },
  {
    id: 'shortcuts-guide',
    keys: '?',
    label: 'Show Keyboard Shortcuts',
    description: 'Open this quick-reference guide whenever you are outside text fields.',
    category: 'Help',
  },
];

interface DisplayModeContextValue {
  isFullscreen: boolean;
  fullscreenRuntime: NativeFullscreenRuntime;
  shortcutsHelpOpen: boolean;
  displayNotice: string | null;
  dismissDisplayNotice: () => void;
  setFullscreen: (next: boolean) => Promise<boolean>;
  toggleFullscreen: () => Promise<boolean>;
  setShortcutsHelpOpen: (open: boolean) => void;
}

const DisplayModeContext = createContext<DisplayModeContextValue | null>(null);

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(target.closest('[contenteditable="true"], [role="textbox"]'));
}

function hasOpenModalDialog(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'));
}

export function DisplayModeProvider({ children }: { children: ReactNode }) {
  const { preferences } = usePreferences();
  const { workspaces, activeWorkspace, openWorkspace } = useWorkspaces();
  const navigate = useNavigate();
  const location = useLocation();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [shortcutsHelpOpen, setShortcutsHelpOpen] = useState(false);
  const [displayNotice, setDisplayNotice] = useState<string | null>(null);
  const fullscreenRuntime = useMemo(() => getNativeFullscreenRuntime(), []);
  const didStartupAttemptRef = useRef(false);

  const dismissDisplayNotice = useCallback(() => {
    setDisplayNotice(null);
  }, []);

  const setFullscreen = useCallback(async (next: boolean): Promise<boolean> => {
    const outcome = await setNativeFullscreen(next);
    setIsFullscreen(outcome.isFullscreen);
    if (!outcome.ok && outcome.error) {
      setDisplayNotice(outcome.error);
    } else if (outcome.ok) {
      setDisplayNotice(null);
    }
    return outcome.ok;
  }, []);

  const toggleFullscreen = useCallback(async (): Promise<boolean> => {
    return setFullscreen(!isFullscreen);
  }, [isFullscreen, setFullscreen]);

  // Keep fullscreen state synchronized with genuine native window / browser state.
  useEffect(() => {
    let mounted = true;
    void getNativeFullscreen().then((actual) => {
      if (mounted) {
        setIsFullscreen(actual);
      }
    });

    const unsubscribe = subscribeNativeFullscreen((nextFs) => {
      if (mounted) {
        setIsFullscreen(nextFs);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Optionally launch in native full-screen when configured in Settings.
  useEffect(() => {
    if (didStartupAttemptRef.current) return;
    didStartupAttemptRef.current = true;
    if (preferences.preferFullscreenOnLaunch) {
      void setFullscreen(true);
    }
  }, [preferences.preferFullscreenOnLaunch, setFullscreen]);

  // Keyboard shortcuts designed to avoid clashing with web panels or text inputs.
  useEffect(() => {
    const openWorkspaceTarget = (targetId: string) => {
      const outcome = openWorkspace(targetId);
      if (outcome.ok) {
        navigate(`/workspaces/${targetId}`);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const key = event.key;
      const lowerKey = key.toLowerCase();
      const editable = isEditableTarget(event.target);
      const modalOpen = hasOpenModalDialog();

      if (key === 'F11' && !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }

      if (
        key === 'Enter' &&
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey &&
        !editable
      ) {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }

      if (key === 'Escape' && !event.ctrlKey && !event.altKey && !event.metaKey) {
        if (shortcutsHelpOpen) {
          event.preventDefault();
          setShortcutsHelpOpen(false);
          return;
        }
        if (
          !modalOpen &&
          !editable &&
          isFullscreen &&
          !document.querySelector('[data-rv-panel-maximized="true"]')
        ) {
          event.preventDefault();
          void setFullscreen(false);
        }
        return;
      }

      if (
        key === '?' &&
        !editable &&
        !modalOpen &&
        !event.ctrlKey &&
        !event.altKey &&
        !event.metaKey
      ) {
        event.preventDefault();
        setShortcutsHelpOpen((prev) => !prev);
        return;
      }

      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || editable || modalOpen) {
        return;
      }

      if (/^[1-9]$/.test(key) && workspaces.length > 0) {
        const index = Number(key) - 1;
        const target = workspaces[index];
        if (target) {
          event.preventDefault();
          openWorkspaceTarget(target.id);
        }
        return;
      }

      if ((key === '[' || key === ']') && workspaces.length > 1) {
        event.preventDefault();
        const routeMatch = location.pathname.match(/^\/workspaces\/([^/]+)$/);
        const currentId = routeMatch?.[1] ?? activeWorkspace?.id ?? workspaces[0]?.id;
        const currentIndex = workspaces.findIndex((w) => w.id === currentId);
        const step = key === ']' ? 1 : -1;
        const nextIndex =
          currentIndex >= 0
            ? (currentIndex + step + workspaces.length) % workspaces.length
            : 0;
        const nextWs = workspaces[nextIndex];
        if (nextWs) {
          openWorkspaceTarget(nextWs.id);
        }
        return;
      }

      if (isFullscreen) return;

      if (lowerKey === 'h') {
        event.preventDefault();
        navigate('/');
        return;
      }
      if (lowerKey === 'w') {
        event.preventDefault();
        navigate('/workspaces');
        return;
      }
      if (key === ',') {
        event.preventDefault();
        navigate('/settings');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeWorkspace?.id,
    isFullscreen,
    location.pathname,
    navigate,
    openWorkspace,
    setFullscreen,
    shortcutsHelpOpen,
    toggleFullscreen,
    workspaces,
  ]);

  const value = useMemo<DisplayModeContextValue>(
    () => ({
      isFullscreen,
      fullscreenRuntime,
      shortcutsHelpOpen,
      displayNotice,
      dismissDisplayNotice,
      setFullscreen,
      toggleFullscreen,
      setShortcutsHelpOpen,
    }),
    [
      isFullscreen,
      fullscreenRuntime,
      shortcutsHelpOpen,
      displayNotice,
      dismissDisplayNotice,
      setFullscreen,
      toggleFullscreen,
    ]
  );

  return <DisplayModeContext.Provider value={value}>{children}</DisplayModeContext.Provider>;
}

export function useDisplayMode(): DisplayModeContextValue {
  const ctx = useContext(DisplayModeContext);
  if (!ctx) {
    throw new Error('useDisplayMode must be used within DisplayModeProvider');
  }
  return ctx;
}
