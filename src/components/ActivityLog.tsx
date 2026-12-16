import { useMemo, useState } from 'react';
import type { MovedFileRecord } from '../types';
import { formatDriveTimestamp } from '../services/driveApi';
import { FileTypeIcon } from './FileTypeIcon';

type LogFilter = 'all' | 'sheets' | 'slides' | 'docs' | 'new-folders';

interface ActivityLogProps {
  records: MovedFileRecord[];
  onUndoRecord: (record: MovedFileRecord) => void;
  onGoToFeed: () => void;
}

export function ActivityLog({ records, onUndoRecord, onGoToFeed }: ActivityLogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<LogFilter>('all');

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (activeFilter === 'sheets' && rec.category !== 'sheets') return false;
      if (activeFilter === 'slides' && rec.category !== 'slides') return false;
      if (activeFilter === 'docs' && rec.category !== 'docs') return false;
      if (activeFilter === 'new-folders' && !rec.isNewFolderCreated) return false;
      if (!q) return true;
      return (
        rec.fileName.toLowerCase().includes(q) ||
        rec.destinationPath.toLowerCase().includes(q) ||
        rec.fromLocation.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, activeFilter]);

  const filters: Array<{ id: LogFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'sheets', label: 'Sheets' },
    { id: 'slides', label: 'Slides' },
    { id: 'docs', label: 'Docs' },
    { id: 'new-folders', label: 'New Folders' },
  ];

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col gap-5">
      <div className="shrink-0 flex flex-col gap-1">
        <h1 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-semibold text-on-surface">
          Activity Log
        </h1>
        <p className="font-body text-[14px] leading-[20px] text-on-surface-variant">
          Traceable history of every file moved into your Shared Drive Warehouse.
        </p>
      </div>

      {/* Search Bar & Filter Controls */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-md">
          <span
            className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search moved files or folders..."
            aria-label="Search moved files or folders"
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-surface-container-low border border-outline font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter activity log">
          {filters.map((f) => {
            const isActive = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`px-4 py-1.5 rounded-full font-label text-[12px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-primary-container text-on-primary-container border border-primary-container'
                    : 'bg-surface text-on-surface-variant border border-outline hover:bg-surface-container-low'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* History Table or Empty State */}
      {records.length === 0 ? (
        <div className="rounded-md border border-outline-variant bg-surface-container-low p-12 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              history
            </span>
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h2 className="font-headline text-[18px] font-semibold text-on-surface">
              No file moves recorded yet
            </h2>
            <p className="font-body text-[14px] text-on-surface-variant">
              When you approve and move files from the Auto-Sort Feed or Manual Organize, every move and undo option appears here.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToFeed}
            className="px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium cursor-pointer"
          >
            Go to Auto-Sort Feed
          </button>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-md border border-outline-variant bg-surface-container-low p-10 text-center">
          <p className="font-body text-[14px] text-on-surface-variant">
            No moved files match your current search or filter.
          </p>
        </div>
      ) : (
        <div className="flex-1 min-h-[260px] flex flex-col">
          <div className="w-full max-h-full overflow-auto rounded-lg border border-outline-variant bg-surface">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3"
                  >
                    <span className="font-label text-[12px] font-medium text-on-surface-variant whitespace-nowrap">
                      File Name
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3"
                  >
                    <span className="font-label text-[12px] font-medium text-on-surface-variant whitespace-nowrap">
                      From
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3"
                  >
                    <span className="font-label text-[12px] font-medium text-on-surface-variant whitespace-nowrap">
                      Warehouse Folder
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3"
                  >
                    <span className="font-label text-[12px] font-medium text-on-surface-variant whitespace-nowrap">
                      Approved By
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3"
                  >
                    <span className="font-label text-[12px] font-medium text-on-surface-variant whitespace-nowrap">
                      Time
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="sticky top-0 z-20 bg-surface-container-low shadow-[inset_0_-1px_0_var(--color-outline-variant)] px-4 py-3 text-right"
                  >
                    <span className="font-label text-[12px] font-medium text-on-surface-variant whitespace-nowrap">
                      Action
                    </span>
                  </th>
                </tr>
              </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-surface-container-low transition-colors duration-150">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <FileTypeIcon category={rec.category} />
                      <span
                        className={`font-title text-[14px] font-semibold truncate max-w-[220px] ${
                          rec.undone ? 'line-through text-on-surface-variant' : 'text-on-surface'
                        }`}
                      >
                        {rec.fileName}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-body text-[12px] text-on-surface-variant">
                      {rec.fromLocation}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-body text-[14px] text-on-surface">
                        {rec.destinationPath}
                      </span>
                      {rec.isNewFolderCreated && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-success-container text-on-success-container shrink-0">
                          <span className="font-label text-[11px] font-medium">New</span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-body text-[14px] text-on-surface">{rec.approvedBy}</span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-body text-[12px] text-on-surface-variant tabular-nums whitespace-nowrap">
                      {formatDriveTimestamp(rec.timestampIso)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="inline-flex items-center gap-3">
                      {rec.undone ? (
                        <span className="font-label text-[12px] text-on-surface-variant">
                          Undone
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUndoRecord(rec)}
                          className="text-primary hover:underline font-label text-[12px] font-medium cursor-pointer"
                        >
                          Undo
                        </button>
                      )}
                      <a
                        href={rec.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-outline text-on-surface hover:bg-surface-container-low whitespace-nowrap"
                      >
                        <span className="font-label text-[12px] font-medium">Open in Drive</span>
                        <span className="material-symbols-outlined text-[14px] text-on-surface-variant" aria-hidden="true">
                          north_east
                        </span>
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}
