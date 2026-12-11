export type WorkspaceCategoryId =
  | 'study'
  | 'development'
  | 'content-creation'
  | 'research'
  | 'general';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';
export type SidebarModePreference = 'expanded' | 'collapsed';
export type StartupBehavior = 'restore-last' | 'home' | 'workspaces';
export type WorkspaceViewMode = 'grid' | 'list';

export type LayoutProfileId = 'compact' | 'balanced' | 'wide' | 'custom';

export type TemplateId = 'custom-workspace';

export type PanelType = 'web' | 'notes' | 'placeholder';

export interface PanelData {
  url?: string;
  searchEngine?: 'duckduckgo' | 'google' | 'bing' | 'wikipedia';
  notesContent?: string;
  notesUpdatedAt?: string | null;
  plannedIntegration?: string;
}

export interface AppPreferences {
  theme: ThemePreference;
  startupBehavior: StartupBehavior;
  defaultLayoutProfile: LayoutProfileId;
  sidebarDefaultMode: SidebarModePreference;
  reduceMotion: boolean;
  restoreWorkspaceState: boolean;
  preferFullscreenOnLaunch: boolean;
  confirmBeforeDelete: boolean;
  confirmBeforeBackupOverwrite: boolean;
}

export interface CustomLayoutPreset {
  id: string;
  name: string;
  description: string;
  layoutProfile: LayoutProfileId;
  customDimensions: LayoutDimensions | null;
  panels: TemplateCustomPanelInput[];
  createdAt: string;
}

export interface LocalBackupSnapshot {
  id: string;
  label: string;
  createdAt: string;
  workspaceCount: number;
  presetCount: number;
  workspaces: Workspace[];
  presets: CustomLayoutPreset[];
}

export interface WorkspaceBackupPayload {
  schema: 'readveylo-workspace-backup';
  version: 1;
  exportedAt: string;
  appVersion: string;
  workspaces: Workspace[];
  presets: CustomLayoutPreset[];
}

export interface LayoutDimensions {
  widthPx: number;
  heightPx: number;
}

export interface LayoutProfileSpec {
  id: LayoutProfileId;
  name: string;
  shortName: string;
  subtitle: string;
  description: string;
  defaultDimensions: LayoutDimensions;
}

export interface WorkspaceElementHighlight {
  type: PanelType;
  name: string;
  description: string;
  actionLabel: string;
  accentTone: 'blue' | 'slate' | 'amber' | 'sage';
}

export interface WorkspacePanelConfig {
  id: string;
  type: PanelType;
  title: string;
  compactLabel: string;
  role: string;
  gridArea: string;
  proportionPercent: number;
  widthCols: number;
  heightPx: number;
  visible: boolean;
  minimized: boolean;
  data: PanelData;
}

export interface WorkspaceSettings {
  showPanelLabels: boolean;
  defaultFocusPanelId: string | null;
  notes: string;
}

export interface Workspace {
  id: string;
  name: string;
  templateId: TemplateId;
  category: WorkspaceCategoryId;
  layoutProfile: LayoutProfileId;
  customDimensions: LayoutDimensions | null;
  panelConfig: WorkspacePanelConfig[];
  settings: WorkspaceSettings;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt: string | null;
}

export interface WorkspaceStoreState {
  version: 1;
  activeWorkspaceId: string | null;
  workspaces: Workspace[];
}

export interface TemplateCustomPanelInput extends AddPanelInput {
  role?: string;
}

export interface CreateWorkspaceInput {
  name: string;
  templateId?: TemplateId;
  layoutProfile?: LayoutProfileId;
  customDimensions?: LayoutDimensions | null;
  customPanels?: TemplateCustomPanelInput[];
  openAfterCreate?: boolean;
}

export interface AddPanelInput {
  type: PanelType;
  title?: string;
  widthCols?: number;
  heightPx?: number;
  initialData?: PanelData;
}

export interface UpdatePanelPatch {
  type?: PanelType;
  title?: string;
  widthCols?: number;
  heightPx?: number;
  visible?: boolean;
  minimized?: boolean;
  data?: Partial<PanelData>;
}

export interface UpdateWorkspaceSettingsPatch {
  showPanelLabels?: boolean;
  defaultFocusPanelId?: string | null;
  notes?: string;
  panelVisibility?: Record<string, boolean>;
}

export interface WorkspaceMutationResult {
  ok: boolean;
  workspace?: Workspace;
  error?: string;
}

export interface PanelMutationResult {
  ok: boolean;
  workspace?: Workspace;
  panel?: WorkspacePanelConfig;
  error?: string;
}

export interface AppRuntimeMetadata {
  productName: string;
  version: string;
  manufacturer: string;
  brand: string;
  attribution: string;
  stage: string;
  platform: string;
  arch: string;
  runtimeSource: 'tauri' | 'electron' | 'web-preview';
}
