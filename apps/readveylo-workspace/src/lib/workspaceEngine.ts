import {
  clampPanelCols,
  clampPanelHeight,
  getPanelTypeSpec,
} from '@/lib/panelCatalog';
import { validateWebUrl } from '@/lib/panelSecurity';
import { clampDimensions } from '@/lib/workspaceProfiles';
import type {
  AddPanelInput,
  CreateWorkspaceInput,
  CustomLayoutPreset,
  LayoutDimensions,
  LayoutProfileId,
  PanelData,
  PanelType,
  TemplateCustomPanelInput,
  UpdatePanelPatch,
  UpdateWorkspaceSettingsPatch,
  Workspace,
  WorkspacePanelConfig,
  WorkspaceStoreState,
} from '@/types/workspace';

export const WORKSPACES_STORAGE_KEY = 'readveylo.workspaces.v1';
export const WORKSPACES_RECOVERY_BACKUP_KEY = 'readveylo.workspaces.recovery.v1';
export const MAX_WORKSPACE_NAME_LENGTH = 80;
export const MAX_PANEL_TITLE_LENGTH = 60;

const VALID_PROFILES = new Set<LayoutProfileId>(['compact', 'balanced', 'wide', 'custom']);
const VALID_PANEL_TYPES = new Set<PanelType>(['web', 'notes', 'placeholder']);

