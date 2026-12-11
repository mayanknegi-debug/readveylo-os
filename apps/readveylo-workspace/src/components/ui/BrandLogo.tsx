import { BRAND_INFO } from '@/lib/brand';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showAttribution?: boolean;
}

const MARK_SIZES: Record<'sm' | 'md' | 'lg', number> = {
  sm: 30,
  md: 34,
  lg: 46,
};

export function BrandLogo({
  compact = false,
  size = 'md',
  showAttribution = false,
}: BrandLogoProps) {
  const dimension = MARK_SIZES[size];

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <svg
        width={dimension}
        height={dimension}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0 rounded-[7px]"
        style={{
          boxShadow: '0 1px 3px rgb(18 20 24 / 0.14)',
        }}
      >
        <rect
          x="0.5"
          y="0.5"
          width="31"
          height="31"
          rx="6.5"
          fill="#121418"
          stroke="var(--border-subtle)"
          strokeWidth="1"
        />
        <path
          d="M4 6h5.5l6.5 15.5L22.5 6H28l-10 21a2.2 2.2 0 0 1-4 0L4 6z"
          fill="#ffffff"
        />
        <path
          d="M16 16.8L19.8 8h-7.6L16 16.8z"
          fill="#3b82f6"
        />
      </svg>

      {!compact && (
        <div className="min-w-0 leading-tight">
          <div
            className="font-semibold tracking-tight truncate"
            style={{
              color: 'var(--text-primary)',
              fontSize: size === 'lg' ? '1.125rem' : '0.875rem',
            }}
          >
            {BRAND_INFO.productName}
          </div>
          {showAttribution && (
            <div
              className="mt-0.5 leading-snug"
              style={{
                color: 'var(--text-muted)',
                fontSize: '0.75rem',
              }}
            >
              {BRAND_INFO.attribution}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
