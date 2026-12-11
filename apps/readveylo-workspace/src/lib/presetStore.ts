import { clampPanelCols, clampPanelHeight, getPanelTypeSpec } from '@/lib/panelCatalog';
import { clampDimensions } from '@/lib/workspaceProfiles';
import {
  MAX_PANEL_TITLE_LENGTH,
  MAX_WORKSPACE_NAME_LENGTH,
  generateId,
  sanitizePanelData,
} from '@/lib/workspaceEngine';
import type {
  CustomLayoutPreset,
  LayoutDimensions,
  LayoutProfileId,
  PanelType,
  TemplateCustomPanelInput,
  Workspace,
} from '@/types/workspace';

export const PRESETS_STORAGE_KEY = 'readveylo.presets.v1';
export const MAX_PRESET_NAME_LENGTH = 60;
export const MAX_PRESETS = 24;

const VALID_PROFILES = new Set<LayoutProfileId>(['compact', 'balanced', 'wide', 'custom']);
const VALID_PANEL_TYPES = new Set<PanelType>(['web', 'notes', 'placeholder']);

function isValidIso(value: unknown): value is string {
  return typeof value === 'string' && Boolean(value) && !Number.isNaN(new Date(value).getTime());
}

export function sanitizePresetPanel(raw: unknown): TemplateCustomPanelInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const type: PanelType =
    typeof candidate.type === 'string' && VALID_PANEL_TYPES.has(candidate.type as PanelType)
      ? (candidate.type as PanelType)
      : 'web';
  const spec = getPanelTypeSpec(type);
  const title =
    typeof candidate.title === 'string' && candidate.title.trim()
      ? candidate.title.trim().slice(0, MAX_PANEL_TITLE_LENGTH)
      : spec.defaultTitle;

  const cleanedData = sanitizePanelData(candidate.initialData ?? candidate.data);
  delete cleanedData.notesContent;
  delete cleanedData.notesUpdatedAt;

  return {
    type,
    title,
    role:
      typeof candidate.role === 'string' && candidate.role.trim()
        ? candidate.role.trim().slice(0, 140)
        : spec.description,
    widthCols: clampPanelCols(Number(candidate.widthCols ?? spec.defaultWidthCols)),
    heightPx: clampPanelHeight(Number(candidate.heightPx ?? spec.defaultHeightPx)),
    initialData: cleanedData,
  };
}

export function sanitizePreset(raw: unknown): CustomLayoutPreset | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;

  if (typeof candidate.name !== 'string' || !candidate.name.trim()) return null;

  const layoutProfile: LayoutProfileId =
    typeof candidate.layoutProfile === 'string' &&
    VALID_PROFILES.has(candidate.layoutProfile as LayoutProfileId)
      ? (candidate.layoutProfile as LayoutProfileId)
      : 'balanced';

  const customDimensions: LayoutDimensions | null =
    layoutProfile === 'custom' && candidate.customDimensions && typeof candidate.customDimensions === 'object'
      ? clampDimensions(candidate.customDimensions as Partial<LayoutDimensions>)
      : null;

  const rawPanels = Array.isArray(candidate.panels) ? candidate.panels : [];
  const panels = rawPanels
    .map((item) => sanitizePresetPanel(item))
    .filter((item): item is TemplateCustomPanelInput => item !== null)
    .slice(0, 12);

  return {
    id:
      typeof candidate.id === 'string' && candidate.id.trim()
        ? candidate.id.trim().slice(0, 80)
        : generateId('preset'),
    name: candidate.name.trim().slice(0, MAX_PRESET_NAME_LENGTH),
    description:
      typeof candidate.description === 'string'
        ? candidate.description.trim().slice(0, 160)
        : '',
    layoutProfile,
    customDimensions,
    panels,
    createdAt: isValidIso(candidate.createdAt) ? candidate.createdAt : new Date().toISOString(),
  };
}

export function loadPresets(): CustomLayoutPreset[] {
  try {
    const raw = window.localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seenIds = new Set<string>();
    const results: CustomLayoutPreset[] = [];
    for (const item of parsed) {
      const cleaned = sanitizePreset(item);
      if (cleaned && !seenIds.has(cleaned.id)) {
        seenIds.add(cleaned.id);
        results.push(cleaned);
      }
      if (results.length >= MAX_PRESETS) break;
    }
    return results;
  } catch {
    return [];
  }
}

export function savePresets(presets: CustomLayoutPreset[]): boolean {
  try {
    const serialized = JSON.stringify(presets.slice(0, MAX_PRESETS));
    if (window.localStorage.getItem(PRESETS_STORAGE_KEY) === serialized) {
      return true;
    }
    window.localStorage.setItem(PRESETS_STORAGE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function createPresetFromWorkspace(
  workspace: Workspace,
  rawName?: string,
  rawDescription?: string
): CustomLayoutPreset {
  const baseName = (rawName ?? `${workspace.name} Layout`)
    .trim()
    .slice(0, MAX_WORKSPACE_NAME_LENGTH)
    .slice(0, MAX_PRESET_NAME_LENGTH);

  const panels: TemplateCustomPanelInput[] = workspace.panelConfig.map((panel) => {
    const cleanData = sanitizePanelData(panel.data);
    delete cleanData.notesContent;
    delete cleanData.notesUpdatedAt;
    return {
      type: panel.type,
      title: panel.title,
      role: panel.role,
      widthCols: clampPanelCols(panel.widthCols),
      heightPx: clampPanelHeight(panel.heightPx),
      initialData: cleanData,
    };
  });

  return {
    id: generateId('preset'),
    name: baseName || 'Custom Layout Preset',
    description:
      rawDescription?.trim().slice(0, 160) ||
      `${panels.length} ${panels.length === 1 ? 'panel' : 'panels'} · ${workspace.layoutProfile} layout`,
    layoutProfile: workspace.layoutProfile,
    customDimensions:
      workspace.layoutProfile === 'custom' && workspace.customDimensions
        ? clampDimensions(workspace.customDimensions)
        : null,
    panels,
    createdAt: new Date().toISOString(),
  };
}

export function createPresetFromDraft(input: {
  name: string;
  description?: string;
  layoutProfile: LayoutProfileId;
  customDimensions?: LayoutDimensions | null;
  panels: TemplateCustomPanelInput[];
}): CustomLayoutPreset {
  const trimmedName = input.name.trim().slice(0, MAX_PRESET_NAME_LENGTH) || 'Custom Layout Preset';
  const cleanPanels = input.panels
    .map((p) => sanitizePresetPanel(p))
    .filter((p): p is TemplateCustomPanelInput => p !== null);

  return {
    id: generateId('preset'),
    name: trimmedName,
    description:
      input.description?.trim().slice(0, 160) ||
      `${cleanPanels.length} ${cleanPanels.length === 1 ? 'panel' : 'panels'} · ${input.layoutProfile} layout`,
    layoutProfile: VALID_PROFILES.has(input.layoutProfile) ? input.layoutProfile : 'balanced',
    customDimensions:
      input.layoutProfile === 'custom' && input.customDimensions
        ? clampDimensions(input.customDimensions)
        : null,
    panels: cleanPanels,
    createdAt: new Date().toISOString(),
  };
}

export function deletePresetById(
  presets: CustomLayoutPreset[],
  presetId: string
): CustomLayoutPreset[] {
  return presets.filter((preset) => preset.id !== presetId);
}
