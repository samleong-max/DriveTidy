import type {
  DriveFileItem,
  DriveFolderItem,
  DriveFolderTreeNode,
  DriveSharedDrive,
  FileCategory,
  FilePreviewContent,
  SharedDriveFileSample,
} from '../types';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';

export class DriveAuthError extends Error {
  constructor(message = 'Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

async function driveFetch(url: string, token: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  return res;
}

export function classifyMimeType(mimeType: string, name: string): FileCategory {
  const lower = name.toLowerCase();
  if (
    mimeType === 'application/vnd.google-apps.spreadsheet' ||
    mimeType.includes('spreadsheet') ||
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls') ||
    lower.endsWith('.csv')
  ) {
    return 'sheets';
  }
  if (
    mimeType === 'application/vnd.google-apps.presentation' ||
    mimeType.includes('presentation') ||
    lower.endsWith('.pptx') ||
    lower.endsWith('.ppt')
  ) {
    return 'slides';
  }
  if (
    mimeType === 'application/vnd.google-apps.document' ||
    mimeType.includes('wordprocessing') ||
    mimeType === 'text/plain' ||
    lower.endsWith('.docx') ||
    lower.endsWith('.doc') ||
    lower.endsWith('.txt') ||
    lower.endsWith('.md')
  ) {
    return 'docs';
  }
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) {
    return 'pdf';
  }
  if (mimeType.startsWith('image/')) {
    return 'image';
  }
  return 'other';
}

export function formatDriveTimestamp(iso?: string): string {
  if (!iso) return 'Recently';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (isToday) return `Today, ${timeStr}`;
  if (isYesterday) return `Yesterday, ${timeStr}`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  parents?: string[];
  driveId?: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  thumbnailLink?: string;
  owners?: Array<{ displayName?: string; emailAddress?: string }>;
  lastModifyingUser?: { displayName?: string; emailAddress?: string };
}

export async function listSharedDrives(token: string): Promise<DriveSharedDrive[]> {
  const drives: DriveSharedDrive[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      pageSize: '50',
      fields: 'nextPageToken,drives(id,name)',
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const res = await driveFetch(`${DRIVE_API}/drives?${params.toString()}`, token);
    if (!res.ok) {
      return drives;
    }
    const data = (await res.json()) as {
      nextPageToken?: string;
      drives?: Array<{ id: string; name: string }>;
    };
    for (const d of data.drives ?? []) {
      drives.push({ id: d.id, name: d.name });
    }
    pageToken = data.nextPageToken;
  } while (pageToken && drives.length < 100);

  return drives;
}

async function listFoldersInSharedDrive(
  token: string,
  drive: DriveSharedDrive
): Promise<RawDriveFile[]> {
  const folders: RawDriveFile[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      corpora: 'drive',
      driveId: drive.id,
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
      q: "mimeType = 'application/vnd.google-apps.folder' and trashed = false",
      fields: 'nextPageToken,files(id,name,parents,driveId)',
      pageSize: '250',
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const res = await driveFetch(`${DRIVE_API}/files?${params.toString()}`, token);
    if (!res.ok) {
      break;
    }
    const json = (await res.json()) as { nextPageToken?: string; files?: RawDriveFile[] };
    for (const f of json.files ?? []) {
      folders.push({ ...f, driveId: f.driveId || drive.id });
    }
    pageToken = json.nextPageToken;
  } while (pageToken && folders.length < 1000);

  return folders;
}

async function listSampleFilesInSharedDrive(
  token: string,
  drive: DriveSharedDrive
): Promise<SharedDriveFileSample[]> {
  const params = new URLSearchParams({
    corpora: 'drive',
    driveId: drive.id,
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
    q: "mimeType != 'application/vnd.google-apps.folder' and trashed = false",
    fields: 'files(name,mimeType,parents,driveId)',
    pageSize: '200',
    orderBy: 'modifiedTime desc',
  });

  const res = await driveFetch(`${DRIVE_API}/files?${params.toString()}`, token);
  if (!res.ok) {
    return [];
  }

  const json = (await res.json()) as {
    files?: Array<{
      name: string;
      mimeType: string;
      parents?: string[];
      driveId?: string;
    }>;
  };

  const samples: SharedDriveFileSample[] = [];
  for (const f of json.files ?? []) {
    const parentId = f.parents?.[0];
    if (!parentId) continue;
    samples.push({
      name: f.name,
      mimeType: f.mimeType,
      category: classifyMimeType(f.mimeType, f.name),
      parentId,
      driveId: f.driveId || drive.id,
    });
  }
  return samples;
}

export function buildSharedDriveFolderTree(
  folders: DriveFolderItem[],
  sharedDrives: DriveSharedDrive[]
): DriveFolderTreeNode[] {
  const driveIds = new Set(sharedDrives.map((d) => d.id));
  const nodeMap = new Map<string, DriveFolderTreeNode>();

  for (const f of folders) {
    nodeMap.set(f.id, {
      id: f.id,
      name: f.name,
      path: f.path,
      driveId: f.driveId,
      isSharedDriveRoot: f.isSharedDriveRoot,
      children: [],
    });
  }

  const roots: DriveFolderTreeNode[] = [];
  for (const f of folders) {
    const node = nodeMap.get(f.id)!;
    if (f.isSharedDriveRoot) {
      roots.push(node);
      continue;
    }
    const parentId = f.parents[0];
    if (parentId && nodeMap.has(parentId)) {
      nodeMap.get(parentId)!.children.push(node);
    } else if (driveIds.has(f.driveId) && nodeMap.has(f.driveId)) {
      nodeMap.get(f.driveId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortTree = (nodes: DriveFolderTreeNode[]) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name));
    for (const n of nodes) {
      if (n.children.length > 0) sortTree(n.children);
    }
  };
  sortTree(roots);

  return roots;
}

export async function fetchDriveWorkspace(
  token: string,
  scanMode: 'root' | 'recent',
  selectedDriveFilterId?: string | null
): Promise<{
  sharedDrives: DriveSharedDrive[];
  warehouseRootId: string | null;
  warehouseRootName: string;
  folders: DriveFolderItem[];
  folderTree: DriveFolderTreeNode[];
  files: DriveFileItem[];
  sharedDriveFileSamples: SharedDriveFileSample[];
}> {
  const sharedDrives = await listSharedDrives(token);
  const driveNameById = new Map<string, string>(sharedDrives.map((d) => [d.id, d.name]));

  // Scope destination Shared Drives based on selector ("all" or specific Shared Drive)
  const targetDrives =
    selectedDriveFilterId &&
    selectedDriveFilterId !== 'all-shared-drives' &&
    driveNameById.has(selectedDriveFilterId)
      ? sharedDrives.filter((d) => d.id === selectedDriveFilterId)
      : sharedDrives;

  const warehouseRootId = targetDrives[0]?.id ?? null;
  const warehouseRootName =
    targetDrives.length === 1 ? targetDrives[0].name : targetDrives[0]?.name ?? 'Shared Drives';

  // Fetch all folders and recent organized file samples strictly within accessible Shared Drives
  const [perDriveRawFolders, perDriveSampleFiles] = await Promise.all([
    Promise.all(targetDrives.map((drive) => listFoldersInSharedDrive(token, drive))),
    Promise.all(targetDrives.map((drive) => listSampleFilesInSharedDrive(token, drive))),
  ]);
  const rawSharedFolders = perDriveRawFolders.flat();
  const sharedDriveFileSamples = perDriveSampleFiles.flat();
  const folderById = new Map<string, RawDriveFile>(rawSharedFolders.map((f) => [f.id, f]));

  const buildSharedFolderPath = (folder: RawDriveFile): string => {
    const driveId = folder.driveId || '';
    const driveName = driveNameById.get(driveId) || 'Shared Drive';
    const parts: string[] = [];
    let current: RawDriveFile | undefined = folder;
    let guard = 0;

    while (current && guard < 15) {
      guard += 1;
      parts.unshift(current.name);
      const nextParentId = current.parents?.[0];
      if (!nextParentId || nextParentId === driveId) {
        break;
      }
      current = folderById.get(nextParentId);
    }

    return `${driveName} / ${parts.join(' / ')}`;
  };

  // Include Shared Drive roots (so users can route directly to a Shared Drive or create top-level folders inside it)
  // plus every subfolder inside accessible Shared Drives
  const folders: DriveFolderItem[] = [];
  for (const d of targetDrives) {
    folders.push({
      id: d.id,
      name: d.name,
      parents: [],
      driveId: d.id,
      path: d.name,
      isSharedDriveRoot: true,
    });
  }

  for (const rf of rawSharedFolders) {
    if (!rf.driveId || !driveNameById.has(rf.driveId)) continue;
    folders.push({
      id: rf.id,
      name: rf.name,
      parents: rf.parents ?? [],
      driveId: rf.driveId,
      path: buildSharedFolderPath(rf),
      isSharedDriveRoot: false,
    });
  }

  folders.sort((a, b) => a.path.localeCompare(b.path));
  const folderTree = buildSharedDriveFolderTree(folders, targetDrives);

  // Fetch My Drive folder names solely to display accurate "Current Location" labels for My Drive files
  const myDriveFolderParams = new URLSearchParams({
    corpora: 'user',
    q: "mimeType = 'application/vnd.google-apps.folder' and trashed = false and 'me' in owners",
    fields: 'files(id,name)',
    pageSize: '250',
  });
  const myDriveFolderMap = new Map<string, string>();
  const myDriveFolderRes = await driveFetch(
    `${DRIVE_API}/files?${myDriveFolderParams.toString()}`,
    token
  );
  if (myDriveFolderRes.ok) {
    const myDriveFolderJson = (await myDriveFolderRes.json()) as {
      files?: Array<{ id: string; name: string }>;
    };
    for (const mf of myDriveFolderJson.files ?? []) {
      myDriveFolderMap.set(mf.id, mf.name);
    }
  }

  // Scan source files strictly within the user's My Drive:
  // - In "root" mode: loose files in My Drive root ('root' in parents)
  // - In "recent" mode: recent files owned by the user inside My Drive
  const query =
    scanMode === 'root'
      ? "mimeType != 'application/vnd.google-apps.folder' and trashed = false and 'root' in parents"
      : "mimeType != 'application/vnd.google-apps.folder' and trashed = false and 'me' in owners";

  const fileParams = new URLSearchParams({
    corpora: 'user',
    q: query,
    fields:
      'files(id,name,mimeType,parents,driveId,modifiedTime,size,webViewLink,thumbnailLink,owners(displayName,emailAddress),lastModifyingUser(displayName))',
    pageSize: scanMode === 'root' ? '60' : '50',
    orderBy: 'modifiedTime desc',
  });

  const fileRes = await driveFetch(`${DRIVE_API}/files?${fileParams.toString()}`, token);
  if (!fileRes.ok) {
    const errText = await fileRes.text();
    throw new Error(`Unable to scan My Drive files (${fileRes.status}): ${errText}`);
  }
  const fileJson = (await fileRes.json()) as { files?: RawDriveFile[] };
  const rawFiles = fileJson.files ?? [];

  const files: DriveFileItem[] = [];

  for (const rf of rawFiles) {
    const parents = rf.parents ?? [];

    // Ensure source files belong strictly to the user's My Drive (never Shared Drives or unplaced Shared-with-me items)
    if (rf.driveId || parents.length === 0) {
      continue;
    }

    const ownerName =
      rf.owners?.[0]?.displayName ||
      rf.lastModifyingUser?.displayName ||
      rf.owners?.[0]?.emailAddress ||
      'You';

    const parentFolderName = parents[0] ? myDriveFolderMap.get(parents[0]) : undefined;
    const currentLocation = parentFolderName ? `My Drive / ${parentFolderName}` : 'My Drive';

    files.push({
      id: rf.id,
      name: rf.name,
      mimeType: rf.mimeType,
      category: classifyMimeType(rf.mimeType, rf.name),
      parents,
      driveId: rf.driveId,
      currentLocation,
      ownerName,
      modifiedTime: rf.modifiedTime ?? '',
      formattedModifiedTime: formatDriveTimestamp(rf.modifiedTime),
      sizeBytes: rf.size ? Number(rf.size) : undefined,
      webViewLink: rf.webViewLink ?? `https://drive.google.com/file/d/${rf.id}/view`,
      thumbnailLink: rf.thumbnailLink,
    });
  }

  return {
    sharedDrives,
    warehouseRootId,
    warehouseRootName,
    folders,
    folderTree,
    files,
    sharedDriveFileSamples,
  };
}

export async function fetchFilePreview(
  token: string,
  file: DriveFileItem
): Promise<FilePreviewContent> {
  const embedUrl = `https://drive.google.com/file/d/${file.id}/preview`;

  try {
    if (file.mimeType === 'application/vnd.google-apps.presentation') {
      const res = await driveFetch(
        `${DRIVE_API}/files/${file.id}/export?mimeType=text/plain`,
        token
      );
      if (res.ok) {
        const text = await res.text();
        const chunks = text
          .split(/\n{2,}/)
          .map((c) => c.trim())
          .filter(Boolean);
        const slides = [];
        for (let i = 0; i < Math.max(1, Math.min(chunks.length, 6)); i += 1) {
          const lines = (chunks[i] || file.name)
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
          slides.push({
            index: i + 1,
            title: lines[0] || `Slide ${i + 1}`,
            subtitle: lines[1],
            bullets: lines.slice(2, 6),
          });
        }
        return { kind: 'slides', slides, embedUrl };
      }
    }

    if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
      const res = await driveFetch(
        `${DRIVE_API}/files/${file.id}/export?mimeType=text/csv`,
        token
      );
      if (res.ok) {
        const csv = await res.text();
        const rows = csv
          .split(/\r?\n/)
          .filter(Boolean)
          .slice(0, 15)
          .map((line) => line.split(',').slice(0, 6).map((cell) => cell.replace(/^"|"$/g, '')));
        return { kind: 'sheet', sheetRows: rows, embedUrl };
      }
    }

    if (file.mimeType === 'application/vnd.google-apps.document') {
      const res = await driveFetch(
        `${DRIVE_API}/files/${file.id}/export?mimeType=text/plain`,
        token
      );
      if (res.ok) {
        const text = await res.text();
        const paragraphs = text
          .split(/\r?\n/)
          .map((p) => p.trim())
          .filter(Boolean)
          .slice(0, 24);
        return { kind: 'doc', docParagraphs: paragraphs, embedUrl };
      }
    }

    if (
      file.mimeType === 'text/plain' ||
      file.mimeType === 'text/csv' ||
      file.mimeType === 'application/json'
    ) {
      const res = await driveFetch(`${DRIVE_API}/files/${file.id}?alt=media`, token);
      if (res.ok) {
        const text = (await res.text()).slice(0, 12000);
        if (file.mimeType === 'text/csv') {
          const rows = text
            .split(/\r?\n/)
            .filter(Boolean)
            .slice(0, 15)
            .map((line) => line.split(',').slice(0, 6));
          return { kind: 'sheet', sheetRows: rows, embedUrl };
        }
        return {
          kind: 'doc',
          docParagraphs: text.split(/\r?\n/).filter(Boolean).slice(0, 24),
          embedUrl,
        };
      }
    }

    if (file.mimeType.startsWith('image/')) {
      const res = await driveFetch(`${DRIVE_API}/files/${file.id}?alt=media`, token);
      if (res.ok) {
        const blob = await res.blob();
        const imageUrl = URL.createObjectURL(blob);
        return { kind: 'image', imageUrl, embedUrl };
      }
    }
  } catch (err) {
    if (err instanceof DriveAuthError) throw err;
  }

