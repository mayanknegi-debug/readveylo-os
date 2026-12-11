import { ArrowUpRight, Clock, FolderKanban, FolderOpen, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatWorkspaceTimestamp } from '@/lib/date';
import { getLayoutProfileSpec } from '@/lib/workspaceProfiles';
import type { Workspace } from '@/types/workspace';

interface RecentWorkspacesSectionProps {
  recentWorkspaces: Workspace[];
  activeWorkspaceId: string | null;
  totalWorkspaceCount: number;
  onOpenWorkspace: (id: string) => void;
  onViewAllWorkspaces: () => void;
  onCreateWorkspace: () => void;
}

export function RecentWorkspacesSection({
  recentWorkspaces,
  activeWorkspaceId,
  totalWorkspaceCount,
  onOpenWorkspace,
  onViewAllWorkspaces,
  onCreateWorkspace,
}: RecentWorkspacesSectionProps) {
  return (
    <section aria-labelledby="recent-workspaces-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="recent-workspaces-heading"
          className="text-base font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          Recent Workspaces
        </h2>

        {totalWorkspaceCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onViewAllWorkspaces}>
            View all ({totalWorkspaceCount})
          </Button>
        )}
      </div>

      {recentWorkspaces.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-5 w-5" />}
          title="No recently opened workspaces"
          description={
            totalWorkspaceCount > 0
              ? 'Open any workspace in My Workspaces and it will appear here.'
              : 'Create a custom workspace with Browser, Notes, or Tool Slot elements.'
          }
          actions={
            <>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="h-4 w-4" aria-hidden="true" />}
                onClick={onCreateWorkspace}
              >
                Create Custom Workspace
              </Button>
              {totalWorkspaceCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<FolderKanban className="h-4 w-4" aria-hidden="true" />}
                  onClick={onViewAllWorkspaces}
                >
                  Open Library
                </Button>
              )}
            </>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {recentWorkspaces.map((workspace) => {
            const profile = getLayoutProfileSpec(workspace.layoutProfile);
            const isOpen = workspace.id === activeWorkspaceId;
            const panelCount = workspace.panelConfig.length;

            return (
              <Card
                key={workspace.id}
                variant="interactive"
                padding="md"
                className="group flex items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className="truncate text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {workspace.name}
                    </h3>
                    {isOpen && <Badge variant="sage">Open</Badge>}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="neutral">
                      {panelCount} {panelCount === 1 ? 'element' : 'elements'}
                    </Badge>
                    <Badge variant="accent">{profile.name}</Badge>
                  </div>

                  <p
                    className="inline-flex items-center gap-1.5 text-xs"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Opened {formatWorkspaceTimestamp(workspace.lastOpenedAt)}
                    </span>
                  </p>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  iconRight={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => onOpenWorkspace(workspace.id)}
                >
                  {isOpen ? 'Resume' : 'Open'}
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