export interface LoadStoreResult {
  state: WorkspaceStoreState;
  warning: string | null;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function buildCustomPanelConfig(
  draftPanels: TemplateCustomPanelInput[]
): WorkspacePanelConfig[] {
  return draftPanels.map((draft, index) => {
    const spec = getPanelTypeSpec(draft.type);
    const titleCheck = validatePanelTitle(draft.title ?? spec.defaultTitle);
    const title = titleCheck.valid ? titleCheck.trimmed : spec.defaultTitle;
    const widthCols = clampPanelCols(draft.widthCols ?? spec.defaultWidthCols);
    const heightPx = clampPanelHeight(draft.heightPx ?? spec.defaultHeightPx);
    return {
      id: generateId('panel'),
      type: draft.type,
      title,
      compactLabel: spec.shortLabel,
      role: draft.role?.trim() || spec.description,
      gridArea: `custom-${index + 1}`,
      proportionPercent: Math.round((widthCols / 12) * 100),
      widthCols,
      heightPx,
      visible: true,
      minimized: false,
      data: draft.initialData ? { ...draft.initialData } : {},
    };
  });
}

export function validateWorkspaceName(
  rawName: string
): { valid: true; trimmed: string } | { valid: false; error: string } {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter a workspace name.' };
  }
  if (trimmed.length > MAX_WORKSPACE_NAME_LENGTH) {
    return {
      valid: false,
      error: `Workspace name must be ${MAX_WORKSPACE_NAME_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true, trimmed };
}

export function validatePanelTitle(
  rawTitle: string
): { valid: true; trimmed: string } | { valid: false; error: string } {
  const trimmed = rawTitle.trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter a panel title.' };
  }
  if (trimmed.length > MAX_PANEL_TITLE_LENGTH) {
    return {
      valid: false,
      error: `Panel title must be ${MAX_PANEL_TITLE_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true, trimmed };
}

function isValidIsoString(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false;
  return !Number.isNaN(new Date(value).getTime());
}

function inferLegacyPanelType(id: string, title: string): PanelType {
  const haystack = `${id} ${title}`.toLowerCase();
  if (haystack.includes('note') || haystack.includes('script') || haystack.includes('synthesis') || haystack.includes('plan')) {
    return 'notes';
  }
  if (haystack.includes('slot') || haystack.includes('outline') || haystack.includes('runbook') || haystack.includes('placeholder') || haystack.includes('checklist')) {
    return 'placeholder';
  }
  return 'web';
}

const VALID_SEARCH_ENGINES = new Set(['duckduckgo', 'google', 'bing', 'wikipedia']);

export function sanitizePanelData(raw: unknown): PanelData {
  if (!raw || typeof raw !== 'object') return {};
  const data = raw as Record<string, unknown>;

  let safeUrl: string | undefined;
  const legacyUrl = typeof data.url === 'string' && data.url.trim()
    ? data.url
    : typeof data.youtubeUrl === 'string' && data.youtubeUrl.trim()
      ? data.youtubeUrl
      : '';
  if (legacyUrl) {
    const check = validateWebUrl(legacyUrl.slice(0, 2000));
    if (check.ok) {
      safeUrl = check.url;
    }
  }

  return {
    url: safeUrl,
    searchEngine:
      typeof data.searchEngine === 'string' && VALID_SEARCH_ENGINES.has(data.searchEngine)
        ? (data.searchEngine as PanelData['searchEngine'])
        : undefined,
    notesContent: typeof data.notesContent === 'string' ? data.notesContent.slice(0, 50000) : undefined,
    notesUpdatedAt: isValidIsoString(data.notesUpdatedAt) ? data.notesUpdatedAt : null,
    plannedIntegration:
      typeof data.plannedIntegration === 'string' ? data.plannedIntegration.slice(0, 120) : undefined,
  };
}

function sanitizePanel(
  p: Record<string, unknown>,
  fallback?: WorkspacePanelConfig
): WorkspacePanelConfig {
  const rawId = typeof p.id === 'string' && p.id ? p.id : fallback?.id ?? generateId('panel');
  const rawTitle =
    typeof p.title === 'string' && p.title.trim()
      ? p.title.trim().slice(0, MAX_PANEL_TITLE_LENGTH)
      : fallback?.title ?? 'Panel';
  const type: PanelType =
    typeof p.type === 'string' && VALID_PANEL_TYPES.has(p.type as PanelType)
      ? (p.type as PanelType)
      : fallback?.type ?? inferLegacyPanelType(rawId, rawTitle);
  const spec = getPanelTypeSpec(type);

  const rawCols =
    typeof p.widthCols === 'number' && Number.isFinite(p.widthCols)
      ? clampPanelCols(p.widthCols)
      : typeof p.proportionPercent === 'number' && Number.isFinite(p.proportionPercent)
        ? clampPanelCols(Math.round((p.proportionPercent / 100) * 12))
        : fallback?.widthCols ?? spec.defaultWidthCols;

  const heightPx =
    typeof p.heightPx === 'number' && Number.isFinite(p.heightPx)
      ? clampPanelHeight(p.heightPx)
      : fallback?.heightPx ?? spec.defaultHeightPx;

  return {
    id: rawId,
    type,
    title: rawTitle,
    compactLabel:
      typeof p.compactLabel === 'string' && p.compactLabel
        ? p.compactLabel
        : fallback?.compactLabel ?? spec.shortLabel,
    role:
      typeof p.role === 'string' && p.role
        ? p.role
        : fallback?.role ?? spec.description,
    gridArea:
      typeof p.gridArea === 'string' && p.gridArea
        ? p.gridArea
        : fallback?.gridArea ?? 'left',
    proportionPercent: Math.round((rawCols / 12) * 100),
    widthCols: rawCols,
    heightPx,
    visible: typeof p.visible === 'boolean' ? p.visible : true,
    minimized: typeof p.minimized === 'boolean' ? p.minimized : false,
    data: sanitizePanelData(p.data),
  };
}

export function sanitizeWorkspace(raw: unknown): Workspace | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;

  if (typeof candidate.id !== 'string' || !candidate.id.trim()) return null;
  if (typeof candidate.name !== 'string' || !candidate.name.trim()) return null;

  const layoutProfile: LayoutProfileId =
    typeof candidate.layoutProfile === 'string' &&
    VALID_PROFILES.has(candidate.layoutProfile as LayoutProfileId)
      ? (candidate.layoutProfile as LayoutProfileId)
      : 'balanced';

  const customDimensions =
    candidate.customDimensions && typeof candidate.customDimensions === 'object'
      ? clampDimensions(candidate.customDimensions as Partial<LayoutDimensions>)
      : null;

  let panelConfig: WorkspacePanelConfig[] = [];
  if (Array.isArray(candidate.panelConfig)) {
    const seenPanelIds = new Set<string>();
    const sanitizedPanels: WorkspacePanelConfig[] = [];
    for (let i = 0; i < candidate.panelConfig.length; i += 1) {
      const item = candidate.panelConfig[i];
      if (!item || typeof item !== 'object') continue;
      const sanitized = sanitizePanel(item as Record<string, unknown>);
      if (!seenPanelIds.has(sanitized.id)) {
        seenPanelIds.add(sanitized.id);
        sanitizedPanels.push(sanitized);
      }
    }
    panelConfig = sanitizedPanels;
  }

  const rawSettings =
    candidate.settings && typeof candidate.settings === 'object'
      ? (candidate.settings as Record<string, unknown>)
      : {};
  const validPanelIds = new Set(panelConfig.map((p) => p.id));
  const defaultFocusPanelId =
    typeof rawSettings.defaultFocusPanelId === 'string' &&
    validPanelIds.has(rawSettings.defaultFocusPanelId)
      ? rawSettings.defaultFocusPanelId
      : panelConfig[0]?.id ?? null;

  const nowIso = new Date().toISOString();
  const createdAt = isValidIsoString(candidate.createdAt) ? candidate.createdAt : nowIso;
  const updatedAt = isValidIsoString(candidate.updatedAt) ? candidate.updatedAt : createdAt;
  const lastOpenedAt = isValidIsoString(candidate.lastOpenedAt) ? candidate.lastOpenedAt : null;

  return {
    id: candidate.id,
    name: candidate.name.trim().slice(0, MAX_WORKSPACE_NAME_LENGTH),
    templateId: 'custom-workspace',
    category: 'general',
    layoutProfile,
    customDimensions,
    panelConfig,
    settings: {
      showPanelLabels:
        typeof rawSettings.showPanelLabels === 'boolean' ? rawSettings.showPanelLabels : true,
      defaultFocusPanelId,
      notes: typeof rawSettings.notes === 'string' ? rawSettings.notes.slice(0, 600) : '',
    },
    createdAt,
    updatedAt,
    lastOpenedAt,
  };
}

export function createEmptyStoreState(): WorkspaceStoreState {
  return {
    version: 1,
    activeWorkspaceId: null,
    workspaces: [],
  };
}

function parseWorkspaceStorePayload(
  raw: string
): { state: WorkspaceStoreState; droppedCount: number } | null {
  try {
    const parsed = JSON.parse(raw) as Partial<WorkspaceStoreState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.workspaces)) {
      return null;
    }

