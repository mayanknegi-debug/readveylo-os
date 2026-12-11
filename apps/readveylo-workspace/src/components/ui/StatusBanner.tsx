import { AlertTriangle, Check, Info, X } from 'lucide-react';

export type StatusBannerTone = 'success' | 'info' | 'warning' | 'error';

interface StatusBannerProps {
  tone?: StatusBannerTone;
  message: string;
  onDismiss?: () => void;
}

const TONE_MAP: Record<
  StatusBannerTone,
  { bg: string; fg: string; border: string; icon: typeof Check; role: 'status' | 'alert' }
> = {
  success: {
    bg: 'var(--success-bg)',
    fg: 'var(--success-fg)',
    border: 'color-mix(in oklab, var(--success-fg) 24%, transparent)',
    icon: Check,
    role: 'status',
  },
  info: {
    bg: 'var(--accent-tint)',
    fg: 'var(--text-primary)',
    border: 'color-mix(in oklab, var(--accent-primary) 28%, transparent)',
    icon: Info,
    role: 'status',
  },
  warning: {
    bg: 'var(--cat-amber-bg)',
    fg: 'var(--cat-amber-fg)',
    border: 'color-mix(in oklab, var(--cat-amber-fg) 26%, transparent)',
    icon: AlertTriangle,
    role: 'status',
  },
  error: {
    bg: 'var(--danger-bg)',
    fg: 'var(--danger-primary)',
    border: 'color-mix(in oklab, var(--danger-primary) 30%, transparent)',
    icon: AlertTriangle,
    role: 'alert',
  },
};

export function StatusBanner({
  tone = 'info',
  message,
  onDismiss,
}: StatusBannerProps) {
  const style = TONE_MAP[tone];
  const Icon = style.icon;

  return (
    <div
      role={style.role}
      aria-live={style.role === 'alert' ? 'assertive' : 'polite'}
      className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] px-4 py-2.5 text-sm"
      style={{
        backgroundColor: style.bg,
        color: style.fg,
        border: `1px solid ${style.border}`,
      }}
    >
      <span className="inline-flex items-center gap-2 font-medium">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </span>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer hover:opacity-80"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
