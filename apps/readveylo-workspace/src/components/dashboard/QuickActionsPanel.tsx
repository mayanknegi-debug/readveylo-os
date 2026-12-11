import { ArrowUpRight, FolderKanban, Palette, Plus } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface QuickActionsPanelProps {
  onCreateWorkspace: () => void;
  onOpenWorkspaces: () => void;
  onCustomizeAppearance: () => void;
}

export function QuickActionsPanel({
  onCreateWorkspace,
  onOpenWorkspaces,
  onCustomizeAppearance,
}: QuickActionsPanelProps) {
  const actions = [
    {
      id: 'create',
      title: 'Create custom workspace',
      description: 'Combine Browser, Notes, and Tool Slot elements.',
      icon: Plus,
      onClick: onCreateWorkspace,
    },
    {
      id: 'library',
      title: 'My Workspaces',
      description: 'Open, duplicate, filter, or manage saved custom workspaces.',
      icon: FolderKanban,
      onClick: onOpenWorkspaces,
    },
    {
      id: 'appearance',
      title: 'Customize appearance & backups',
      description: 'Adjust theme, startup behavior, backups, and full-screen settings.',
      icon: Palette,
      onClick: onCustomizeAppearance,
    },
  ];

  return (
    <section aria-labelledby="quick-actions-heading" className="space-y-4">
      <h2
        id="quick-actions-heading"
        className="text-base font-semibold"
        style={{ color: 'var(--text-primary)' }}
      >
        Quick Actions
      </h2>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              onClick={action.onClick}
              className="rv-pressable group text-left cursor-pointer rounded-[var(--radius-lg)]"
            >
              <Card
                variant="interactive"
                padding="md"
                className="flex h-full items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-transform duration-200 group-hover:scale-105"
                    style={{
                      backgroundColor: 'var(--accent-tint)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div
                      className="text-sm font-semibold truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {action.title}
                    </div>
                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {action.description}
                    </p>
                  </div>
                </div>

                <ArrowUpRight
                  className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
              </Card>
            </button>
          );
        })}
      </div>
    </section>
  );
}
