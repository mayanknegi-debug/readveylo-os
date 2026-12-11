import { Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { Workspace } from '@/types/workspace';

interface DeleteWorkspaceDialogProps {
  workspace: Workspace | null;
  onClose: () => void;
  onConfirmDelete: (id: string) => void;
}

export function DeleteWorkspaceDialog({
  workspace,
  onClose,
  onConfirmDelete,
}: DeleteWorkspaceDialogProps) {
  return (
    <Modal
      open={Boolean(workspace)}
      onClose={onClose}
      title="Delete Workspace?"
      subtitle={workspace ? `This will permanently remove "${workspace.name}".` : undefined}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            autoFocus
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              if (!workspace) return;
              onConfirmDelete(workspace.id);
              onClose();
            }}
          >
            Delete Workspace
          </Button>
        </>
      }
    >
      {workspace && (
        <div
          className="rounded-[var(--radius-md)] p-3.5 text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--text-primary)',
            border: '1px solid color-mix(in oklab, var(--danger-primary) 26%, transparent)',
          }}
        >
          Deleting <strong>{workspace.name}</strong> removes its custom elements, saved notes,
          layout profile, and workspace settings from local storage. This action cannot be undone.
        </div>
      )}
    </Modal>
  );
}
