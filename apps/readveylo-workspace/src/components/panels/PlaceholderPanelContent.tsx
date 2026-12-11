import { Blocks, Globe, NotebookPen } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { PLANNED_PANEL_INTEGRATIONS } from '@/lib/panelCatalog';
import type { PanelType, WorkspacePanelConfig } from '@/types/workspace';

interface PlaceholderPanelContentProps {
  panel: WorkspacePanelConfig;
  onReplaceWithType: (nextType: Exclude<PanelType, 'placeholder'>) => void;
}

export function PlaceholderPanelContent({
  panel,
  onReplaceWithType,
}: PlaceholderPanelContentProps) {
  const plannedLabel = panel.data.plannedIntegration;

  return (
    <div className="app-scroll flex h-full min-h-0 flex-col justify-between gap-3 overflow-y-auto p-3.5">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Blocks className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {plannedLabel ?? 'Planned Integration Slot'}
              </span>
              <Badge variant="stage">Stage 4+ Roadmap</Badge>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Placeholder slot reserving layout space for upcoming desktop tools.
            </p>
          </div>
        </div>

        <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {PLANNED_PANEL_INTEGRATIONS.map((item) => {
            const highlighted = item.name === plannedLabel;
            return (
              <li
                key={item.name}
                className="rounded-[var(--radius-md)] px-2.5 py-2"
                style={{
                  backgroundColor: highlighted ? 'var(--accent-tint)' : 'var(--bg-subtle)',
                  border: highlighted
                    ? '1px solid color-mix(in oklab, var(--accent-primary) 35%, transparent)'
                    : '1px solid var(--border-subtle)',
                }}
              >
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {item.name}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {item.description}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 pt-2.5"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Need this slot now? Switch to:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onReplaceWithType('web')}
            className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium cursor-pointer hover:bg-[var(--bg-subtle)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Globe className="h-3 w-3" aria-hidden="true" />
            <span>Web</span>
          </button>
          <button
            type="button"
            onClick={() => onReplaceWithType('notes')}
            className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium cursor-pointer hover:bg-[var(--bg-subtle)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <NotebookPen className="h-3 w-3" aria-hidden="true" />
            <span>Notes</span>
          </button>
        </div>
      </div>
    </div>
  );
}
