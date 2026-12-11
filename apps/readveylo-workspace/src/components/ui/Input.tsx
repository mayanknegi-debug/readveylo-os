import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, X } from 'lucide-react';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  hideLabel?: boolean;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
  onClear?: () => void;
}

export function Input({
  label,
  hideLabel = false,
  hint,
  error,
  leadingIcon,
  onClear,
  value,
  id: providedId,
  className = '',
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = providedId ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value);

  const describedByIds = [
    hint ? hintId : null,
    error ? errorId : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={['flex flex-col gap-1.5', className].filter(Boolean).join(' ')}>
      <label
        htmlFor={inputId}
        className={hideLabel ? 'visually-hidden' : 'text-sm font-medium'}
        style={{ color: 'var(--text-primary)' }}
      >
        {label}
      </label>

      {hint && (
        <p id={hintId} className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {hint}
        </p>
      )}

      <div
        className="rv-input-wrap relative flex items-center rounded-[var(--radius-md)] transition-colors"
        style={{
          backgroundColor: error ? 'var(--danger-bg)' : 'var(--bg-surface)',
          border: error
            ? '1px solid var(--danger-primary)'
            : '1px solid var(--border-control)',
        }}
      >
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none flex items-center pl-3"
            style={{ color: 'var(--text-muted)' }}
          >
            {leadingIcon}
          </span>
        )}

        <input
          id={inputId}
          value={value}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedByIds || undefined}
          className={[
            'w-full min-h-9.5 bg-transparent py-2 text-sm',
            'focus:outline-none',
            leadingIcon ? 'pl-2.5' : 'pl-3',
            onClear && hasValue ? 'pr-9' : 'pr-3',
          ].join(' ')}
          style={{ color: 'var(--text-primary)' }}
          {...rest}
        />

        {onClear && hasValue && (
          <button
            type="button"
            onClick={onClear}
            aria-label={`Clear ${label}`}
            className="absolute right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer hover:bg-[var(--bg-subtle)]"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {error && (
        <p
          id={errorId}
          className="flex items-center gap-1.5 text-xs font-medium"
          style={{ color: 'var(--danger-primary)' }}
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
