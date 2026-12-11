import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Archive,
  ArrowUpRight,
  Bookmark,
  Clock,
  Copy,
  FolderKanban,
  Pencil,
  Plus,
  SearchX,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBanner, type StatusBannerTone } from '@/components/ui/StatusBanner';
import { WorkspaceLibraryToolbar } from '@/components/workspaces/WorkspaceLibraryToolbar';
import { RenameWorkspaceModal } from '@/components/workspaces/RenameWorkspaceModal';
import { DeleteWorkspaceDialog } from '@/components/workspaces/DeleteWorkspaceDialog';

const LazyCreateWorkspaceModal = lazy(() =>
  import('@/components/workspaces/CreateWorkspaceModal').then((mod) => ({
    default: mod.CreateWorkspaceModal,
  }))
);
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { usePreferences } from '@/hooks/usePreferences';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import { formatWorkspaceTimestamp } from '@/lib/date';
import { selectOrderedWorkspaces } from '@/lib/workspaceEngine';
import { getLayoutProfileSpec } from '@/lib/workspaceProfiles';
import type {
  LayoutProfileId,
  Workspace,
  WorkspaceViewMode,
} from '@/types/workspace';

export function WorkspacesPage() {
  useDocumentTitle('My Workspaces');
  const navigate = useNavigate();
  const location = useLocation();
  const routeNotice = (location.state as { notice?: string } | null)?.notice ?? null;
  const { preferences } = usePreferences();

  const {
    workspaces,
    activeWorkspace,
    presets,
    storageWarning,
    dismissStorageWarning,
    createWorkspace,
    openWorkspace,
    closeWorkspace,
    renameWorkspace,
    duplicateWorkspace,
    deleteWorkspace,
    removePreset,
  } = useWorkspaces();

  const [query, setQuery] = useState('');
  const [profileFilter, setProfileFilter] = useState<LayoutProfileId | 'all'>('all');
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('grid');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createModalMounted, setCreateModalMounted] = useState(false);
  const [createInitialPresetId, setCreateInitialPresetId] = useState<string | null>(null);

  useEffect(() => {
    if (createModalOpen) setCreateModalMounted(true);
  }, [createModalOpen]);
  const [renamingTarget, setRenamingTarget] = useState<Workspace | null>(null);
  const [deletingTarget, setDeletingTarget] = useState<Workspace | null>(null);
  const [feedback, setFeedback] = useState<{ tone: StatusBannerTone; message: string } | null>(
    routeNotice ? { tone: 'info', message: routeNotice } : null
  );

  const openCreateModal = (presetId: string | null = null) => {
    setCreateInitialPresetId(presetId);
    setCreateModalOpen(true);
  };

  const visibleWorkspaces = useMemo(() => {
    const ordered = selectOrderedWorkspaces(workspaces, query);
    if (profileFilter === 'all') return ordered;
    return ordered.filter((w) => w.layoutProfile === profileFilter);
  }, [workspaces, query, profileFilter]);

  const handleOpen = (id: string) => {
    const result = openWorkspace(id);
    if (result.ok && result.workspace) {
      navigate(`/workspaces/${result.workspace.id}`);
    } else if (result.error) {
      setFeedback({ tone: 'error', message: result.error });
    }
  };

  const handleDuplicate = (workspace: Workspace) => {
    const result = duplicateWorkspace(workspace.id);
    if (result.ok && result.workspace) {
      setFeedback({
        tone: 'success',
        message: `Duplicated "${workspace.name}" as "${result.workspace.name}".`,
      });
    } else if (result.error) {
      setFeedback({ tone: 'error', message: result.error });
    }
  };

  const handleDeleteConfirmed = (id: string) => {
    const result = deleteWorkspace(id);
    if (result.ok) {
      setFeedback({
        tone: 'success',
        message: `Deleted workspace "${result.deletedName}".`,
      });
    } else if (result.error) {
      setFeedback({ tone: 'error', message: result.error });
    }
  };

  return (
    <>
      <PageHeader
        title="My Workspaces"
        description="Create, open, organize, and manage your local workspaces."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<Archive className="h-4 w-4" aria-hidden="true" />}
              onClick={() => navigate('/settings')}
            >
              Backup & Restore
            </Button>
            <Button
              variant="primary"
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => openCreateModal(null)}
            >
              New Workspace
            </Button>
          </>
        }
      />

      {storageWarning && (
        <StatusBanner
          tone="warning"
          message={storageWarning}
          onDismiss={dismissStorageWarning}
        />
      )}

      {feedback && (
        <StatusBanner
          tone={feedback.tone}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <WorkspaceLibraryToolbar
        query={query}
        onQueryChange={setQuery}
        profileFilter={profileFilter}
        onProfileFilterChange={setProfileFilter}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalCount={workspaces.length}
      />

      {workspaces.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No workspaces yet"
          description="Create your first custom workspace and add the browser, notes, or tool slot elements you want."
          actions={
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="h-4 w-4" aria-hidden="true" />}
              onClick={() => openCreateModal(null)}
            >
              Create Custom Workspace
            </Button>
          }
        />
      ) : visibleWorkspaces.length === 0 ? (
        <EmptyState
          icon={<SearchX className="h-5 w-5" />}
          title="No matching workspaces"
          description="No saved workspaces match the current search or layout profile filter."
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery('');
                setProfileFilter('all');
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleWorkspaces.map((workspace) => {
            const profile = getLayoutProfileSpec(workspace.layoutProfile);
            const isOpen = activeWorkspace?.id === workspace.id;
            const elementCount = workspace.panelConfig.length;

            return (
              <Card
                key={workspace.id}
                variant="interactive"
                padding="md"
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">
                        {elementCount} {elementCount === 1 ? 'element' : 'elements'}
                      </Badge>
                      <Badge variant="accent">{profile.name}</Badge>
                    </div>
                    {isOpen && <Badge variant="sage">Open</Badge>}
                  </div>

                  <div className="space-y-1">
                    <h2
                      className="text-base font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {workspace.name}
                    </h2>
                    <div
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span>Created {formatWorkspaceTimestamp(workspace.createdAt)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {workspace.lastOpenedAt
                          ? `Opened ${formatWorkspaceTimestamp(workspace.lastOpenedAt)}`
                          : 'Not opened yet'}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2 pt-3"
                  style={{ borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => setRenamingTarget(workspace)}
                    >
                      Rename
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => handleDuplicate(workspace)}
                    >
                      Duplicate
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      style={{ color: 'var(--danger-primary)' }}
                      onClick={() => {
                        if (preferences.confirmBeforeDelete) {
                          setDeletingTarget(workspace);
                        } else {
                          handleDeleteConfirmed(workspace.id);
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isOpen && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => {
                          closeWorkspace();
                          setFeedback({
                            tone: 'info',
                            message: `Closed "${workspace.name}".`,
                          });
                        }}
                      >
                        Close
                      </Button>
                    )}
                    <Button
                      variant={isOpen ? 'primary' : 'secondary'}
                      size="sm"
                      iconRight={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => handleOpen(workspace.id)}
                    >
                      {isOpen ? 'Resume' : 'Open'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <ul className="m-0 list-none p-0">
            {visibleWorkspaces.map((workspace, idx) => {
              const profile = getLayoutProfileSpec(workspace.layoutProfile);
              const isOpen = activeWorkspace?.id === workspace.id;
              const elementCount = workspace.panelConfig.length;

              return (
                <li
                  key={workspace.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[var(--bg-subtle)]/50"
                  style={{
                    borderTop: idx > 0 ? '1px solid var(--border-subtle)' : undefined,
                  }}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-sm font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {workspace.name}
                      </span>
                      <Badge variant="neutral">
                        {elementCount} {elementCount === 1 ? 'element' : 'elements'}
                      </Badge>
                      <Badge variant="accent">{profile.name}</Badge>
                      {isOpen && <Badge variant="sage">Open</Badge>}
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Created {formatWorkspaceTimestamp(workspace.createdAt)} ·{' '}
                      {workspace.lastOpenedAt
                        ? `Opened ${formatWorkspaceTimestamp(workspace.lastOpenedAt)}`
                        : 'Not opened yet'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => setRenamingTarget(workspace)}
                    >
                      Rename
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => handleDuplicate(workspace)}
                    >
                      Duplicate
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                      style={{ color: 'var(--danger-primary)' }}
                      onClick={() => {
                        if (preferences.confirmBeforeDelete) {
                          setDeletingTarget(workspace);
                        } else {
                          handleDeleteConfirmed(workspace.id);
                        }
                      }}
                    >
                      Delete
                    </Button>
                    {isOpen && (
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                        onClick={() => {
                          closeWorkspace();
                          setFeedback({
                            tone: 'info',
                            message: `Closed "${workspace.name}".`,
                          });
                        }}
                      >
                        Close
                      </Button>
                    )}
                    <Button
                      variant={isOpen ? 'primary' : 'secondary'}
                      size="sm"
                      iconRight={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => handleOpen(workspace.id)}
                    >
                      {isOpen ? 'Resume' : 'Open'}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {presets.length > 0 && (
        <section className="mt-8 space-y-3" aria-labelledby="saved-custom-layouts-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="saved-custom-layouts-heading"
                className="flex items-center gap-2 text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                <Bookmark className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
                Saved Custom Layouts
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Reusable custom element arrangements saved from your workspaces.
              </p>
            </div>
            <Badge variant="neutral">
              {presets.length} {presets.length === 1 ? 'preset' : 'presets'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {presets.map((preset) => {
              const profile = getLayoutProfileSpec(preset.layoutProfile);
              return (
                <Card key={preset.id} padding="md" className="flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span
                        className="text-sm font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {preset.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <Badge variant="neutral">
                          {preset.panels.length} {preset.panels.length === 1 ? 'element' : 'elements'}
                        </Badge>
                        <Badge variant="accent">{profile.name}</Badge>
                      </div>
                    </div>
                    {preset.description && (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {preset.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openCreateModal(preset.id)}
                    >
                      Use Layout
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        removePreset(preset.id);
                        setFeedback({
                          tone: 'info',
                          message: `Removed saved custom layout "${preset.name}".`,
                        });
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      <Suspense fallback={null}>
        {createModalMounted && (
          <LazyCreateWorkspaceModal
            open={createModalOpen}
            initialPresetId={createInitialPresetId}
            onClose={() => {
              setCreateModalOpen(false);
              setCreateInitialPresetId(null);
            }}
            onCreate={(input) => {
              const result = createWorkspace(input);
              if (result.ok && result.workspace) {
                if (input.openAfterCreate) {
                  navigate(`/workspaces/${result.workspace.id}`);
                } else {
                  setFeedback({
                    tone: 'success',
                    message: `Created workspace "${result.workspace.name}".`,
                  });
                }
              }
              return result;
            }}
          />
        )}
      </Suspense>

      <RenameWorkspaceModal
        workspace={renamingTarget}
        onClose={() => setRenamingTarget(null)}
        onRename={(id, nextName) => {
          const result = renameWorkspace(id, nextName);
          if (result.ok && result.workspace) {
            setFeedback({
              tone: 'success',
              message: `Renamed workspace to "${result.workspace.name}".`,
            });
          }
          return result;
        }}
      />

      <DeleteWorkspaceDialog
        workspace={deletingTarget}
        onClose={() => setDeletingTarget(null)}
        onConfirmDelete={handleDeleteConfirmed}
      />
    </>
  );
}
