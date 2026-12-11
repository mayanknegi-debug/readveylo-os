import { BRAND_INFO } from '@/lib/brand';
import { sanitizePreset } from '@/lib/presetStore';
import {
  MAX_WORKSPACE_NAME_LENGTH,
  generateId,
  sanitizeWorkspace,
} from '@/lib/workspaceEngine';
import type {
  CustomLayoutPreset,
  LocalBackupSnapshot,
  Workspace,
  WorkspaceBackupPayload,
  WorkspaceStoreState,
} from '@/types/workspace';

export const SNAPSHOTS_STORAGE_KEY = 'readveylo.backups.snapshots.v1';
export const MAX_LOCAL_SNAPSHOTS = 8;
export const MAX_IMPORT_CHARS = 5_000_000;

const SENSITIVE_QUERY_KEYS = new Set([
  'token',
  'access_token',
  'id_token',
  'refresh_token',
  'auth',
  'auth_token',
  'key',
  'api_key',
  'apikey',
  'secret',
  'client_secret',
  'password',
  'passwd',
  'pwd',
  'session',
  'sessionid',
  'sid',
  'cookie',
  'jwt',
  'code',
  'signature',
  'sig',
  'x-amz-signature',
  'x-amz-credential',
  'x-amz-security-token',
]);

/**
 * Removes embedded URL credentials and known token/session query parameters
 * before saving portable backups or snapshots.
 */
