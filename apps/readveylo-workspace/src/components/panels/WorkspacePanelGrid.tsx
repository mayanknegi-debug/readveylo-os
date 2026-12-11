import { useEffect, useMemo, useRef, useState } from 'react';
import { LayoutGrid, Minimize2, Plus, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PanelFrame } from '@/components/panels/PanelFrame';
import { useDisplayMode } from '@/hooks/useDisplayMode';
import {
  computeFullscreenPanelHeights,
  resolveEffectiveDimensions,
} from '@/lib/workspaceProfiles';
import type {
  UpdatePanelPatch,
  Workspace,
} from '@/types/workspace';

interface WorkspacePanelGridProps {
  workspace: Workspace;
  maximizedPanelId: string | null;
  onSetMaximizedPanelId: (panelId: string | null) => void;
  onAddPanelClick: () => void;
  onUpdatePanel: (panelId: string, patch: UpdatePanelPatch) => void;
  onRemovePanel: (panelId: string) => void;
  onReorderPanel: (sourcePanelId: string, targetIndex: number) => void;
  onRestoreMinimized: () => void;
}

export function WorkspacePanelGrid({
  workspace,
  maximizedPanelId,
  onSetMaximizedPanelId,
  onAddPanelClick,
  onUpdatePanel,
  onRemovePanel,
  onReorderPanel,
  onRestoreMinimized,
}: WorkspacePanelGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const { isFullscreen } = useDisplayMode();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [interactionLocked, setInteractionLocked] = useState(false);
  const [viewportSize, setViewportSize] = useState<{ widthPx: number; heightPx: number }>(() => ({
    widthPx: typeof window !== 'undefined' ? window.innerWidth : 1280,
    heightPx: typeof window !== 'undefined' ? window.innerHeight - 44 : 760,
  }));

  useEffect(() => {
    if (!isFullscreen) return;

    const measure = () => {
      const mainHost = document.getElementById('main-content');
      const gridRect = gridRef.current?.getBoundingClientRect();
      const hostRect = mainHost?.getBoundingClientRect();
      const nextWidth = Math.round(gridRect?.width || hostRect?.width || window.innerWidth);
      const nextHeight = Math.round(hostRect?.height || window.innerHeight - 42);
      setViewportSize((prev) =>
        prev.widthPx === nextWidth && prev.heightPx === nextHeight
          ? prev
          : { widthPx: nextWidth, heightPx: nextHeight }
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    const mainHost = document.getElementById('main-content');
    if (mainHost) observer.observe(mainHost);
    if (gridRef.current) observer.observe(gridRef.current);
    window.addEventListener('resize', measure);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isFullscreen]);

  const visiblePanels = workspace.panelConfig.filter((panel) => panel.visible);
  const minimizedCount = visiblePanels.filter((panel) => panel.minimized).length;
  const maximizedPanel = maximizedPanelId
    ? visiblePanels.find((panel) => panel.id === maximizedPanelId) ?? null
    : null;

  // Allow Esc key to restore arrangement from temporary maximize
  useEffect(() => {
    if (!maximizedPanel) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        onSetMaximizedPanelId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [maximizedPanel, onSetMaximizedPanelId]);

  // Clear stale maximized ID if panel was removed or hidden
  useEffect(() => {
    if (maximizedPanelId && !maximizedPanel) {
      onSetMaximizedPanelId(null);
    }
  }, [maximizedPanelId, maximizedPanel, onSetMaximizedPanelId]);

  const effectiveDims = resolveEffectiveDimensions(
    workspace.layoutProfile,
    workspace.customDimensions
  );

  const stageContainerStyle = isFullscreen
    ? { maxInlineSize: 'none' }
    : workspace.layoutProfile === 'compact'
      ? { maxInlineSize: '440px' }
      : workspace.layoutProfile === 'balanced'
        ? { maxInlineSize: '880px' }
        : workspace.layoutProfile === 'custom'
          ? { maxInlineSize: `${effectiveDims.widthPx}px` }
          : undefined;

  const fullscreenHeights = useMemo(() => {
    if (!isFullscreen) return null;
    return computeFullscreenPanelHeights(
      visiblePanels,
      viewportSize.widthPx,
      viewportSize.heightPx,
      maximizedPanel ? maximizedPanel.id : null
    );
  }, [isFullscreen, visiblePanels, viewportSize.widthPx, viewportSize.heightPx, maximizedPanel]);

  if (visiblePanels.length === 0) {
    return (
      <EmptyState
        icon={<LayoutGrid className="h-5 w-5" />}
        title="No active panels in this workspace"
        description="Add a Web, Notes, or Placeholder panel without losing your saved workspace settings."
        actions={
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={onAddPanelClick}
          >
            Add Panel
          </Button>
        }
      />
    );
  }

  return (
    <div
      className="space-y-3"
      data-rv-panel-maximized={maximizedPanel ? 'true' : undefined}
    >
      {/* Arrangement / Restore Bar */}
      {(maximizedPanel || minimizedCount > 0) && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] px-4 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--accent-tint)',
            color: 'var(--text-primary)',
            border: '1px solid color-mix(in oklab, var(--accent-primary) 28%, transparent)',
          }}
        >
          <span className="font-medium">
            {maximizedPanel
              ? `Maximized: ${maximizedPanel.title}`
              : `${minimizedCount} ${minimizedCount === 1 ? 'panel' : 'panels'} minimized`}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {minimizedCount > 0 && !maximizedPanel && (
              <Button
                variant="secondary"
                size="sm"
                icon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={onRestoreMinimized}
              >
                Restore Minimized
              </Button>
            )}
            {maximizedPanel && (
              <Button
                variant="primary"
                size="sm"
                icon={<Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => onSetMaximizedPanelId(null)}
              >
                Restore Workspace Arrangement
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Multi-Panel Grid Container bounded by Workspace Layout Profile or Full-Screen */}
      <div
        ref={gridRef}
        className={`mx-auto grid w-full grid-cols-1 lg:grid-cols-12 ${isFullscreen ? 'gap-3.5' : 'gap-4'}`}
        style={maximizedPanel && !isFullscreen ? undefined : stageContainerStyle}
      >
        {(maximizedPanel ? [maximizedPanel] : visiblePanels).map((panel) => {
          const realIndex = workspace.panelConfig.findIndex((p) => p.id === panel.id);
          return (
            <PanelFrame
              key={panel.id}
              panel={panel}
              index={realIndex}
              totalCount={workspace.panelConfig.length}
              layoutProfile={workspace.layoutProfile}
              gridRef={gridRef}
              isFullscreen={isFullscreen}
              fullscreenHeightPx={fullscreenHeights?.get(panel.id)}
              isMaximized={Boolean(maximizedPanel)}
              isFocusPanel={workspace.settings.defaultFocusPanelId === panel.id}
              isDropTarget={
                Boolean(draggingId && dropTargetId === panel.id && draggingId !== panel.id)
              }
              isInteractionLocked={interactionLocked}
              onUpdatePanel={(patch) => onUpdatePanel(panel.id, patch)}
              onRemovePanel={() => {
                if (maximizedPanelId === panel.id) {
                  onSetMaximizedPanelId(null);
                }
                onRemovePanel(panel.id);
              }}
              onMovePanel={(targetIndex) => onReorderPanel(panel.id, targetIndex)}
              onToggleMaximize={() =>
                onSetMaximizedPanelId(maximizedPanelId === panel.id ? null : panel.id)
              }
              onDragStartPanel={(id) => setDraggingId(id)}
              onDragEnterPanel={(id) => {
                if (draggingId && draggingId !== id) {
                  setDropTargetId(id);
                }
              }}
              onDropOnPanel={(targetIdx) => {
                if (draggingId) {
                  onReorderPanel(draggingId, targetIdx);
                }
                setDraggingId(null);
                setDropTargetId(null);
                setInteractionLocked(false);
              }}
              onDragEndPanel={() => {
                setDraggingId(null);
                setDropTargetId(null);
                setInteractionLocked(false);
              }}
              onInteractionLockChange={setInteractionLocked}
            />
          );
        })}
      </div>
    </div>
  );
}
