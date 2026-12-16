import { useState } from 'react';
import type { ConfirmationAction } from '../types';

interface ConfirmMoveModalProps {
  action: ConfirmationAction | null;
  onClose: () => void;
}

export function ConfirmMoveModal({ action, onClose }: ConfirmMoveModalProps) {
  const [isExecuting, setIsExecuting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!action) return null;

  const handleConfirm = async () => {
    setIsExecuting(true);
    setErrorMsg(null);
    try {
      await action.onConfirm();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Operation failed. Please try again.');
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-lg rounded-md bg-surface border border-outline-variant shadow-lg p-6 flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              drive_file_move
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h2
              id="confirm-modal-title"
              className="font-headline text-[18px] leading-[24px] font-semibold text-on-surface"
            >
              {action.title}
            </h2>
            <p className="font-body text-[14px] leading-[20px] text-on-surface-variant">
              {action.description}
            </p>
          </div>
        </div>

        {action.items.length > 0 && (
          <ul className="max-h-60 overflow-y-auto divide-y divide-outline-variant rounded-lg border border-outline-variant bg-surface-container-low">
            {action.items.map((item, idx) => (
              <li
                key={`${item.name}-${idx}`}
                className="px-4 py-2.5 flex items-center justify-between gap-3"
              >
                <span className="font-title text-[13px] font-semibold text-on-surface truncate">
                  {item.name}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-body text-[12px] text-on-surface-variant truncate max-w-[220px]">
                    {item.detail}
                  </span>
                  {item.isNewFolder && (
                    <span className="px-1.5 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-[11px] font-medium">
                      + New
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg bg-error-container px-4 py-3 text-on-error-container font-body text-[13px]"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isExecuting}
            className="px-4 py-2 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low font-label text-[14px] font-medium transition-colors duration-150 cursor-pointer disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isExecuting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-[14px] font-medium transition-colors duration-150 cursor-pointer disabled:opacity-60"
          >
            {isExecuting && (
              <span className="material-symbols-outlined text-[16px] animate-spin" aria-hidden="true">
                progress_activity
              </span>
            )}
            <span>{isExecuting ? 'Updating Google Drive…' : action.confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
