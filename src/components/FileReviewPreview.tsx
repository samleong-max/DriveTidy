import { useEffect, useState } from 'react';
import type { AutoSortItem, DriveFolderItem, FilePreviewContent } from '../types';
import { fetchFilePreview } from '../services/driveApi';
import { FileTypeIcon } from './FileTypeIcon';

interface FileReviewPreviewProps {
  item: AutoSortItem;
  folders: DriveFolderItem[];
  accessToken: string;
  onBack: () => void;
  onUpdateDestination: (
    fileId: string,
    destinationPath: string,
    destinationFolderId: string | null,
    isNewFolder: boolean
  ) => void;
  onApproveAndMove: (fileId: string) => void;
  onLeaveUnapproved: (fileId: string) => void;
}

export function FileReviewPreview({
  item,
  folders,
  accessToken,
  onBack,
  onUpdateDestination,
  onApproveAndMove,
  onLeaveUnapproved,
}: FileReviewPreviewProps) {
  const { file } = item;
  const [preview, setPreview] = useState<FilePreviewContent | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(true);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [useEmbedMode, setUseEmbedMode] = useState(false);

  useEffect(() => {
    let active = true;
    let createdObjectUrl: string | null = null;

    setIsLoadingPreview(true);
    setActiveSlideIdx(0);
    setUseEmbedMode(false);

    fetchFilePreview(accessToken, file)
      .then((content) => {
        if (!active) {
          if (content.imageUrl) URL.revokeObjectURL(content.imageUrl);
          return;
        }
        if (content.imageUrl) {
          createdObjectUrl = content.imageUrl;
        }
        setPreview(content);
      })
      .finally(() => {
        if (active) setIsLoadingPreview(false);
      });

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [accessToken, file]);

  const currentSlide = preview?.slides?.[activeSlideIdx];

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-6">
      {/* Contextual File Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-[14px] font-medium">Back to Feed</span>
          </button>

          <span className="h-5 w-px bg-outline-variant shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-2 min-w-0">
            <FileTypeIcon category={file.category} className="w-6 h-6 shrink-0" />
            <h1 className="font-headline text-[20px] leading-[28px] tracking-[-0.15px] font-semibold text-on-surface truncate">
              {file.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {preview && preview.kind !== 'embed' && (
            <button
              type="button"
              onClick={() => setUseEmbedMode((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface text-on-surface-variant border border-outline hover:bg-surface-container-low font-label text-[13px] font-medium cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {useEmbedMode ? 'article' : 'preview'}
              </span>
              <span>{useEmbedMode ? 'Reader Preview' : 'Drive Embed'}</span>
            </button>
          )}

          <a
            href={file.webViewLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low transition-colors duration-150 whitespace-nowrap"
          >
            <span className="font-label text-[14px] font-medium">Open in Google Drive</span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" aria-hidden="true">
              north_east
            </span>
          </a>
        </div>
      </div>

      {/* 2-Column Split Review Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Embedded / Structured Preview */}
        <section className="lg:col-span-8 rounded-md bg-surface-container-low border border-outline-variant p-6 flex flex-col gap-4">
          {isLoadingPreview ? (
            <div className="aspect-video w-full rounded-lg bg-surface border border-outline-variant p-8 flex flex-col justify-between animate-pulse">
              <div className="h-6 w-40 rounded bg-surface-container-high" />
              <div className="flex flex-col gap-3">
                <div className="h-8 w-3/4 rounded bg-surface-container-high" />
                <div className="h-4 w-2/3 rounded bg-surface-container-high" />
              </div>
              <div className="h-12 w-full rounded bg-surface-container-high" />
            </div>
          ) : useEmbedMode || preview?.kind === 'embed' ? (
            <div className="aspect-video w-full rounded-lg bg-surface border border-outline-variant overflow-hidden flex flex-col">
              <iframe
                title={`Preview of ${file.name}`}
                src={preview?.embedUrl || `https://drive.google.com/file/d/${file.id}/preview`}
                className="w-full h-full border-0"
                allow="autoplay"
              />
            </div>
          ) : preview?.kind === 'slides' && preview.slides && preview.slides.length > 0 ? (
            <>
              <div className="aspect-video w-full rounded-lg bg-surface border border-outline-variant shadow-xs p-8 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-primary-container text-on-primary-container">
                    <span className="font-label text-[12px] font-medium">
                      {file.currentLocation}
                    </span>
                  </span>
                  <span className="font-body text-[12px] text-on-surface-variant tabular-nums">
                    Slide {activeSlideIdx + 1} of {preview.slides.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2 max-w-xl">
                  <h2 className="font-headline text-[24px] leading-[32px] font-semibold text-on-surface text-balance">
                    {currentSlide?.title || file.name}
                  </h2>
                  {currentSlide?.subtitle && (
                    <p className="font-body text-[14px] leading-[20px] text-on-surface-variant text-pretty">
                      {currentSlide.subtitle}
                    </p>
                  )}
                  {currentSlide && currentSlide.bullets.length > 0 && (
                    <ul className="mt-2 flex flex-col gap-1 text-[13px] text-on-surface-variant list-disc pl-5">
                      {currentSlide.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-outline-variant">
                  <div className="flex flex-col">
                    <span className="font-label text-[12px] font-medium text-on-surface-variant">
                      Last Edited
                    </span>
                    <span className="font-title text-[15px] font-semibold text-on-surface tabular-nums">
                      {file.formattedModifiedTime}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-[12px] font-medium text-on-surface-variant">
                      File Type
                    </span>
                    <span className="font-title text-[15px] font-semibold text-on-surface">
                      Presentation
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-[12px] font-medium text-on-surface-variant">
                      Owner
                    </span>
                    <span className="font-title text-[15px] font-semibold text-on-surface truncate">
                      {file.ownerName}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {preview.slides.slice(0, 4).map((slide, idx) => (
                  <button
                    key={slide.index}
                    type="button"
                    onClick={() => setActiveSlideIdx(idx)}
                    className={`rounded-sm bg-surface p-2 text-left flex flex-col gap-1 cursor-pointer transition-colors ${
                      activeSlideIdx === idx
                        ? 'border-2 border-primary'
                        : 'border border-outline-variant hover:border-outline'
                    }`}
                  >
                    <span
                      className={`font-label text-[11px] font-medium tabular-nums ${
                        activeSlideIdx === idx ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {String(slide.index).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-body text-[12px] truncate w-full ${
                        activeSlideIdx === idx ? 'text-on-surface' : 'text-on-surface-variant'
                      }`}
                    >
                      {slide.title}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : preview?.kind === 'sheet' && preview.sheetRows ? (
            <div className="w-full rounded-lg bg-surface border border-outline-variant overflow-hidden">
              <div className="px-4 py-2.5 bg-surface-container-low border-b border-outline-variant flex items-center justify-between">
                <span className="font-label text-[12px] font-medium text-on-surface-variant">
                  Spreadsheet Preview (First {preview.sheetRows.length} rows)
                </span>
                <span className="font-mono text-[11px] text-on-surface-variant">CSV / Sheets</span>
              </div>
              <div className="overflow-x-auto max-h-[420px]">
                <table className="w-full text-left border-collapse text-[13px]">
                  <tbody className="divide-y divide-outline-variant">
                    {preview.sheetRows.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx === 0 ? 'bg-surface-container-low font-semibold' : ''}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3 py-2 border-r border-outline-variant last:border-r-0 font-body text-on-surface whitespace-nowrap max-w-[200px] truncate tabular-nums"
                          >
                            {cell || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : preview?.kind === 'doc' && preview.docParagraphs ? (
            <div className="w-full rounded-lg bg-surface border border-outline-variant p-8 min-h-[360px] max-h-[480px] overflow-y-auto flex flex-col gap-3">
              {preview.docParagraphs.length === 0 ? (
                <p className="font-body text-[14px] text-on-surface-variant">
                  This document has no text content yet.
                </p>
              ) : (
                preview.docParagraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'font-headline text-[20px] font-semibold text-on-surface'
                        : 'font-body text-[14px] leading-[22px] text-on-surface-variant'
                    }
                  >
                    {para}
                  </p>
                ))
              )}
            </div>
          ) : preview?.kind === 'image' && preview.imageUrl ? (
            <div className="aspect-video w-full rounded-lg bg-surface border border-outline-variant flex items-center justify-center p-4 overflow-hidden">
              <img
                src={preview.imageUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain rounded"
              />
            </div>
          ) : (
            <div className="aspect-video w-full rounded-lg bg-surface border border-outline-variant p-8 flex flex-col items-center justify-center text-center gap-3">
              <FileTypeIcon category={file.category} className="w-10 h-10" />
              <p className="font-title text-[16px] font-semibold text-on-surface">{file.name}</p>
              <a
                href={file.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium"
              >
                <span>Open Full File in Google Drive</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  north_east
                </span>
              </a>
            </div>
          )}
        </section>

        {/* Right Pane: Decision Panel */}
        <aside className="lg:col-span-4 rounded-md bg-surface border border-outline-variant p-6 flex flex-col gap-6">
          <section className="flex flex-col gap-3 pb-4 border-b border-outline-variant">
            <h2 className="font-title text-[16px] leading-[24px] font-semibold text-on-surface">
              File Info
            </h2>
            <dl className="grid grid-cols-1 gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <dt className="font-body text-[12px] text-on-surface-variant">Owner</dt>
                <dd className="font-label text-[14px] font-medium text-on-surface truncate">
                  {file.ownerName}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-body text-[12px] text-on-surface-variant">Last edited</dt>
                <dd className="font-body text-[14px] text-on-surface tabular-nums">
                  {file.formattedModifiedTime}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-body text-[12px] text-on-surface-variant">Current location</dt>
                <dd>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-surface-container text-on-surface-variant border border-outline-variant">
                    <span className="font-label text-[12px] font-medium truncate max-w-[160px]">
                      {file.currentLocation}
                    </span>
                  </span>
                </dd>
              </div>
            </dl>
          </section>

          <section className="flex flex-col gap-2">
            <label
              htmlFor="destination-input"
              className="font-title text-[16px] leading-[24px] font-semibold text-on-surface"
            >
              Suggested Warehouse Destination
            </label>
            <div className="rounded-lg bg-surface-container-low border border-outline p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-sm ${
                    item.isNewFolder
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-primary-container text-on-primary-container'
                  }`}
                >
                  <span className="font-label text-[12px] font-medium">
                    {item.isNewFolder ? '+ New Folder' : 'Existing Folder'}
                  </span>
                </span>
                <span className="font-body text-[12px] text-on-surface-variant">Editable path</span>
              </div>

              <input
                id="destination-input"
                type="text"
                value={item.destinationPath}
                onChange={(e) => {
                  const val = e.target.value;
                  const match = folders.find(
                    (f) => f.path.toLowerCase() === val.trim().toLowerCase()
                  );
                  onUpdateDestination(file.id, val, match?.id ?? null, !match);
                }}
                className="w-full rounded-sm bg-surface border border-outline px-3 py-2 font-body text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />

              {folders.length > 0 && (
                <select
                  aria-label="Or pick an existing Warehouse folder"
                  value={item.destinationFolderId ?? ''}
                  onChange={(e) => {
                    const selected = folders.find((f) => f.id === e.target.value);
                    if (selected) {
                      onUpdateDestination(file.id, selected.path, selected.id, false);
                    }
                  }}
                  className="w-full rounded-sm bg-surface border border-outline-variant px-2 py-1.5 font-body text-[12px] text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
                >
                  <option value="">Switch to existing Warehouse folder…</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.path}
                    </option>
                  ))}
                </select>
              )}

              {item.suggestionReason && (
                <p className="font-body text-[12px] text-on-surface-variant">
                  {item.suggestionReason}
                </p>
              )}
            </div>
          </section>

          <footer className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => onApproveAndMove(file.id)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-hover transition-colors duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check
              </span>
              <span className="font-label text-[14px] font-medium">Approve Move</span>
            </button>
            <button
              type="button"
              onClick={() => onLeaveUnapproved(file.id)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low transition-colors duration-150 cursor-pointer"
            >
              <span className="font-label text-[14px] font-medium">Leave Unapproved</span>
            </button>
          </footer>
        </aside>
      </div>
    </div>
  );
}