    const seenIds = new Set<string>();
    const workspaces: Workspace[] = [];
    let droppedCount = 0;

    for (const item of parsed.workspaces) {
      const cleaned = sanitizeWorkspace(item);
      if (cleaned && !seenIds.has(cleaned.id)) {
        seenIds.add(cleaned.id);
        workspaces.push(cleaned);
      } else {
        droppedCount += 1;
      }
    }

    const activeWorkspaceId =
      typeof parsed.activeWorkspaceId === 'string' && seenIds.has(parsed.activeWorkspaceId)
        ? parsed.activeWorkspaceId
        : null;

    return {
      state: {
        version: 1,
        activeWorkspaceId,
        workspaces,
      },
      droppedCount,
    };
  } catch {
    return null;
  }
}

export function loadWorkspaceStore(): LoadStoreResult {
  try {
    const raw = window.localStorage.getItem(WORKSPACES_STORAGE_KEY);
    if (!raw) {
      const recoveryRaw = window.localStorage.getItem(WORKSPACES_RECOVERY_BACKUP_KEY);
      if (recoveryRaw) {
        const recovered = parseWorkspaceStorePayload(recoveryRaw);
        if (recovered) {
          saveWorkspaceStore(recovered.state);
          return {
            state: recovered.state,
            warning:
              'Primary workspace storage was missing; restored your library from the local recovery backup.',
          };
        }
      }
      return { state: createEmptyStoreState(), warning: null };
    }

    const parsedPrimary = parseWorkspaceStorePayload(raw);
    if (!parsedPrimary) {
      const recoveryRaw = window.localStorage.getItem(WORKSPACES_RECOVERY_BACKUP_KEY);
      if (recoveryRaw) {
        const recovered = parseWorkspaceStorePayload(recoveryRaw);
        if (recovered) {
          saveWorkspaceStore(recovered.state);
          return {
            state: recovered.state,
            warning:
              'Primary workspace data was damaged; recovered your workspaces from the automatic local backup.',
          };
        }
      }
      return {
        state: createEmptyStoreState(),
        warning: 'Saved workspace data was unreadable and reset to an empty library.',
      };
    }

    return {
      state: parsedPrimary.state,
      warning:
        parsedPrimary.droppedCount > 0
          ? `Recovered valid workspaces and skipped ${parsedPrimary.droppedCount} corrupted ${parsedPrimary.droppedCount === 1 ? 'entry' : 'entries'}.`
          : null,
    };
  } catch {
    return {
      state: createEmptyStoreState(),
      warning: 'Could not read local workspace storage; using in-memory session state.',
    };
  }
}

