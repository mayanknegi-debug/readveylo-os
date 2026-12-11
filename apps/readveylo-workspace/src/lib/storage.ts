import type {
  AppPreferences,
  LayoutProfileId,
  StartupBehavior,
  ThemePreference,
} from '@/types/workspace';

export const THEME_STORAGE_KEY = 'readveylo.color-scheme';
export const SETTINGS_STORAGE_KEY = 'readveylo.settings.v1';

const VALID_STARTUP_BEHAVIORS = new Set<StartupBehavior>([
  'restore-last',
  'home',
  'workspaces',
]);
const VALID_PROFILES = new Set<LayoutProfileId>([
  'compact',
  'balanced',
  'wide',
  'custom',
]);

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'system',
  startupBehavior: 'restore-last',
  defaultLayoutProfile: 'balanced',
  sidebarDefaultMode: 'expanded',
  reduceMotion: false,
  restoreWorkspaceState: true,
  preferFullscreenOnLaunch: false,
  confirmBeforeDelete: true,
  confirmBeforeBackupOverwrite: true,
};

function readSafeStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSafeStorage(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeSafeStorage(key: string): boolean {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function loadPreferences(): AppPreferences {
  const storedTheme = readSafeStorage(THEME_STORAGE_KEY);
  const theme: ThemePreference =
    storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : 'system';

  const rawSettings = readSafeStorage(SETTINGS_STORAGE_KEY);
  if (!rawSettings) {
    return { ...DEFAULT_PREFERENCES, theme };
  }

  try {
    const parsed = JSON.parse(rawSettings) as Partial<AppPreferences>;
    return {
      theme,
      startupBehavior:
        typeof parsed.startupBehavior === 'string' &&
        VALID_STARTUP_BEHAVIORS.has(parsed.startupBehavior as StartupBehavior)
          ? (parsed.startupBehavior as StartupBehavior)
          : DEFAULT_PREFERENCES.startupBehavior,
      defaultLayoutProfile:
        typeof parsed.defaultLayoutProfile === 'string' &&
        VALID_PROFILES.has(parsed.defaultLayoutProfile as LayoutProfileId)
          ? (parsed.defaultLayoutProfile as LayoutProfileId)
          : DEFAULT_PREFERENCES.defaultLayoutProfile,
      sidebarDefaultMode:
        parsed.sidebarDefaultMode === 'collapsed' ? 'collapsed' : 'expanded',
      reduceMotion: Boolean(parsed.reduceMotion),
      restoreWorkspaceState:
        typeof parsed.restoreWorkspaceState === 'boolean'
          ? parsed.restoreWorkspaceState
          : DEFAULT_PREFERENCES.restoreWorkspaceState,
      preferFullscreenOnLaunch: Boolean(parsed.preferFullscreenOnLaunch),
      confirmBeforeDelete:
        typeof parsed.confirmBeforeDelete === 'boolean'
          ? parsed.confirmBeforeDelete
          : DEFAULT_PREFERENCES.confirmBeforeDelete,
      confirmBeforeBackupOverwrite:
        typeof parsed.confirmBeforeBackupOverwrite === 'boolean'
          ? parsed.confirmBeforeBackupOverwrite
          : DEFAULT_PREFERENCES.confirmBeforeBackupOverwrite,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES, theme };
  }
}

export function savePreferences(preferences: AppPreferences): boolean {
  const themeSaved =
    preferences.theme === 'system'
      ? removeSafeStorage(THEME_STORAGE_KEY)
      : writeSafeStorage(THEME_STORAGE_KEY, preferences.theme);

  const settingsSaved = writeSafeStorage(
    SETTINGS_STORAGE_KEY,
    JSON.stringify({
      startupBehavior: preferences.startupBehavior,
      defaultLayoutProfile: preferences.defaultLayoutProfile,
      sidebarDefaultMode: preferences.sidebarDefaultMode,
      reduceMotion: preferences.reduceMotion,
      restoreWorkspaceState: preferences.restoreWorkspaceState,
      preferFullscreenOnLaunch: preferences.preferFullscreenOnLaunch,
      confirmBeforeDelete: preferences.confirmBeforeDelete,
      confirmBeforeBackupOverwrite: preferences.confirmBeforeBackupOverwrite,
    })
  );

  return themeSaved && settingsSaved;
}

export function applyThemeMeta(theme: ThemePreference): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const content = theme === 'system' ? 'light dark' : theme;

  if (meta) {
    meta.content = content;
  }
}

export function applyMotionPreference(reduceMotion: boolean): void {
  if (reduceMotion) {
    document.documentElement.dataset.reduceMotion = 'true';
  } else {
    delete document.documentElement.dataset.reduceMotion;
  }
}
