import {
  ArrowRight,
  Blocks,
  Globe,
  NotebookPen,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import type { PanelType, WorkspaceElementHighlight } from '@/types/workspace';

interface CategoryGridProps {
  elements: WorkspaceElementHighlight[];
  onSelectElement: (type: PanelType) => void;
}

const ELEMENT_ICONS: Record<PanelType, typeof Globe> = {
  web: Globe,
  notes: NotebookPen,
  placeholder: Blocks,
};

const TONE_STYLES: Record<
  WorkspaceElementHighlight['accentTone'],
  { bg: string; fg: string }
> = {
  blue: { bg: 'var(--cat-blue-bg)', fg: 'var(--cat-blue-fg)' },
  slate: { bg: 'var(--cat-slate-bg)', fg: 'var(--cat-slate-fg)' },
  amber: { bg: 'var(--cat-amber-bg)', fg: 'var(--cat-amber-fg)' },
  sage: { bg: 'var(--cat-sage-bg)', fg: 'var(--cat-sage-fg)' },
};

export function CategoryGrid({
  elements,
  onSelectElement,
}: CategoryGridProps) {
  return (
    <section aria-labelledby="elements-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="elements-heading"
          className="text-base font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          Custom Workspace Elements
        </h2>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Combine any elements freely when creating a workspace
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {elements.map((element) => {
          const Icon = ELEMENT_ICONS[element.type];
          const tone = TONE_STYLES[element.accentTone];

          return (
            <Card
              key={element.type}
              variant="interactive"
              padding="md"
              className="group flex flex-col justify-between gap-5"
            >
              <div className="space-y-3.5">
                <div
                  aria-hidden="true"
                  className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] transition-transform duration-200 group-hover:scale-105"
                  style={{
                    backgroundColor: tone.bg,
                    color: tone.fg,
                  }}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="space-y-1">
                  <h3
                    className="text-base font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {element.name}
                  </h3>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {element.description}
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                fullWidth
                iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => onSelectElement(element.type)}
              >
                {element.actionLabel}
              </Button>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
