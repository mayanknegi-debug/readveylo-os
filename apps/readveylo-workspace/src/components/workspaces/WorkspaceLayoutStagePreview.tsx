import { Badge } from '@/components/ui/Badge';
import {
  getLayoutProfileSpec,
  resolveEffectiveDimensions,
} from '@/lib/workspaceProfiles';
import type { Workspace } from '@/types/workspace';

interface WorkspaceLayoutStagePreviewProps {
  workspace: Workspace;
}

export function WorkspaceLayoutStagePreview({
  workspace,
}: WorkspaceLayoutStagePreviewProps) {
  const profile = getLayoutProfileSpec(workspace.layoutProfile);
  const dimensions = resolveEffectiveDimensions(
    workspace.layoutProfile,
    workspace.customDimensions
  );

  const visiblePanels = workspace.panelConfig.filter((panel) => panel.visible);
  const ratio = dimensions.widthPx / dimensions.heightPx;
  const clampedAspect = Math.max(0.52, Math.min(2.2, ratio));
  const showLabels = workspace.settings.showPanelLabels;
  const focusId = workspace.settings.defaultFocusPanelId;

  const maxFrameWidth =
    workspace.layoutProfile === 'compact'
      ? '260px'
      : workspace.layoutProfile === 'balanced'
        ? '480px'
        : workspace.layoutProfile === 'wide'
          ? '100%'
          : `${Math.min(760, Math.max(240, Math.round(dimensions.widthPx * 0.52)))}px`;

  return (
    <div
      className="space-y-4 rounded-[var(--radius-lg)] p-5"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="accent">{profile.name} Profile</Badge>
          <Badge variant="neutral">{profile.subtitle}</Badge>
        </div>
        <span
          className="font-mono text-xs font-medium"
          style={{ color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}
        >
          {dimensions.widthPx} × {dimensions.heightPx} px
        </span>
      </div>

      {/* Proportional Frame Preview */}
      <div className="flex justify-center py-2">
        <div
          aria-label={`${profile.name} layout proportion preview (${dimensions.widthPx} by ${dimensions.heightPx} pixels)`}
          className="w-full rounded-[var(--radius-lg)] p-3 transition-all duration-200"
          style={{
            maxInlineSize: maxFrameWidth,
            aspectRatio: `${clampedAspect}`,
            minBlockSize: '190px',
            maxBlockSize: '360px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-control)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          {visiblePanels.length === 0 ? (
            <div
              className="flex h-full items-center justify-center rounded-[var(--radius-md)] p-4 text-center text-xs"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              All panels are currently hidden in panel configuration.
            </div>
          ) : (
            <div
              className={[
                'grid h-full gap-2',
                workspace.layoutProfile === 'compact'
                  ? 'grid-cols-1 auto-rows-fr'
                  : visiblePanels.length === 1
                    ? 'grid-cols-1'
                    : visiblePanels.length === 2
                      ? 'grid-cols-12'
                      : 'grid-cols-12 auto-rows-fr',
              ].join(' ')}
            >
              {visiblePanels.map((panel, index) => {
                const isFocused = panel.id === focusId;
                const spanClass =
                  workspace.layoutProfile === 'compact'
                    ? ''
                    : visiblePanels.length === 2
                      ? index === 0
                        ? 'col-span-7'
                        : 'col-span-5'
                      : index === 0
                        ? 'col-span-7 row-span-2'
                        : 'col-span-5';

                return (
                  <div
                    key={panel.id}
                    className={[
                      'flex flex-col justify-between rounded-[var(--radius-md)] p-3',
                      spanClass,
                    ].join(' ')}
                    style={{
                      backgroundColor: isFocused
                        ? 'var(--accent-tint)'
                        : 'var(--bg-subtle)',
                      border: isFocused
                        ? '1px solid color-mix(in oklab, var(--accent-primary) 42%, transparent)'
                        : '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      {showLabels ? (
                        <span
                          className="text-xs font-semibold"
                          style={{
                            color: isFocused
                              ? 'var(--accent-primary)'
                              : 'var(--text-primary)',
                          }}
                        >
                          {panel.title}
                        </span>
                      ) : (
                        <span
                          className="text-xs font-medium"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Panel {index + 1}
                        </span>
                      )}

                      <span
                        className="font-mono text-[11px]"
                        style={{
                          color: 'var(--text-muted)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {panel.proportionPercent}%
                      </span>
                    </div>

                    <div className="mt-2 space-y-1">
                      <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {panel.role}
                      </p>
                      {isFocused && (
                        <span
                          className="inline-block text-[10px] font-semibold uppercase tracking-wide"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          Default focus
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
        Custom Workspace · Proportional layout preview for configured workspace elements.
      </p>
    </div>
  );
}
