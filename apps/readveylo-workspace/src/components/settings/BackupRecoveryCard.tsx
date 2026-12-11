import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Download,
  FileWarning,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { usePreferences } from '@/hooks/usePreferences';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import {
  type BackupInspectionResult,
  buildPortableBackup,
  downloadBackupFile,
  inspectBackupJson,
} from '@/lib/backupEngine';
import { formatWorkspaceTimestamp } from '@/lib/date';

interface PendingSnapshotRestore {
  id: string;
  label: string;
  mode: 'merge' | 'replace';
  workspaceCount: number;
}

export function BackupRecoveryCard() {
  const { preferences } = usePreferences();
  const {
    workspaces,
    presets,
    snapshots,
    createBackupSnapshot,
    restoreBackupSnapshot,
    removeBackupSnapshot,
    importBackupData,
  } = useWorkspaces();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [backupFeedback, setBackupFeedback] = useState<{
    tone: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);

  const [pendingImport, setPendingImport] = useState<BackupInspectionResult | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [overwriteAcknowledged, setOverwriteAcknowledged] = useState(false);
  const [pendingSnapshotRestore, setPendingSnapshotRestore] =
    useState<PendingSnapshotRestore | null>(null);

  const handleExport = () => {
    const payload = buildPortableBackup(workspaces, presets);
    const filename = downloadBackupFile(payload);
    setBackupFeedback({
      tone: 'success',
      text: `Exported ${payload.workspaces.length} workspace${payload.workspaces.length === 1 ? '' : 's'} and ${payload.presets.length} layout preset${payload.presets.length === 1 ? '' : 's'} to ${filename} (credentials excluded).`,
    });
  };

  const handleSelectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const outcome = inspectBackupJson(text, workspaces);
      if (!outcome.ok) {
        setPendingImport(null);
        setBackupFeedback({ tone: 'error', text: outcome.error });
        return;
      }

      setPendingImport(outcome);
      setImportMode('merge');
      setOverwriteAcknowledged(false);
      setBackupFeedback({
        tone: outcome.warnings.length > 0 ? 'warning' : 'success',
        text: `Validated ${outcome.workspaces.length} workspace${outcome.workspaces.length === 1 ? '' : 's'} and ${outcome.presets.length} preset${outcome.presets.length === 1 ? '' : 's'}. Review import options below.`,
      });
    } catch {
      setPendingImport(null);
      setBackupFeedback({
        tone: 'error',
        text: 'Could not read the selected backup file.',
      });
    }
  };

  const handleApplyImport = () => {
    if (!pendingImport) return;
    if (
      importMode === 'replace' &&
      preferences.confirmBeforeBackupOverwrite &&
      workspaces.length > 0 &&
      !overwriteAcknowledged
    ) {
      return;
    }

    const res = importBackupData(pendingImport, importMode);
    if (res.ok) {
      setPendingImport(null);
      setOverwriteAcknowledged(false);
      setBackupFeedback({
        tone: 'success',
        text:
          importMode === 'replace'
            ? `Replaced library with ${res.importedCount} imported workspace${res.importedCount === 1 ? '' : 's'}.`
            : `Imported ${res.importedCount} workspace${res.importedCount === 1 ? '' : 's'} alongside existing items.`,
      });
    }
  };

  const handleCreateSnapshot = () => {
    const label =
      snapshotLabel.trim() ||
      `Snapshot · ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
    const res = createBackupSnapshot(label);
    if (res.ok) {
      setSnapshotLabel('');
      setBackupFeedback({
        tone: 'success',
        text: `Saved local snapshot "${label}" (${workspaces.length} workspaces, ${presets.length} presets).`,
      });
    }
  };

  const needsOverwriteConfirm =
    importMode === 'replace' &&
    preferences.confirmBeforeBackupOverwrite &&
    workspaces.length > 0;

  return (
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Backup & Recovery
            </h2>
            <Badge variant="neutral">Local Only</Badge>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Export or restore sanitized workspace configurations and layout presets. Website
            passwords, cookies, and session tokens are never included.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={handleExport}
          >
            Export Backup (.json)
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Upload className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => fileInputRef.current?.click()}
          >
            Import Backup
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label="Import workspace backup JSON file"
            onChange={(e) => void handleSelectFile(e)}
          />
        </div>
      </div>

      {backupFeedback && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor:
              backupFeedback.tone === 'error'
                ? 'var(--danger-bg)'
                : backupFeedback.tone === 'warning'
                  ? 'var(--bg-subtle)'
                  : 'var(--accent-tint)',
            borderColor:
              backupFeedback.tone === 'error'
                ? 'var(--danger-primary)'
                : 'var(--border-subtle)',
            color:
              backupFeedback.tone === 'error' ? 'var(--danger-primary)' : 'var(--text-primary)',
          }}
        >
          <span className="flex items-start gap-2 leading-relaxed">
            {backupFeedback.tone === 'error' ? (
              <FileWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : (
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            )}
            <span>{backupFeedback.text}</span>
          </span>
          <button
            type="button"
            className="shrink-0 font-medium underline cursor-pointer"
            onClick={() => setBackupFeedback(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Pending File Import Review Panel */}
      {pendingImport && (
        <div
          className="space-y-3 rounded-[var(--radius-md)] border p-4"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--accent-primary)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Backup Ready to Import ({pendingImport.workspaces.length} workspaces ·{' '}
                {pendingImport.presets.length} presets)
              </p>
              {pendingImport.exportedAt && (
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Exported {formatWorkspaceTimestamp(pendingImport.exportedAt, { includeYear: true })}
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPendingImport(null);
                setOverwriteAcknowledged(false);
              }}
            >
              Cancel
            </Button>
          </div>

          {pendingImport.warnings.length > 0 && (
            <div
              className="space-y-1 rounded border p-2.5 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {pendingImport.warnings.map((w, idx) => (
                <p key={idx} className="m-0 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>{w}</span>
                </p>
              ))}
            </div>
          )}

          {pendingImport.conflictingNames.length > 0 && importMode === 'merge' && (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Matching names ({pendingImport.conflictingNames.slice(0, 3).join(', ')}
              {pendingImport.conflictingNames.length > 3 ? '...' : ''}) will be added cleanly with
              an “(Imported)” label so existing items stay untouched.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="backup-import-mode"
                checked={importMode === 'merge'}
                onChange={() => {
                  setImportMode('merge');
                  setOverwriteAcknowledged(false);
                }}
              />
              <span>Merge alongside existing workspaces (Safe)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="backup-import-mode"
                checked={importMode === 'replace'}
                onChange={() => setImportMode('replace')}
              />
              <span style={{ color: 'var(--danger-primary)' }}>
                Replace current library ({workspaces.length} existing)
              </span>
            </label>
          </div>

          {needsOverwriteConfirm && (
            <label
              className="flex items-start gap-2 rounded border p-2.5 text-xs cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--danger-primary)',
                color: 'var(--text-primary)',
              }}
            >
              <input
                type="checkbox"
                checked={overwriteAcknowledged}
                onChange={(e) => setOverwriteAcknowledged(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Confirm overwriting all {workspaces.length} current local workspace
                {workspaces.length === 1 ? '' : 's'} with this backup.
              </span>
            </label>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant={importMode === 'replace' ? 'danger' : 'primary'}
              size="sm"
              disabled={needsOverwriteConfirm && !overwriteAcknowledged}
              onClick={handleApplyImport}
            >
              {importMode === 'replace' ? 'Confirm & Replace Library' : 'Merge Imported Backup'}
            </Button>
          </div>
        </div>
      )}

      {/* Local Recovery Snapshots */}
      <div
        className="space-y-3 pt-4"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Local Recovery Snapshots
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Save quick local checkpoints in browser/app storage before testing major layout changes.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[220px] flex-1">
            <Input
              label="Snapshot label"
              hideLabel
              value={snapshotLabel}
              onChange={(e) => setSnapshotLabel(e.target.value)}
              placeholder="Optional checkpoint label (e.g., Before exam week refactor)..."
              maxLength={80}
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<Archive className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={handleCreateSnapshot}
          >
            Create Local Snapshot
          </Button>
        </div>

        {pendingSnapshotRestore && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border p-3 text-xs"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--danger-primary)',
            }}
          >
            <span>
              Restore snapshot <strong>{pendingSnapshotRestore.label}</strong> (
              {pendingSnapshotRestore.workspaceCount} workspaces)? This{' '}
              {pendingSnapshotRestore.mode === 'replace'
                ? `will overwrite your current ${workspaces.length} workspaces.`
                : 'will merge items into your library.'}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPendingSnapshotRestore(null)}
              >
                Cancel
              </Button>
              <Button
                variant={pendingSnapshotRestore.mode === 'replace' ? 'danger' : 'primary'}
                size="sm"
                onClick={() => {
                  const res = restoreBackupSnapshot(
                    pendingSnapshotRestore.id,
                    pendingSnapshotRestore.mode
                  );
                  if (res.ok) {
                    setBackupFeedback({
                      tone: 'success',
                      text: `Restored ${res.importedCount} workspace${res.importedCount === 1 ? '' : 's'} from "${pendingSnapshotRestore.label}".`,
                    });
                  }
                  setPendingSnapshotRestore(null);
                }}
              >
                Confirm Restore
              </Button>
            </div>
          </div>
        )}

        {snapshots.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            No manual snapshots saved yet. Automatic crash-recovery protection also runs in the
            background whenever workspaces change.
          </p>
        ) : (
          <ul className="m-0 list-none space-y-2 p-0">
            {snapshots.map((snapshot) => (
              <li
                key={snapshot.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3.5 py-2.5"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {snapshot.label}
                    </span>
                    <Badge variant="neutral">
                      {snapshot.workspaceCount} {snapshot.workspaceCount === 1 ? 'workspace' : 'workspaces'}
                    </Badge>
                    {snapshot.presetCount > 0 && (
                      <Badge variant="neutral">
                        {snapshot.presetCount} {snapshot.presetCount === 1 ? 'preset' : 'presets'}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Saved {formatWorkspaceTimestamp(snapshot.createdAt, { includeYear: true })}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => {
                      const res = restoreBackupSnapshot(snapshot.id, 'merge');
                      if (res.ok) {
                        setBackupFeedback({
                          tone: 'success',
                          text: `Merged ${res.importedCount} workspace${res.importedCount === 1 ? '' : 's'} from snapshot "${snapshot.label}".`,
                        });
                      }
                    }}
                  >
                    Merge
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (preferences.confirmBeforeBackupOverwrite && workspaces.length > 0) {
                        setPendingSnapshotRestore({
                          id: snapshot.id,
                          label: snapshot.label,
                          mode: 'replace',
                          workspaceCount: snapshot.workspaceCount,
                        });
                      } else {
                        const res = restoreBackupSnapshot(snapshot.id, 'replace');
                        if (res.ok) {
                          setBackupFeedback({
                            tone: 'success',
                            text: `Replaced library from snapshot "${snapshot.label}".`,
                          });
                        }
                      }
                    }}
                  >
                    Replace All
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    aria-label={`Delete snapshot ${snapshot.label}`}
                    onClick={() => removeBackupSnapshot(snapshot.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
