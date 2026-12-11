import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { validateWorkspaceName } from '@/lib/workspaceEngine';
import type { Workspace } from '@/types/workspace';

interface RenameWorkspaceModalProps {
  workspace: Workspace | null;
  onClose: () => void;
  onRename: (id: string, nextName: string) => { ok: boolean; error?: string };
}

export function RenameWorkspaceModal({
  workspace,
  onClose,
  onRename,
}: RenameWorkspaceModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (workspace) {
      setName(workspace.name);
      setError(undefined);
    }
  }, [workspace]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!workspace) return;

    const check = validateWorkspaceName(name);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    const result = onRename(workspace.id, check.trimmed);
    if (!result.ok) {
      setError(result.error ?? 'Could not rename workspace.');
      return;
    }

    onClose();
  };

  return (
    <Modal
      open={Boolean(workspace)}
      onClose={onClose}
      title="Rename Workspace"
      subtitle={workspace ? `Current name: ${workspace.name}` : undefined}
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="rename-workspace-form"
            variant="primary"
            icon={<Check className="h-4 w-4" aria-hidden="true" />}
          >
            Save Name
          </Button>
        </>
      }
    >
      <form id="rename-workspace-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="New workspace name"
          name="renameWorkspaceName"
          required
          value={name}
          error={error}
          onChange={(event) => {
            const val = event.target.value;
            setName(val);
            if (error && validateWorkspaceName(val).valid) {
              setError(undefined);
            }
          }}
          onClear={() => {
            setName('');
            setError(undefined);
          }}
          placeholder="Enter workspace name"
          autoFocus
        />
      </form>
    </Modal>
  );
}
