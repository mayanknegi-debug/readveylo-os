import { useEffect, useState } from 'react';
import { Monitor } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { BRAND_INFO } from '@/lib/brand';
import { getRuntimeMetadata } from '@/lib/tauri';
import type { AppRuntimeMetadata } from '@/types/workspace';

export function AboutPage() {
  useDocumentTitle('About');

  const [runtime, setRuntime] = useState<AppRuntimeMetadata>({
    productName: BRAND_INFO.productName,
    version: BRAND_INFO.version,
    manufacturer: BRAND_INFO.manufacturer,
    brand: BRAND_INFO.brand,
    attribution: BRAND_INFO.attribution,
    stage: BRAND_INFO.stageLabel,
    platform: 'Desktop Workspace',
    arch: 'x86_64',
    runtimeSource: 'web-preview',
  });

  useEffect(() => {
    let active = true;
    void getRuntimeMetadata().then((data) => {
      if (active) {
        setRuntime(data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader
        title="About"
        description={BRAND_INFO.tagline}
      />

      <div className="space-y-5">
        <Card padding="lg" className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <BrandLogo size="lg" showAttribution />
            <Badge
              variant="neutral"
              icon={<Monitor className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {runtime.runtimeSource === 'tauri'
                ? 'Tauri 2 · WebView2'
                : runtime.runtimeSource === 'electron'
                  ? 'Electron Desktop'
                  : 'Web Preview'}
            </Badge>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {BRAND_INFO.description}
          </p>

          <dl
            className="m-0 grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-4"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <div>
              <dt className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Product
              </dt>
              <dd className="m-0 mt-1 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {runtime.productName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Version
              </dt>
              <dd className="m-0 mt-1 font-mono text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {runtime.version}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Attribution
              </dt>
              <dd className="m-0 mt-1 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {runtime.attribution}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Platform
              </dt>
              <dd className="m-0 mt-1 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {runtime.platform} · {runtime.arch}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </>
  );
}
