import { useEffect, useId, useRef, useState } from 'react';
import { Check, RotateCcw, Trash2 } from 'lucide-react';
import { formatWorkspaceTimestamp } from '@/lib/date';
import type { PanelData, WorkspacePanelConfig } from '@/types/workspace';

interface NotesPanelContentProps {
  panel: WorkspacePanelConfig;
  onUpdateData: (patch: Partial<PanelData>) => void;
}

export function NotesPanelContent({ panel, onUpdateData }: NotesPanelContentProps) {
  const textareaId = useId();
  const savedContent = panel.data.notesContent ?? '';

  const [draft, setDraft] = useState(savedContent);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [undoSnapshot, setUndoSnapshot] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const latestDraftRef = useRef(draft);

  latestDraftRef.current = draft;

  // Sync draft when switching panels or workspaces
  useEffect(() => {
    setDraft(savedContent);
    setSaveState('saved');
    setUndoSnapshot(null);
  }, [panel.id]);

  // Also sync if external storage event updated saved content when idle
  useEffect(() => {
    if (saveState === 'saved' && savedContent !== latestDraftRef.current) {
      setDraft(savedContent);
    }
  }, [savedContent]);

  const flushSave = (value: string) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (value !== (panel.data.notesContent ?? '')) {
      onUpdateData({
        notesContent: value,
        notesUpdatedAt: new Date().toISOString(),
      });
    }
    setSaveState('saved');
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        onUpdateData({
          notesContent: latestDraftRef.current,
          notesUpdatedAt: new Date().toISOString(),
        });
      }
    };
  }, []);

  const handleChange = (nextValue: string) => {
    setDraft(nextValue);
    setUndoSnapshot(null);
    setSaveState('saving');

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      flushSave(nextValue);
    }, 300);
  };

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <span
          className="inline-flex items-center gap-1.5 font-medium"
          style={{
            color: saveState === 'saved' ? 'var(--success-fg)' : 'var(--text-secondary)',
          }}
        >
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {saveState === 'saving'
              ? 'Saving...'
              : panel.data.notesUpdatedAt
                ? `Saved ${formatWorkspaceTimestamp(panel.data.notesUpdatedAt)}`
                : 'Saved locally'}
          </span>
        </span>

        <div className="flex items-center gap-2">
          {undoSnapshot !== null ? (
            <button
              type="button"
              onClick={() => {
                const restored = undoSnapshot;
                setUndoSnapshot(null);
                setDraft(restored);
                flushSave(restored);
              }}
              className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-xs font-medium cursor-pointer hover:bg-[var(--bg-surface)]"
              style={{ color: 'var(--accent-primary)' }}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Undo Clear</span>
            </button>
          ) : (
            draft.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setUndoSnapshot(draft);
                  setDraft('');
                  flushSave('');
                }}
                aria-label={`Clear notes in ${panel.title}`}
                className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-xs font-medium cursor-pointer hover:bg-[var(--bg-surface)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )
          )}
        </div>
      </div>

      <label htmlFor={textareaId} className="visually-hidden">
        Notes editor for {panel.title}
      </label>
      <textarea
        id={textareaId}
        value={draft}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={() => flushSave(draft)}
        placeholder="Write notes for this workspace... Saved automatically to your local workspace."
        className="app-scroll min-h-0 w-full flex-1 resize-none border-0 bg-transparent p-3.5 text-sm leading-relaxed focus:outline-none"
        style={{
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-sans)',
        }}
      />

      <div
        className="flex shrink-0 items-center justify-between gap-2 px-3 py-1 text-[11px]"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          color: 'var(--text-muted)',
          borderTop: '1px solid var(--border-subtle)',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span>
          {wordCount} {wordCount === 1 ? 'word' : 'words'} · {draft.length} chars
        </span>
        <span>Workspace-local notes</span>
      </div>
    </div>
  );
}
