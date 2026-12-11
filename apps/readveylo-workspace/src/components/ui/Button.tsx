import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  iconRight?: ReactNode;
  fullWidth?: boolean;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3 py-1.5 text-xs gap-1.5',
  md: 'min-h-9 px-3.5 py-2 text-sm gap-2',
  lg: 'min-h-10 px-4.5 py-2.5 text-sm gap-2',
};

const VARIANT_STYLES: Record<ButtonVariant, CSSProperties> = {
  primary: {
    backgroundColor: 'var(--accent-primary)',
    color: 'var(--accent-foreground)',
    border: '1px solid transparent',
    boxShadow: 'var(--shadow-xs)',
  },
  secondary: {
    backgroundColor: 'var(--bg-subtle)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
  },
  outline: {
    backgroundColor: 'var(--bg-surface)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-control)',
  },
  ghost: {
    backgroundColor: 'transparent',
    color: 'var(--text-secondary)',
    border: '1px solid transparent',
  },
  danger: {
    backgroundColor: 'var(--danger-primary)',
    color: 'var(--danger-foreground)',
    border: '1px solid transparent',
    boxShadow: 'var(--shadow-xs)',
  },
};

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  fullWidth = false,
  className = '',
  style,
  type = 'button',
  children,
  disabled,
  ...rest
}: ButtonProps) {
  const isSolid = variant === 'primary' || variant === 'danger';

  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        'rv-pressable group inline-flex items-center justify-center rounded-[var(--radius-md)] font-medium',
        'transition-[background-color,border-color,box-shadow,filter,transform] duration-150 select-none',
        'disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer',
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        isSolid
          ? 'hover:brightness-105'
          : 'hover:bg-[var(--bg-subtle)] hover:border-[var(--border-control)]',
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
      {icon && <span className="inline-flex shrink-0 items-center">{icon}</span>}
      {children && <span>{children}</span>}
      {iconRight && (
        <span className="inline-flex shrink-0 items-center transition-transform duration-150 group-hover:translate-x-0.5">
          {iconRight}
        </span>
      )}
    </button>
  );
}
