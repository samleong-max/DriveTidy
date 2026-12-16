import { useEffect, useRef } from 'react';
import type { AutoSortItem, DriveFolderItem } from '../types';
import { FileTypeIcon } from './FileTypeIcon';

interface AutoSortFeedProps {
  items: AutoSortItem[];
  folders: DriveFolderItem[];
  sharedDrivesCount: number;
  warehouseRootName: string;
  isLoading: boolean;
  isSuggesting: boolean;
  scanMode: 'root' | 'recent';
  errorMessage: string | null;
  onChangeScanMode: (mode: 'root' | 'recent') => void;
  onRefresh: () => void;
  onToggleApprove: (fileId: string) => void;
  onToggleSelectAll: (checked: boolean) => void;
  onUpdateDestination: (
    fileId: string,
    destinationPath: string,
    destinationFolderId: string | null,
    isNewFolder: boolean
  ) => void;
  onReviewFile: (fileId: string) => void;
  onRequestMoveApproved: () => void;
}

export function AutoSortFeed({
  items,
  folders,
  sharedDrivesCount,
  warehouseRootName,
  isLoading,
  isSuggesting,
  scanMode,
  errorMessage,
  onChangeScanMode,
  onRefresh,
  onToggleApprove,
  onToggleSelectAll,
  onUpdateDestination,
  onReviewFile,
  onRequestMoveApproved,
}: AutoSortFeedProps) {
  const selectAllRef = useRef<HTMLInputElement>(null);

  const visibleItems = items.filter((item) => !item.keptInMyDrive);
  const approvedCount = visibleItems.filter((item) => item.approved).length;
  const allChecked = visibleItems.length > 0 && approvedCount === visibleItems.length;
  const someChecked = approvedCount > 0 && approvedCount < visibleItems.length;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someChecked;
    }
  }, [someChecked]);

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col gap-5">
      {/* Page Header & Top Action Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant">
        <div className="flex flex-wrap items-center gap-6">
          <h1 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-semibold text-on-surface tabular-nums">
            {isLoading ? 'Scanning Google Drive…' : `${visibleItems.length} files ready to organize`}
          </h1>

          {visibleItems.length > 0 && !isLoading && (
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                ref={selectAllRef}
                type="checkbox"
                checked={allChecked}
                onChange={(e) => onToggleSelectAll(e.target.checked)}
                className="h-4 w-4 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer"
              />
              <span className="font-label text-[14px] leading-[20px] font-medium text-on-surface-variant whitespace-nowrap">
                Select All
              </span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Scope Segmented Control */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-surface-container border border-outline-variant"
            role="group"
            aria-label="Drive scan scope"
          >
            <button
              type="button"
              onClick={() => onChangeScanMode('root')}
              className={`px-3 py-1.5 rounded-md font-label text-[12px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                scanMode === 'root'
                  ? 'bg-surface text-on-surface shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Loose Root
            </button>
            <button
              type="button"
              onClick={() => onChangeScanMode('recent')}
              className={`px-3 py-1.5 rounded-md font-label text-[12px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                scanMode === 'recent'
                  ? 'bg-surface text-on-surface shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Recent Files
            </button>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading || isSuggesting}
            title="Rescan Google Drive"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low disabled:opacity-60 font-label text-[13px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                isLoading || isSuggesting ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            >
              refresh
            </span>
            <span className="hidden sm:inline">Rescan</span>
          </button>

          <button
            type="button"
            onClick={onRequestMoveApproved}
            disabled={approvedCount === 0 || isLoading || sharedDrivesCount === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              drive_file_move
            </span>
            <span className="font-label text-[14px] leading-[20px] font-medium tabular-nums">
              Move All Approved ({approvedCount})
            </span>
          </button>
        </div>
      </div>

      {!isLoading && sharedDrivesCount === 0 && (
        <div
          role="status"
          className="shrink-0 rounded-lg bg-primary-container border border-outline-variant px-4 py-3 flex items-center justify-between gap-4 text-on-primary-container"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              info
            </span>
            <span className="font-body text-[13px]">
              No Shared Drives were found on this Google account. Destination folders require at least one accessible Shared Drive.
            </span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-1 rounded bg-surface text-on-primary-container border border-outline font-label text-[12px] font-medium hover:bg-surface-container-low shrink-0 cursor-pointer"
          >
            Recheck Drives
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="shrink-0 rounded-lg bg-error-container border border-error/20 px-4 py-3 flex items-center justify-between gap-4 text-on-error-container"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
              error
            </span>
            <span className="font-body text-[13px]">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-1 rounded bg-surface text-on-error-container border border-error/30 font-label text-[12px] font-medium hover:bg-surface-container-low shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {isSuggesting && !isLoading && (
        <div className="shrink-0 rounded-lg bg-primary-container px-4 py-2.5 flex items-center gap-2 text-on-primary-container">
          <span className="material-symbols-outlined text-[18px] animate-spin" aria-hidden="true">
            progress_activity
          </span>
          <span className="font-body text-[13px]">
            Analyzing file names to suggest Warehouse destinations…
          </span>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="w-full overflow-hidden rounded-lg border border-outline-variant bg-surface">
          <div className="bg-surface-container-low border-b border-outline-variant px-4 py-3 h-11" />
          <div className="divide-y divide-outline-variant">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="px-4 py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-4 h-4 rounded-sm bg-surface-container-high" />
                  <div className="w-5 h-5 rounded bg-surface-container-high" />
                  <div className="h-4 w-52 rounded bg-surface-container-high" />
                </div>
                <div className="h-6 w-32 rounded-sm bg-surface-container-high" />
                <div className="h-8 w-64 rounded bg-surface-container-high" />
              </div>
            ))}
          </div>
        </div>
      ) : visibleItems.length === 0 ? (
        /* Real Empty State */
        <div className="rounded-md border border-outline-variant bg-surface-container-low p-12 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
            <span className="material-symbols-outlined material-symbols-filled text-[26px]" aria-hidden="true">
              check_circle
            </span>
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h2 className="font-headline text-[20px] font-semibold text-on-surface">
              {scanMode === 'root'
                ? 'Your Drive root is completely tidy'
                : 'No unorganized files found'}
            </h2>
            <p className="font-body text-[14px] text-on-surface-variant">
              {scanMode === 'root'
                ? 'No loose files were found in your My Drive root. Switch to Recent Files to scan across folders, or rescan anytime.'
                : 'All scanned files are already inside your Warehouse folders or kept in My Drive.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {scanMode === 'root' && (
              <button
                type="button"
                onClick={() => onChangeScanMode('recent')}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium cursor-pointer"
              >
                Scan Recent Drive Files
              </button>
            )}
            <button
              type="button"
              onClick={onRefresh}
              className="px-4 py-2 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low font-label text-[14px] font-medium cursor-pointer"
            >
              Rescan Drive
            </button>
          </div>
        </div>
      ) : (
        /* Auto-Sort File Feed Table */
        <div className="flex-1 min-h-[260px] flex flex-col">
          <div className="w-full max-h-full overflow-auto rounded-lg border border-outline-variant bg-surface">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] w-12 px-4 py-3"
                  >
                    <span className="sr-only">Approve</span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3"
                  >
                    <span className="font-label text-[12px] leading-[16px] tracking-[0.2px] font-medium text-on-surface-variant whitespace-nowrap">
                      File
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3 min-w-[175px]"
                  >
                    <span className="font-label text-[12px] leading-[16px] tracking-[0.2px] font-medium text-on-surface-variant whitespace-nowrap">
                      Current Location
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] w-10 px-1 py-3"
                  >
                    <span className="sr-only">To</span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3"
                  >
                    <span className="font-label text-[12px] leading-[16px] tracking-[0.2px] font-medium text-on-surface-variant whitespace-nowrap">
                      Destination Folder ({sharedDrivesCount > 1 ? 'Shared Drives' : warehouseRootName})
                    </span>
                  </th>
                </tr>
              </thead>
            <tbody className="divide-y divide-outline-variant">
              {visibleItems.map((item) => {
                const { file } = item;
                const matchingExisting = folders.find(
                  (f) => f.id === item.destinationFolderId || f.path === item.destinationPath
                );

                return (
                  <tr
                    key={file.id}
                    aria-selected={item.approved}
                    className="hover:bg-surface-container-low transition-colors duration-150"
                  >
                    <td className="w-12 px-4 py-4">
                      <input
                        type="checkbox"
                        checked={item.approved}
                        onChange={() => onToggleApprove(file.id)}
                        aria-label={`Approve ${file.name}`}
                        className="h-4 w-4 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer"
                      />
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <FileTypeIcon category={file.category} />
                        <button
                          type="button"
                          onClick={() => onReviewFile(file.id)}
                          className="group inline-flex items-center gap-2 text-on-surface hover:text-primary transition-colors duration-150 text-left cursor-pointer"
                        >
                          <span className="font-title text-[14px] leading-[20px] font-semibold truncate max-w-[260px]">
                            {file.name}
                          </span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-surface-container text-on-surface-variant group-hover:bg-primary-container group-hover:text-on-primary-container shrink-0">
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              visibility
                            </span>
                            <span className="font-label text-[11px] font-medium">Review</span>
                          </span>
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-4 min-w-[175px]">
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-surface-container text-on-surface-variant border border-outline-variant">
                        <span className="font-label text-[12px] font-medium truncate max-w-[160px]">
                          {file.currentLocation}
                        </span>
                      </span>
                    </td>

                    <td className="px-1 py-4 text-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      {sharedDrivesCount === 0 ? (
                        <span className="font-body text-[13px] text-on-surface-variant">
                          No Shared Drives available
                        </span>
                      ) : (
                        <div className="flex flex-col items-start gap-1">
                          {item.isNewFolder || !matchingExisting ? (
                            <div className="inline-flex items-center gap-2 px-2 py-1.5 rounded-lg bg-surface border border-outline">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-success-container text-on-success-container shrink-0">
                                <span className="font-label text-[12px] font-medium">+ New Folder</span>
                              </span>
                              <input
                                type="text"
                                value={item.destinationPath}
                                onChange={(e) =>
                                  onUpdateDestination(file.id, e.target.value, null, true)
                                }
                                aria-label={`Proposed new folder path for ${file.name}`}
                                className="w-56 border-0 bg-transparent p-0 font-body text-[14px] text-on-surface focus:ring-0"
                              />
                              {folders.length > 0 && (
                                <button
                                  type="button"
                                  title="Choose an existing Shared Drive folder instead"
                                  onClick={() => {
                                    const firstSubfolder =
                                      folders.find((f) => !f.isSharedDriveRoot) ?? folders[0];
                                    onUpdateDestination(
                                      file.id,
                                      firstSubfolder.path,
                                      firstSubfolder.id,
                                      false
                                    );
                                  }}
                                  className="p-1 rounded hover:bg-surface-container text-on-surface-variant cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                    folder_open
                                  </span>
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2 px-2 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant">
                              <span
                                className="material-symbols-outlined material-symbols-filled text-[18px] text-on-surface-variant"
                                aria-hidden="true"
                              >
                                {matchingExisting.isSharedDriveRoot ? 'folder_shared' : 'folder'}
                              </span>
                              <select
                                aria-label={`Destination folder for ${file.name}`}
                                value={matchingExisting.id}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === '__new__') {
                                    onUpdateDestination(
                                      file.id,
                                      `${warehouseRootName} / New Folder`,
                                      null,
                                      true
                                    );
                                  } else {
                                    const selected = folders.find((f) => f.id === val);
                                    if (selected) {
                                      onUpdateDestination(file.id, selected.path, selected.id, false);
                                    }
                                  }
                                }}
                                className="border-0 bg-transparent py-0 pl-0 pr-6 font-body text-[14px] text-on-surface focus:ring-0 cursor-pointer max-w-[280px]"
                              >
                                {folders.map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.isSharedDriveRoot ? `${f.path} (Shared Drive Root)` : f.path}
                                  </option>
                                ))}
                                <option value="__new__">+ Create New Folder Path…</option>
                              </select>
                            </div>
                          )}

                          {item.suggestionReason && (
                            <span
                              title={item.suggestionReason}
                              className="font-body text-[11px] text-on-surface-variant truncate max-w-[320px] pl-1"
                            >
                              {item.suggestionReason}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
