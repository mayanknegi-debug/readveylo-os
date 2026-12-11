import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Blocks,
  Globe,
  GripVertical,
  Maximize2,
  Minimize2,
  Minus,
  NotebookPen,
  Pencil,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { WebPanelContent } from '@/components/panels/WebPanelContent';
import { NotesPanelContent } from '@/components/panels/NotesPanelContent';
import { PlaceholderPanelContent } from '@/components/panels/PlaceholderPanelContent';
import {
  MAX_PANEL_COLS,
  MAX_PANEL_HEIGHT_PX,
  MIN_PANEL_COLS,
  MIN_PANEL_HEIGHT_PX,
  clampPanelCols,
  clampPanelHeight,
  getPanelTypeSpec,
} from '@/lib/panelCatalog';
import type {
  LayoutProfileId,
  PanelType,
  UpdatePanelPatch,
  WorkspacePanelConfig,
} from '@/types/workspace';

interface PanelFrameProps {
  panel: WorkspacePanelConfig;
  index: number;
  totalCount: number;
  layoutProfile: LayoutProfileId;
  gridRef: React.RefObject<HTMLDivElement | null>;
  isFullscreen?: boolean;
  fullscreenHeightPx?: number;
  isMaximized: boolean;
  isFocusPanel: boolean;
  isDropTarget: boolean;
  isInteractionLocked: boolean;
  onUpdatePanel: (patch: UpdatePanelPatch) => void;
  onRemovePanel: () => void;
  onMovePanel: (targetIndex: number) => void;
  onToggleMaximize: () => void;
  onDragStartPanel: (panelId: string) => void;
  onDragEnterPanel: (panelId: string) => void;
  onDropOnPanel: (targetIndex: number) => void;
  onDragEndPanel: () => void;
  onInteractionLockChange: (locked: boolean) => void;
}

const PANEL_TYPE_ICONS: Record<PanelType, typeof Globe> = {
  web: Globe,
  notes: NotebookPen,
  placeholder: Blocks,
};

const PANEL_BADGE_VARIANTS: Record<PanelType, 'blue' | 'sage' | 'amber' | 'stage'> = {
  web: 'blue',
  notes: 'sage',
  placeholder: 'stage',
};

const COL_SPAN_CLASSES: Record<number, string> = {
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  9: 'lg:col-span-9',
  10: 'lg:col-span-10',
  11: 'lg:col-span-11',
  12: 'lg:col-span-12',
};

