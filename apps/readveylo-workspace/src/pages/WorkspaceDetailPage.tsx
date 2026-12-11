import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Clock,
  Copy,
  FolderX,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusBanner, type StatusBannerTone } from '@/components/ui/StatusBanner';
import { WorkspacePanelGrid } from '@/components/panels/WorkspacePanelGrid';
import { AddPanelModal } from '@/components/panels/AddPanelModal';
import { LayoutProfileSelector } from '@/components/workspaces/LayoutProfileSelector';
import { WorkspaceLayoutStagePreview } from '@/components/workspaces/WorkspaceLayoutStagePreview';
import { WorkspaceSettingsPanel } from '@/components/workspaces/WorkspaceSettingsPanel';
import { RenameWorkspaceModal } from '@/components/workspaces/RenameWorkspaceModal';
import { DeleteWorkspaceDialog } from '@/components/workspaces/DeleteWorkspaceDialog';
import { useDisplayMode } from '@/hooks/useDisplayMode';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { usePreferences } from '@/hooks/usePreferences';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import { formatWorkspaceTimestamp } from '@/lib/date';
import {
  closeAllPanelCompanionWindows,
  closePanelCompanionWindow,
  destroyEmbeddedBrowserPanel,
  hideAllEmbeddedBrowserPanels,
} from '@/lib/nativeWebWindow';
import {
  DEFAULT_CUSTOM_DIMENSIONS,
  getLayoutProfileSpec,
  validateCustomDimensions,
} from '@/lib/workspaceProfiles';
import type { LayoutProfileId } from '@/types/workspace';

type WorkspaceStageView = 'panels' | 'settings';