export function saveWorkspaceStore(state: WorkspaceStoreState): boolean {
  try {
    const serialized = JSON.stringify(state);
    const existingPrimary = window.localStorage.getItem(WORKSPACES_STORAGE_KEY);
    const existingRecovery = window.localStorage.getItem(WORKSPACES_RECOVERY_BACKUP_KEY);

    if (existingPrimary === serialized && existingRecovery === serialized) {
      return true;
    }

    if (existingPrimary !== serialized) {
      window.localStorage.setItem(WORKSPACES_STORAGE_KEY, serialized);
    }

    // Mirror to a secondary key to recover from interrupted writes.
    try {
      if (existingRecovery !== serialized) {
        window.localStorage.setItem(WORKSPACES_RECOVERY_BACKUP_KEY, serialized);
      }
    } catch {
      // Primary save already succeeded; skip secondary mirror if quota is tight.
    }

    return true;
  } catch {
    return false;
  }
}

export function createWorkspaceRecord(
  state: WorkspaceStoreState,
  input: CreateWorkspaceInput
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const nameCheck = validateWorkspaceName(input.name);
  if (!nameCheck.valid) {
    return { nextState: state, error: nameCheck.error };
  }

  const layoutProfile: LayoutProfileId = input.layoutProfile ?? 'balanced';
  const customDimensions =
    layoutProfile === 'custom' ? clampDimensions(input.customDimensions) : null;

  const nowIso = new Date().toISOString();
  const panelConfig = buildCustomPanelConfig(input.customPanels ?? []);
  const workspace: Workspace = {
    id: generateId('ws'),
    name: nameCheck.trimmed,
    templateId: 'custom-workspace',
    category: 'general',
    layoutProfile,
    customDimensions,
    panelConfig,
    settings: {
      showPanelLabels: true,
      defaultFocusPanelId: panelConfig[0]?.id ?? null,
      notes: '',
    },
    createdAt: nowIso,
    updatedAt: nowIso,
    lastOpenedAt: input.openAfterCreate ? nowIso : null,
  };

  return {
    nextState: {
      ...state,
      activeWorkspaceId: input.openAfterCreate ? workspace.id : state.activeWorkspaceId,
      workspaces: [workspace, ...state.workspaces],
    },
    workspace,
  };
}

