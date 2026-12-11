import { NavLink, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Home,
  Info,
  Keyboard,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { BRAND_INFO } from '@/lib/brand';
import { useDisplayMode } from '@/hooks/useDisplayMode';
import { usePreferences } from '@/hooks/usePreferences';
import { useWorkspaces } from '@/hooks/useWorkspaces';

interface NavItem {
  to: string;
  label: string;
  compactLabel: string;
  icon: typeof Home;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', compactLabel: 'Home', icon: Home, end: true },
  { to: '/workspaces', label: 'My Workspaces', compactLabel: 'Library', icon: FolderKanban },
  { to: '/settings', label: 'Settings', compactLabel: 'Settings', icon: Settings },
  { to: '/about', label: 'About', compactLabel: 'About', icon: Info },
];

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = usePreferences();
  const { activeWorkspace, closeWorkspace } = useWorkspaces();
  const {
    isFullscreen,
    toggleFullscreen,
    setShortcutsHelpOpen,
  } = useDisplayMode();
  const navigate = useNavigate();

  return (
    <aside
      aria-label="Application sidebar"
      className="flex h-full shrink-0 flex-col justify-between transition-[inline-size] duration-200"
      style={{
        inlineSize: sidebarCollapsed
          ? 'var(--sidebar-width-collapsed)'
          : 'var(--sidebar-width-expanded)',
        backgroundColor: 'var(--bg-sidebar)',
        borderInlineEnd: '1px solid var(--border-subtle)',
      }}
    >
      <div
        className={
          sidebarCollapsed
            ? 'flex flex-col gap-5 px-2 py-3.5'
            : 'flex flex-col gap-5 p-3.5'
        }
      >
        {/* Brand & Collapse Header */}
        <div
          className={[
            'flex items-center gap-2',
            sidebarCollapsed ? 'flex-col' : 'justify-between px-1',
          ].join(' ')}
        >
          <BrandLogo compact={sidebarCollapsed} size="sm" />

          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rv-pressable inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors cursor-pointer hover:bg-[var(--bg-surface)]"
            style={{
              color: 'var(--text-secondary)',
              border: '1px solid transparent',
            }}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Primary">
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    aria-label={item.label}
                    className={({ isActive }) =>
                      [
                        'rv-nav-item rv-pressable relative flex items-center rounded-[var(--radius-md)] no-underline transition-all duration-150',
                        sidebarCollapsed
                          ? 'flex-col justify-center gap-1 px-1 py-2 text-center'
                          : 'gap-3 px-3 py-2.5 text-sm',
                        isActive ? 'font-semibold' : 'font-medium hover:bg-[var(--bg-surface)]/75',
                      ].join(' ')
                    }
                    style={({ isActive }) => ({
                      backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                      color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      boxShadow: isActive ? 'var(--shadow-xs)' : 'none',
                      border: isActive
                        ? '1px solid var(--border-subtle)'
                        : '1px solid transparent',
                    })}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && !sidebarCollapsed && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-2 left-1 w-0.5 rounded-full"
                            style={{ backgroundColor: 'var(--accent-primary)' }}
                          />
                        )}
                        <Icon
                          className="h-4.5 w-4.5 shrink-0 transition-transform duration-150"
                          aria-hidden="true"
                          style={{
                            color: isActive ? 'var(--accent-primary)' : 'currentColor',
                          }}
                        />
                        {sidebarCollapsed ? (
                          <span
                            className="max-w-full truncate text-[11px] leading-tight"
                            aria-hidden="true"
                          >
                            {item.compactLabel}
                          </span>
                        ) : (
                          <span className="truncate">{item.label}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Active Open Workspace Indicator */}
        {activeWorkspace && (
          <div
            className="rounded-[var(--radius-md)] p-2.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            {sidebarCollapsed ? (
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => navigate(`/workspaces/${activeWorkspace.id}`)}
                  aria-label={`Resume open workspace ${activeWorkspace.name}`}
                  className="w-full truncate rounded-[var(--radius-sm)] px-1 py-1 text-[11px] font-semibold cursor-pointer hover:bg-[var(--accent-tint)]"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeWorkspace();
                    navigate('/workspaces');
                  }}
                  aria-label={`Close ${activeWorkspace.name}`}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] cursor-pointer hover:bg-[var(--bg-subtle)]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wide"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    Open Workspace
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      closeWorkspace();
                      navigate('/workspaces');
                    }}
                    aria-label={`Close ${activeWorkspace.name}`}
                    className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px] font-medium cursor-pointer hover:bg-[var(--bg-subtle)]"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    <span>Close</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/workspaces/${activeWorkspace.id}`)}
                  className="block w-full truncate text-left text-xs font-semibold cursor-pointer hover:underline"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {activeWorkspace.name}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Display controls + Quiet Version Anchor */}
      <div
        className="space-y-2.5 px-3 py-3"
        style={{ borderTop: '1px solid var(--border-subtle)' }}
      >
        <div
          className={`flex items-center ${sidebarCollapsed ? 'flex-col gap-1.5' : 'justify-between gap-1'}`}
        >
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            title={
              isFullscreen
                ? 'Exit Full-Screen (Esc / F11)'
                : 'Enter Full-Screen Workspace Mode (F11 / Alt+Enter)'
            }
            aria-label={isFullscreen ? 'Exit Full-Screen' : 'Enter Full-Screen'}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
            style={{
              color: isFullscreen ? 'var(--accent-primary)' : 'var(--text-secondary)',
            }}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            {!sidebarCollapsed && <span>{isFullscreen ? 'Exit Full-Screen' : 'Full-Screen'}</span>}
          </button>

          <button
            type="button"
            onClick={() => setShortcutsHelpOpen(true)}
            title="Keyboard Shortcuts (?)"
            aria-label="Keyboard Shortcuts"
            className="inline-flex items-center justify-center rounded-[var(--radius-sm)] p-1.5 text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Keyboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {sidebarCollapsed ? (
          <div
            className="text-center font-mono text-[11px]"
            style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}
          >
            v{BRAND_INFO.version}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 px-1 text-xs">
            <span className="truncate font-medium" style={{ color: 'var(--text-secondary)' }}>
              {BRAND_INFO.shortName}
            </span>
            <span
              className="font-mono text-[11px]"
              style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}
            >
              v{BRAND_INFO.version}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
