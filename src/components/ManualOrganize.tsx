import { useEffect, useMemo, useState } from 'react';
import type {
  AutoSortItem,
  DriveFolderItem,
  DriveFolderTreeNode,
  DriveSharedDrive,
} from '../types';
import { FileTypeIcon } from './FileTypeIcon';

interface ManualOrganizeProps {
  unapprovedItems: AutoSortItem[];
  folderTree: DriveFolderTreeNode[];
  folders: DriveFolderItem[];
  sharedDrives: DriveSharedDrive[];
  warehouseRootName: string;
  onReviewFile: (fileId: string) => void;
  onKeepInMyDrive: (fileId: string) => void;
  onRequestMoveToFolder: (fileId: string, folder: DriveFolderItem) => void;
  onCreateFolder: (folderName: string, parentFolderId: string) => Promise<DriveFolderItem>;
  onGoToFeed: () => void;
}

export function ManualOrganize({
  unapprovedItems,
  folderTree,
  folders,
  sharedDrives,
  warehouseRootName,
  onReviewFile,
  onKeepInMyDrive,
  onRequestMoveToFolder,
  onCreateFolder,
  onGoToFeed,
}: ManualOrganizeProps) {
  const [selectedFileId, setSelectedFileId] = useState<string | null>(
    unapprovedItems[0]?.file.id ?? null
  );
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(sharedDrives.map((d) => d.id))
  );
  const [folderSearch, setFolderSearch] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [isSubmittingFolder, setIsSubmittingFolder] = useState(false);

  useEffect(() => {
    if (sharedDrives.length > 0) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        for (const d of sharedDrives) next.add(d.id);
        return next;
      });
    }
  }, [sharedDrives]);

  useEffect(() => {
    if (unapprovedItems.length === 0) {
      setSelectedFileId(null);
    } else if (!selectedFileId || !unapprovedItems.some((i) => i.file.id === selectedFileId)) {
      setSelectedFileId(unapprovedItems[0].file.id);
    }
  }, [unapprovedItems, selectedFileId]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectedFile = useMemo(
    () => unapprovedItems.find((i) => i.file.id === selectedFileId)?.file ?? null,
    [unapprovedItems, selectedFileId]
  );

  const selectedFolder = useMemo(
    () => folders.find((f) => f.id === selectedFolderId) ?? null,
    [folders, selectedFolderId]
  );

  const defaultTargetDrive = useMemo(
    () =>
      sharedDrives.find((d) => d.name === warehouseRootName) ??
      sharedDrives[0] ??
      null,
    [sharedDrives, warehouseRootName]
  );

  const filteredFlatFolders = useMemo(() => {
    const q = folderSearch.trim().toLowerCase();
    if (!q) return null;
    return folders.filter(
      (f) => f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q)
    );
  }, [folders, folderSearch]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    const parentId = selectedFolderId ?? defaultTargetDrive?.id;
    if (!trimmed || !parentId) return;
    setIsSubmittingFolder(true);
    setCreateError(null);
    try {
      const created = await onCreateFolder(trimmed, parentId);
      setSelectedFolderId(created.id);
      setExpandedIds((prev) => new Set(prev).add(parentId));
      setNewFolderName('');
      setIsCreatingFolder(false);
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create folder.');
    } finally {
      setIsSubmittingFolder(false);
    }
  };

  const renderTreeNode = (node: DriveFolderTreeNode, depth = 0) => {
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedIds.has(node.id);
    const isSelected = selectedFolderId === node.id;

    return (
      <div key={node.id} className="flex flex-col gap-1">
        <div
          className={`w-full flex items-center justify-between px-2 py-2 rounded-lg transition-colors duration-150 ${
            isSelected
              ? 'bg-primary-container text-on-primary-container border border-primary'
              : 'hover:bg-surface-container text-on-surface border border-transparent'
          }`}
          style={{ paddingLeft: `${depth * 20 + 8}px` }}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(node.id)}
                aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
                className="p-0.5 rounded hover:bg-surface-container-high text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isExpanded ? 'expand_more' : 'chevron_right'}
                </span>
              </button>
            ) : (
              <span className="w-[22px] shrink-0" aria-hidden="true" />
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedFolderId(node.id);
                if (hasChildren && !isExpanded) {
                  toggleExpand(node.id);
                }
              }}
              aria-selected={isSelected}
              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span
                className={`material-symbols-outlined material-symbols-filled text-[20px] shrink-0 ${
                  isSelected ? 'text-primary' : 'text-on-surface-variant'
                }`}
                aria-hidden="true"
              >
                {node.isSharedDriveRoot
                  ? 'folder_shared'
                  : isExpanded
                  ? 'folder_open'
                  : 'folder'}
              </span>
              <span
                className={`truncate ${
                  isSelected || node.isSharedDriveRoot
                    ? 'font-title text-[14px] font-semibold'
                    : 'font-body text-[14px]'
                } ${isSelected ? 'text-on-primary-container' : 'text-on-surface'}`}
              >
                {node.name}
              </span>
            </button>
          </div>

          {isSelected && (
            <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mr-1" aria-hidden="true">
              check
            </span>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div className="flex flex-col gap-1">
            {node.children.map((child) => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto min-h-full flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-[24px] leading-[32px] tracking-[-0.25px] font-semibold text-on-surface">
          Manual Organize
        </h1>
        <p className="font-body text-[14px] leading-[20px] text-on-surface-variant">
          Assign a dedicated Warehouse folder for unapproved files or keep them in My Drive.
        </p>
      </div>

      {/* 2-Column Split Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Unapproved Files List */}
        <section className="lg:col-span-5 rounded-md bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-4">
          <div className="sticky top-0 z-10 -mx-4 -mt-4 px-5 py-3.5 rounded-t-md bg-surface-container-low border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-title text-[14px] font-semibold text-on-surface tabular-nums">
              Unapproved Files ({unapprovedItems.length})
            </h2>
            <span className="font-body text-[12px] text-on-surface-variant">Select to route</span>
          </div>

          {unapprovedItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-3">
              <span
                className="material-symbols-outlined material-symbols-filled text-[32px] text-success"
                aria-hidden="true"
              >
                check_circle
              </span>
              <p className="font-title text-[15px] font-semibold text-on-surface">
                No unapproved files left
              </p>
              <p className="font-body text-[13px] text-on-surface-variant">
                Every unapproved file has been routed or marked to stay in My Drive.
              </p>
              <button
                type="button"
                onClick={onGoToFeed}
                className="mt-1 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-[13px] font-medium cursor-pointer"
              >
                Back to Auto-Sort Feed
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {unapprovedItems.map((item) => {
                const isSelected = item.file.id === selectedFileId;
                return (
                  <div
                    key={item.file.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedFileId(item.file.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedFileId(item.file.id);
                      }
                    }}
                    className={`rounded-lg p-4 flex flex-col gap-2.5 transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-primary-container border border-primary'
                        : 'bg-surface border border-outline-variant hover:border-outline'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <FileTypeIcon category={item.file.category} className="w-6 h-6 shrink-0 mt-0.5" />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-title text-[14px] font-semibold text-on-surface truncate">
                          {item.file.name}
                        </span>
                        <span className="font-body text-[12px] text-on-surface-variant">
                          Currently in {item.file.currentLocation}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-outline-variant flex items-center justify-between">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReviewFile(item.file.id);
                        }}
                        className="inline-flex items-center gap-1 text-on-primary-container hover:underline cursor-pointer"
                      >
                        <span className="font-label text-[12px] font-medium">
                          Open File to Review
                        </span>
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          north_east
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Warehouse Folder Picker */}
        <section className="lg:col-span-7 lg:sticky lg:top-0 lg:self-start rounded-md bg-surface border border-outline-variant p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-4">
            <div className="sticky top-0 z-10 -mx-6 -mt-6 px-6 py-4 rounded-t-md bg-surface border-b border-outline-variant">
              <h2 className="font-title text-[16px] leading-[24px] font-semibold text-on-surface">
                {sharedDrives.length > 1
                  ? 'Choose a dedicated folder in your Shared Drives'
                  : `Choose a dedicated folder in ${warehouseRootName}`}
              </h2>
            </div>

            {/* Folder Search + Create New Folder */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <span
                  className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={folderSearch}
                  onChange={(e) => setFolderSearch(e.target.value)}
                  placeholder="Search shared drive folders..."
                  aria-label="Search shared drive folders"
                  className="w-full pl-9 pr-4 py-2 rounded-lg bg-surface-container-low border border-outline font-body text-[14px] text-on-surface placeholder:text-on-surface-variant focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
              <button
                type="button"
                disabled={sharedDrives.length === 0}
                onClick={() => setIsCreatingFolder((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                  create_new_folder
                </span>
                <span className="font-label text-[14px] font-medium">+ Create New Folder</span>
              </button>
            </div>

            {isCreatingFolder && (
              <form
                onSubmit={handleCreateSubmit}
                className="rounded-lg bg-surface-container-low border border-outline p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-[12px] font-medium text-on-surface-variant">
                    New folder inside:{' '}
                    <strong className="text-on-surface">
                      {selectedFolder ? selectedFolder.path : defaultTargetDrive?.name ?? warehouseRootName}
                    </strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="e.g. Q4 Initiatives"
                    autoFocus
                    className="flex-1 rounded-sm bg-surface border border-outline px-3 py-1.5 font-body text-[14px] text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="submit"
                    disabled={isSubmittingFolder || !newFolderName.trim()}
                    className="px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 font-label text-[13px] font-medium cursor-pointer"
                  >
                    {isSubmittingFolder ? 'Creating…' : 'Create'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingFolder(false);
                      setCreateError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-surface text-on-surface border border-outline font-label text-[13px] font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                {createError && (
                  <span className="font-body text-[12px] text-error">{createError}</span>
                )}
              </form>
            )}

            {/* Expandable Folder Tree */}
            <div
              className="rounded-lg border border-outline-variant bg-surface-container-low p-2 flex flex-col gap-1 max-h-[340px] overflow-y-auto"
              role="tree"
              aria-label="Warehouse folder tree"
            >
              {filteredFlatFolders ? (
                filteredFlatFolders.length === 0 ? (
                  <p className="p-4 text-center font-body text-[13px] text-on-surface-variant">
                    No folders match &ldquo;{folderSearch}&rdquo;.
                  </p>
                ) : (
                  filteredFlatFolders.map((f) => {
                    const isSelected = selectedFolderId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFolderId(f.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left cursor-pointer ${
                          isSelected
                            ? 'bg-primary-container text-on-primary-container border border-primary'
                            : 'hover:bg-surface-container text-on-surface'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className={`material-symbols-outlined material-symbols-filled text-[20px] ${
                              isSelected ? 'text-primary' : 'text-on-surface-variant'
                            }`}
                            aria-hidden="true"
                          >
                            folder
                          </span>
                          <span className="font-body text-[14px] truncate">{f.path}</span>
                        </span>
                        {isSelected && (
                          <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                            check
                          </span>
                        )}
                      </button>
                    );
                  })
                )
              ) : folderTree.length === 0 ? (
                <div className="p-6 text-center flex flex-col items-center gap-2">
                  <p className="font-body text-[13px] text-on-surface-variant">
                    No subfolders found inside {warehouseRootName} yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCreatingFolder(true)}
                    className="text-primary hover:underline font-label text-[13px] font-medium cursor-pointer"
                  >
                    Create your first Warehouse folder
                  </button>
                </div>
              ) : (
                folderTree.map((node) => renderTreeNode(node, 0))
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Floating Sticky Action Bar */}
      <footer className="mt-auto sticky bottom-4 z-30 rounded-md bg-surface/95 backdrop-blur-sm border border-outline shadow-lg px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="hidden sm:flex items-center gap-2 min-w-0 flex-1 text-[13px] text-on-surface-variant">
          {selectedFile ? (
            <>
              <span className="font-title font-semibold text-on-surface truncate max-w-[200px]">
                {selectedFile.name}
              </span>
              <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                arrow_forward
              </span>
              <span className="truncate max-w-[260px]">
                {selectedFolder ? selectedFolder.path : 'Select a Shared Drive folder'}
              </span>
            </>
          ) : (
            <span>Select an unapproved file to organize</span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
          <button
            type="button"
            disabled={!selectedFileId}
            onClick={() => selectedFileId && onKeepInMyDrive(selectedFileId)}
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-container-low disabled:opacity-50 transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <span className="font-label text-[14px] font-medium">Keep in My Drive</span>
          </button>
          <button
            type="button"
            disabled={!selectedFileId || !selectedFolder}
            onClick={() =>
              selectedFileId &&
              selectedFolder &&
              onRequestMoveToFolder(selectedFileId, selectedFolder)
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              drive_file_move
            </span>
            <span className="font-label text-[14px] font-medium">Move to Selected Folder</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
