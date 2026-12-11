import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Keyboard,
  LayoutTemplate,
  Maximize2,
  Monitor,
  Moon,
  PanelLeft,
  Power,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { BackupRecoveryCard } from '@/components/settings/BackupRecoveryCard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useDisplayMode } from '@/hooks/useDisplayMode';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { usePreferences } from '@/hooks/usePreferences';
import { BRAND_INFO } from '@/lib/brand';
import type {
  LayoutProfileId,
  SidebarModePreference,
  StartupBehavior,
  ThemePreference,
} from '@/types/workspace';

export function SettingsPage() {
  useDocumentTitle('Settings');
  const navigate = useNavigate();
  const {
    preferences,
    systemTheme,
    resolvedTheme,
    setTheme,
    setStartupBehavior,
    setDefaultLayoutProfile,
    setSidebarDefaultMode,
    setReduceMotion,
    updatePreferences,
    resetPreferences,
  } = usePreferences();

  const {
    isFullscreen,
    toggleFullscreen,
    setShortcutsHelpOpen,
  } = useDisplayMode();

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Configure appearance, startup behavior, immersive display defaults, confirmations, and local backups."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<Keyboard className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => setShortcutsHelpOpen(true)}
            >
              Shortcuts (?)
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => {
                resetPreferences();
                setStatusMessage('Preferences restored to defaults.');
              }}
            >
              Reset Defaults
            </Button>
          </>
        }
      />

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] px-4 py-2.5 text-sm"
          style={{
            backgroundColor: 'var(--accent-tint)',
            color: 'var(--text-primary)',
            border: '1px solid color-mix(in oklab, var(--accent-primary) 28%, transparent)',
          }}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-medium underline cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="space-y-5">
        {/* Appearance */}
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Appearance
            </h2>
            <Badge variant="accent">
              Active: {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
            </Badge>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div className="space-y-0.5">
              <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                Color theme
              </div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {preferences.theme === 'system'
                  ? `Following system preference (currently ${systemTheme}) · Saved locally`
                  : `Using ${preferences.theme} mode (system is ${systemTheme}) · Saved locally`}
              </p>
            </div>

            <SegmentedControl<ThemePreference>
              label="Color theme"
              value={preferences.theme}
              onChange={(nextTheme) => {
                setTheme(nextTheme);
                setStatusMessage(
                  nextTheme === 'system'
                    ? `Theme set to System default (currently ${systemTheme}).`
                    : `Theme switched to ${nextTheme} mode.`
                );
              }}
              options={[
                {
                  value: 'light',
                  label: 'Light',
                  icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" />,
                },
                {
                  value: 'dark',
                  label: 'Dark',
                  icon: <Moon className="h-3.5 w-3.5" aria-hidden="true" />,
                },
                {
                  value: 'system',
                  label: 'System',
                  icon: <Monitor className="h-3.5 w-3.5" aria-hidden="true" />,
                },
              ]}
            />
          </div>
        </Card>

        {/* Startup & Workspace Defaults */}
        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Startup & Layout Defaults
          </h2>

          <div className="space-y-3">
            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-start gap-3">
                <Power
                  className="mt-0.5 h-4.5 w-4.5 shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Startup behavior
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Choose where ReadVeylo opens when launched.
                  </p>
                </div>
              </div>

              <SegmentedControl<StartupBehavior>
                label="Startup behavior"
                value={preferences.startupBehavior}
                onChange={(nextBehavior) => {
                  setStartupBehavior(nextBehavior);
                  setStatusMessage('Updated startup launch preference.');
                }}
                options={[
                  { value: 'restore-last', label: 'Last Active' },
                  { value: 'home', label: 'Home' },
                  { value: 'workspaces', label: 'Workspaces' },
                ]}
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-start gap-3">
                <LayoutTemplate
                  className="mt-0.5 h-4.5 w-4.5 shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Default layout profile
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Applied automatically when creating empty custom workspaces.
                  </p>
                </div>
              </div>

              <SegmentedControl<LayoutProfileId>
                label="Default layout profile"
                value={preferences.defaultLayoutProfile}
                onChange={(nextProfile) => {
                  setDefaultLayoutProfile(nextProfile);
                  setStatusMessage(`Default custom workspace profile set to ${nextProfile}.`);
                }}
                options={[
                  { value: 'compact', label: 'Compact' },
                  { value: 'balanced', label: 'Balanced' },
                  { value: 'wide', label: 'Wide' },
                  { value: 'custom', label: 'Custom' },
                ]}
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="space-y-0.5">
                <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  Restore previous active workspace
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Automatically reopen your last active workspace and preserve arrangement on restart.
                </p>
              </div>

              <SegmentedControl<'enabled' | 'disabled'>
                label="Restore previous active workspace"
                value={preferences.restoreWorkspaceState ? 'enabled' : 'disabled'}
                onChange={(next) => {
                  const enabled = next === 'enabled';
                  updatePreferences({ restoreWorkspaceState: enabled });
                  setStatusMessage(
                    enabled
                      ? 'Workspace state restoration enabled.'
                      : 'Workspace state restoration disabled.'
                  );
                }}
                options={[
                  { value: 'enabled', label: 'Restore' },
                  { value: 'disabled', label: 'Start Clean' },
                ]}
              />
            </div>
          </div>
        </Card>

        {/* Immersive Display & Shortcuts */}
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Full-Screen Workspace Mode
            </h2>
            <Button
              variant="outline"
              size="sm"
              icon={<Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => void toggleFullscreen()}
            >
              {isFullscreen ? 'Exit Full-Screen' : 'Enter Full-Screen (F11)'}
            </Button>
          </div>

          <div className="space-y-3">
            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-start gap-3">
                <Maximize2
                  className="mt-0.5 h-4.5 w-4.5 shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Launch in Native Full-Screen
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Desktop builds expand borderless full-screen on startup; browsers require F11 or click.
                  </p>
                </div>
              </div>

              <SegmentedControl<'windowed' | 'fullscreen'>
                label="Launch in Native Full-Screen"
                value={preferences.preferFullscreenOnLaunch ? 'fullscreen' : 'windowed'}
                onChange={(next) => {
                  const fs = next === 'fullscreen';
                  updatePreferences({ preferFullscreenOnLaunch: fs });
                  setStatusMessage(
                    fs
                      ? 'App configured to prefer native full-screen on launch.'
                      : 'App configured to open windowed on launch.'
                  );
                }}
                options={[
                  { value: 'windowed', label: 'Windowed' },
                  { value: 'fullscreen', label: 'Full-Screen' },
                ]}
              />
            </div>
          </div>
        </Card>

        {/* Interface, Motion & Confirmations */}
        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Interface & Safety Confirmations
          </h2>

          <div className="space-y-3">
            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-start gap-3">
                <PanelLeft
                  className="mt-0.5 h-4.5 w-4.5 shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Default sidebar state
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Start expanded or compact.
                  </p>
                </div>
              </div>

              <SegmentedControl<SidebarModePreference>
                label="Default sidebar state"
                value={preferences.sidebarDefaultMode}
                onChange={(nextMode) => {
                  setSidebarDefaultMode(nextMode);
                  setStatusMessage(`Default sidebar set to ${nextMode}.`);
                }}
                options={[
                  { value: 'expanded', label: 'Expanded' },
                  { value: 'collapsed', label: 'Collapsed' },
                ]}
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-start gap-3">
                <Sparkles
                  className="mt-0.5 h-4.5 w-4.5 shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Interface animations
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Follows OS reduced-motion setting automatically.
                  </p>
                </div>
              </div>

              <SegmentedControl<'standard' | 'reduced'>
                label="Interface animations"
                value={preferences.reduceMotion ? 'reduced' : 'standard'}
                onChange={(nextValue) => {
                  const reduced = nextValue === 'reduced';
                  setReduceMotion(reduced);
                  setStatusMessage(
                    reduced ? 'Reduced motion enabled.' : 'Standard animations enabled.'
                  );
                }}
                options={[
                  { value: 'standard', label: 'Standard' },
                  { value: 'reduced', label: 'Reduced motion' },
                ]}
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 h-4.5 w-4.5 shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Confirm before deleting a workspace
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Ask for confirmation before removing a workspace and its saved panels.
                  </p>
                </div>
              </div>

              <SegmentedControl<'ask' | 'skip'>
                label="Confirm before deleting a workspace"
                value={preferences.confirmBeforeDelete ? 'ask' : 'skip'}
                onChange={(next) => {
                  const ask = next === 'ask';
                  updatePreferences({ confirmBeforeDelete: ask });
                  setStatusMessage(
                    ask
                      ? 'Workspace delete confirmations enabled.'
                      : 'Workspace delete confirmations turned off.'
                  );
                }}
                options={[
                  { value: 'ask', label: 'Always Ask' },
                  { value: 'skip', label: 'Skip Prompt' },
                ]}
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="space-y-0.5">
                <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  Confirm before overwriting from backup
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Require explicit acknowledgment before replacing existing workspaces during restore.
                </p>
              </div>

              <SegmentedControl<'ask' | 'skip'>
                label="Confirm before overwriting from backup"
                value={preferences.confirmBeforeBackupOverwrite ? 'ask' : 'skip'}
                onChange={(next) => {
                  const ask = next === 'ask';
                  updatePreferences({ confirmBeforeBackupOverwrite: ask });
                  setStatusMessage(
                    ask
                      ? 'Backup overwrite confirmation enabled.'
                      : 'Backup overwrite confirmation skipped.'
                  );
                }}
                options={[
                  { value: 'ask', label: 'Always Ask' },
                  { value: 'skip', label: 'Allow Direct' },
                ]}
              />
            </div>
          </div>
        </Card>

        {/* Backup & Recovery */}
        <BackupRecoveryCard />

        {/* About Summary */}
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <BrandLogo size="md" showAttribution />
            <Button
              variant="outline"
              size="sm"
              iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => navigate('/about')}
            >
              About
            </Button>
          </div>

          <dl
            className="m-0 grid grid-cols-1 gap-3 pt-3 sm:grid-cols-3"
            style={{ borderTop: '1px solid var(--border-subtle)' }}
          >
            <div>
              <dt className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Version
              </dt>
              <dd
                className="m-0 mt-0.5 font-mono text-sm font-medium"
                style={{ color: 'var(--text-primary)' }}
              >
                {BRAND_INFO.version}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Manufacturer
              </dt>
              <dd className="m-0 mt-0.5 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                {BRAND_INFO.manufacturer}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Brand
              </dt>
              <dd className="m-0 mt-0.5 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                {BRAND_INFO.brand}
              </dd>
            </div>
          </dl>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {BRAND_INFO.description}
          </p>
        </Card>
      </div>
    </>
  );
}
