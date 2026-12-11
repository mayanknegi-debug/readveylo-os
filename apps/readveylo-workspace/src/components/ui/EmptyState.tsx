import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actions?: ReactNode;
  note?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actions,
  note,
}: EmptyStateProps) {
  return (
    <Card variant="subtle" padding="lg" className="text-center">
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-2">
        <div
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          {icon}
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </p>
        </div>

        {actions && (
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
            {actions}
          </div>
        )}

        {note && (
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            {note}
          </p>
        )}
      </div>
    </Card>
  );
}
