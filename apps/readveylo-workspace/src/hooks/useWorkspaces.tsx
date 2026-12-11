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
import {
  SNAPSHOTS_STORAGE_KEY,
  applyImportedBackup,
  createLocalSnapshot,
  deleteLocalSnapshot,
  loadLocalSnapshots,
  saveLocalSnapshots,
  type BackupInspectionResult,
} from '@/lib/backupEngine';
import {
  PRESETS_STORAGE_KEY,
  createPresetFromDraft,
  createPresetFromWorkspace,
  deletePresetById,
  loadPresets,
  savePresets,
} from '@/lib/presetStore';
import {
  WORKSPACES_STORAGE_KEY,
  addPanelRecord,
  applyPresetToWorkspaceRecord,
  closeActiveWorkspace,
  createWorkspaceRecord,
  deleteWorkspaceRecord,
  duplicateWorkspaceRecord,
  loadWorkspaceStore,
  openWorkspaceRecord,
  removePanelRecord,
  renameWorkspaceRecord,
  reorderPanelRecord,
  restoreMinimizedPanelsRecord,
  saveWorkspaceStore,
  selectRecentWorkspaces,
  updatePanelRecord,
  updateWorkspaceProfileRecord,
  updateWorkspaceSettingsRecord,
} from '@/lib/workspaceEngine';
import type {
  AddPanelInput,
  CreateWorkspaceInput,
  CustomLayoutPreset,
  LayoutDimensions,
  LayoutProfileId,
  LocalBackupSnapshot,
  PanelMutationResult,
  TemplateCustomPanelInput,
  UpdatePanelPatch,
  UpdateWorkspaceSettingsPatch,
  Workspace,
  WorkspaceMutationResult,
  WorkspaceStoreState,
} from '@/types/workspace';

interface WorkspacesContextValue {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  recentWorkspaces: Workspace[];
  presets: CustomLayoutPreset[];
  snapshots: LocalBackupSnapshot[];
  storageWarning: string | null;
  dismissStorageWarning: () => void;
  getWorkspaceById: (id: string) => Workspace | undefined;
  createWorkspace: (input: CreateWorkspaceInput) => WorkspaceMutationResult;
  openWorkspace: (id: string) => WorkspaceMutationResult;
  closeWorkspace: () => void;
  renameWorkspace: (id: string, nextName: string) => WorkspaceMutationResult;
  duplicateWorkspace: (id: string) => WorkspaceMutationResult;
  deleteWorkspace: (id: string) => { ok: boolean; deletedName?: string; error?: string };
  updateWorkspaceProfile: (
    id: string,
    profile: LayoutProfileId,
    customDimensions?: LayoutDimensions | null
  ) => WorkspaceMutationResult;
  updateWorkspaceSettings: (
    id: string,
    patch: UpdateWorkspaceSettingsPatch
  ) => WorkspaceMutationResult;
  addPanel: (workspaceId: string, input: AddPanelInput) => PanelMutationResult;
  removePanel: (
    workspaceId: string,
    panelId: string
  ) => { ok: boolean; removedTitle?: string; error?: string };
  updatePanel: (
    workspaceId: string,
    panelId: string,
    patch: UpdatePanelPatch
  ) => PanelMutationResult;
  reorderPanel: (
    workspaceId: string,
    sourcePanelId: string,
    targetIndex: number
  ) => WorkspaceMutationResult;
  restoreMinimizedPanels: (workspaceId: string) => WorkspaceMutationResult;
  applyPresetToWorkspace: (workspaceId: string, presetId: string) => WorkspaceMutationResult;
  savePresetFromWorkspace: (
    workspaceId: string,
    name?: string,
    description?: string
  ) => { ok: boolean; preset?: CustomLayoutPreset; error?: string };
  savePresetFromDraft: (input: {
    name: string;
    description?: string;
    layoutProfile: LayoutProfileId;
    customDimensions?: LayoutDimensions | null;
    panels: TemplateCustomPanelInput[];
  }) => { ok: boolean; preset?: CustomLayoutPreset; error?: string };
  removePreset: (presetId: string) => void;
  createBackupSnapshot: (label: string) => { ok: boolean; snapshot?: LocalBackupSnapshot; error?: string };
  restoreBackupSnapshot: (
    snapshotId: string,
    mode: 'merge' | 'replace'
  ) => { ok: boolean; importedCount: number; error?: string };
  removeBackupSnapshot: (snapshotId: string) => void;
  importBackupData: (
    inspection: BackupInspectionResult,
    mode: 'merge' | 'replace'
  ) => { ok: boolean; importedCount: number };
}

const WorkspacesContext = createContext<WorkspacesContextValue | null>(null);

