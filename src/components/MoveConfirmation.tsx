import type { AutoSortItem, MovedBatchSummary } from '../types';
import { FileTypeIcon } from './FileTypeIcon';

interface MoveConfirmationProps {
  batch: MovedBatchSummary;
  unapprovedItems: AutoSortItem[];
  onUndoBatch: (batch: MovedBatchSummary) => void;
  onViewActivityLog: () => void;
  onReviewUnapproved: () => void;
  onBackToFeed: () => void;
}

export function MoveConfirmation({
  batch,
  unapprovedItems,
  onUndoBatch,
  onViewActivityLog,
  onReviewUnapproved,
  onBackToFeed,
}: MoveConfirmationProps) {
  const movedCount = batch.movedFiles.length;
  const newFoldersCount = batch.newFoldersCreatedCount;

  const summaryHeadline = [
    `${movedCount} ${movedCount === 1 ? 'file' : 'files'} organized`,
    newFoldersCount > 0
      ? `${newFoldersCount} new warehouse ${newFoldersCount === 1 ? 'folder' : 'folders'} created`
      : null,
  ]
    .filter(Boolean)
    .join(' • ');

  const remainingCount = unapprovedItems.length;
  const firstRemainingName = unapprovedItems[0]?.file.name;

  return (
    <div className="min-h-[calc(100vh-10rem)] flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl flex flex-col gap-4">
        {/* Centered Confirmation Card */}
        <article className="w-full rounded-md bg-surface border border-outline-variant shadow-sm p-8 flex flex-col gap-6">
          <header className="flex flex-col items-center text-center gap-2">
            <div className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center">
              <span
                className="material-symbols-outlined material-symbols-filled text-[28px]"
                aria-hidden="true"
              >
                check_circle
              </span>
            </div>
            <h1 className="font-headline text-[20px] leading-[28px] tracking-[-0.15px] font-semibold text-on-surface tabular-nums text-balance">
              {summaryHeadline}
            </h1>
          </header>

          {/* Compact List of Moved Files */}
          <ul className="divide-y divide-outline-variant rounded-lg border border-outline-variant bg-surface-container-low">
            {batch.movedFiles.map((record) => (
              <li
                key={record.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileTypeIcon category={record.category} />
                  <span className="font-title text-[14px] leading-[20px] font-semibold text-on-surface truncate">
                    {record.fileName}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-body text-[12px] text-on-surface-variant">
                    {record.destinationPath}
                  </span>
                  {record.isNewFolderCreated && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-success-container text-on-success-container">
                      <span className="font-label text-[11px] font-medium">New</span>
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Action Footer */}
          <footer className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onUndoBatch(batch)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low transition-colors duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                undo
              </span>
              <span className="font-label text-[14px] font-medium">Undo</span>
            </button>
            <button
              type="button"
              onClick={onViewActivityLog}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low transition-colors duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                history
              </span>
              <span className="font-label text-[14px] font-medium">View Activity Log</span>
            </button>
            {remainingCount === 0 && (
              <button
                type="button"
                onClick={onBackToFeed}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-150 cursor-pointer"
              >
                <span className="font-label text-[14px] font-medium">Back to Auto-Sort Feed</span>
              </button>
            )}
          </footer>
        </article>

        {/* Light Blue Callout Banner when unapproved files remain */}
        {remainingCount > 0 && (
          <div className="w-full rounded-md bg-primary-container border border-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-on-primary-container min-w-0">
              <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                info
              </span>
              <span className="font-body text-[14px] text-on-primary-container truncate">
                {remainingCount} unapproved {remainingCount === 1 ? 'file' : 'files'} remaining
                {firstRemainingName ? ` (${firstRemainingName})` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={onReviewUnapproved}
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <span className="font-label text-[14px] font-medium tabular-nums">
                Review Unapproved Files ({remainingCount})
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
