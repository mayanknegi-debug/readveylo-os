import { Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { KEYBOARD_SHORTCUTS, useDisplayMode } from '@/hooks/useDisplayMode';

export function ShortcutsModal() {
  const { shortcutsHelpOpen, setShortcutsHelpOpen } = useDisplayMode();

  const categories: Array<'Display' | 'Navigation' | 'Help'> = ['Display', 'Navigation', 'Help'];

  return (
    <Modal
      open={shortcutsHelpOpen}
      onClose={() => setShortcutsHelpOpen(false)}
      title="Keyboard Shortcuts"
      subtitle="Shortcuts avoid overriding text editors or embedded website controls."
      footer={
        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={() => setShortcutsHelpOpen(false)}>
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {categories.map((category) => {
          const items = KEYBOARD_SHORTCUTS.filter((s) => s.category === category);
          return (
            <section key={category} className="space-y-2">
              <h3
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                {category}
              </h3>
              <div
                className="divide-y rounded-lg border"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                {items.map((shortcut) => (
                  <div
                    key={shortcut.id}
                    className="flex items-start justify-between gap-3 px-3.5 py-2.5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {shortcut.label}
                      </p>
                      <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {shortcut.description}
                      </p>
                    </div>
                    <kbd
                      className="shrink-0 rounded border px-2 py-1 font-mono text-[11px] font-medium"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-control)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {shortcut.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        <div
          className="flex items-start gap-2 rounded-lg border p-3 text-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <Keyboard className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Shortcuts automatically pause when typing in Notes, URL bars, dialogs, or focused
            external web pages.
          </span>
        </div>
      </div>
    </Modal>
  );
}
