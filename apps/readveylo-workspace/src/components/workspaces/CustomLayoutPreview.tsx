import { clampPanelCols, getPanelTypeSpec } from '@/lib/panelCatalog';
import type { LayoutProfileId, PanelType } from '@/types/workspace';

export interface PreviewPanelRegion {
  id: string;
  type: PanelType;
  label: string;
  compactLabel: string;
  widthCols: number;
  role?: string;
}

interface CustomLayoutPreviewProps {
  regions: PreviewPanelRegion[];
  layoutProfile?: LayoutProfileId;
  size?: 'sm' | 'lg';
}

const PREVIEW_COL_SPANS: Record<number, string> = {
  4: 'col-span-4',
  5: 'col-span-5',
  6: 'col-span-6',
  7: 'col-span-7',
  8: 'col-span-8',
  9: 'col-span-9',
  10: 'col-span-10',
  11: 'col-span-11',
  12: 'col-span-12',
};

const PANEL_TYPE_STYLES: Record<
  PanelType,
  { bg: string; fg: string; border: string }
> = {
  web: {
    bg: 'var(--cat-blue-bg)',
    fg: 'var(--cat-blue-fg)',
    border: 'color-mix(in oklab, var(--cat-blue-fg) 28%, transparent)',
  },
  notes: {
    bg: 'var(--cat-sage-bg)',
    fg: 'var(--cat-sage-fg)',
    border: 'color-mix(in oklab, var(--cat-sage-fg) 28%, transparent)',
  },
  placeholder: {
    bg: 'var(--bg-surface)',
    fg: 'var(--text-secondary)',
    border: 'var(--border-subtle)',
  },
};

export function CustomLayoutPreview({
  regions,
  layoutProfile = 'wide',
  size = 'sm',
}: CustomLayoutPreviewProps) {
  const compact = size === 'sm';
  const isCompactStack = layoutProfile === 'compact';

  const frameWidthStyle =
    layoutProfile === 'compact'
      ? { maxInlineSize: compact ? '56%' : '46%' }
      : layoutProfile === 'balanced'
        ? { maxInlineSize: compact ? '82%' : '76%' }
        : undefined;

  return (
    <div
      aria-label="Custom workspace layout preview"
      className={[
        'w-full rounded-[var(--radius-md)] p-2.5',
        compact ? 'min-h-28' : 'min-h-40',
      ].join(' ')}
      style={{
        backgroundColor: 'var(--bg-subtle)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {regions.length === 0 ? (
        <div
          className={[
            'flex w-full items-center justify-center rounded-[var(--radius-sm)] px-4 text-center text-xs',
            compact ? 'h-22' : 'h-34',
          ].join(' ')}
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-muted)',
            border: '1px dashed var(--border-control)',
          }}
        >
          Empty canvas — pick Browser, Notes, YouTube Video, or Tool Slot above to add elements
        </div>
      ) : (
        <div
          className={[
            'mx-auto grid w-full grid-cols-12 gap-1.5',
            compact ? 'auto-rows-[minmax(42px,auto)]' : 'auto-rows-[minmax(58px,auto)]',
          ].join(' ')}
          style={frameWidthStyle}
        >
          {regions.map((region) => {
            const cols = clampPanelCols(region.widthCols);
            const spanClass = isCompactStack
              ? 'col-span-12'
              : PREVIEW_COL_SPANS[cols] ?? 'col-span-6';
            const styleMeta = PANEL_TYPE_STYLES[region.type] ?? PANEL_TYPE_STYLES.placeholder;
            const spec = getPanelTypeSpec(region.type);
            const titleText = compact ? region.compactLabel || region.label : region.label;

            return (
              <div
                key={region.id}
                className={[
                  'flex flex-col justify-between rounded-[var(--radius-sm)] transition-colors duration-150',
                  compact ? 'px-2 py-1.5' : 'p-2.5',
                  spanClass,
                ].join(' ')}
                style={{
                  backgroundColor: styleMeta.bg,
                  border: `1px solid ${styleMeta.border}`,
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={[
                      'truncate font-semibold',
                      compact ? 'text-[10.5px]' : 'text-xs',
                    ].join(' ')}
                    style={{ color: styleMeta.fg }}
                  >
                    {titleText}
                  </span>
                  {!compact && (
                    <span
                      className="shrink-0 font-mono text-[10px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {spec.shortLabel} · {isCompactStack ? '12' : cols}/12
                    </span>
                  )}
                </div>

                {!compact && (
                  <div className="mt-2 space-y-1" aria-hidden="true">
                    <div
                      className="h-1.5 w-3/4 rounded-full opacity-45"
                      style={{ backgroundColor: styleMeta.fg }}
                    />
                    <div
                      className="h-1.5 w-1/2 rounded-full opacity-30"
                      style={{ backgroundColor: styleMeta.fg }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
