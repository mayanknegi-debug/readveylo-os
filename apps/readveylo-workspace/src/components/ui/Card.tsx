import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

export type CardVariant = 'default' | 'interactive' | 'subtle' | 'elevated';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
  children: ReactNode;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6',
};

const VARIANT_STYLES: Record<CardVariant, CSSProperties> = {
  default: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--shadow-xs)',
  },
  interactive: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--shadow-sm)',
  },
  subtle: {
    backgroundColor: 'var(--bg-subtle)',
    border: '1px solid var(--border-subtle)',
  },
  elevated: {
    backgroundColor: 'var(--bg-elevated)',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--shadow-md)',
  },
};

export function Card({
  variant = 'default',
  padding = 'md',
  className = '',
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'rv-card rounded-[var(--radius-lg)]',
        variant === 'interactive' ? 'rv-interactive-surface hover:border-[var(--border-control)]' : '',
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        ...VARIANT_STYLES[variant],
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
