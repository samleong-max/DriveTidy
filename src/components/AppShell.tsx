import type { ReactNode } from 'react';
import type { User } from 'firebase/auth';
import type { AppView, DriveSharedDrive } from '../types';

interface AppShellProps {
  user: User;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  unapprovedCount: number;
  warehouseRootName: string;
  sharedDrives: DriveSharedDrive[];
  selectedWarehouseRootId: string | null;
  onSelectWarehouseRoot: (id: string) => void;
  onSignOut: () => void;
  children: ReactNode;
}

function getUserInitials(user: User): string {
  const source = user.displayName || user.email || 'U';
  const parts = source.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppShell({
  user,
  activeView,
  onNavigate,
  unapprovedCount,
  warehouseRootName,
  sharedDrives,
  selectedWarehouseRootId,
  onSelectWarehouseRoot,
  onSignOut,
  children,
}: AppShellProps) {
  const isFeedActive = activeView === 'feed' || activeView === 'preview' || activeView === 'confirmation';
  const isActivityActive = activeView === 'activity';
  const isManualActive = activeView === 'manual';

  return (
    <div className="h-dvh overflow-hidden flex flex-col bg-surface text-on-surface">
      {/* Persistent Top Header Bar */}
      <header className="h-16 shrink-0 bg-surface border-b border-outline-variant px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="flex items-center gap-2 shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded"
          >
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-on-primary">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                inventory_2
              </span>
            </div>
            <span className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface whitespace-nowrap">
              DriveTidy
            </span>
          </button>

          <span className="h-4 w-px bg-outline-variant hidden sm:inline-block" aria-hidden="true" />

          {sharedDrives.length > 0 ? (
            <div className="hidden sm:flex items-center gap-1.5 min-w-0">
              <select
                aria-label="Filter destination Shared Drive"
                value={selectedWarehouseRootId ?? 'all-shared-drives'}
                onChange={(e) => onSelectWarehouseRoot(e.target.value)}
                className="border-0 bg-transparent py-1 pl-0 pr-6 font-body text-[12px] text-on-surface-variant focus:ring-0 cursor-pointer truncate max-w-[280px]"
              >
                {sharedDrives.length > 1 && (
                  <option value="all-shared-drives">
                    All Shared Drives ({sharedDrives.length}) • Destinations
                  </option>
                )}
                {sharedDrives.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} • Shared Drive
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="font-body text-[12px] leading-[16px] text-on-surface-variant hidden sm:inline truncate">
              {warehouseRootName} • No Shared Drives accessible
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-body text-[12px] leading-[16px] text-on-surface-variant hidden md:inline truncate max-w-[220px]">
            {user.email}
          </span>
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || user.email || 'Account'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-outline-variant"
            />
          ) : (
            <div
              className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center"
              title={user.displayName || user.email || 'Account'}
            >
              <span className="font-label text-[12px] font-medium">{getUserInitials(user)}</span>
            </div>
          )}
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span className="font-label text-[12px] font-medium hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden shrink-0 bg-surface-container-low border-b border-outline-variant px-4 py-2 flex items-center gap-2 overflow-x-auto"
      >
        <button
          type="button"
          onClick={() => onNavigate('feed')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-label font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            isFeedActive
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            inbox
          </span>
          <span>Auto-Sort Feed</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('activity')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-label font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            isActivityActive
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            history
          </span>
          <span>Activity Log</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('manual')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-label font-medium whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
            isManualActive
              ? 'bg-primary-container text-on-primary-container'
              : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            folder_open
          </span>
          <span>Manual Organize ({unapprovedCount})</span>
        </button>
      </nav>

      {/* Workspace Body */}
      <div className="flex-1 flex min-h-0">
        {/* Persistent Left Navigation Sidebar */}
        <aside className="hidden md:flex w-64 shrink-0 bg-surface-container-low border-r border-outline-variant p-4 flex-col gap-1">
          <nav aria-label="Primary navigation" className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => onNavigate('feed')}
              aria-current={isFeedActive ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-full transition-colors duration-150 text-left cursor-pointer ${
                isFeedActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  isFeedActive ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                inbox
              </span>
              <span className="font-label text-[14px] leading-[20px] font-medium whitespace-nowrap">
                Auto-Sort Feed
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('activity')}
              aria-current={isActivityActive ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-full transition-colors duration-150 text-left cursor-pointer ${
                isActivityActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  isActivityActive ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                history
              </span>
              <span className="font-label text-[14px] leading-[20px] font-medium whitespace-nowrap">
                Activity Log
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('manual')}
              aria-current={isManualActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-full transition-colors duration-150 text-left cursor-pointer ${
                isManualActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    isManualActive ? 'material-symbols-filled' : ''
                  }`}
                  aria-hidden="true"
                >
                  folder_open
                </span>
                <span className="font-label text-[14px] leading-[20px] font-medium whitespace-nowrap tabular-nums">
                  Manual Organize ({unapprovedCount})
                </span>
              </span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 bg-surface p-6 lg:p-8 min-w-0 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
