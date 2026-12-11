import type { PanelType } from '@/types/workspace';

export interface PanelTypeSpec {
  type: PanelType;
  name: string;
  shortLabel: string;
  defaultTitle: string;
  description: string;
  defaultWidthCols: number;
  defaultHeightPx: number;
}

export const MIN_PANEL_COLS = 4;
export const MAX_PANEL_COLS = 12;
export const MIN_PANEL_HEIGHT_PX = 240;
export const MAX_PANEL_HEIGHT_PX = 1400;

export const PANEL_TYPE_SPECS: PanelTypeSpec[] = [
  {
    type: 'web',
    name: 'Web Panel',
    shortLabel: 'Web',
    defaultTitle: 'Web View',
    description: 'Browse embed-friendly websites in an isolated sandboxed viewport.',
    defaultWidthCols: 6,
    defaultHeightPx: 420,
  },
  {
    type: 'notes',
    name: 'Notes Panel',
    shortLabel: 'Notes',
    defaultTitle: 'Workspace Notes',
    description: 'Write and edit local notes saved directly inside this workspace.',
    defaultWidthCols: 6,
    defaultHeightPx: 420,
  },
  {
    type: 'placeholder',
    name: 'Placeholder Panel',
    shortLabel: 'Planned',
    defaultTitle: 'Future Tool Slot',
    description: 'Reserve layout space for upcoming Stage 4+ native tool integrations.',
    defaultWidthCols: 12,
    defaultHeightPx: 260,
  },
];

export const EMBED_FRIENDLY_WEB_PRESETS = [
  { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Main_Page' },
  { label: 'Python Docs', url: 'https://docs.python.org/3/' },
] as const;

export const PLANNED_PANEL_INTEGRATIONS = [
  {
    name: 'Code Editor Companion',
    description: 'Controlled local file editor slot planned for later stages.',
  },
  {
    name: 'Terminal Companion',
    description: 'Controlled project command runner without unrestricted shell exposure.',
  },
  {
    name: 'Content & Media Preview',
    description: 'Dedicated draft, media, and thumbnail staging surface.',
  },
  {
    name: 'Research & Citation Organizer',
    description: 'Structured bibliography, source grouping, and document slot.',
  },
] as const;

export function getPanelTypeSpec(type: PanelType): PanelTypeSpec {
  return PANEL_TYPE_SPECS.find((spec) => spec.type === type) ?? PANEL_TYPE_SPECS[0];
}

export function clampPanelCols(cols: number): number {
  if (!Number.isFinite(cols)) return 6;
  return Math.max(MIN_PANEL_COLS, Math.min(MAX_PANEL_COLS, Math.round(cols)));
}

export function clampPanelHeight(heightPx: number): number {
  if (!Number.isFinite(heightPx)) return 380;
  return Math.max(MIN_PANEL_HEIGHT_PX, Math.min(MAX_PANEL_HEIGHT_PX, Math.round(heightPx)));
}
