import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Blocks,
  BookmarkPlus,
  Globe,
  NotebookPen,
  Plus,
  Trash2,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { CustomLayoutPreview } from '@/components/workspaces/CustomLayoutPreview';
import { LayoutProfileSelector } from '@/components/workspaces/LayoutProfileSelector';
import { usePreferences } from '@/hooks/usePreferences';
import { useWorkspaces } from '@/hooks/useWorkspaces';
import {
  PANEL_TYPE_SPECS,
  PLANNED_PANEL_INTEGRATIONS,
  getPanelTypeSpec,
} from '@/lib/panelCatalog';
import { validateWebUrl } from '@/lib/panelSecurity';
import { validateWorkspaceName } from '@/lib/workspaceEngine';
import {
  DEFAULT_CUSTOM_DIMENSIONS,
  validateCustomDimensions,
} from '@/lib/workspaceProfiles';
import type {
  CreateWorkspaceInput,
  LayoutProfileId,
  PanelData,
  PanelType,
} from '@/types/workspace';

interface CreateWorkspaceModalProps {
  open: boolean;
  initialElementType?: PanelType | null;
  initialPresetId?: string | null;
  onClose: () => void;
  onCreate: (input: CreateWorkspaceInput) => { ok: boolean; error?: string };
}

interface EditablePanelDraft {
  id: string;
  type: PanelType;
  title: string;
  compactLabel: string;
  role: string;
  widthCols: number;
  heightPx: number;
  sourceInput: string;
  initialData?: PanelData;
}

const ELEMENT_ICONS: Record<PanelType, typeof Globe> = {
  web: Globe,
  notes: NotebookPen,
  placeholder: Blocks,
};

const TYPE_BADGE_VARIANTS: Record<PanelType, 'blue' | 'sage' | 'amber' | 'stage'> = {
  web: 'blue',
  notes: 'sage',
  placeholder: 'stage',
};

const ELEMENT_SHORT_DESC: Record<PanelType, string> = {
  web: 'Web search & websites',
  notes: 'Local saved notes',
  placeholder: 'Flexible tool slot',
};

const WIDTH_COL_CHOICES = [4, 5, 6, 7, 8, 12] as const;
const HEIGHT_PX_CHOICES = [320, 380, 420, 480, 560, 640] as const;

