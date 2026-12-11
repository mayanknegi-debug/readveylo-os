import type {
  LayoutDimensions,
  LayoutProfileId,
  LayoutProfileSpec,
  WorkspacePanelConfig,
} from '@/types/workspace';

export const MIN_CUSTOM_WIDTH = 320;
export const MAX_CUSTOM_WIDTH = 3840;
export const MIN_CUSTOM_HEIGHT = 480;
export const MAX_CUSTOM_HEIGHT = 2160;

export const DEFAULT_CUSTOM_DIMENSIONS: LayoutDimensions = {
  widthPx: 1080,
  heightPx: 720,
};

export const LAYOUT_PROFILES: LayoutProfileSpec[] = [
  {
    id: 'compact',
    name: 'Compact',
    shortName: 'Compact',
    subtitle: 'Phone-like proportions',
    description: 'Focused vertical framing suited to single-column reading and quick notes.',
    defaultDimensions: { widthPx: 420, heightPx: 760 },
  },
  {
    id: 'balanced',
    name: 'Balanced',
    shortName: 'Balanced',
    subtitle: 'Tablet-like proportions',
    description: 'Comfortable medium framing for reading alongside a structured companion pane.',
    defaultDimensions: { widthPx: 860, heightPx: 680 },
  },
  {
    id: 'wide',
    name: 'Wide',
    shortName: 'Wide',
    subtitle: 'Desktop-oriented proportions',
    description: 'Generous horizontal span built for multi-column comparison and engineering views.',
    defaultDimensions: { widthPx: 1280, heightPx: 800 },
  },
  {
    id: 'custom',
    name: 'Custom',
    shortName: 'Custom',
    subtitle: 'User-defined dimensions',
    description: 'Specify custom width and height boundaries tailored to your display setup.',
    defaultDimensions: DEFAULT_CUSTOM_DIMENSIONS,
  },
];

export function getLayoutProfileSpec(id: LayoutProfileId): LayoutProfileSpec {
  return LAYOUT_PROFILES.find((profile) => profile.id === id) ?? LAYOUT_PROFILES[1];
}

export function clampDimensions(
  dimensions: Partial<LayoutDimensions> | null | undefined
): LayoutDimensions {
  const rawW = Number(dimensions?.widthPx);
  const rawH = Number(dimensions?.heightPx);

  const widthPx = Number.isFinite(rawW)
    ? Math.min(MAX_CUSTOM_WIDTH, Math.max(MIN_CUSTOM_WIDTH, Math.round(rawW)))
    : DEFAULT_CUSTOM_DIMENSIONS.widthPx;
  const heightPx = Number.isFinite(rawH)
    ? Math.min(MAX_CUSTOM_HEIGHT, Math.max(MIN_CUSTOM_HEIGHT, Math.round(rawH)))
    : DEFAULT_CUSTOM_DIMENSIONS.heightPx;

  return { widthPx, heightPx };
}

export function validateCustomDimensions(
  widthRaw: string | number,
  heightRaw: string | number
): { valid: true; dimensions: LayoutDimensions } | { valid: false; error: string } {
  const width = Number(widthRaw);
  const height = Number(heightRaw);

  if (!Number.isFinite(width) || !Number.isInteger(width)) {
    return { valid: false, error: 'Enter a whole number for width in pixels.' };
  }
  if (!Number.isFinite(height) || !Number.isInteger(height)) {
    return { valid: false, error: 'Enter a whole number for height in pixels.' };
  }
  if (width < MIN_CUSTOM_WIDTH || width > MAX_CUSTOM_WIDTH) {
    return {
      valid: false,
      error: `Width must be between ${MIN_CUSTOM_WIDTH} and ${MAX_CUSTOM_WIDTH} px.`,
    };
  }
  if (height < MIN_CUSTOM_HEIGHT || height > MAX_CUSTOM_HEIGHT) {
    return {
      valid: false,
      error: `Height must be between ${MIN_CUSTOM_HEIGHT} and ${MAX_CUSTOM_HEIGHT} px.`,
    };
  }

  return { valid: true, dimensions: { widthPx: width, heightPx: height } };
}

export function resolveEffectiveDimensions(
  profile: LayoutProfileId,
  customDimensions: LayoutDimensions | null
): LayoutDimensions {
  if (profile === 'custom') {
    return clampDimensions(customDimensions);
  }
  return getLayoutProfileSpec(profile).defaultDimensions;
}

/**
 * Dynamically calculates expanded panel heights for Full-Screen Workspace Mode
 * from available display width and height while preserving row proportions.
 */
export function computeFullscreenPanelHeights(
  panels: WorkspacePanelConfig[],
  availableWidthPx: number,
  availableHeightPx: number,
  maximizedPanelId: string | null
): Map<string, number> {
  const heights = new Map<string, number>();
  const visiblePanels = panels.filter((p) => p.visible);
  const unminimized = visiblePanels.filter((p) => !p.minimized);

  if (unminimized.length === 0) {
    return heights;
  }

  const minimizedCount = visiblePanels.length - unminimized.length;
  const reservedBarPx = maximizedPanelId ? 54 : minimizedCount * 44;
  const usableHeight = Math.max(360, Math.floor(availableHeightPx - reservedBarPx - 12));

  if (maximizedPanelId) {
    heights.set(maximizedPanelId, Math.max(420, usableHeight));
    return heights;
  }

  if (availableWidthPx < 1024) {
    const visibleSlots = Math.min(unminimized.length, 2);
    const gapTotal = Math.max(0, (visibleSlots - 1) * 14);
    const singleColHeight = Math.max(320, Math.floor((usableHeight - gapTotal) / visibleSlots));
    for (const panel of unminimized) {
      heights.set(panel.id, Math.max(singleColHeight, Math.min(panel.heightPx, 520)));
    }
    return heights;
  }

  interface RowGroup {
    panels: WorkspacePanelConfig[];
    weight: number;
  }
  const rows: RowGroup[] = [];
  let currentCols = 0;
  let currentRow: WorkspacePanelConfig[] = [];

  for (const panel of unminimized) {
    const span = Math.max(4, Math.min(12, Math.round(panel.widthCols || 6)));
    if (currentRow.length > 0 && currentCols + span > 12) {
      rows.push({
        panels: currentRow,
        weight: Math.max(...currentRow.map((p) => p.heightPx)),
      });
      currentRow = [];
      currentCols = 0;
    }
    currentRow.push(panel);
    currentCols += span;
  }
  if (currentRow.length > 0) {
    rows.push({
      panels: currentRow,
      weight: Math.max(...currentRow.map((p) => p.heightPx)),
    });
  }

  const totalGapPx = Math.max(0, (rows.length - 1) * 14);
  const distributablePx = Math.max(360, usableHeight - totalGapPx);
  const totalWeight = rows.reduce((sum, row) => sum + Math.max(240, row.weight), 0);

  if (rows.length <= 2) {
    let assigned = 0;
    rows.forEach((row, index) => {
      const share =
        index === rows.length - 1
          ? distributablePx - assigned
          : Math.round((distributablePx * Math.max(240, row.weight)) / totalWeight);
      const targetHeight = Math.max(300, Math.min(1400, share));
      assigned += targetHeight;
      for (const panel of row.panels) {
        heights.set(panel.id, targetHeight);
      }
    });
    return heights;
  }

  const averageShare = Math.floor(distributablePx / rows.length);
  for (const row of rows) {
    const rowHeight = Math.max(340, Math.min(1400, Math.max(averageShare, row.weight)));
    for (const panel of row.panels) {
      heights.set(panel.id, rowHeight);
    }
  }
  return heights;
}
