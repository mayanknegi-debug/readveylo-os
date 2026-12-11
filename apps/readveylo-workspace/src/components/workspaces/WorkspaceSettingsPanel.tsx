import { Eye, EyeOff } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { UpdateWorkspaceSettingsPatch, Workspace } from '@/types/workspace';

interface WorkspaceSettingsPanelProps {
  workspace: Workspace;
  onUpdateSettings: (patch: UpdateWorkspaceSettingsPatch) => void;
}

export function WorkspaceSettingsPanel({
  workspace,
  onUpdateSettings,
}: WorkspaceSettingsPanelProps) {
  const { panelConfig, settings } = workspace;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Panel Configuration */}
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Panel Configuration
          </h2>
          <Badge variant="neutral">
            {panelConfig.filter((p) => p.visible).length} of {panelConfig.length} visible
          </Badge>
        </div>

        <ul className="m-0 list-none space-y-2.5 p-0">
          {panelConfig.map((panel) => {
            const isFocus = settings.defaultFocusPanelId === panel.id;
            return (
              <li
                key={panel.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  opacity: panel.visible ? 1 : 0.7,
                }}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {panel.title}
                    </span>
                    <span
                      className="font-mono text-xs"
                      style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}
                    >
                      {panel.proportionPercent}%
                    </span>
                    {isFocus && <Badge variant="accent">Focus</Badge>}
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {panel.role}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={isFocus}
                    disabled={!panel.visible}
                    onClick={() => onUpdateSettings({ defaultFocusPanelId: panel.id })}
                    className="rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: isFocus ? 'var(--accent-tint)' : 'var(--bg-surface)',
                      color: isFocus ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {isFocus ? 'Default focus' : 'Set focus'}
                  </button>

                  <button
                    type="button"
                    aria-pressed={panel.visible}
                    onClick={() =>
                      onUpdateSettings({
                        panelVisibility: { [panel.id]: !panel.visible },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    {panel.visible ? (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Shown</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hidden</span>
                      </>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* Workspace-Specific Settings */}
      <Card padding="lg" className="space-y-4">
        <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
          Workspace Settings
        </h2>

        <div className="space-y-4">
          <div
            className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] p-3.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <label
              htmlFor="ws-show-panel-labels"
              className="flex cursor-pointer flex-col gap-0.5"
            >
              <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                Show panel labels in preview
              </span>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Display configured panel titles inside the layout diagram.
              </span>
            </label>

            <input
              id="ws-show-panel-labels"
              type="checkbox"
              checked={settings.showPanelLabels}
              onChange={(event) =>
                onUpdateSettings({ showPanelLabels: event.target.checked })
              }
              className="h-4.5 w-4.5 shrink-0 cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="ws-default-focus-select"
              className="text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Default focus panel
            </label>
            <select
              id="ws-default-focus-select"
              value={settings.defaultFocusPanelId ?? ''}
              onChange={(event) =>
                onUpdateSettings({
                  defaultFocusPanelId: event.target.value || null,
                })
              }
              className="min-h-9.5 rounded-[var(--radius-md)] px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-control)',
              }}
            >
              {panelConfig.map((panel) => (
                <option key={panel.id} value={panel.id}>
                  {panel.title} ({panel.proportionPercent}%)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="ws-notes"
              className="text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Workspace summary note
            </label>
            <textarea
              id="ws-notes"
              rows={3}
              maxLength={600}
              value={settings.notes}
              onChange={(event) => onUpdateSettings({ notes: event.target.value })}
              placeholder="Optional short note describing this workspace's purpose..."
              className="w-full rounded-[var(--radius-md)] px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-control)',
              }}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
