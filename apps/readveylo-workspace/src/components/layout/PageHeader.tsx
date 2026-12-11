import type { ReactNode } from 'react';

interface PageHeaderProps {
  greeting?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({
  greeting,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <header
      className="flex flex-wrap items-center justify-between gap-4 pb-5"
      style={{ borderBottom: '1px solid var(--border-subtle)' }}
    >
      <div className="min-w-0 max-w-2xl space-y-1">
        {greeting && (
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {greeting}
          </p>
        )}
        <h1
          id="page-heading"
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight sm:text-[1.625rem]"
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </h1>
        {description && (
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2.5">
          {actions}
        </div>
      )}
    </header>
  );
}