export function openWorkspaceRecord(
  state: WorkspaceStoreState,
  id: string
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === id);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const nowIso = new Date().toISOString();
  const updatedWorkspace: Workspace = {
    ...target,
    updatedAt: nowIso,
    lastOpenedAt: nowIso,
  };

  return {
    nextState: {
      ...state,
      activeWorkspaceId: id,
      workspaces: state.workspaces.map((w) => (w.id === id ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
  };
}

export function closeActiveWorkspace(state: WorkspaceStoreState): WorkspaceStoreState {
  if (state.activeWorkspaceId === null) return state;
  return {
    ...state,
    activeWorkspaceId: null,
  };
}

export function renameWorkspaceRecord(
  state: WorkspaceStoreState,
  id: string,
  nextName: string
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === id);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const nameCheck = validateWorkspaceName(nextName);
  if (!nameCheck.valid) {
    return { nextState: state, error: nameCheck.error };
  }

  if (nameCheck.trimmed === target.name) {
    return { nextState: state, workspace: target };
  }

  const updatedWorkspace: Workspace = {
    ...target,
    name: nameCheck.trimmed,
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === id ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
  };
}

function buildCopyName(baseName: string, existingNames: Set<string>): string {
  const cleanBase = baseName.replace(/\s+\(Copy(?:\s+\d+)?\)$/i, '').trim();
  const firstCandidate = `${cleanBase} (Copy)`.slice(0, MAX_WORKSPACE_NAME_LENGTH);
  if (!existingNames.has(firstCandidate.toLowerCase())) {
    return firstCandidate;
  }

  let index = 2;
  while (index < 100) {
    const suffix = ` (Copy ${index})`;
    const candidate = `${cleanBase.slice(0, MAX_WORKSPACE_NAME_LENGTH - suffix.length)}${suffix}`;
    if (!existingNames.has(candidate.toLowerCase())) {
      return candidate;
    }
    index += 1;
  }

  return `${cleanBase.slice(0, MAX_WORKSPACE_NAME_LENGTH - 6)} Copy`;
}

export function duplicateWorkspaceRecord(
  state: WorkspaceStoreState,
  id: string
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === id);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const existingNames = new Set(state.workspaces.map((w) => w.name.toLowerCase()));
  const copyName = buildCopyName(target.name, existingNames);
  const nowIso = new Date().toISOString();

  const clonedPanels = target.panelConfig.map((panel) => ({
    ...panel,
    id: generateId('panel'),
    data: { ...panel.data },
  }));

  const oldFocusIdx = target.panelConfig.findIndex(
    (p) => p.id === target.settings.defaultFocusPanelId
  );

  const duplicate: Workspace = {
    ...target,
    id: generateId('ws'),
    name: copyName,
    customDimensions: target.customDimensions ? { ...target.customDimensions } : null,
    panelConfig: clonedPanels,
    settings: {
      ...target.settings,
      defaultFocusPanelId:
        oldFocusIdx >= 0 ? clonedPanels[oldFocusIdx]?.id ?? null : clonedPanels[0]?.id ?? null,
    },
    createdAt: nowIso,
    updatedAt: nowIso,
    lastOpenedAt: null,
  };

  return {
    nextState: {
      ...state,
      workspaces: [duplicate, ...state.workspaces],
    },
    workspace: duplicate,
  };
}

export function deleteWorkspaceRecord(
  state: WorkspaceStoreState,
  id: string
): { nextState: WorkspaceStoreState; removed?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === id);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  return {
    nextState: {
      ...state,
      activeWorkspaceId: state.activeWorkspaceId === id ? null : state.activeWorkspaceId,
      workspaces: state.workspaces.filter((w) => w.id !== id),
    },
    removed: target,
  };
}

export function updateWorkspaceProfileRecord(
  state: WorkspaceStoreState,
  id: string,
  layoutProfile: LayoutProfileId,
  customDimensions?: LayoutDimensions | null
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === id);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const nextCustom =
    layoutProfile === 'custom'
      ? clampDimensions(customDimensions ?? target.customDimensions)
      : target.customDimensions;

  const updatedWorkspace: Workspace = {
    ...target,
    layoutProfile,
    customDimensions: nextCustom,
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === id ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
  };
}

export function updateWorkspaceSettingsRecord(
  state: WorkspaceStoreState,
  id: string,
  patch: UpdateWorkspaceSettingsPatch
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === id);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const nextPanels = patch.panelVisibility
    ? target.panelConfig.map((panel) => ({
        ...panel,
        visible:
          patch.panelVisibility && panel.id in patch.panelVisibility
            ? Boolean(patch.panelVisibility[panel.id])
            : panel.visible,
      }))
    : target.panelConfig;

  const updatedWorkspace: Workspace = {
    ...target,
    panelConfig: nextPanels,
    settings: {
      showPanelLabels:
        patch.showPanelLabels !== undefined
          ? patch.showPanelLabels
          : target.settings.showPanelLabels,
      defaultFocusPanelId:
        patch.defaultFocusPanelId !== undefined
          ? patch.defaultFocusPanelId
          : target.settings.defaultFocusPanelId,
      notes:
        patch.notes !== undefined ? patch.notes.slice(0, 600) : target.settings.notes,
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === id ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
  };
}

