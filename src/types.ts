export type AppView = 'feed' | 'preview' | 'confirmation' | 'activity' | 'manual';

export type FileCategory = 'sheets' | 'slides' | 'docs' | 'pdf' | 'image' | 'other';

export interface DriveSharedDrive {
  id: string;
  name: string;
}

export interface DriveFolderItem {
  id: string;
  name: string;
  parents: string[];
  driveId: string;
  path: string;
  isSharedDriveRoot?: boolean;
}

export interface DriveFolderTreeNode {
  id: string;
  name: string;
  path: string;
  driveId: string;
  isSharedDriveRoot?: boolean;
  children: DriveFolderTreeNode[];
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  category: FileCategory;
  parents: string[];
  driveId?: string;
  currentLocation: string;
  ownerName: string;
  modifiedTime: string;
  formattedModifiedTime: string;
  sizeBytes?: number;
  webViewLink: string;
  thumbnailLink?: string;
}

export interface SharedDriveFileSample {
  name: string;
  mimeType: string;
  category: FileCategory;
  parentId: string;
  driveId: string;
}

export interface AutoSortItem {
  file: DriveFileItem;
  approved: boolean;
  keptInMyDrive?: boolean;
  destinationPath: string;
  destinationFolderId: string | null;
  isNewFolder: boolean;
  suggestionReason?: string;
}

export interface MovedFileRecord {
  id: string;
  fileId: string;
  fileName: string;
  category: FileCategory;
  fromLocation: string;
  originalParentIds: string[];
  destinationPath: string;
  destinationFolderId: string;
  isNewFolderCreated: boolean;
  approvedBy: string;
  timestampIso: string;
  webViewLink: string;
  undone?: boolean;
}

export interface MovedBatchSummary {
  movedFiles: MovedFileRecord[];
  newFoldersCreatedCount: number;
}

export interface SlidePreviewPage {
  index: number;
  title: string;
  subtitle?: string;
  bullets: string[];
}

export interface FilePreviewContent {
  kind: 'slides' | 'sheet' | 'doc' | 'image' | 'embed';
  slides?: SlidePreviewPage[];
  sheetRows?: string[][];
  docParagraphs?: string[];
  imageUrl?: string;
  embedUrl: string;
}

export interface ConfirmationAction {
  title: string;
  description: string;
  confirmLabel: string;
  items: Array<{
    name: string;
    detail: string;
    isNewFolder?: boolean;
  }>;
  onConfirm: () => Promise<void>;
}