export function PanelFrame({
  panel,
  index,
  totalCount,
  layoutProfile,
  gridRef,
  isFullscreen = false,
  fullscreenHeightPx,
  isMaximized,
  isFocusPanel,
  isDropTarget,
  isInteractionLocked,
  onUpdatePanel,
  onRemovePanel,
  onMovePanel,
  onToggleMaximize,
  onDragStartPanel,
  onDragEnterPanel,
  onDropOnPanel,
  onDragEndPanel,
  onInteractionLockChange,
}: PanelFrameProps) {
  const TypeIcon = PANEL_TYPE_ICONS[panel.type];
  const typeSpec = getPanelTypeSpec(panel.type);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(panel.title);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [liveCols, setLiveCols] = useState<number | null>(null);
  const [liveHeight, setLiveHeight] = useState<number | null>(null);

  useEffect(() => {
    setTitleDraft(panel.title);
  }, [panel.title]);

  useEffect(() => {
    if (editingTitle) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [editingTitle]);

  const effectiveCols = liveCols ?? panel.widthCols;
  const baseRenderHeight =
    isFullscreen && fullscreenHeightPx !== undefined ? fullscreenHeightPx : panel.heightPx;
  const effectiveHeight = liveHeight ?? baseRenderHeight;

  const commitTitle = () => {
    const trimmed = titleDraft.trim();
    setEditingTitle(false);
    if (!trimmed) {
      setTitleDraft(panel.title);
      return;
    }
    if (trimmed !== panel.title) {
      onUpdatePanel({ title: trimmed });
    }
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setTitleDraft(panel.title);
      setEditingTitle(false);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      commitTitle();
    }
  };

  const handleResizePointerDown = (
    event: PointerEvent<HTMLButtonElement>,
    mode: 'corner' | 'height'
  ) => {
    if (event.button !== 0 || isMaximized || panel.minimized) return;
    event.preventDefault();

    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    onInteractionLockChange(true);

    const startX = event.clientX;
    const startY = event.clientY;
    const startCols = panel.widthCols;
    const startHeight = baseRenderHeight;
    const gridWidth = gridRef.current?.getBoundingClientRect().width ?? 960;
    const colWidth = Math.max(40, gridWidth / 12);

    let latestCols = startCols;
    let latestHeight = startHeight;

    const onPointerMove = (moveEvent: globalThis.PointerEvent) => {
      const dy = moveEvent.clientY - startY;
      latestHeight = clampPanelHeight(startHeight + dy);
      setLiveHeight(latestHeight);

      if (mode === 'corner' && (isFullscreen || layoutProfile !== 'compact')) {
        const dx = moveEvent.clientX - startX;
        const deltaCols = Math.round(dx / colWidth);
        latestCols = clampPanelCols(startCols + deltaCols);
        setLiveCols(latestCols);
      }
    };

    const finish = () => {
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      if (handle.hasPointerCapture(event.pointerId)) {
        handle.releasePointerCapture(event.pointerId);
      }
      onInteractionLockChange(false);
      setLiveCols(null);
      setLiveHeight(null);

      if (latestCols !== panel.widthCols || latestHeight !== startHeight) {
        onUpdatePanel({
          widthCols: latestCols,
          heightPx: latestHeight,
        });
      }
    };

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
  };

  const handleDragStart = (event: DragEvent<HTMLButtonElement>) => {
    if (isMaximized) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', panel.id);
    onDragStartPanel(panel.id);
    onInteractionLockChange(true);
  };

  const colSpanClass = isMaximized
    ? 'col-span-full'
    : !isFullscreen && layoutProfile === 'compact'
      ? 'col-span-full'
      : COL_SPAN_CLASSES[effectiveCols] ?? 'lg:col-span-6';

  const containerHeightStyle = panel.minimized
    ? undefined
    : isMaximized
      ? isFullscreen
        ? { blockSize: `${effectiveHeight}px`, minBlockSize: '400px' }
        : { blockSize: 'min(68dvh, 660px)', minBlockSize: '380px' }
      : { blockSize: `${effectiveHeight}px`, minBlockSize: `${MIN_PANEL_HEIGHT_PX}px` };

  return (
    <section
      data-panel-id={panel.id}
      data-panel-type={panel.type}
      aria-label={`${panel.title} (${typeSpec.name})`}
      onDragOver={(event) => {
        if (isMaximized) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        onDragEnterPanel(panel.id);
      }}
      onDrop={(event) => {
        if (isMaximized) return;
        event.preventDefault();
        onDropOnPanel(index);
      }}
      className={[
        'rv-card flex flex-col overflow-hidden rounded-[var(--radius-lg)] transition-[border-color,box-shadow] duration-150',
        colSpanClass,
      ].join(' ')}
      style={{
        ...containerHeightStyle,
        backgroundColor: 'var(--bg-surface)',
        border: isDropTarget
          ? '2px solid var(--accent-primary)'
          : isFocusPanel
            ? '1px solid color-mix(in oklab, var(--accent-primary) 45%, var(--border-subtle))'
            : '1px solid var(--border-subtle)',
        boxShadow: isMaximized ? 'var(--shadow-md)' : 'var(--shadow-sm)',
      }}
    >
      {/* Panel Header */}
      <header
        className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-3 py-2"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderBottom: panel.minimized ? 'none' : '1px solid var(--border-subtle)',
        }}
      >
        <div className="flex min-w-[180px] flex-1 basis-[210px] items-center gap-1.5">
          {!isMaximized && (
            <button
              type="button"
              draggable
              onDragStart={handleDragStart}
              onDragEnd={() => {
                onInteractionLockChange(false);
                onDragEndPanel();
              }}
              aria-label={`Drag to reorder ${panel.title} panel`}
              className="inline-flex h-7 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] cursor-grab active:cursor-grabbing hover:bg-[var(--bg-surface)]"
              style={{
                color: 'var(--text-muted)',
                touchAction: 'none',
                WebkitUserSelect: 'none',
                userSelect: 'none',
              }}
            >
              <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <TypeIcon className="h-3.5 w-3.5" />
          </span>

          {editingTitle ? (
            <input
              ref={titleInputRef}
              type="text"
              aria-label="Edit panel title"
              value={titleDraft}
              onChange={(event) => setTitleDraft(event.target.value)}
              onBlur={commitTitle}
              onKeyDown={handleTitleKeyDown}
              className="min-w-[100px] flex-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--accent-primary)',
              }}
            />
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <h3
                title={panel.title}
                className="truncate text-sm font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {panel.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                aria-label={`Rename ${panel.title} panel`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-muted)' }}
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          )}

          <span className="shrink-0">
            <Badge variant={PANEL_BADGE_VARIANTS[panel.type]}>
              {typeSpec.shortLabel}
            </Badge>
          </span>
        </div>

        {/* Accessible Reorder + Window Controls */}
        <div className="flex flex-wrap items-center gap-1">
          {!isMaximized && totalCount > 1 && (
            <div className="flex items-center gap-0.5" role="group" aria-label={`Reorder ${panel.title}`}>
              <button
                type="button"
                disabled={index === 0}
                onClick={() => onMovePanel(index - 1)}
                aria-label={`Move ${panel.title} earlier`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={index >= totalCount - 1}
                onClick={() => onMovePanel(index + 1)}
                aria-label={`Move ${panel.title} later`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {!isMaximized && (
            <button
              type="button"
              aria-pressed={panel.minimized}
              onClick={() => onUpdatePanel({ minimized: !panel.minimized })}
              aria-label={panel.minimized ? `Restore ${panel.title} panel` : `Minimize ${panel.title} panel`}
              className="inline-flex h-6.5 items-center gap-1 rounded-[var(--radius-sm)] px-1.5 text-xs font-medium cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {panel.minimized ? (
                <>
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Restore</span>
                </>
              ) : (
                <>
                  <Minus className="h-3 w-3" aria-hidden="true" />
                  <span>Minimize</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            aria-pressed={isMaximized}
            onClick={onToggleMaximize}
            aria-label={isMaximized ? `Restore workspace arrangement from ${panel.title}` : `Maximize ${panel.title} panel`}
            className="inline-flex h-6.5 items-center gap-1 rounded-[var(--radius-sm)] px-1.5 text-xs font-medium cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{
              backgroundColor: isMaximized ? 'var(--accent-tint)' : 'transparent',
              color: isMaximized ? 'var(--accent-primary)' : 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {isMaximized ? (
              <>
                <Minimize2 className="h-3 w-3" aria-hidden="true" />
                <span>Restore</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                <span>Maximize</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRemovePanel}
            aria-label={`Close ${panel.title} panel`}
            className="inline-flex h-6.5 items-center gap-1 rounded-[var(--radius-sm)] px-1.5 text-xs font-medium cursor-pointer hover:bg-[var(--danger-bg)]"
            style={{
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <X className="h-3 w-3" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>
      </header>

      {/* Lazy Panel Body — skipped when minimized */}
      {!panel.minimized && (
        <div
          data-rv-panel-locked={isInteractionLocked ? 'true' : undefined}
          className={[
            'relative flex min-h-0 flex-1 flex-col overflow-hidden',
            isInteractionLocked ? 'pointer-events-none select-none' : '',
          ].join(' ')}
        >
          {panel.type === 'web' && (
            <WebPanelContent
              panel={panel}
              onUpdateData={(dataPatch) => onUpdatePanel({ data: dataPatch })}
            />
          )}
          {panel.type === 'notes' && (
            <NotesPanelContent
              panel={panel}
              onUpdateData={(dataPatch) => onUpdatePanel({ data: dataPatch })}
            />
          )}
          {panel.type === 'placeholder' && (
            <PlaceholderPanelContent
              panel={panel}
              onReplaceWithType={(nextType) => {
                const nextSpec = getPanelTypeSpec(nextType);
                onUpdatePanel({
                  type: nextType,
                  title: nextSpec.defaultTitle,
                  data: {},
                });
              }}
            />
          )}
        </div>
      )}

      {/* Resize & Geometry Footer Bar (hidden when minimized or maximized) */}
      {!panel.minimized && !isMaximized && (
        <footer
          className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-1.5 text-[11px]"
          style={{
            backgroundColor: 'var(--bg-sidebar)',
            borderTop: '1px solid var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {(isFullscreen || layoutProfile !== 'compact') && (
              <div className="flex items-center gap-1">
                <span>Width:</span>
                <button
                  type="button"
                  disabled={effectiveCols <= MIN_PANEL_COLS}
                  onClick={() => onUpdatePanel({ widthCols: effectiveCols - 1 })}
                  aria-label={`Narrow ${panel.title} panel`}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
                  style={{ border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  <Minus className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
                <span
                  className="min-w-[3.25rem] text-center font-mono"
                  style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--text-secondary)' }}
                >
                  {effectiveCols}/12
                </span>
                <button
                  type="button"
                  disabled={effectiveCols >= MAX_PANEL_COLS}
                  onClick={() => onUpdatePanel({ widthCols: effectiveCols + 1 })}
                  aria-label={`Widen ${panel.title} panel`}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
                  style={{ border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  <Plus className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1">
              <span>Height:</span>
              <button
                type="button"
                disabled={effectiveHeight <= MIN_PANEL_HEIGHT_PX}
                onClick={() => onUpdatePanel({ heightPx: effectiveHeight - 40 })}
                aria-label={`Decrease height of ${panel.title} panel`}
                className="inline-flex h-5 w-5 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
                style={{ border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                <Minus className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
              <span
                className="min-w-[3.25rem] text-center font-mono"
                style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--text-secondary)' }}
              >
                {effectiveHeight}px
              </span>
              <button
                type="button"
                disabled={effectiveHeight >= MAX_PANEL_HEIGHT_PX}
                onClick={() => onUpdatePanel({ heightPx: effectiveHeight + 40 })}
                aria-label={`Increase height of ${panel.title} panel`}
                className="inline-flex h-5 w-5 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--bg-surface)]"
                style={{ border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                <Plus className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onPointerDown={(e) =>
              handleResizePointerDown(
                e,
                !isFullscreen && layoutProfile === 'compact' ? 'height' : 'corner'
              )
            }
            aria-label={`Drag to resize ${panel.title} panel`}
            className="inline-flex h-5 items-center gap-1 rounded-[var(--radius-sm)] px-1.5 text-[10px] font-medium hover:bg-[var(--bg-surface)]"
            style={{
              cursor: !isFullscreen && layoutProfile === 'compact' ? 'ns-resize' : 'nwse-resize',
              touchAction: 'none',
              WebkitUserSelect: 'none',
              userSelect: 'none',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span>Drag resize</span>
          </button>
        </footer>
      )}
    </section>
  );
}