export function WorkspaceDetailPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();

  const { preferences } = usePreferences();
  const { isFullscreen, toggleFullscreen } = useDisplayMode();

  const {
    activeWorkspace,
    presets,
    getWorkspaceById,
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
    removePreset,
  } = useWorkspaces();

  const workspace = workspaceId ? getWorkspaceById(workspaceId) : undefined;
  useDocumentTitle(workspace ? workspace.name : 'Workspace Not Found');

  const [activeView, setActiveView] = useState<WorkspaceStageView>('panels');
  const [addPanelOpen, setAddPanelOpen] = useState(false);
  const [maximizedPanelId, setMaximizedPanelId] = useState<string | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [feedback, setFeedback] = useState<{ tone: StatusBannerTone; message: string } | null>(
    null
  );
  const closingRef = useRef(false);

  const [customWidth, setCustomWidth] = useState(String(DEFAULT_CUSTOM_DIMENSIONS.widthPx));
  const [customHeight, setCustomHeight] = useState(String(DEFAULT_CUSTOM_DIMENSIONS.heightPx));
  const [dimensionError, setDimensionError] = useState<string | undefined>(undefined);

  // Restore a maximized panel before window-level Escape exits Full-Screen Mode.
  useEffect(() => {
    if (!maximizedPanelId) return;
    const handleEscRestore = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setMaximizedPanelId(null);
    };
    window.addEventListener('keydown', handleEscRestore, true);
    return () => window.removeEventListener('keydown', handleEscRestore, true);
  }, [maximizedPanelId]);

  // Sync custom dimension inputs & reset stage modals when switching between workspaces
  useEffect(() => {
    closingRef.current = false;
    setActiveView('panels');
    setMaximizedPanelId(null);
    setAddPanelOpen(false);
    setFeedback(null);
    if (!workspace) return;
    setPresetNameInput(`${workspace.name} Layout`);
    const dims = workspace.customDimensions ?? DEFAULT_CUSTOM_DIMENSIONS;
    setCustomWidth(String(dims.widthPx));
    setCustomHeight(String(dims.heightPx));
    setDimensionError(undefined);
  }, [workspace?.id]);

  // If navigated directly to a workspace URL while it isn't marked open yet, mark it open
  useEffect(() => {
    if (!closingRef.current && workspace && activeWorkspace?.id !== workspace.id) {
      openWorkspace(workspace.id);
    }
  }, [workspace?.id]);

  // Close companion WebView windows if user navigates away from the active workspace page
  useEffect(() => {
    return () => {
      void closeAllPanelCompanionWindows();
      void hideAllEmbeddedBrowserPanels();
    };
  }, []);

  if (!workspace) {
    return (
      <>
        <PageHeader title="Workspace Not Found" />
        <EmptyState
          icon={<FolderX className="h-5 w-5" />}
          title="Workspace unavailable"
          description="This workspace may have been deleted or does not exist in local storage."
          actions={
            <Button
              variant="primary"
              size="sm"
              icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
              onClick={() => navigate('/workspaces')}
            >
              Back to My Workspaces
            </Button>
          }
        />
      </>
    );
  }

  const profileSpec = getLayoutProfileSpec(workspace.layoutProfile);

  const handleProfileChange = (nextProfile: LayoutProfileId) => {
    setDimensionError(undefined);
    if (nextProfile === 'custom') {
      const check = validateCustomDimensions(customWidth, customHeight);
      const dims = check.valid
        ? check.dimensions
        : workspace.customDimensions ?? DEFAULT_CUSTOM_DIMENSIONS;
      const result = updateWorkspaceProfile(workspace.id, 'custom', dims);
      if (result.ok) {
        setFeedback({ tone: 'success', message: 'Switched layout profile to Custom.' });
      }
      return;
    }

    const result = updateWorkspaceProfile(workspace.id, nextProfile);
    if (result.ok) {
      const spec = getLayoutProfileSpec(nextProfile);
      setFeedback({
        tone: 'success',
        message: `Updated layout profile to ${spec.name} (${spec.subtitle}).`,
      });
    }
  };

  const applyCustomDimensions = () => {
    const check = validateCustomDimensions(customWidth, customHeight);
    if (!check.valid) {
      setDimensionError(check.error);
      return;
    }
    setDimensionError(undefined);
    const result = updateWorkspaceProfile(workspace.id, 'custom', check.dimensions);
    if (result.ok) {
      setFeedback({
        tone: 'success',
        message: `Updated custom dimensions to ${check.dimensions.widthPx} × ${check.dimensions.heightPx} px.`,
      });
    }
  };

  const showingPanelsGrid = isFullscreen || activeView === 'panels';

  return (
    <>
      {!isFullscreen && (
        <>
          <PageHeader
            greeting={`Custom Workspace · ${profileSpec.name} Profile`}
            title={workspace.name}
            description={`Created ${formatWorkspaceTimestamp(workspace.createdAt, { includeYear: true })} · Last opened ${formatWorkspaceTimestamp(workspace.lastOpenedAt, { includeYear: true })}`}
            actions={
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Pencil className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => setRenameOpen(true)}
                >
                  Rename
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Copy className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => {
                    const res = duplicateWorkspace(workspace.id);
                    if (res.ok && res.workspace) {
                      setFeedback({
                        tone: 'success',
                        message: `Created duplicate "${res.workspace.name}" in My Workspaces.`,
                      });
                    }
                  }}
                >
                  Duplicate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                  style={{ color: 'var(--danger-primary)' }}
                  onClick={() => {
                    if (!preferences.confirmBeforeDelete) {
                      void closeAllPanelCompanionWindows();
                      void hideAllEmbeddedBrowserPanels();
                      const res = deleteWorkspace(workspace.id);
                      if (res.ok) {
                        navigate('/workspaces', {
                          state: { notice: `Deleted workspace "${res.deletedName}".` },
                        });
                      }
                    } else {
                      setDeleteOpen(true);
                    }
                  }}
                >
                  Delete
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<X className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => {
                    closingRef.current = true;
                    void closeAllPanelCompanionWindows();
                    void hideAllEmbeddedBrowserPanels();
                    closeWorkspace();
                    navigate('/workspaces', {
                      state: { notice: `Closed workspace "${workspace.name}".` },
                    });
                  }}
                >
                  Close Workspace
                </Button>
              </>
            }
          />

          {feedback && (
            <StatusBanner
              tone={feedback.tone}
              message={feedback.message}
              onDismiss={() => setFeedback(null)}
            />
          )}

          {/* Workspace Status Summary & Stage Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="sage">Workspace Open</Badge>
              <Badge variant="neutral">Custom Workspace</Badge>
              <button
                type="button"
                onClick={() => setActiveView((prev) => (prev === 'panels' ? 'settings' : 'panels'))}
                className="cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                title="Switch to Layout & Settings"
              >
                <Badge variant="accent">{profileSpec.name}</Badge>
              </button>
              <span
                className="text-xs font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                {workspace.panelConfig.filter((p) => p.visible).length}{' '}
                {workspace.panelConfig.filter((p) => p.visible).length === 1 ? 'panel' : 'panels'}
              </span>
              <span
                className="inline-flex items-center gap-1.5 text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Updated {formatWorkspaceTimestamp(workspace.updatedAt)}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl<WorkspaceStageView>
                label="Workspace stage view"
                size="sm"
                value={activeView}
                onChange={setActiveView}
                options={[
                  {
                    value: 'panels',
                    label: 'Panels',
                    icon: <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />,
                  },
                  {
                    value: 'settings',
                    label: 'Layout & Settings',
                    icon: <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />,
                  },
                ]}
              />

              <Button
                variant={isFullscreen ? 'secondary' : 'outline'}
                size="sm"
                icon={
                  isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
                onClick={() => void toggleFullscreen()}
                title="Expand panels to Full-Screen Workspace Mode (F11 / Alt+Enter)"
              >
                Full-Screen
              </Button>

              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                onClick={() => setAddPanelOpen(true)}
              >
                Add Panel
              </Button>
            </div>
          </div>
        </>
      )}

      {showingPanelsGrid ? (
        <WorkspacePanelGrid
          workspace={workspace}
          maximizedPanelId={maximizedPanelId}
          onSetMaximizedPanelId={setMaximizedPanelId}
          onAddPanelClick={() => setAddPanelOpen(true)}
          onUpdatePanel={(panelId, patch) => {
            const res = updatePanel(workspace.id, panelId, patch);
            if (!res.ok && res.error) {
              setFeedback({ tone: 'error', message: res.error });
            }
          }}
          onRemovePanel={(panelId) => {
            const target = workspace.panelConfig.find((p) => p.id === panelId);
            const res = removePanel(workspace.id, panelId);
            if (res.ok) {
              void closePanelCompanionWindow(panelId);
              void destroyEmbeddedBrowserPanel(panelId);
              if (maximizedPanelId === panelId) {
                setMaximizedPanelId(null);
              }
              setFeedback({
                tone: 'info',
                message: target
                  ? `Closed panel "${target.title}". Your workspace remains saved.`
                  : 'Closed panel. Your workspace remains saved.',
              });
            } else if (res.error) {
              setFeedback({ tone: 'error', message: res.error });
            }
          }}
          onReorderPanel={(sourcePanelId, targetIndex) => {
            const res = reorderPanel(workspace.id, sourcePanelId, targetIndex);
            if (!res.ok && res.error) {
              setFeedback({ tone: 'error', message: res.error });
            }
          }}
          onRestoreMinimized={() => {
            const res = restoreMinimizedPanels(workspace.id);
            if (!res.ok && res.error) {
              setFeedback({ tone: 'error', message: res.error });
            }
          }}
        />
      ) : (
        <div className="space-y-6">
          {/* Layout Profile Control & Proportional Stage Preview */}
          <Card padding="lg" className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                Layout Profile & Preview
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Switch proportions between Compact, Balanced, Wide, or Custom dimensions.
              </p>
            </div>

            <LayoutProfileSelector
              value={workspace.layoutProfile}
              onChange={handleProfileChange}
              customWidth={customWidth}
              customHeight={customHeight}
              onCustomWidthChange={(val) => {
                setCustomWidth(val);
                if (dimensionError && validateCustomDimensions(val, customHeight).valid) {
                  setDimensionError(undefined);
                }
              }}
              onCustomHeightChange={(val) => {
                setCustomHeight(val);
                if (dimensionError && validateCustomDimensions(customWidth, val).valid) {
                  setDimensionError(undefined);
                }
              }}
              dimensionError={dimensionError}
              onDimensionBlur={() => {
                const check = validateCustomDimensions(customWidth, customHeight);
                if (!check.valid) {
                  setDimensionError(check.error);
                } else {
                  setDimensionError(undefined);
                  updateWorkspaceProfile(workspace.id, 'custom', check.dimensions);
                }
              }}
              compactCards
            />

            {workspace.layoutProfile === 'custom' && (
              <div className="flex justify-end">
                <Button variant="secondary" size="sm" onClick={applyCustomDimensions}>
                  Apply Custom Dimensions
                </Button>
              </div>
            )}

            <WorkspaceLayoutStagePreview workspace={workspace} />
          </Card>

          {/* Reusable Custom Layout Presets */}
          <Card padding="lg" className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                Saved Custom Layout Presets
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Save your current element arrangement as a reusable custom preset or apply another
                saved preset while preserving your notes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-[200px] flex-1">
                <Input
                  label="Layout preset name"
                  hideLabel
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  placeholder="Enter a name for this layout preset..."
                  maxLength={60}
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<Bookmark className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => {
                  const res = savePresetFromWorkspace(
                    workspace.id,
                    presetNameInput.trim() || `${workspace.name} Layout`
                  );
                  if (res.ok && res.preset) {
                    setFeedback({
                      tone: 'success',
                      message: `Saved layout preset "${res.preset.name}".`,
                    });
                  }
                }}
              >
                Save Current Layout as Preset
              </Button>
            </div>

            {presets.length > 0 && (
              <div className="space-y-2 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Saved Layout Presets ({presets.length})
                </div>
                <ul className="m-0 list-none space-y-2 p-0">
                  {presets.map((preset) => (
                    <li
                      key={preset.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-3 py-2"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {preset.name}
                          </span>
                          <Badge variant="neutral">{getLayoutProfileSpec(preset.layoutProfile).shortName}</Badge>
                          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {preset.panels.length} {preset.panels.length === 1 ? 'panel' : 'panels'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const res = applyPresetToWorkspace(workspace.id, preset.id);
                            if (res.ok && res.workspace) {
                              if (res.workspace.customDimensions) {
                                setCustomWidth(String(res.workspace.customDimensions.widthPx));
                                setCustomHeight(String(res.workspace.customDimensions.heightPx));
                              }
                              setFeedback({
                                tone: 'success',
                                message: `Applied layout preset "${preset.name}".`,
                              });
                            }
                          }}
                        >
                          Apply Preset
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                          aria-label={`Delete preset ${preset.name}`}
                          onClick={() => removePreset(preset.id)}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          {/* Panel Configuration & Workspace Settings */}
          <WorkspaceSettingsPanel
            workspace={workspace}
            onUpdateSettings={(patch) => {
              const res = updateWorkspaceSettings(workspace.id, patch);
              if (!res.ok && res.error) {
                setFeedback({ tone: 'error', message: res.error });
              }
            }}
          />
        </div>
      )}

      <AddPanelModal
        open={addPanelOpen}
        onClose={() => setAddPanelOpen(false)}
        onAddPanel={(input) => {
          const res = addPanel(workspace.id, input);
          if (res.ok && res.panel) {
            setActiveView('panels');
            setMaximizedPanelId(null);
            setFeedback({
              tone: 'success',
              message: `Added "${res.panel.title}" panel to this workspace.`,
            });
          }
          return res;
        }}
      />

      <RenameWorkspaceModal
        workspace={renameOpen ? workspace : null}
        onClose={() => setRenameOpen(false)}
        onRename={(id, nextName) => {
          const res = renameWorkspace(id, nextName);
          if (res.ok && res.workspace) {
            setFeedback({
              tone: 'success',
              message: `Renamed workspace to "${res.workspace.name}".`,
            });
          }
          return res;
        }}
      />

      <DeleteWorkspaceDialog
        workspace={deleteOpen ? workspace : null}
        onClose={() => setDeleteOpen(false)}
        onConfirmDelete={(id) => {
          void closeAllPanelCompanionWindows();
          void hideAllEmbeddedBrowserPanels();
          const res = deleteWorkspace(id);
          if (res.ok) {
            navigate('/workspaces', {
              state: { notice: `Deleted workspace "${res.deletedName}".` },
            });
          }
        }}
      />
    </>
  );
}