  return { kind: 'embed', embedUrl };
}

export async function createDriveFolder(
  token: string,
  name: string,
  parentId: string
): Promise<{ id: string; name: string; driveId?: string }> {
  const metadata = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
    parents: [parentId],
  };

  const res = await driveFetch(
    `${DRIVE_API}/files?supportsAllDrives=true&fields=id,name,driveId`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metadata),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create folder "${name}": ${errText}`);
  }
  return (await res.json()) as { id: string; name: string; driveId?: string };
}

export async function ensureFolderPath(
  token: string,
  fullPath: string,
  sharedDrives: DriveSharedDrive[],
  defaultSharedDriveId: string | null,
  existingFolders: DriveFolderItem[]
): Promise<{ folderId: string; createdNewFolder: boolean; updatedFolders: DriveFolderItem[] }> {
  if (sharedDrives.length === 0) {
    throw new Error('No Shared Drives are accessible on this Google account.');
  }

  const normalized = fullPath
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (normalized.length === 0) {
    throw new Error('Destination folder path cannot be empty.');
  }

  // Check if exact path already exists inside Shared Drives
  const canonicalPath = normalized.join(' / ');
  const exact = existingFolders.find(
    (f) => f.path.toLowerCase() === canonicalPath.toLowerCase()
  );
  if (exact) {
    return { folderId: exact.id, createdNewFolder: false, updatedFolders: existingFolders };
  }

  // Match first segment against any accessible Shared Drive name; otherwise default to active Shared Drive
  const matchedDrive =
    sharedDrives.find((d) => d.name.toLowerCase() === normalized[0].toLowerCase()) ??
    sharedDrives.find((d) => d.id === defaultSharedDriveId) ??
    sharedDrives[0];

  const startIndex =
    matchedDrive.name.toLowerCase() === normalized[0].toLowerCase() ? 1 : 0;

  const localFolders = [...existingFolders];
  let currentParentId = matchedDrive.id;
  let runningPath = matchedDrive.name;
  let createdNewFolder = false;

  for (let i = startIndex; i < normalized.length; i += 1) {
    const segment = normalized[i];
    runningPath = `${runningPath} / ${segment}`;

    const existing = localFolders.find(
      (f) => f.path.toLowerCase() === runningPath.toLowerCase()
    );
    if (existing) {
      currentParentId = existing.id;
      continue;
    }

    // Query within the specific Shared Drive to avoid duplicate folders
    const q = `mimeType = 'application/vnd.google-apps.folder' and trashed = false and name = '${segment.replace(/'/g, "\\'")}' and '${currentParentId}' in parents`;
    const checkParams = new URLSearchParams({
      corpora: 'drive',
      driveId: matchedDrive.id,
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
      q,
      fields: 'files(id,name,parents,driveId)',
    });
    const checkRes = await driveFetch(`${DRIVE_API}/files?${checkParams.toString()}`, token);
    let foundId: string | null = null;
    if (checkRes.ok) {
      const checkJson = (await checkRes.json()) as { files?: RawDriveFile[] };
      if (checkJson.files && checkJson.files.length > 0) {
        foundId = checkJson.files[0].id;
      }
    }

    if (!foundId) {
      const created = await createDriveFolder(token, segment, currentParentId);
      foundId = created.id;
      createdNewFolder = true;
      localFolders.push({
        id: foundId,
        name: segment,
        parents: [currentParentId],
        driveId: matchedDrive.id,
        path: runningPath,
        isSharedDriveRoot: false,
      });
    }
    currentParentId = foundId;
  }

  return { folderId: currentParentId, createdNewFolder, updatedFolders: localFolders };
}

export async function moveDriveFile(
  token: string,
  fileId: string,
  previousParentIds: string[],
  targetFolderId: string
): Promise<void> {
  const params = new URLSearchParams({
    addParents: targetFolderId,
    supportsAllDrives: 'true',
    fields: 'id,parents',
  });
  if (previousParentIds.length > 0) {
    params.set('removeParents', previousParentIds.join(','));
  }

  const res = await driveFetch(`${DRIVE_API}/files/${fileId}?${params.toString()}`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to move file in Google Drive (${res.status}): ${errText}`);
  }
}

export async function undoMoveDriveFile(
  token: string,
  fileId: string,
  currentFolderId: string,
  originalParentIds: string[]
): Promise<void> {
  const targetParents = originalParentIds.length > 0 ? originalParentIds.join(',') : 'root';
  const params = new URLSearchParams({
    addParents: targetParents,
    removeParents: currentFolderId,
    supportsAllDrives: 'true',
    fields: 'id,parents',
  });

  const res = await driveFetch(`${DRIVE_API}/files/${fileId}?${params.toString()}`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to undo file move (${res.status}): ${errText}`);
  }
}
