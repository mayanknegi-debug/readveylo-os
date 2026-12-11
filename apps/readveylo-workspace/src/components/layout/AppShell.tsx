import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Minimize2 } from 'lucide-react';
import { ShortcutsModal } from '@/components/layout/ShortcutsModal';
import { Sidebar } from '@/components/navigation/Sidebar';
import { Button } from '@/components/ui/Button';
import { StatusBanner } from '@/components/ui/StatusBanner';
import { useDisplayMode } from '@/hooks/useDisplayMode';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const location = useLocation();
  const {
    isFullscreen,
    displayNotice,
    dismissDisplayNotice,
    setFullscreen,
  } = useDisplayMode();

  useEffect(() => {
    if (isFullscreen) {
      const main = document.getElementById('main-content');
      if (main) {
        main.scrollTop = 0;
      }
    }
  }, [isFullscreen]);

  return (
    <div
      className="flex h-dvh w-full overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <a href="#page-heading" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {!isFullscreen ? <Sidebar /> : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {isFullscreen ? (
          <div className="flex shrink-0 items-center justify-end px-2.5 pt-1.5 pb-1">
            <Button
              variant="outline"
              size="sm"
              icon={<Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => void setFullscreen(false)}
              title="Exit Full-Screen (Esc or F11)"
            >
              Exit Full-Screen
            </Button>
          </div>
        ) : null}

        <main id="main-content" className="app-scroll min-w-0 flex-1">
          <div
            key={location.pathname}
            className={
              isFullscreen
                ? 'w-full px-2.5 pb-2.5 pt-0.5 space-y-2'
                : 'rv-route-enter mx-auto w-full max-w-[var(--content-max-width)] space-y-7 px-5 py-6 sm:px-8 sm:py-7'
            }
          >
            {!isFullscreen && displayNotice ? (
              <StatusBanner
                tone="info"
                message={displayNotice}
                onDismiss={dismissDisplayNotice}
              />
            ) : null}
            {children}
          </div>
        </main>
      </div>

      <ShortcutsModal />
    </div>
  );
}
