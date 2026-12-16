import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { FileCategory, MovedFileRecord } from '../types';
import { auth, db } from './firebaseClient';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
const MAX_LENGTH = {
  id: 128,
  email: 254,
  displayName: 120,
  fileName: 260,
  fromLocation: 300,
  destinationPath: 500,
  approvedBy: 120,
  timestampIso: 40,
  webViewLink: 512,
  parentIds: 10,
} as const;

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_CATEGORIES = new Set<FileCategory>([
  'sheets',
  'slides',
  'docs',
  'pdf',
  'image',
  'other',
]);

function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, MAX_LENGTH.id);
  if (cleaned.length > 0 && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}`.slice(0, MAX_LENGTH.id);
}

function clampString(value: string | undefined, fallback: string, maxLen: number): string {
  const trimmed = (value ?? '').trim();
  const nonEmpty = trimmed.length > 0 ? trimmed : fallback;
  return nonEmpty.slice(0, maxLen);
}

function sanitizeWebViewLink(raw: string | undefined, fileId: string): string {
  const candidate = (raw ?? '').trim();
  if (candidate.startsWith('https://') && candidate.length >= 8) {
    return candidate.slice(0, MAX_LENGTH.webViewLink);
  }
  return `https://drive.google.com/file/d/${sanitizeId(fileId, 'file')}/view`.slice(
    0,
    MAX_LENGTH.webViewLink
  );
}

function sanitizeWarehouseRootId(raw: string | null | undefined): string {
  if (!raw) return '';
  if (raw === 'all-shared-drives') return 'all-shared-drives';
  if (VALID_ID_REGEX.test(raw) && raw.length <= MAX_LENGTH.id) return raw;
  return '';
}

export interface PersistedUserPreferences {
  preferredScanMode: 'root' | 'recent';
  selectedWarehouseRootId: string | null;
}