/* ---------------- Stage 3: Workspace-Scoped Panel Mutations ---------------- */

export function addPanelRecord(
  state: WorkspaceStoreState,
  workspaceId: string,
  input: AddPanelInput
): {
  nextState: WorkspaceStoreState;
  workspace?: Workspace;
  panel?: WorkspacePanelConfig;
  error?: string;
} {
  const target = state.workspaces.find((w) => w.id === workspaceId);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const spec = getPanelTypeSpec(input.type);
  const rawTitle = input.title?.trim() || spec.defaultTitle;
  const titleCheck = validatePanelTitle(rawTitle);
  if (!titleCheck.valid) {
    return { nextState: state, error: titleCheck.error };
  }

  const widthCols = clampPanelCols(input.widthCols ?? spec.defaultWidthCols);
  const heightPx = clampPanelHeight(input.heightPx ?? spec.defaultHeightPx);

  const panel: WorkspacePanelConfig = {
    id: generateId('panel'),
    type: input.type,
    title: titleCheck.trimmed,
    compactLabel: spec.shortLabel,
    role: spec.description,
    gridArea: 'custom',
    proportionPercent: Math.round((widthCols / 12) * 100),
    widthCols,
    heightPx,
    visible: true,
    minimized: false,
    data: input.initialData ? { ...input.initialData } : {},
  };

  const nextPanels = [...target.panelConfig, panel];
  const updatedWorkspace: Workspace = {
    ...target,
    panelConfig: nextPanels,
    settings: {
      ...target.settings,
      defaultFocusPanelId: target.settings.defaultFocusPanelId ?? panel.id,
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === workspaceId ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
    panel,
  };
}

export function removePanelRecord(
  state: WorkspaceStoreState,
  workspaceId: string,
  panelId: string
): {
  nextState: WorkspaceStoreState;
  workspace?: Workspace;
  removedTitle?: string;
  error?: string;
} {
  const target = state.workspaces.find((w) => w.id === workspaceId);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const victim = target.panelConfig.find((p) => p.id === panelId);
  if (!victim) {
    return { nextState: state, error: 'Panel could not be found.' };
  }

  const nextPanels = target.panelConfig.filter((p) => p.id !== panelId);
  const nextFocusId =
    target.settings.defaultFocusPanelId === panelId
      ? nextPanels.find((p) => p.visible)?.id ?? nextPanels[0]?.id ?? null
      : target.settings.defaultFocusPanelId;

  const updatedWorkspace: Workspace = {
    ...target,
    panelConfig: nextPanels,
    settings: {
      ...target.settings,
      defaultFocusPanelId: nextFocusId,
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === workspaceId ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
    removedTitle: victim.title,
  };
}

export function updatePanelRecord(
  state: WorkspaceStoreState,
  workspaceId: string,
  panelId: string,
  patch: UpdatePanelPatch
): {
  nextState: WorkspaceStoreState;
  workspace?: Workspace;
  panel?: WorkspacePanelConfig;
  error?: string;
} {
  const target = state.workspaces.find((w) => w.id === workspaceId);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const existing = target.panelConfig.find((p) => p.id === panelId);
  if (!existing) {
    return { nextState: state, error: 'Panel could not be found.' };
  }

  let nextTitle = existing.title;
  if (patch.title !== undefined) {
    const titleCheck = validatePanelTitle(patch.title);
    if (!titleCheck.valid) {
      return { nextState: state, error: titleCheck.error };
    }
    nextTitle = titleCheck.trimmed;
  }

  const nextType =
    patch.type && VALID_PANEL_TYPES.has(patch.type) ? patch.type : existing.type;
  const nextSpec = getPanelTypeSpec(nextType);

  const nextCols =
    patch.widthCols !== undefined ? clampPanelCols(patch.widthCols) : existing.widthCols;
  const nextHeight =
    patch.heightPx !== undefined ? clampPanelHeight(patch.heightPx) : existing.heightPx;

  const updatedPanel: WorkspacePanelConfig = {
    ...existing,
    type: nextType,
    compactLabel: patch.type ? nextSpec.shortLabel : existing.compactLabel,
    role: patch.type ? nextSpec.description : existing.role,
    title: nextTitle,
    widthCols: nextCols,
    proportionPercent: Math.round((nextCols / 12) * 100),
    heightPx: nextHeight,
    visible: patch.visible !== undefined ? patch.visible : existing.visible,
    minimized: patch.minimized !== undefined ? patch.minimized : existing.minimized,
    data: patch.data ? { ...existing.data, ...patch.data } : existing.data,
  };

  const updatedWorkspace: Workspace = {
    ...target,
    panelConfig: target.panelConfig.map((p) => (p.id === panelId ? updatedPanel : p)),
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === workspaceId ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
    panel: updatedPanel,
  };
}

export function reorderPanelRecord(
  state: WorkspaceStoreState,
  workspaceId: string,
  sourcePanelId: string,
  targetIndex: number
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === workspaceId);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const sourceIndex = target.panelConfig.findIndex((p) => p.id === sourcePanelId);
  if (sourceIndex < 0) {
    return { nextState: state, error: 'Panel could not be found.' };
  }

  const boundedTarget = Math.max(0, Math.min(target.panelConfig.length - 1, targetIndex));
  if (sourceIndex === boundedTarget) {
    return { nextState: state, workspace: target };
  }

  const nextPanels = [...target.panelConfig];
  const [moved] = nextPanels.splice(sourceIndex, 1);
  nextPanels.splice(boundedTarget, 0, moved);

  const updatedWorkspace: Workspace = {
    ...target,
    panelConfig: nextPanels,
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === workspaceId ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
  };
}

export function restoreMinimizedPanelsRecord(
  state: WorkspaceStoreState,
  workspaceId: string
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === workspaceId);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const hasMinimized = target.panelConfig.some((p) => p.minimized);
  if (!hasMinimized) {
    return { nextState: state, workspace: target };
  }

  const updatedWorkspace: Workspace = {
    ...target,
    panelConfig: target.panelConfig.map((p) => (p.minimized ? { ...p, minimized: false } : p)),
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === workspaceId ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
  };
}

