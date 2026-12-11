import { LayoutGrid, List, Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { LAYOUT_PROFILES } from '@/lib/workspaceProfiles';
import type { LayoutProfileId, WorkspaceViewMode } from '@/types/workspace';

interface WorkspaceLibraryToolbarProps {
  query: string;
  onQueryChange: (next: string) => void;
  profileFilter: LayoutProfileId | 'all';
  onProfileFilterChange: (next: LayoutProfileId | 'all') => void;
  viewMode: WorkspaceViewMode;
  onViewModeChange: (next: WorkspaceViewMode) => void;
  totalCount: number;
}

export function WorkspaceLibraryToolbar({
  query,
  onQueryChange,
  profileFilter,
  onProfileFilterChange,
  viewMode,
  onViewModeChange,
  totalCount,
}: WorkspaceLibraryToolbarProps) {
  return (
    <search aria-label="Filter workspaces">
      <div
        className="flex flex-wrap items-end justify-between gap-3 rounded-[var(--radius-lg)] p-4"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        <div className="min-w-[200px] flex-1">
          <Input
            label="Search workspaces"
            hideLabel
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onClear={() => onQueryChange('')}
            placeholder="Search workspaces by name or element..."
            leadingIcon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="library-profile-filter"
              className="visually-hidden"
            >
              Filter by layout profile
            </label>
            <select
              id="library-profile-filter"
              value={profileFilter}
              onChange={(event) =>
                onProfileFilterChange(event.target.value as LayoutProfileId | 'all')
              }
              className="min-h-9 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <option value="all">All layouts ({totalCount})</option>
              {LAYOUT_PROFILES.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {prof.name}
                </option>
              ))}
            </select>
          </div>

          <SegmentedControl<WorkspaceViewMode>
            label="Workspace layout presentation"
            value={viewMode}
            onChange={onViewModeChange}
            size="sm"
            options={[
              {
                value: 'grid',
                label: 'Grid',
                icon: <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />,
              },
              {
                value: 'list',
                label: 'List',
                icon: <List className="h-3.5 w-3.5" aria-hidden="true" />,
              },
            ]}
          />
        </div>
      </div>
    </search>
  );
}
