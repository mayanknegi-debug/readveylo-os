import { useEffect, useState, type FormEvent } from 'react';
import { Blocks, Globe, NotebookPen, Plus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { PANEL_TYPE_SPECS, PLANNED_PANEL_INTEGRATIONS, getPanelTypeSpec } from '@/lib/panelCatalog';
import { validateWebUrl } from '@/lib/panelSecurity';
import { validatePanelTitle } from '@/lib/workspaceEngine';
import type { AddPanelInput, PanelData, PanelType } from '@/types/workspace';

interface AddPanelModalProps {
  open: boolean;
  onClose: () => void;
  onAddPanel: (input: AddPanelInput) => { ok: boolean; error?: string };
}

const TYPE_ICONS: Record<PanelType, typeof Globe> = {
  web: Globe,
  notes: NotebookPen,
  placeholder: Blocks,
};

export function AddPanelModal({
  open,
  onClose,
  onAddPanel,
}: AddPanelModalProps) {
  const [selectedType, setSelectedType] = useState<PanelType>('web');
  const [title, setTitle] = useState(getPanelTypeSpec('web').defaultTitle);
  const [titleEdited, setTitleEdited] = useState(false);
  const [titleError, setTitleError] = useState<string | undefined>(undefined);

  const [urlValue, setUrlValue] = useState('');
  const [urlError, setUrlError] = useState<string | undefined>(undefined);
  const [plannedSlot, setPlannedSlot] = useState<string>(PLANNED_PANEL_INTEGRATIONS[0].name);
  const [widthPreset, setWidthPreset] = useState<'4' | '6' | '8' | '12'>('6');

  useEffect(() => {
    if (open) {
      setSelectedType('web');
      setTitle(getPanelTypeSpec('web').defaultTitle);
      setTitleEdited(false);
      setTitleError(undefined);
      setUrlValue('');
      setUrlError(undefined);
      setPlannedSlot(PLANNED_PANEL_INTEGRATIONS[0].name);
      setWidthPreset('6');
    }
  }, [open]);

  const handleTypeSelect = (nextType: PanelType) => {
    const spec = getPanelTypeSpec(nextType);
    setSelectedType(nextType);
    setUrlValue('');
    setUrlError(undefined);
    if (!titleEdited) {
      setTitle(spec.defaultTitle);
    }
    setWidthPreset(String(spec.defaultWidthCols) as '4' | '6' | '8' | '12');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const titleCheck = validatePanelTitle(title);
    if (!titleCheck.valid) {
      setTitleError(titleCheck.error);
      return;
    }

    const initialData: PanelData = {};
    if (selectedType === 'web' && urlValue.trim()) {
      const urlCheck = validateWebUrl(urlValue);
      if (!urlCheck.ok) {
        setUrlError(urlCheck.error);
        return;
      }
      initialData.url = urlCheck.url;
    } else if (selectedType === 'placeholder') {
      initialData.plannedIntegration = plannedSlot;
    }

    const spec = getPanelTypeSpec(selectedType);
    const result = onAddPanel({
      type: selectedType,
      title: titleCheck.trimmed,
      widthCols: Number(widthPreset),
      heightPx: spec.defaultHeightPx,
      initialData,
    });

    if (!result.ok) {
      setTitleError(result.error ?? 'Could not add panel.');
      return;
    }

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Panel"
      subtitle="Select a panel type and configure its initial layout size."
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="add-panel-form"
            variant="primary"
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Add Panel
          </Button>
        </>
      }
    >
      <form id="add-panel-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        <fieldset className="m-0 space-y-2 border-0 p-0">
          <legend className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            Panel type
          </legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PANEL_TYPE_SPECS.map((spec) => {
              const Icon = TYPE_ICONS[spec.type];
              const active = selectedType === spec.type;
              return (
                <button
                  key={spec.type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleTypeSelect(spec.type)}
                  className="rv-pressable flex flex-col items-start gap-1 rounded-[var(--radius-md)] p-3 text-left transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-tint)' : 'var(--bg-subtle)',
                    border: active
                      ? '1px solid var(--accent-primary)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-sm font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Icon
                        className="h-4 w-4 shrink-0"
                        style={{ color: active ? 'var(--accent-primary)' : 'var(--text-secondary)' }}
                        aria-hidden="true"
                      />
                      <span>{spec.name}</span>
                    </span>
                    {active && <Badge variant="accent">Selected</Badge>}
                  </div>
                  <span className="text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
                    {spec.description}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <Input
          label="Panel title"
          name="panelTitle"
          required
          value={title}
          error={titleError}
          onChange={(event) => {
            const val = event.target.value;
            setTitle(val);
            setTitleEdited(true);
            if (titleError && validatePanelTitle(val).valid) {
              setTitleError(undefined);
            }
          }}
          onClear={() => {
            setTitle('');
            setTitleEdited(true);
          }}
          autoFocus
        />

        {selectedType === 'web' && (
          <Input
            label="Initial URL (optional)"
            name="panelInitialUrl"
            inputMode="url"
            value={urlValue}
            error={urlError}
            onChange={(event) => {
              setUrlValue(event.target.value);
              if (urlError) setUrlError(undefined);
            }}
            onClear={() => {
              setUrlValue('');
              setUrlError(undefined);
            }}
            placeholder="https://en.wikipedia.org/wiki/Main_Page"
          />
        )}

        {selectedType === 'placeholder' && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="planned-integration-select"
              className="text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Planned integration label
            </label>
            <select
              id="planned-integration-select"
              value={plannedSlot}
              onChange={(event) => setPlannedSlot(event.target.value)}
              className="min-h-9.5 rounded-[var(--radius-md)] px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-control)',
              }}
            >
              {PLANNED_PANEL_INTEGRATIONS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <span className="block text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            Initial width
          </span>
          <SegmentedControl<'4' | '6' | '8' | '12'>
            label="Initial panel width"
            value={widthPreset}
            onChange={setWidthPreset}
            size="sm"
            options={[
              { value: '4', label: '1/3 (4 cols)' },
              { value: '6', label: '1/2 (6 cols)' },
              { value: '8', label: '2/3 (8 cols)' },
              { value: '12', label: 'Full (12 cols)' },
            ]}
          />
        </div>
      </form>
    </Modal>
  );
}
