import type { ReactNode } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: ReactNode;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (nextValue: T) => void;
  size?: 'sm' | 'md';
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  size = 'md',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap gap-1 rounded-[var(--radius-md)] p-1"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={[
              'rv-pressable inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] font-medium transition-all duration-150 cursor-pointer',
              size === 'sm' ? 'min-h-7.5 px-2.5 py-1 text-xs' : 'min-h-8.5 px-3 py-1.5 text-sm',
            ].join(' ')}
            style={{
              backgroundColor: selected ? 'var(--bg-surface)' : 'transparent',
              color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: selected ? 'var(--shadow-xs)' : 'none',
              border: selected ? '1px solid var(--border-subtle)' : '1px solid transparent',
            }}
          >
            {option.icon && <span className="inline-flex shrink-0">{option.icon}</span>}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
