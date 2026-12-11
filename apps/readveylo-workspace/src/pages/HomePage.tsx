import { Suspense, lazy, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Settings } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { StatusBanner } from '@/components/ui/StatusBanner';
import { CategoryGrid } from '@/components/dashboard/CategoryGrid';
import { RecentWorkspacesSection } from '@/components/dashboard/RecentWorkspacesSection';
import { QuickActionsPanel } from '@/components/dashboard/QuickActionsPanel';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import { BRAND_INFO } from '@/lib/brand';
import { WORKSPACE_ELEMENT_HIGHLIGHTS } from '@/lib/catalog';
import type { PanelType } from '@/types/workspace';

const LazyCreateWorkspaceModal = lazy(() =>
  import('@/components/workspaces/CreateWorkspaceModal').then((mod) => ({
    default: mod.CreateWorkspaceModal,
  }))
);

export function HomePage() {
  useDocumentTitle('Home');
  const navigate = useNavigate();
  const {
    workspaces,
    activeWorkspace,
    recentWorkspaces,
    storageWarning,
    dismissStorageWarning,
    createWorkspace,
    openWorkspace,
  } = useWorkspaces();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createModalMounted, setCreateModalMounted] = useState(false);
  const [initialElementType, setInitialElementType] = useState<PanelType | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const openCreateModal = (elementType: PanelType | null = null) => {
    setCreateModalMounted(true);
    setInitialElementType(elementType);
    setCreateModalOpen(true);
  };

  return (
    <>
      <PageHeader
        greeting={BRAND_INFO.productName}
        title="Home"
        description={BRAND_INFO.tagline}
        actions={
          <>
            <Button
              variant="outline"
              icon={<Settings className="h-4 w-4" aria-hidden="true" />}
              onClick={() => navigate('/settings')}
            >
              Settings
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
          tone="success"
          message={feedback}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <CategoryGrid
        elements={WORKSPACE_ELEMENT_HIGHLIGHTS}
        onSelectElement={(elementType) => openCreateModal(elementType)}
      />

      <RecentWorkspacesSection
        recentWorkspaces={recentWorkspaces}
        activeWorkspaceId={activeWorkspace?.id ?? null}
        totalWorkspaceCount={workspaces.length}
        onOpenWorkspace={(id) => {
          const result = openWorkspace(id);
          if (result.ok && result.workspace) {
            navigate(`/workspaces/${result.workspace.id}`);
          }
        }}
        onViewAllWorkspaces={() => navigate('/workspaces')}
        onCreateWorkspace={() => openCreateModal(null)}
      />

      <QuickActionsPanel
        onCreateWorkspace={() => openCreateModal(null)}
        onOpenWorkspaces={() => navigate('/workspaces')}
        onCustomizeAppearance={() => navigate('/settings')}
      />

      <Suspense fallback={null}>
        {createModalMounted && (
          <LazyCreateWorkspaceModal
            open={createModalOpen}
            initialElementType={initialElementType}
            onClose={() => setCreateModalOpen(false)}
            onCreate={(input) => {
              const result = createWorkspace(input);
              if (result.ok && result.workspace) {
                if (input.openAfterCreate) {
                  navigate(`/workspaces/${result.workspace.id}`);
                } else {
                  setFeedback(`Created custom workspace "${result.workspace.name}".`);
                }
              }
              return result;
            }}
          />
        )}
      </Suspense>
    </>
  );
}