export async function ensureUserProfile(
  user: User,
  defaults: PersistedUserPreferences
): Promise<PersistedUserPreferences> {
  const uid = auth.currentUser?.uid;
  if (!uid || uid !== user.uid) {
    return defaults;
  }
  const safeUid = sanitizeId(uid, 'user');
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const mode = data.preferredScanMode === 'recent' ? 'recent' : 'root';
      const rootRaw =
        typeof data.selectedWarehouseRootId === 'string' && data.selectedWarehouseRootId.length > 0
          ? data.selectedWarehouseRootId
          : null;
      return {
        preferredScanMode: mode,
        selectedWarehouseRootId: rootRaw,
      };
    }

    const email = clampString(user.email ?? undefined, 'user@example.com', MAX_LENGTH.email);
    const displayName = clampString(
      user.displayName ?? user.email ?? undefined,
      'DriveTidy User',
      MAX_LENGTH.displayName
    );
    const selectedRoot = sanitizeWarehouseRootId(defaults.selectedWarehouseRootId);

    await setDoc(ref, {
      ownerId: safeUid,
      email,
      displayName,
      preferredScanMode: defaults.preferredScanMode,
      selectedWarehouseRootId: selectedRoot,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return defaults;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  user: User,
  prefs: PersistedUserPreferences
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || uid !== user.uid) return;
  const safeUid = sanitizeId(uid, 'user');
  const path = `users/${safeUid}`;
  const ref = doc(db, 'users', safeUid);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await ensureUserProfile(user, prefs);
      return;
    }
    const existing = snap.data();
    const nextRoot = sanitizeWarehouseRootId(prefs.selectedWarehouseRootId);
    const nextDisplayName = clampString(
      user.displayName ?? user.email ?? undefined,
      'DriveTidy User',
      MAX_LENGTH.displayName
    );

    if (
      existing.preferredScanMode === prefs.preferredScanMode &&
      existing.selectedWarehouseRootId === nextRoot &&
      existing.displayName === nextDisplayName
    ) {
      return;
    }

    await updateDoc(ref, {
      displayName: nextDisplayName,
      preferredScanMode: prefs.preferredScanMode,
      selectedWarehouseRootId: nextRoot,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadActivityRecordsFromFirestore(uid: string): Promise<MovedFileRecord[]> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid || currentUid !== uid) return [];

  const safeUid = sanitizeId(uid, 'user');
  const path = `users/${safeUid}/activityRecords`;

  try {
    const q = query(
      collection(db, 'users', safeUid, 'activityRecords'),
      where('ownerId', '==', safeUid),
      limit(200)
    );
    const snapshot = await getDocs(q);
    const records: MovedFileRecord[] = snapshot.docs.map((d) => {
      const data = d.data();
      const cat = VALID_CATEGORIES.has(data.category as FileCategory)
        ? (data.category as FileCategory)
        : 'other';

      return {
        id: d.id,
        fileId: typeof data.fileId === 'string' ? data.fileId : d.id,
        fileName: typeof data.fileName === 'string' ? data.fileName : 'Untitled',
        category: cat,
        fromLocation: typeof data.fromLocation === 'string' ? data.fromLocation : 'My Drive',
        originalParentIds: Array.isArray(data.originalParentIds)
          ? data.originalParentIds.filter((p): p is string => typeof p === 'string')
          : [],
        destinationPath:
          typeof data.destinationPath === 'string' ? data.destinationPath : 'Shared Drive',
        destinationFolderId:
          typeof data.destinationFolderId === 'string' ? data.destinationFolderId : '',
        isNewFolderCreated: Boolean(data.isNewFolderCreated),
        approvedBy: typeof data.approvedBy === 'string' ? data.approvedBy : 'You',
        timestampIso:
          typeof data.timestampIso === 'string' ? data.timestampIso : new Date().toISOString(),
        webViewLink: typeof data.webViewLink === 'string' ? data.webViewLink : '',
        undone: Boolean(data.undone),
      };
    });

    records.sort((a, b) => b.timestampIso.localeCompare(a.timestampIso));
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveActivityRecordsToFirestore(
  user: User,
  records: MovedFileRecord[]
): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid || currentUid !== user.uid || records.length === 0) return;

  const safeUid = sanitizeId(user.uid, 'user');
  const collectionPath = `users/${safeUid}/activityRecords`;

  // Ensure parent user document exists first (Master Gate invariant)
  await ensureUserProfile(user, {
    preferredScanMode: 'root',
    selectedWarehouseRootId: null,
  });

  try {
    const batch = writeBatch(db);
    for (const rec of records.slice(0, 50)) {
      const safeRecordId = sanitizeId(rec.id, 'rec');
      const safeFileId = sanitizeId(rec.fileId, 'file');
      const safeDestFolderId = sanitizeId(rec.destinationFolderId, 'folder');
      const safeParentIds = rec.originalParentIds
        .map((p) => sanitizeId(p, 'parent'))
        .slice(0, MAX_LENGTH.parentIds);

      const ref = doc(db, 'users', safeUid, 'activityRecords', safeRecordId);
      batch.set(ref, {
        ownerId: safeUid,
        fileId: safeFileId,
        fileName: clampString(rec.fileName, 'Untitled', MAX_LENGTH.fileName),
        category: VALID_CATEGORIES.has(rec.category) ? rec.category : 'other',
        fromLocation: clampString(rec.fromLocation, 'My Drive', MAX_LENGTH.fromLocation),
        originalParentIds: safeParentIds,
        destinationPath: clampString(
          rec.destinationPath,
          'Shared Drive',
          MAX_LENGTH.destinationPath
        ),
        destinationFolderId: safeDestFolderId,
        isNewFolderCreated: Boolean(rec.isNewFolderCreated),
        approvedBy: clampString(rec.approvedBy, 'You', MAX_LENGTH.approvedBy),
        timestampIso: clampString(
          rec.timestampIso,
          new Date().toISOString(),
          MAX_LENGTH.timestampIso
        ),
        webViewLink: sanitizeWebViewLink(rec.webViewLink, safeFileId),
        undone: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionPath);
  }
}

export async function markActivityRecordUndoneInFirestore(
  uid: string,
  recordId: string
): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid || currentUid !== uid) return;

  const safeUid = sanitizeId(uid, 'user');
  const safeRecordId = sanitizeId(recordId, 'rec');
  const path = `users/${safeUid}/activityRecords/${safeRecordId}`;
  const ref = doc(db, 'users', safeUid, 'activityRecords', safeRecordId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    if (snap.data().undone === true) return;

    await updateDoc(ref, {
      undone: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