export function stripSensitiveUrlParams(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.username = '';
    parsed.password = '';
    for (const key of [...parsed.searchParams.keys()]) {
      const normalizedKey = key.trim().toLowerCase();
      const val = (parsed.searchParams.get(key) ?? '').trim().toLowerCase();
      if (
        SENSITIVE_QUERY_KEYS.has(normalizedKey) ||
        normalizedKey.endsWith('_token') ||
        normalizedKey.endsWith('_secret') ||
        val.startsWith('bearer ')
      ) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function sanitizeWorkspaceForBackup(workspace: Workspace): Workspace {
  return {
    ...workspace,
    customDimensions: workspace.customDimensions ? { ...workspace.customDimensions } : null,
    settings: { ...workspace.settings },
    panelConfig: workspace.panelConfig.map((panel) => ({
      ...panel,
      data: {
        ...panel.data,
        url: panel.data.url ? stripSensitiveUrlParams(panel.data.url) : undefined,
      },
    })),
  };
}

export function buildPortableBackup(
  workspaces: Workspace[],
  presets: CustomLayoutPreset[]
): WorkspaceBackupPayload {
  return {
    schema: 'readveylo-workspace-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    appVersion: BRAND_INFO.version,
    workspaces: workspaces.map(sanitizeWorkspaceForBackup),
    presets: presets
      .map((preset) => sanitizePreset(preset))
      .filter((preset): preset is CustomLayoutPreset => preset !== null),
  };
}

export function downloadBackupFile(payload: WorkspaceBackupPayload): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `readveylo-backup-${dateStamp}.json`;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
  return filename;
}

export interface BackupInspectionResult {
  ok: true;
  workspaces: Workspace[];
  presets: CustomLayoutPreset[];
  skippedWorkspaces: number;
  skippedPresets: number;
  conflictingNames: string[];
  exportedAt: string | null;
  warnings: string[];
}

export type BackupInspectionOutcome =
  | BackupInspectionResult
  | { ok: false; error: string };

export function inspectBackupJson(
  rawText: string,
  existingWorkspaces: Workspace[]
): BackupInspectionOutcome {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Select or paste a non-empty JSON backup file.' };
  }
  if (rawText.length > MAX_IMPORT_CHARS) {
    return {
      ok: false,
      error: 'Backup file is too large (maximum 5 MB supported).',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'The selected file is not valid JSON. Choose an unmodified ReadVeylo backup file.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup root must be a valid JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  const warnings: string[] = [];

  if (obj.schema !== undefined && obj.schema !== 'readveylo-workspace-backup') {
    return {
      ok: false,
      error: 'Unrecognized backup format. Expected a ReadVeylo Workspace backup file.',
    };
  }

  // Support standard backup payload or direct store export (`{ workspaces: [...] }`).
  const rawWorkspaces = Array.isArray(obj.workspaces)
    ? obj.workspaces
    : obj.state &&
        typeof obj.state === 'object' &&
        Array.isArray((obj.state as Record<string, unknown>).workspaces)
      ? ((obj.state as Record<string, unknown>).workspaces as unknown[])
      : null;

  const rawPresets = Array.isArray(obj.presets) ? obj.presets : [];

  if (!rawWorkspaces) {
    return {
      ok: false,
      error: 'Backup file does not contain a valid workspaces list.',
    };
  }

  const seenWsIds = new Set<string>();
  const validWorkspaces: Workspace[] = [];
  let skippedWorkspaces = 0;

  for (const item of rawWorkspaces) {
    const sanitized = sanitizeWorkspace(item);
    if (sanitized && !seenWsIds.has(sanitized.id)) {
      seenWsIds.add(sanitized.id);
      validWorkspaces.push(sanitizeWorkspaceForBackup(sanitized));
    } else {
      skippedWorkspaces += 1;
    }
  }

  const seenPresetIds = new Set<string>();
  const validPresets: CustomLayoutPreset[] = [];
  let skippedPresets = 0;

  for (const item of rawPresets) {
    const cleaned = sanitizePreset(item);
    if (cleaned && !seenPresetIds.has(cleaned.id)) {
      seenPresetIds.add(cleaned.id);
      validPresets.push(cleaned);
    } else {
      skippedPresets += 1;
    }
  }

  if (validWorkspaces.length === 0 && validPresets.length === 0) {
    return {
      ok: false,
      error: 'No recoverable workspaces or layout presets were found in this backup file.',
    };
  }

  if (skippedWorkspaces > 0) {
    warnings.push(
      `Skipped ${skippedWorkspaces} damaged or duplicate workspace ${skippedWorkspaces === 1 ? 'entry' : 'entries'}.`
    );
  }
  if (skippedPresets > 0) {
    warnings.push(
      `Skipped ${skippedPresets} invalid preset ${skippedPresets === 1 ? 'entry' : 'entries'}.`
    );
  }

  const existingNames = new Set(existingWorkspaces.map((w) => w.name.toLowerCase()));
  const conflictingNames = validWorkspaces
    .map((w) => w.name)
    .filter((name) => existingNames.has(name.toLowerCase()));

  return {
    ok: true,
    workspaces: validWorkspaces,
    presets: validPresets,
    skippedWorkspaces,
    skippedPresets,
    conflictingNames,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : null,
    warnings,
  };
}

function disambiguateImportedName(baseName: string, takenNames: Set<string>): string {
  if (!takenNames.has(baseName.toLowerCase())) {
    return baseName;
  }
  const clean = baseName.replace(/\s+\(Imported(?:\s+\d+)?\)$/i, '').trim();
  const first = `${clean.slice(0, MAX_WORKSPACE_NAME_LENGTH - 11)} (Imported)`.slice(
    0,
    MAX_WORKSPACE_NAME_LENGTH
  );
  if (!takenNames.has(first.toLowerCase())) {
    return first;
  }
  for (let i = 2; i < 100; i += 1) {
    const suffix = ` (Imported ${i})`;
    const candidate = `${clean.slice(0, MAX_WORKSPACE_NAME_LENGTH - suffix.length)}${suffix}`;
    if (!takenNames.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return `${clean.slice(0, MAX_WORKSPACE_NAME_LENGTH - 9)} Imported`;
}

function cloneWorkspaceWithFreshIds(workspace: Workspace, nextName?: string): Workspace {
  const freshPanels = workspace.panelConfig.map((panel) => ({
    ...panel,
    id: generateId('panel'),
    data: { ...panel.data },
  }));
  const focusIdx = workspace.panelConfig.findIndex(
    (p) => p.id === workspace.settings.defaultFocusPanelId
  );

  return {
    ...workspace,
    id: generateId('ws'),
    name: nextName ?? workspace.name,
    customDimensions: workspace.customDimensions ? { ...workspace.customDimensions } : null,
    panelConfig: freshPanels,
    settings: {
      ...workspace.settings,
      defaultFocusPanelId:
        focusIdx >= 0 ? freshPanels[focusIdx]?.id ?? null : freshPanels[0]?.id ?? null,
    },
  };
}

export function applyImportedBackup(
  currentState: WorkspaceStoreState,
  currentPresets: CustomLayoutPreset[],
  inspection: BackupInspectionResult,
  mode: 'merge' | 'replace'
): { nextState: WorkspaceStoreState; nextPresets: CustomLayoutPreset[]; importedCount: number } {
  if (mode === 'replace') {
    const clonedWorkspaces = inspection.workspaces.map((ws) => cloneWorkspaceWithFreshIds(ws));
    const clonedPresets = inspection.presets.map((preset) => ({
      ...preset,
      id: generateId('preset'),
      panels: preset.panels.map((p) => ({
        ...p,
        initialData: p.initialData ? { ...p.initialData } : undefined,
      })),
    }));
    return {
      nextState: {
        version: 1,
        activeWorkspaceId: clonedWorkspaces[0]?.id ?? null,
        workspaces: clonedWorkspaces,
      },
      nextPresets: clonedPresets,
      importedCount: clonedWorkspaces.length,
    };
  }

  // Merge safely with fresh IDs so existing workspaces remain untouched and independent.
  const takenNames = new Set(currentState.workspaces.map((w) => w.name.toLowerCase()));
  const mergedImported = inspection.workspaces.map((ws) => {
    const resolvedName = disambiguateImportedName(ws.name, takenNames);
    takenNames.add(resolvedName.toLowerCase());
    return cloneWorkspaceWithFreshIds(ws, resolvedName);
  });

  const existingPresetKeys = new Set(currentPresets.map((p) => p.name.toLowerCase()));
  const mergedNewPresets = inspection.presets
    .filter((p) => !existingPresetKeys.has(p.name.toLowerCase()))
    .map((p) => ({
      ...p,
      id: generateId('preset'),
      panels: p.panels.map((panel) => ({
        ...panel,
        initialData: panel.initialData ? { ...panel.initialData } : undefined,
      })),
    }));

  return {
    nextState: {
      version: 1,
      activeWorkspaceId: currentState.activeWorkspaceId ?? mergedImported[0]?.id ?? null,
      workspaces: [...mergedImported, ...currentState.workspaces],
    },
    nextPresets: [...mergedNewPresets, ...currentPresets],
    importedCount: mergedImported.length,
  };
}

export function loadLocalSnapshots(): LocalBackupSnapshot[] {
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: LocalBackupSnapshot[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      if (typeof obj.id !== 'string' || typeof obj.label !== 'string') continue;
      const rawWs = Array.isArray(obj.workspaces) ? obj.workspaces : [];
      const cleanedWs = rawWs
        .map((w) => sanitizeWorkspace(w))
        .filter((w): w is Workspace => w !== null)
        .map(sanitizeWorkspaceForBackup);
      const rawPresets = Array.isArray(obj.presets) ? obj.presets : [];
      const cleanedPresets = rawPresets
        .map((p) => sanitizePreset(p))
        .filter((p): p is CustomLayoutPreset => p !== null);

      valid.push({
        id: obj.id,
        label: obj.label.slice(0, 80),
        createdAt:
          typeof obj.createdAt === 'string' && !Number.isNaN(new Date(obj.createdAt).getTime())
            ? obj.createdAt
            : new Date().toISOString(),
        workspaceCount: cleanedWs.length,
        presetCount: cleanedPresets.length,
        workspaces: cleanedWs,
        presets: cleanedPresets,
      });
      if (valid.length >= MAX_LOCAL_SNAPSHOTS) break;
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveLocalSnapshots(snapshots: LocalBackupSnapshot[]): boolean {
  try {
    const serialized = JSON.stringify(snapshots.slice(0, MAX_LOCAL_SNAPSHOTS));
    if (window.localStorage.getItem(SNAPSHOTS_STORAGE_KEY) === serialized) {
      return true;
    }
    window.localStorage.setItem(SNAPSHOTS_STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function createLocalSnapshot(
  label: string,
  workspaces: Workspace[],
  presets: CustomLayoutPreset[]
): LocalBackupSnapshot {
  const sanitizedWs = workspaces.map(sanitizeWorkspaceForBackup);
  const sanitizedPresets = presets
    .map((p) => sanitizePreset(p))
    .filter((p): p is CustomLayoutPreset => p !== null);

  return {
    id: generateId('snap'),
    label: label.trim().slice(0, 80) || 'Manual Local Snapshot',
    createdAt: new Date().toISOString(),
    workspaceCount: sanitizedWs.length,
    presetCount: sanitizedPresets.length,
    workspaces: sanitizedWs,
    presets: sanitizedPresets,
  };
}

export function deleteLocalSnapshot(
  snapshots: LocalBackupSnapshot[],
  snapshotId: string
): LocalBackupSnapshot[] {
  return snapshots.filter((s) => s.id !== snapshotId);
}