export function applyPresetToWorkspaceRecord(
  state: WorkspaceStoreState,
  id: string,
  preset: CustomLayoutPreset
): { nextState: WorkspaceStoreState; workspace?: Workspace; error?: string } {
  const target = state.workspaces.find((w) => w.id === id);
  if (!target) {
    return { nextState: state, error: 'Workspace could not be found.' };
  }

  const freshPanels = buildCustomPanelConfig(preset.panels);
  const updatedWorkspace: Workspace = {
    ...target,
    layoutProfile: preset.layoutProfile,
    customDimensions:
      preset.layoutProfile === 'custom' && preset.customDimensions
        ? clampDimensions(preset.customDimensions)
        : null,
    panelConfig: freshPanels,
    settings: {
      ...target.settings,
      defaultFocusPanelId: freshPanels[0]?.id ?? null,
    },
    updatedAt: new Date().toISOString(),
  };

  return {
    nextState: {
      ...state,
      workspaces: state.workspaces.map((w) => (w.id === id ? updatedWorkspace : w)),
    },
    workspace: updatedWorkspace,
  };
}

export function selectRecentWorkspaces(workspaces: Workspace[], limit = 4): Workspace[] {
  return [...workspaces]
    .filter((w): w is Workspace & { lastOpenedAt: string } => Boolean(w.lastOpenedAt))
    .sort((a, b) => new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime())
    .slice(0, limit);
}

export function selectOrderedWorkspaces(workspaces: Workspace[], query: string): Workspace[] {
  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? workspaces.filter((workspace) => {
        return (
          workspace.name.toLowerCase().includes(normalized) ||
          workspace.layoutProfile.toLowerCase().includes(normalized) ||
          workspace.panelConfig.some((p) => p.title.toLowerCase().includes(normalized))
        );
      })
    : workspaces;

  return [...filtered].sort((a, b) => {
    const aTime = new Date(a.lastOpenedAt ?? a.updatedAt ?? a.createdAt).getTime();
    const bTime = new Date(b.lastOpenedAt ?? b.updatedAt ?? b.createdAt).getTime();
    return bTime - aTime;
  });
}
