import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/firebaseAuth';
import {
  buildSharedDriveFolderTree,
  createDriveFolder,
  DriveAuthError,
  ensureFolderPath,
  fetchDriveWorkspace,
  moveDriveFile,
  undoMoveDriveFile,
} from './services/driveApi';
import { suggestDestinationsForFiles } from './services/folderSuggester';
import {
  ensureUserProfile,
  loadActivityRecordsFromFirestore,
  markActivityRecordUndoneInFirestore,
  saveActivityRecordsToFirestore,
  updateUserPreferences,
} from './services/firestoreService';
import type {
  AppView,
  AutoSortItem,
  ConfirmationAction,
  DriveFolderItem,
  DriveFolderTreeNode,
  DriveSharedDrive,
  MovedBatchSummary,
  MovedFileRecord,
} from './types';
import { SignInScreen } from './components/SignInScreen';
import { AppShell } from './components/AppShell';
import { AutoSortFeed } from './components/AutoSortFeed';
import { FileReviewPreview } from './components/FileReviewPreview';
import { MoveConfirmation } from './components/MoveConfirmation';
import { ActivityLog } from './components/ActivityLog';
import { ManualOrganize } from './components/ManualOrganize';
import { ConfirmMoveModal } from './components/ConfirmMoveModal';

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('feed');
  const [scanMode, setScanMode] = useState<'root' | 'recent'>('root');
  const [selectedWarehouseRootId, setSelectedWarehouseRootId] = useState<string | null>(null);

  const [sharedDrives, setSharedDrives] = useState<DriveSharedDrive[]>([]);
  const [warehouseRootId, setWarehouseRootId] = useState<string | null>(null);
  const [warehouseRootName, setWarehouseRootName] = useState<string>('Warehouse');
  const [folders, setFolders] = useState<DriveFolderItem[]>([]);
  const [folderTree, setFolderTree] = useState<DriveFolderTreeNode[]>([]);
  const [autoSortItems, setAutoSortItems] = useState<AutoSortItem[]>([]);

  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [isSuggesting] = useState(false);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [reviewFileId, setReviewFileId] = useState<string | null>(null);
  const [lastMovedBatch, setLastMovedBatch] = useState<MovedBatchSummary | null>(null);
  const [activityRecords, setActivityRecords] = useState<MovedFileRecord[]>([]);
  const [confirmationAction, setConfirmationAction] = useState<ConfirmationAction | null>(null);
  const activityRecordsRef = useRef<MovedFileRecord[]>([]);

  const readLegacyLocalActivity = useCallback((uid?: string): MovedFileRecord[] => {
    if (!uid) return [];
    try {
      const raw = localStorage.getItem(`drivetidy_activity_${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw) as MovedFileRecord[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  }, []);

  const handleAuthExpired = useCallback(() => {
    clearAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice('Your Google Drive session expired. Please sign in again to continue.');
  }, []);

  const loadWorkspace = useCallback(
    async (
      accessToken: string,
      mode: 'root' | 'recent',
      preferredRootId?: string | null,
      uid?: string
    ) => {
      setIsLoadingWorkspace(true);
      setFeedError(null);
      try {
        const ws = await fetchDriveWorkspace(accessToken, mode, preferredRootId);
        setSharedDrives(ws.sharedDrives);
        setWarehouseRootId(ws.warehouseRootId);
        setWarehouseRootName(ws.warehouseRootName);
        setFolders(ws.folders);
        setFolderTree(ws.folderTree);

        if (ws.files.length === 0) {
          setAutoSortItems([]);
          setIsLoadingWorkspace(false);
          return;
        }

        const pastMoves =
          activityRecordsRef.current.length > 0
            ? activityRecordsRef.current
            : readLegacyLocalActivity(uid);

        const suggestedItems = suggestDestinationsForFiles(
          ws.files,
          ws.folders,
          ws.sharedDrives,
          ws.warehouseRootName,
          ws.sharedDriveFileSamples,
          pastMoves
        );
        setAutoSortItems(suggestedItems);
        setIsLoadingWorkspace(false);
      } catch (err: unknown) {
        if (err instanceof DriveAuthError) {
          handleAuthExpired();
        } else {
          setFeedError(err instanceof Error ? err.message : 'Failed to load Google Drive.');
        }
        setIsLoadingWorkspace(false);
      }
    },
    [handleAuthExpired, readLegacyLocalActivity]
  );

  const hydrateAndLoadWorkspace = useCallback(
    async (signedInUser: User, accessToken: string) => {
      let targetMode: 'root' | 'recent' = 'root';
      let targetRootId: string | null = null;

      try {
        const prefs = await ensureUserProfile(signedInUser, {
          preferredScanMode: 'root',
          selectedWarehouseRootId: null,
        });
        targetMode = prefs.preferredScanMode;
        targetRootId = prefs.selectedWarehouseRootId;
        setScanMode(targetMode);
        setSelectedWarehouseRootId(targetRootId);

        let records = await loadActivityRecordsFromFirestore(signedInUser.uid);

        const migratedFlagKey = `drivetidy_firestore_migrated_${signedInUser.uid}`;
        const alreadyMigrated = localStorage.getItem(migratedFlagKey) === '1';
        if (records.length === 0 && !alreadyMigrated) {
          const legacyActive = readLegacyLocalActivity(signedInUser.uid)
            .filter((r) => !r.undone)
            .slice(0, 20);
          if (legacyActive.length > 0) {
            await saveActivityRecordsToFirestore(signedInUser, legacyActive);
            records = legacyActive;
          }
          localStorage.setItem(migratedFlagKey, '1');
        }

        activityRecordsRef.current = records;
        setActivityRecords(records);
      } catch (err) {
        console.error('Failed to sync Firestore workspace state:', err);
      }

      await loadWorkspace(accessToken, targetMode, targetRootId, signedInUser.uid);
    },
    [loadWorkspace, readLegacyLocalActivity]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setPendingUser(null);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void hydrateAndLoadWorkspace(signedInUser, accessToken);
      },
      (signedInUserWithoutToken) => {
        setUser(null);
        setPendingUser(signedInUserWithoutToken ?? null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [hydrateAndLoadWorkspace]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setPendingUser(null);
      setToken(result.accessToken);
      setNeedsAuth(false);
      void hydrateAndLoadWorkspace(result.user, result.accessToken);
    } catch (err: unknown) {
      console.error('Sign in failed:', err);
      setAuthNotice(
        err instanceof Error && err.message
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setPendingUser(null);
    setToken(null);
    setNeedsAuth(true);
    activityRecordsRef.current = [];
    setActivityRecords([]);
    setAutoSortItems([]);
    setFolders([]);
    setFolderTree([]);
    setSharedDrives([]);
    setActiveView('feed');
  };

  const handleChangeScanMode = (mode: 'root' | 'recent') => {
    setScanMode(mode);
    if (user) {
      void updateUserPreferences(user, {
        preferredScanMode: mode,
        selectedWarehouseRootId,
      }).catch((err) => console.error('Failed to save scan mode preference:', err));
    }
    if (token) {
      void loadWorkspace(token, mode, selectedWarehouseRootId, user?.uid);
    }
  };

  const handleSelectWarehouseRoot = (rootId: string) => {
    setSelectedWarehouseRootId(rootId);
    if (user) {
      void updateUserPreferences(user, {
        preferredScanMode: scanMode,
        selectedWarehouseRootId: rootId,
      }).catch((err) => console.error('Failed to save Shared Drive filter preference:', err));
    }
    if (token) {
      void loadWorkspace(token, scanMode, rootId, user?.uid);
    }
  };

  const handleToggleApprove = (fileId: string) => {
    setAutoSortItems((prev) =>
      prev.map((item) =>
        item.file.id === fileId ? { ...item, approved: !item.approved } : item
      )
    );
  };

  const handleToggleSelectAll = (checked: boolean) => {
    setAutoSortItems((prev) =>
      prev.map((item) => (item.keptInMyDrive ? item : { ...item, approved: checked }))
    );
  };

  const handleUpdateDestination = (
    fileId: string,
    destinationPath: string,
    destinationFolderId: string | null,
    isNewFolder: boolean
  ) => {
    setAutoSortItems((prev) =>
      prev.map((item) =>
        item.file.id === fileId
          ? {
              ...item,
              destinationPath,
              destinationFolderId,
              isNewFolder,
              suggestionReason: isNewFolder ? 'Custom folder path' : 'Selected manually',
            }
          : item
      )
    );
  };

  const executeMoveItems = useCallback(
    async (itemsToMove: AutoSortItem[]) => {
      if (!token || !user) {
        handleAuthExpired();
        return;
      }

      let currentFolders = [...folders];
      const movedRecords: MovedFileRecord[] = [];
      let newFoldersCreatedCount = 0;

      try {
        for (const item of itemsToMove) {
          const { folderId, createdNewFolder, updatedFolders } = await ensureFolderPath(
            token,
            item.destinationPath,
            sharedDrives,
            warehouseRootId,
            currentFolders
          );
          currentFolders = updatedFolders;
          if (createdNewFolder) {
            newFoldersCreatedCount += 1;
          }

          await moveDriveFile(token, item.file.id, item.file.parents, folderId);

          movedRecords.push({
            id: `${item.file.id}-${Date.now()}`,
            fileId: item.file.id,
            fileName: item.file.name,
            category: item.file.category,
            fromLocation: item.file.currentLocation,
            originalParentIds: item.file.parents,
            destinationPath: item.destinationPath,
            destinationFolderId: folderId,
            isNewFolderCreated: createdNewFolder,
            approvedBy: user.displayName || user.email || 'You',
            timestampIso: new Date().toISOString(),
            webViewLink: item.file.webViewLink,
          });
        }

        setFolders(currentFolders);
        setFolderTree(buildSharedDriveFolderTree(currentFolders, sharedDrives));

        const movedIds = new Set(movedRecords.map((r) => r.fileId));
        setAutoSortItems((prev) => prev.filter((item) => !movedIds.has(item.file.id)));
        const nextRecords = [...movedRecords, ...activityRecords];
        activityRecordsRef.current = nextRecords;
        setActivityRecords(nextRecords);
        await saveActivityRecordsToFirestore(user, movedRecords);
        setLastMovedBatch({ movedFiles: movedRecords, newFoldersCreatedCount });
        setActiveView('confirmation');
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleAuthExpired();
        }
        throw err;
      }
    },
    [
      token,
      user,
      folders,
      sharedDrives,
      warehouseRootId,
      activityRecords,
      handleAuthExpired,
    ]
  );

  const requestMoveItems = (itemsToMove: AutoSortItem[]) => {
    if (itemsToMove.length === 0) return;
    const newFoldersCount = itemsToMove.filter((i) => i.isNewFolder).length;
    setConfirmationAction({
      title: `Move ${itemsToMove.length} ${itemsToMove.length === 1 ? 'file' : 'files'} in Google Drive?`,
      description:
        newFoldersCount > 0
          ? `This will move the selected files and create ${newFoldersCount} new Warehouse ${
              newFoldersCount === 1 ? 'folder' : 'folders'
            } in your Google Drive.`
          : 'This will relocate the selected files into their destination Warehouse folders in your Google Drive.',
      confirmLabel: `Confirm Move (${itemsToMove.length})`,
      items: itemsToMove.map((i) => ({
        name: i.file.name,
        detail: i.destinationPath,
        isNewFolder: i.isNewFolder,
      })),
      onConfirm: () => executeMoveItems(itemsToMove),
    });
  };

  const handleRequestMoveApproved = () => {
    const approved = autoSortItems.filter((i) => i.approved && !i.keptInMyDrive);
    requestMoveItems(approved);
  };

  const handleApproveAndMoveSingle = (fileId: string) => {
    const target = autoSortItems.find((i) => i.file.id === fileId);
    if (!target) return;
    requestMoveItems([{ ...target, approved: true }]);
  };

  const handleLeaveUnapproved = (fileId: string) => {
    setAutoSortItems((prev) =>
      prev.map((i) =>
        i.file.id === fileId ? { ...i, approved: false, keptInMyDrive: false } : i
      )
    );
    setActiveView('feed');
  };

  const handleKeepInMyDrive = (fileId: string) => {
    setAutoSortItems((prev) =>
      prev.map((i) => (i.file.id === fileId ? { ...i, approved: false, keptInMyDrive: true } : i))
    );
  };

  const handleRequestManualMove = (fileId: string, folder: DriveFolderItem) => {
    const item = autoSortItems.find((i) => i.file.id === fileId);
    if (!item) return;
    requestMoveItems([
      {
        ...item,
        approved: true,
        destinationPath: folder.path,
        destinationFolderId: folder.id,
        isNewFolder: false,
      },
    ]);
  };

  const handleCreateFolderInManual = async (
    folderName: string,
    parentFolderId: string
  ): Promise<DriveFolderItem> => {
    if (!token) {
      handleAuthExpired();
      throw new Error('Authentication required.');
    }
    const created = await createDriveFolder(token, folderName, parentFolderId);
    const parentFolder = folders.find((f) => f.id === parentFolderId);
    const driveId = parentFolder?.driveId ?? warehouseRootId ?? '';
    const newPath = parentFolder
      ? `${parentFolder.path} / ${created.name}`
      : `${warehouseRootName} / ${created.name}`;

    const newItem: DriveFolderItem = {
      id: created.id,
      name: created.name,
      parents: [parentFolderId],
      driveId,
      path: newPath,
      isSharedDriveRoot: false,
    };
    const nextFolders = [...folders, newItem].sort((a, b) => a.path.localeCompare(b.path));
    setFolders(nextFolders);
    setFolderTree(buildSharedDriveFolderTree(nextFolders, sharedDrives));
    return newItem;
  };

  const executeUndoRecords = useCallback(
    async (recordsToUndo: MovedFileRecord[]) => {
      if (!token) {
        handleAuthExpired();
        return;
      }
      try {
        for (const rec of recordsToUndo) {
          await undoMoveDriveFile(
            token,
            rec.fileId,
            rec.destinationFolderId,
            rec.originalParentIds
          );
        }
        const undoneIds = new Set(recordsToUndo.map((r) => r.id));
        const nextRecords = activityRecords.map((r) =>
          undoneIds.has(r.id) ? { ...r, undone: true } : r
        );
        activityRecordsRef.current = nextRecords;
        setActivityRecords(nextRecords);
        if (user?.uid) {
          await Promise.all(
            recordsToUndo.map((r) => markActivityRecordUndoneInFirestore(user.uid, r.id))
          );
        }
        await loadWorkspace(token, scanMode, selectedWarehouseRootId, user?.uid);
        setActiveView('feed');
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleAuthExpired();
        }
        throw err;
      }
    },
    [
      token,
      user?.uid,
      activityRecords,
      loadWorkspace,
      scanMode,
      selectedWarehouseRootId,
      handleAuthExpired,
    ]
  );

  const handleUndoRecord = (record: MovedFileRecord) => {
    setConfirmationAction({
      title: `Undo move for "${record.fileName}"?`,
      description: `This will move the file back to "${record.fromLocation}" in your Google Drive.`,
      confirmLabel: 'Confirm Undo',
      items: [{ name: record.fileName, detail: `Return to ${record.fromLocation}` }],
      onConfirm: () => executeUndoRecords([record]),
    });
  };

  const handleUndoBatch = (batch: MovedBatchSummary) => {
    setConfirmationAction({
      title: `Undo ${batch.movedFiles.length} moved ${
        batch.movedFiles.length === 1 ? 'file' : 'files'
      }?`,
      description: 'Each file will be moved back to its previous Google Drive location.',
      confirmLabel: `Confirm Undo (${batch.movedFiles.length})`,
      items: batch.movedFiles.map((m) => ({
        name: m.fileName,
        detail: `Return to ${m.fromLocation}`,
      })),
      onConfirm: () => executeUndoRecords(batch.movedFiles),
    });
  };

  const unapprovedItems = useMemo(
    () => autoSortItems.filter((i) => !i.approved && !i.keptInMyDrive),
    [autoSortItems]
  );

  const reviewItem = useMemo(
    () => autoSortItems.find((i) => i.file.id === reviewFileId) ?? null,
    [autoSortItems, reviewFileId]
  );

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen w-full bg-surface-container-low flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-on-primary">
          <span className="material-symbols-outlined text-[22px] animate-spin" aria-hidden="true">
            progress_activity
          </span>
        </div>
        <p className="font-body text-[14px] text-on-surface-variant">
          Checking Google Drive connection…
        </p>
      </div>
    );
  }

  if (needsAuth || !user || !token) {
    return (
      <SignInScreen
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
        pendingUser={pendingUser}
      />
    );
  }

  return (
    <>
      <AppShell
        user={user}
        activeView={activeView}
        onNavigate={setActiveView}
        unapprovedCount={unapprovedItems.length}
        warehouseRootName={warehouseRootName}
        sharedDrives={sharedDrives}
        selectedWarehouseRootId={selectedWarehouseRootId}
        onSelectWarehouseRoot={handleSelectWarehouseRoot}
        onSignOut={handleSignOut}
      >
        {activeView === 'feed' && (
          <AutoSortFeed
            items={autoSortItems}
            folders={folders}
            sharedDrivesCount={sharedDrives.length}
            warehouseRootName={warehouseRootName}
            isLoading={isLoadingWorkspace}
            isSuggesting={isSuggesting}
            scanMode={scanMode}
            errorMessage={feedError}
            onChangeScanMode={handleChangeScanMode}
            onRefresh={() => void loadWorkspace(token, scanMode, selectedWarehouseRootId, user.uid)}
            onToggleApprove={handleToggleApprove}
            onToggleSelectAll={handleToggleSelectAll}
            onUpdateDestination={handleUpdateDestination}
            onReviewFile={(fileId) => {
              setReviewFileId(fileId);
              setActiveView('preview');
            }}
            onRequestMoveApproved={handleRequestMoveApproved}
          />
        )}

        {activeView === 'preview' && reviewItem && (
          <FileReviewPreview
            item={reviewItem}
            folders={folders}
            accessToken={token}
            onBack={() => setActiveView('feed')}
            onUpdateDestination={handleUpdateDestination}
            onApproveAndMove={handleApproveAndMoveSingle}
            onLeaveUnapproved={handleLeaveUnapproved}
          />
        )}

        {activeView === 'preview' && !reviewItem && (
          <div className="max-w-xl mx-auto py-16 text-center flex flex-col items-center gap-3">
            <p className="font-body text-[14px] text-on-surface-variant">
              This file is no longer in the queue.
            </p>
            <button
              type="button"
              onClick={() => setActiveView('feed')}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label text-[14px] font-medium cursor-pointer"
            >
              Back to Auto-Sort Feed
            </button>
          </div>
        )}

        {activeView === 'confirmation' && lastMovedBatch && (
          <MoveConfirmation
            batch={lastMovedBatch}
            unapprovedItems={unapprovedItems}
            onUndoBatch={handleUndoBatch}
            onViewActivityLog={() => setActiveView('activity')}
            onReviewUnapproved={() => setActiveView('manual')}
            onBackToFeed={() => setActiveView('feed')}
          />
        )}

        {activeView === 'activity' && (
          <ActivityLog
            records={activityRecords}
            onUndoRecord={handleUndoRecord}
            onGoToFeed={() => setActiveView('feed')}
          />
        )}

        {activeView === 'manual' && (
          <ManualOrganize
            unapprovedItems={unapprovedItems}
            folderTree={folderTree}
            folders={folders}
            sharedDrives={sharedDrives}
            warehouseRootName={warehouseRootName}
            onReviewFile={(fileId) => {
              setReviewFileId(fileId);
              setActiveView('preview');
            }}
            onKeepInMyDrive={handleKeepInMyDrive}
            onRequestMoveToFolder={handleRequestManualMove}
            onCreateFolder={handleCreateFolderInManual}
            onGoToFeed={() => setActiveView('feed')}
          />
        )}
      </AppShell>

      <ConfirmMoveModal
        action={confirmationAction}
        onClose={() => setConfirmationAction(null)}
      />
    </>
  );
}
