import { Suspense, lazy, useEffect, useRef } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { DisplayModeProvider } from '@/hooks/useDisplayMode';
import { PreferencesProvider, usePreferences } from '@/hooks/usePreferences';
import { WorkspacesProvider, useWorkspaces } from '@/hooks/useWorkspaces';

const LazyHomePage = lazy(() =>
  import('@/pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const LazyWorkspacesPage = lazy(() =>
  import('@/pages/WorkspacesPage').then((m) => ({ default: m.WorkspacesPage }))
);
const LazyWorkspaceDetailPage = lazy(() =>
  import('@/pages/WorkspaceDetailPage').then((m) => ({ default: m.WorkspaceDetailPage }))
);
const LazySettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const LazyAboutPage = lazy(() =>
  import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);

function StartupCoordinator() {
  const { preferences } = usePreferences();
  const { activeWorkspace, closeWorkspace } = useWorkspaces();
  const navigate = useNavigate();
  const location = useLocation();
  const didRunRef = useRef(false);

  useEffect(() => {
    if (didRunRef.current) return;
    didRunRef.current = true;

    if (!preferences.restoreWorkspaceState && activeWorkspace) {
      closeWorkspace();
    }

    if (location.pathname !== '/') {
      return;
    }

    if (
      preferences.restoreWorkspaceState &&
      preferences.startupBehavior === 'restore-last' &&
      activeWorkspace
    ) {
      navigate(`/workspaces/${activeWorkspace.id}`, { replace: true });
    } else if (preferences.startupBehavior === 'workspaces') {
      navigate('/workspaces', { replace: true });
    }
  }, [
    activeWorkspace,
    closeWorkspace,
    location.pathname,
    navigate,
    preferences.restoreWorkspaceState,
    preferences.startupBehavior,
  ]);

  return null;
}

export function App() {
  return (
    <PreferencesProvider>
      <WorkspacesProvider>
        <HashRouter>
          <DisplayModeProvider>
            <StartupCoordinator />
            <AppShell>
              <Suspense
                fallback={
                  <div
                    role="status"
                    className="py-12 text-center text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Loading view...
                  </div>
                }
              >
                <Routes>
                  <Route path="/" element={<LazyHomePage />} />
                  <Route path="/workspaces" element={<LazyWorkspacesPage />} />
                  <Route path="/workspaces/:workspaceId" element={<LazyWorkspaceDetailPage />} />
                  <Route path="/settings" element={<LazySettingsPage />} />
                  <Route path="/about" element={<LazyAboutPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </AppShell>
          </DisplayModeProvider>
        </HashRouter>
      </WorkspacesProvider>
    </PreferencesProvider>
  );
}

export default App;