export function WorkspacesProvider({ children }: { children: ReactNode }) {
  const initialLoad = useMemo(() => loadWorkspaceStore(), []);
  const [storeState, setStoreState] = useState<WorkspaceStoreState>(initialLoad.state);
  const [presets, setPresets] = useState<CustomLayoutPreset[]>(() => loadPresets());
  const [snapshots, setSnapshots] = useState<LocalBackupSnapshot[]>(() => loadLocalSnapshots());
  const [storageWarning, setStorageWarning] = useState<string | null>(initialLoad.warning);

  const storeStateRef = useRef(storeState);
  const presetsRef = useRef(presets);
  const snapshotsRef = useRef(snapshots);
  const lastSavedJsonRef = useRef<string | null>(null);

  storeStateRef.current = storeState;
  presetsRef.current = presets;
  snapshotsRef.current = snapshots;

  const commitState = useCallback((nextState: WorkspaceStoreState): boolean => {
    storeStateRef.current = nextState;
    setStoreState(nextState);
    if (lastSavedJsonRef.current === null) {
      lastSavedJsonRef.current = JSON.stringify(initialLoad.state);
    }
    const serialized = JSON.stringify(nextState);
    if (serialized === lastSavedJsonRef.current) {
      return true;
    }
    const saved = saveWorkspaceStore(nextState);
    if (saved) {
      lastSavedJsonRef.current = serialized;
    } else {
      setStorageWarning(
        'Unable to write workspace changes to local storage. Changes remain active in this session.'
      );
    }
    return saved;
  }, [initialLoad.state]);

  const commitPresets = useCallback((nextPresets: CustomLayoutPreset[]) => {
    presetsRef.current = nextPresets;
    setPresets(nextPresets);
    if (!savePresets(nextPresets)) {
      setStorageWarning('Could not write layout presets to local storage.');
    }
  }, []);

  const commitSnapshots = useCallback((nextSnapshots: LocalBackupSnapshot[]) => {
    snapshotsRef.current = nextSnapshots;
    setSnapshots(nextSnapshots);
    if (!saveLocalSnapshots(nextSnapshots)) {
      setStorageWarning('Could not write local backup snapshots to local storage.');
    }
  }, []);

  // Keep open tabs/windows synchronized if localStorage changes externally
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === WORKSPACES_STORAGE_KEY) {
        const reloaded = loadWorkspaceStore();
        lastSavedJsonRef.current = JSON.stringify(reloaded.state);
        storeStateRef.current = reloaded.state;
        setStoreState(reloaded.state);
        if (reloaded.warning) {
          setStorageWarning(reloaded.warning);
        }
      } else if (event.key === PRESETS_STORAGE_KEY) {
        const next = loadPresets();
        presetsRef.current = next;
        setPresets(next);
      } else if (event.key === SNAPSHOTS_STORAGE_KEY) {
        const next = loadLocalSnapshots();
        snapshotsRef.current = next;
        setSnapshots(next);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const createWorkspace = useCallback(
    (input: CreateWorkspaceInput): WorkspaceMutationResult => {
      const outcome = createWorkspaceRecord(storeStateRef.current, input);
      if (outcome.error || !outcome.workspace) {
        return { ok: false, error: outcome.error ?? 'Could not create workspace.' };
      }
      commitState(outcome.nextState);
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const openWorkspace = useCallback(
    (id: string): WorkspaceMutationResult => {
      const outcome = openWorkspaceRecord(storeStateRef.current, id);
      if (outcome.error || !outcome.workspace) {
        return { ok: false, error: outcome.error ?? 'Could not open workspace.' };
      }
      commitState(outcome.nextState);
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const closeWorkspace = useCallback(() => {
    const current = storeStateRef.current;
    const nextState = closeActiveWorkspace(current);
    if (nextState !== current) {
      commitState(nextState);
    }
  }, [commitState]);

  const renameWorkspace = useCallback(
    (id: string, nextName: string): WorkspaceMutationResult => {
      const current = storeStateRef.current;
      const outcome = renameWorkspaceRecord(current, id, nextName);
      if (outcome.error || !outcome.workspace) {
        return { ok: false, error: outcome.error ?? 'Could not rename workspace.' };
      }
      if (outcome.nextState !== current) {
        commitState(outcome.nextState);
      }
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const duplicateWorkspace = useCallback(
    (id: string): WorkspaceMutationResult => {
      const outcome = duplicateWorkspaceRecord(storeStateRef.current, id);
      if (outcome.error || !outcome.workspace) {
        return { ok: false, error: outcome.error ?? 'Could not duplicate workspace.' };
      }
      commitState(outcome.nextState);
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const deleteWorkspace = useCallback(
    (id: string): { ok: boolean; deletedName?: string; error?: string } => {
      const outcome = deleteWorkspaceRecord(storeStateRef.current, id);
      if (outcome.error || !outcome.removed) {
        return { ok: false, error: outcome.error ?? 'Could not delete workspace.' };
      }
      commitState(outcome.nextState);
      return { ok: true, deletedName: outcome.removed.name };
    },
    [commitState]
  );

  const updateWorkspaceProfile = useCallback(
    (
      id: string,
      profile: LayoutProfileId,
      customDimensions?: LayoutDimensions | null
    ): WorkspaceMutationResult => {
      const outcome = updateWorkspaceProfileRecord(
        storeStateRef.current,
        id,
        profile,
        customDimensions
      );
      if (outcome.error || !outcome.workspace) {
        return { ok: false, error: outcome.error ?? 'Could not update layout profile.' };
      }
      commitState(outcome.nextState);
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const updateWorkspaceSettings = useCallback(
    (id: string, patch: UpdateWorkspaceSettingsPatch): WorkspaceMutationResult => {
      const outcome = updateWorkspaceSettingsRecord(storeStateRef.current, id, patch);
      if (outcome.error || !outcome.workspace) {
        return { ok: false, error: outcome.error ?? 'Could not update workspace settings.' };
      }
      commitState(outcome.nextState);
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const addPanel = useCallback(
    (workspaceId: string, input: AddPanelInput): PanelMutationResult => {
      const outcome = addPanelRecord(storeStateRef.current, workspaceId, input);
      if (outcome.error || !outcome.panel) {
        return { ok: false, error: outcome.error ?? 'Could not add panel.' };
      }
      commitState(outcome.nextState);
      return { ok: true, workspace: outcome.workspace, panel: outcome.panel };
    },
    [commitState]
  );

  const removePanel = useCallback(
    (workspaceId: string, panelId: string) => {
      const outcome = removePanelRecord(storeStateRef.current, workspaceId, panelId);
      if (outcome.error) {
        return { ok: false, error: outcome.error };
      }
      commitState(outcome.nextState);
      return { ok: true, removedTitle: outcome.removedTitle };
    },
    [commitState]
  );

  const updatePanel = useCallback(
    (workspaceId: string, panelId: string, patch: UpdatePanelPatch): PanelMutationResult => {
      const outcome = updatePanelRecord(storeStateRef.current, workspaceId, panelId, patch);
      if (outcome.error || !outcome.panel) {
        return { ok: false, error: outcome.error ?? 'Could not update panel.' };
      }
      commitState(outcome.nextState);
      return { ok: true, workspace: outcome.workspace, panel: outcome.panel };
    },
    [commitState]
  );

  const reorderPanel = useCallback(
    (workspaceId: string, sourcePanelId: string, targetIndex: number): WorkspaceMutationResult => {
      const current = storeStateRef.current;
      const outcome = reorderPanelRecord(current, workspaceId, sourcePanelId, targetIndex);
      if (outcome.error) {
        return { ok: false, error: outcome.error };
      }
      if (outcome.nextState !== current) {
        commitState(outcome.nextState);
      }
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const restoreMinimizedPanels = useCallback(
    (workspaceId: string): WorkspaceMutationResult => {
      const current = storeStateRef.current;
      const outcome = restoreMinimizedPanelsRecord(current, workspaceId);
      if (outcome.error) {
        return { ok: false, error: outcome.error };
      }
      if (outcome.nextState !== current) {
        commitState(outcome.nextState);
      }
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const applyPresetToWorkspace = useCallback(
    (workspaceId: string, presetId: string): WorkspaceMutationResult => {
      const preset = presetsRef.current.find((p) => p.id === presetId);
      if (!preset) {
        return { ok: false, error: 'Selected layout preset was not found.' };
      }
      const outcome = applyPresetToWorkspaceRecord(storeStateRef.current, workspaceId, preset);
      if (outcome.error || !outcome.workspace) {
        return { ok: false, error: outcome.error ?? 'Could not apply layout preset.' };
      }
      commitState(outcome.nextState);
      return { ok: true, workspace: outcome.workspace };
    },
    [commitState]
  );

  const savePresetFromWorkspace = useCallback(
    (workspaceId: string, name?: string, description?: string) => {
      const target = storeStateRef.current.workspaces.find((w) => w.id === workspaceId);
      if (!target) {
        return { ok: false, error: 'Workspace could not be found.' };
      }
      const preset = createPresetFromWorkspace(target, name, description);
      commitPresets([preset, ...presetsRef.current]);
      return { ok: true, preset };
    },
    [commitPresets]
  );

  const savePresetFromDraft = useCallback(
    (input: {
      name: string;
      description?: string;
      layoutProfile: LayoutProfileId;
      customDimensions?: LayoutDimensions | null;
      panels: TemplateCustomPanelInput[];
    }) => {
      if (!input.name.trim()) {
        return { ok: false, error: 'Enter a preset name.' };
      }
      const preset = createPresetFromDraft(input);
      commitPresets([preset, ...presetsRef.current]);
      return { ok: true, preset };
    },
    [commitPresets]
  );

  const removePreset = useCallback(
    (presetId: string) => {
      commitPresets(deletePresetById(presetsRef.current, presetId));
    },
    [commitPresets]
  );

  const createBackupSnapshot = useCallback(
    (label: string) => {
      const snapshot = createLocalSnapshot(
        label,
        storeStateRef.current.workspaces,
        presetsRef.current
      );
      commitSnapshots([snapshot, ...snapshotsRef.current]);
      return { ok: true, snapshot };
    },
    [commitSnapshots]
  );

  const importBackupData = useCallback(
    (inspection: BackupInspectionResult, mode: 'merge' | 'replace') => {
      const result = applyImportedBackup(
        storeStateRef.current,
        presetsRef.current,
        inspection,
        mode
      );
      commitState(result.nextState);
      commitPresets(result.nextPresets);
      return { ok: true, importedCount: result.importedCount };
    },
    [commitState, commitPresets]
  );

  const restoreBackupSnapshot = useCallback(
    (snapshotId: string, mode: 'merge' | 'replace') => {
      const snapshot = snapshotsRef.current.find((s) => s.id === snapshotId);
      if (!snapshot) {
        return { ok: false, importedCount: 0, error: 'Snapshot could not be found.' };
      }
      const existingNames = new Set(
        storeStateRef.current.workspaces.map((w) => w.name.toLowerCase())
      );
      const inspection: BackupInspectionResult = {
        ok: true,
        workspaces: snapshot.workspaces,
        presets: snapshot.presets,
        skippedWorkspaces: 0,
        skippedPresets: 0,
        conflictingNames: snapshot.workspaces
          .map((w) => w.name)
          .filter((n) => existingNames.has(n.toLowerCase())),
        exportedAt: snapshot.createdAt,
        warnings: [],
      };
      return importBackupData(inspection, mode);
    },
    [importBackupData]
  );

  const removeBackupSnapshot = useCallback(
    (snapshotId: string) => {
      commitSnapshots(deleteLocalSnapshot(snapshotsRef.current, snapshotId));
    },
    [commitSnapshots]
  );

  const getWorkspaceById = useCallback(
    (id: string) => storeStateRef.current.workspaces.find((w) => w.id === id),
    []
  );

  const activeWorkspace = useMemo(
    () =>
      storeState.activeWorkspaceId
        ? storeState.workspaces.find((w) => w.id === storeState.activeWorkspaceId) ?? null
        : null,
    [storeState.activeWorkspaceId, storeState.workspaces]
  );

  const recentWorkspaces = useMemo(
    () => selectRecentWorkspaces(storeState.workspaces, 4),
    [storeState.workspaces]
  );

  const dismissStorageWarning = useCallback(() => {
    setStorageWarning(null);
  }, []);

  const value = useMemo<WorkspacesContextValue>(
    () => ({
      workspaces: storeState.workspaces,
      activeWorkspace,
      recentWorkspaces,
      presets,
      snapshots,
      storageWarning,
      dismissStorageWarning,
      getWorkspaceById,
      createWorkspace,
      openWorkspace,
      closeWorkspace,
      renameWorkspace,
      duplicateWorkspace,
      deleteWorkspace,
      updateWorkspaceProfile,
      updateWorkspaceSettings,
      addPanel,
      removePanel,
      updatePanel,
      reorderPanel,
      restoreMinimizedPanels,
      applyPresetToWorkspace,
      savePresetFromWorkspace,
      savePresetFromDraft,
      removePreset,
      createBackupSnapshot,
      restoreBackupSnapshot,
      removeBackupSnapshot,
      importBackupData,
    }),
    [
      storeState.workspaces,
      activeWorkspace,
      recentWorkspaces,
      presets,
      snapshots,
      storageWarning,
      dismissStorageWarning,
      getWorkspaceById,
      createWorkspace,
      openWorkspace,
      closeWorkspace,
      renameWorkspace,
      duplicateWorkspace,
      deleteWorkspace,
      updateWorkspaceProfile,
      updateWorkspaceSettings,
      addPanel,
      removePanel,
      updatePanel,
      reorderPanel,
      restoreMinimizedPanels,
      applyPresetToWorkspace,
      savePresetFromWorkspace,
      savePresetFromDraft,
      removePreset,
      createBackupSnapshot,
      restoreBackupSnapshot,
      removeBackupSnapshot,
      importBackupData,
    ]
  );

  return <WorkspacesContext.Provider value={value}>{children}</WorkspacesContext.Provider>;
}

export function useWorkspaces(): WorkspacesContextValue {
  const context = useContext(WorkspacesContext);
  if (!context) {
    throw new Error('useWorkspaces must be used within WorkspacesProvider');
  }
  return context;
}
