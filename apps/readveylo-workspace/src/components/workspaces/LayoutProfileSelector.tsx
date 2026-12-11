import { Monitor, SlidersHorizontal, Smartphone, Tablet } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import {
  LAYOUT_PROFILES,
  MAX_CUSTOM_HEIGHT,
  MAX_CUSTOM_WIDTH,
  MIN_CUSTOM_HEIGHT,
  MIN_CUSTOM_WIDTH,
} from '@/lib/workspaceProfiles';
import type { LayoutProfileId } from '@/types/workspace';

interface LayoutProfileSelectorProps {
  value: LayoutProfileId;
  onChange: (profile: LayoutProfileId) => void;
  customWidth: string;
  customHeight: string;
  onCustomWidthChange: (val: string) => void;
  onCustomHeightChange: (val: string) => void;
  dimensionError?: string;
  onDimensionBlur?: () => void;
  compactCards?: boolean;
}

const PROFILE_ICONS: Record<LayoutProfileId, typeof Smartphone> = {
  compact: Smartphone,
  balanced: Tablet,
  wide: Monitor,
  custom: SlidersHorizontal,
};

export function LayoutProfileSelector({
  value,
  onChange,
  customWidth,
  customHeight,
  onCustomWidthChange,
  onCustomHeightChange,
  dimensionError,
  onDimensionBlur,
  compactCards = false,
}: LayoutProfileSelectorProps) {
  return (
    <div className="space-y-3">
      <fieldset className="m-0 space-y-2 border-0 p-0">
        <legend className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
          Layout profile
        </legend>

        <div
          className={[
            'grid gap-2',
            compactCards ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2',
          ].join(' ')}
        >
          {LAYOUT_PROFILES.map((profile) => {
            const Icon = PROFILE_ICONS[profile.id];
            const selected = value === profile.id;

            return (
              <button
                key={profile.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(profile.id)}
                className="rv-pressable flex flex-col items-start gap-1 rounded-[var(--radius-md)] p-3 text-left transition-colors cursor-pointer"
                style={{
                  backgroundColor: selected ? 'var(--accent-tint)' : 'var(--bg-subtle)',
                  border: selected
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
                      style={{ color: selected ? 'var(--accent-primary)' : 'var(--text-secondary)' }}
                      aria-hidden="true"
                    />
                    <span>{profile.name}</span>
                  </span>
                </div>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {profile.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {value === 'custom' && (
        <div
          className="space-y-2.5 rounded-[var(--radius-md)] p-3.5"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Custom width (px)"
              type="text"
              inputMode="numeric"
              value={customWidth}
              onChange={(e) => onCustomWidthChange(e.target.value)}
              onBlur={onDimensionBlur}
              hint={`${MIN_CUSTOM_WIDTH}–${MAX_CUSTOM_WIDTH} px`}
            />
            <Input
              label="Custom height (px)"
              type="text"
              inputMode="numeric"
              value={customHeight}
              onChange={(e) => onCustomHeightChange(e.target.value)}
              onBlur={onDimensionBlur}
              hint={`${MIN_CUSTOM_HEIGHT}–${MAX_CUSTOM_HEIGHT} px`}
            />
          </div>

          {dimensionError && (
            <p className="text-xs font-medium" style={{ color: 'var(--danger-primary)' }}>
              {dimensionError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