export function CreateWorkspaceModal({
  open,
  initialElementType = null,
  initialPresetId = null,
  onClose,
  onCreate,
}: CreateWorkspaceModalProps) {
  const { preferences } = usePreferences();
  const { presets, savePresetFromDraft } = useWorkspaces();

  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [elementError, setElementError] = useState<string | undefined>(undefined);

  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(initialPresetId);
  const [layoutProfile, setLayoutProfile] = useState<LayoutProfileId>(
    () => preferences.defaultLayoutProfile
  );
  const [draftPanels, setDraftPanels] = useState<EditablePanelDraft[]>([]);
  const draftCounterRef = useRef(0);

  const [customWidth, setCustomWidth] = useState(String(DEFAULT_CUSTOM_DIMENSIONS.widthPx));
  const [customHeight, setCustomHeight] = useState(String(DEFAULT_CUSTOM_DIMENSIONS.heightPx));
  const [dimensionError, setDimensionError] = useState<string | undefined>(undefined);
  const [openAfterCreate, setOpenAfterCreate] = useState(true);
  const [saveAsPreset, setSaveAsPreset] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');

  const createDraftItem = (type: PanelType): EditablePanelDraft => {
    const spec = getPanelTypeSpec(type);
    draftCounterRef.current += 1;
    return {
      id: `draft-el-${draftCounterRef.current}`,
      type,
      title: spec.defaultTitle,
      compactLabel: spec.shortLabel,
      role: spec.description,
      widthCols: spec.defaultWidthCols,
      heightPx: spec.defaultHeightPx,
      sourceInput: '',
      initialData:
        type === 'placeholder'
          ? { plannedIntegration: PLANNED_PANEL_INTEGRATIONS[0].name }
          : undefined,
    };
  };

  useEffect(() => {
    if (!open) return;

    setName('');
    setNameTouched(false);
    setNameError(undefined);
    setElementError(undefined);
    setDimensionError(undefined);
    setOpenAfterCreate(true);
    setSaveAsPreset(false);
    setPresetNameInput('');

    const matchedPreset = initialPresetId
      ? presets.find((item) => item.id === initialPresetId) ?? null
      : null;

    if (matchedPreset) {
      setSelectedPresetId(matchedPreset.id);
      setLayoutProfile(matchedPreset.layoutProfile);
      const dims = matchedPreset.customDimensions ?? DEFAULT_CUSTOM_DIMENSIONS;
      setCustomWidth(String(dims.widthPx));
      setCustomHeight(String(dims.heightPx));
      setDraftPanels(
        matchedPreset.panels.map((p, idx) => {
          const spec = getPanelTypeSpec(p.type);
          const title = p.title ?? spec.defaultTitle;
          return {
            id: `draft-preset-${matchedPreset.id}-${idx}`,
            type: p.type,
            title,
            compactLabel: title.slice(0, 14) || spec.shortLabel,
            role: p.role ?? spec.description,
            widthCols: p.widthCols ?? spec.defaultWidthCols,
            heightPx: p.heightPx ?? spec.defaultHeightPx,
            sourceInput: p.initialData?.url ?? '',
            initialData: p.initialData ? { ...p.initialData } : undefined,
          };
        })
      );
      return;
    }

    setSelectedPresetId(null);
    setLayoutProfile(preferences.defaultLayoutProfile);
    setCustomWidth(String(DEFAULT_CUSTOM_DIMENSIONS.widthPx));
    setCustomHeight(String(DEFAULT_CUSTOM_DIMENSIONS.heightPx));
    setDraftPanels(initialElementType ? [createDraftItem(initialElementType)] : []);
  }, [open, initialElementType, initialPresetId, preferences.defaultLayoutProfile, presets]);

  const handleSelectPreset = (presetId: string) => {
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setLayoutProfile(preset.layoutProfile);
    setElementError(undefined);
    if (preset.customDimensions) {
      setCustomWidth(String(preset.customDimensions.widthPx));
      setCustomHeight(String(preset.customDimensions.heightPx));
    }
    setDraftPanels(
      preset.panels.map((p, idx) => {
        const spec = getPanelTypeSpec(p.type);
        const title = p.title ?? spec.defaultTitle;
        return {
          id: `draft-preset-${preset.id}-${idx}-${Date.now()}`,
          type: p.type,
          title,
          compactLabel: title.slice(0, 14) || spec.shortLabel,
          role: p.role ?? spec.description,
          widthCols: p.widthCols ?? spec.defaultWidthCols,
          heightPx: p.heightPx ?? spec.defaultHeightPx,
          sourceInput: p.initialData?.url ?? '',
          initialData: p.initialData ? { ...p.initialData } : undefined,
        };
      })
    );
  };

  const handleAddElement = (type: PanelType) => {
    setSelectedPresetId(null);
    setDraftPanels((prev) => [...prev, createDraftItem(type)]);
    setElementError(undefined);
  };

  const handleRemoveDraftPanel = (panelId: string) => {
    setDraftPanels((prev) => prev.filter((item) => item.id !== panelId));
    setElementError(undefined);
  };

  const handleMoveDraftPanel = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draftPanels.length) return;
    setDraftPanels((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleUpdateDraftPanel = (
    panelId: string,
    patch: Partial<Pick<EditablePanelDraft, 'title' | 'widthCols' | 'heightPx' | 'sourceInput'>>
  ) => {
    setDraftPanels((prev) =>
      prev.map((item) => {
        if (item.id !== panelId) return item;
        return {
          ...item,
          ...patch,
          compactLabel:
            patch.title !== undefined && patch.title.trim()
              ? patch.title.trim().slice(0, 14)
              : item.compactLabel,
        };
      })
    );
    if (patch.sourceInput !== undefined) {
      setElementError(undefined);
    }
  };

  const handleNameBlur = () => {
    if (name.trim().length === 0 && !nameTouched) return;
    setNameTouched(true);
    const check = validateWorkspaceName(name);
    setNameError(check.valid ? undefined : check.error);
  };

  const handleDimensionBlur = () => {
    if (layoutProfile !== 'custom') return;
    const check = validateCustomDimensions(customWidth, customHeight);
    setDimensionError(check.valid ? undefined : check.error);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNameTouched(true);

    const nameCheck = validateWorkspaceName(name);
    if (!nameCheck.valid) {
      setNameError(nameCheck.error);
      return;
    }

    let resolvedCustom = null;
    if (layoutProfile === 'custom') {
      const dimCheck = validateCustomDimensions(customWidth, customHeight);
      if (!dimCheck.valid) {
        setDimensionError(dimCheck.error);
        return;
      }
      resolvedCustom = dimCheck.dimensions;
    }

    // Validate optional initial Web URLs cleanly before saving
    const panelInputs = [];
    for (const panel of draftPanels) {
      const nextData: PanelData = panel.initialData ? { ...panel.initialData } : {};
      const rawSrc = panel.sourceInput.trim();
      if (panel.type === 'web') {
        if (rawSrc) {
          const urlCheck = validateWebUrl(rawSrc);
          if (!urlCheck.ok) {
            setElementError(`${panel.title}: ${urlCheck.error}`);
            return;
          }
          nextData.url = urlCheck.url;
        } else {
          delete nextData.url;
        }
      }

      panelInputs.push({
        type: panel.type,
        title: panel.title.trim() || getPanelTypeSpec(panel.type).defaultTitle,
        widthCols: panel.widthCols,
        heightPx: panel.heightPx,
        role: panel.role,
        initialData: Object.keys(nextData).length > 0 ? nextData : undefined,
      });
    }

    const result = onCreate({
      name: nameCheck.trimmed,
      templateId: 'custom-workspace',
      layoutProfile,
      customDimensions: resolvedCustom,
      customPanels: panelInputs,
      openAfterCreate,
    });

    if (!result.ok) {
      setNameError(result.error ?? 'Could not create workspace.');
      return;
    }

    if (saveAsPreset && panelInputs.length > 0) {
      savePresetFromDraft({
        name: presetNameInput.trim() || `${nameCheck.trimmed} Layout`,
        layoutProfile,
        customDimensions: resolvedCustom,
        panels: panelInputs,
      });
    }

    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Custom Workspace"
      subtitle="Name your workspace, freely add Browser, Notes, YouTube Video, or Tool Slot elements, and set your layout."
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-workspace-form"
            variant="primary"
            icon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Create Workspace
          </Button>
        </>
      }
    >
      <form id="create-workspace-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        <Input
          label="Workspace name"
          name="workspaceName"
          required
          value={name}
          error={nameError}
          onChange={(event) => {
            const val = event.target.value;
            setName(val);
            if (nameError && validateWorkspaceName(val).valid) {
              setNameError(undefined);
            }
          }}
          onBlur={handleNameBlur}
          onClear={() => {
            setName('');
            setNameError(undefined);
          }}
          placeholder="e.g., Operating Systems Notes or Daily Workspace"
          autoFocus
        />

        {/* Element Palette */}
        <fieldset className="m-0 space-y-2.5 border-0 p-0">
          <legend className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            Add Workspace Elements
          </legend>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Click any element below to add it—combine as many browsers, notes, videos, or tool slots as you like.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PANEL_TYPE_SPECS.map((spec) => {
              const Icon = ELEMENT_ICONS[spec.type];
              return (
                <button
                  key={spec.type}
                  type="button"
                  onClick={() => handleAddElement(spec.type)}
                  className="rv-pressable flex items-center justify-between gap-2.5 rounded-[var(--radius-md)] p-2.5 text-left transition-colors cursor-pointer hover:border-[var(--accent-primary)]"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--accent-primary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div
                        className="truncate text-sm font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {spec.name}
                      </div>
                      <div
                        className="truncate text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {ELEMENT_SHORT_DESC[spec.type]}
                      </div>
                    </div>
                  </div>
                  <span
                    className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-tint)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add
                  </span>
                </button>
              );
            })}
          </div>

          {presets.length > 0 && (
            <div className="space-y-1.5 pt-2">
              <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Or load a saved custom layout preset
              </div>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((preset) => {
                  const active = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectPreset(preset.id)}
                      className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-tint)' : 'var(--bg-subtle)',
                        borderColor: active
                          ? 'var(--accent-primary)'
                          : 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span>{preset.name}</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        ({preset.panels.length})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </fieldset>

        <LayoutProfileSelector
          value={layoutProfile}
          onChange={(nextProfile) => {
            setLayoutProfile(nextProfile);
            setDimensionError(undefined);
          }}
          customWidth={customWidth}
          customHeight={customHeight}
          onCustomWidthChange={(val) => {
            setCustomWidth(val);
            if (dimensionError && validateCustomDimensions(val, customHeight).valid) {
              setDimensionError(undefined);
            }
          }}
          onCustomHeightChange={(val) => {
            setCustomHeight(val);
            if (dimensionError && validateCustomDimensions(customWidth, val).valid) {
              setDimensionError(undefined);
            }
          }}
          dimensionError={dimensionError}
          onDimensionBlur={handleDimensionBlur}
        />

        {/* Workspace Elements Arrangement & Live Layout Preview */}
        <section
          aria-label="Workspace layout preview and elements"
          className="space-y-3 rounded-[var(--radius-md)] p-3.5"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Your Elements ({draftPanels.length})
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Customize titles, optional links, widths, heights, and order—or add more anytime inside the workspace.
              </p>
            </div>
            {draftPanels.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraftPanels([]);
                  setSelectedPresetId(null);
                  setElementError(undefined);
                }}
              >
                Clear All
              </Button>
            )}
          </div>

          <CustomLayoutPreview
            regions={draftPanels.map((p) => ({
              id: p.id,
              type: p.type,
              label: p.title,
              compactLabel: p.compactLabel,
              widthCols: p.widthCols,
              role: p.role,
            }))}
            layoutProfile={layoutProfile}
            size="sm"
          />

          {elementError && (
            <p role="alert" className="text-xs font-medium" style={{ color: 'var(--danger-primary)' }}>
              {elementError}
            </p>
          )}

          {draftPanels.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {draftPanels.map((panel, index) => {
                const spec = getPanelTypeSpec(panel.type);
                const widthValue = WIDTH_COL_CHOICES.includes(
                  panel.widthCols as (typeof WIDTH_COL_CHOICES)[number]
                )
                  ? panel.widthCols
                  : 6;
                return (
                  <li
                    key={panel.id}
                    className="space-y-2 rounded-[var(--radius-sm)] px-2.5 py-2"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={TYPE_BADGE_VARIANTS[panel.type]}>
                        {spec.shortLabel}
                      </Badge>

                      <input
                        type="text"
                        aria-label={`Title for ${panel.title}`}
                        value={panel.title}
                        onChange={(event) =>
                          handleUpdateDraftPanel(panel.id, { title: event.target.value })
                        }
                        maxLength={60}
                        className="min-w-[120px] flex-1 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      />

                      {layoutProfile !== 'compact' && (
                        <select
                          aria-label={`Width for ${panel.title}`}
                          value={String(widthValue)}
                          onChange={(event) =>
                            handleUpdateDraftPanel(panel.id, {
                              widthCols: Number(event.target.value),
                            })
                          }
                          className="rounded-[var(--radius-sm)] px-1.5 py-1 font-mono text-[11px] cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-subtle)',
                          }}
                        >
                          {WIDTH_COL_CHOICES.map((cols) => (
                            <option key={cols} value={cols}>
                              {cols}/12
                            </option>
                          ))}
                        </select>
                      )}

                      <select
                        aria-label={`Height for ${panel.title}`}
                        value={String(
                          HEIGHT_PX_CHOICES.includes(
                            panel.heightPx as (typeof HEIGHT_PX_CHOICES)[number]
                          )
                            ? panel.heightPx
                            : 420
                        )}
                        onChange={(event) =>
                          handleUpdateDraftPanel(panel.id, {
                            heightPx: Number(event.target.value),
                          })
                        }
                        className="rounded-[var(--radius-sm)] px-1.5 py-1 font-mono text-[11px] cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        {HEIGHT_PX_CHOICES.map((px) => (
                          <option key={px} value={px}>
                            {px}px
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMoveDraftPanel(index, -1)}
                          aria-label={`Move ${panel.title} up`}
                          className="inline-flex h-7 w-6 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-35 hover:bg-[var(--bg-subtle)]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={index === draftPanels.length - 1}
                          onClick={() => handleMoveDraftPanel(index, 1)}
                          aria-label={`Move ${panel.title} down`}
                          className="inline-flex h-7 w-6 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-35 hover:bg-[var(--bg-subtle)]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftPanel(panel.id)}
                          aria-label={`Remove ${panel.title}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer transition-colors hover:bg-[var(--danger-bg)]"
                          style={{ color: 'var(--danger-primary)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {panel.type === 'web' && (
                      <input
                        type="text"
                        aria-label={`Optional startup URL for ${panel.title}`}
                        value={panel.sourceInput}
                        onChange={(event) =>
                          handleUpdateDraftPanel(panel.id, { sourceInput: event.target.value })
                        }
                        placeholder="Optional website URL (e.g., https://en.wikipedia.org)"
                        className="w-full rounded-[var(--radius-sm)] px-2.5 py-1 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-2.5">
          <div
            className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <label
              htmlFor="open-after-create"
              className="flex cursor-pointer items-center gap-2.5 text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              <input
                id="open-after-create"
                type="checkbox"
                checked={openAfterCreate}
                onChange={(event) => setOpenAfterCreate(event.target.checked)}
                className="h-4 w-4 cursor-pointer accent-[var(--accent-primary)]"
              />
              <span>Open workspace immediately after creating</span>
            </label>
          </div>

          {draftPanels.length > 0 && (
            <div
              className="space-y-2 rounded-[var(--radius-md)] px-3.5 py-2.5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <label
                htmlFor="save-as-preset"
                className="flex cursor-pointer items-center gap-2.5 text-sm font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                <input
                  id="save-as-preset"
                  type="checkbox"
                  checked={saveAsPreset}
                  onChange={(event) => setSaveAsPreset(event.target.checked)}
                  className="h-4 w-4 cursor-pointer accent-[var(--accent-primary)]"
                />
                <span className="inline-flex items-center gap-1.5">
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Save this element arrangement as a reusable custom preset
                </span>
              </label>

              {saveAsPreset && (
                <input
                  type="text"
                  aria-label="Reusable preset name"
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  placeholder="Preset name (optional, defaults to workspace name)"
                  maxLength={60}
                  className="w-full rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-control)',
                  }}
                />
              )}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
