import type { CSSProperties, ReactNode } from 'react';

export type BadgeVariant =
  | 'neutral'
  | 'accent'
  | 'demo'
  | 'stage'
  | 'blue'
  | 'slate'
  | 'amber'
  | 'sage';

interface BadgeProps {
  variant?: BadgeVariant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const BADGE_STYLES: Record<BadgeVariant, CSSProperties> = {
  neutral: {
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--text-secondary)',
    border: '1px solid var(--border-subtle)',
  },
  accent: {
    backgroundColor: 'var(--accent-tint)',
    color: 'var(--accent-primary)',
    border: '1px solid transparent',
  },
  demo: {
    backgroundColor: 'var(--cat-amber-bg)',
    color: 'var(--cat-amber-fg)',
    border: '1px solid transparent',
  },
  stage: {
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--text-muted)',
    border: '1px solid var(--border-subtle)',
  },
  blue: {
    backgroundColor: 'var(--cat-blue-bg)',
    color: 'var(--cat-blue-fg)',
    border: '1px solid transparent',
  },
  slate: {
    backgroundColor: 'var(--cat-slate-bg)',
    color: 'var(--cat-slate-fg)',
    border: '1px solid transparent',
  },
  amber: {
    backgroundColor: 'var(--cat-amber-bg)',
    color: 'var(--cat-amber-fg)',
    border: '1px solid transparent',
  },
  sage: {
    backgroundColor: 'var(--cat-sage-bg)',
    color: 'var(--cat-sage-fg)',
    border: '1px solid transparent',
  },
};

export function Badge({
  variant = 'neutral',
  icon,
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-2.5 py-0.5',
        'text-xs font-medium leading-5 whitespace-nowrap',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={BADGE_STYLES[variant]}
    >
      {icon && <span className="inline-flex shrink-0 items-center">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
