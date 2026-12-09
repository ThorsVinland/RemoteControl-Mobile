import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

export interface FileTransferProgress {
  direction: 'upload' | 'download';
  fileName: string;
  bytesTransferred: number;
  totalBytes: number;
  percent: number;
}

export interface ReceivedFileItem {
  id: string;
  fileName: string;
  uri: string;
  mimeType: string;
  size: number;
  receivedAt: number;
}

interface FileTransferNative {
  pickAndSendFile?: (pcIp: string) => Promise<{ status: string; fileName?: string; bytesTransferred?: number }>;
  downloadPendingFile?: (pcIp: string) => Promise<{ status: string; fileName?: string; uri?: string; bytesTransferred?: number }>;
  pickDownloadFolder?: () => Promise<{ status: string; label?: string }>;
  getDownloadFolderLabel?: () => Promise<string>;
  resetDownloadFolder?: () => Promise<string>;
  getReceivedFiles?: () => Promise<ReceivedFileItem[]>;
  clearReceivedFiles?: () => Promise<boolean>;
  openFile?: (uri: string, mimeType?: string | null) => Promise<boolean>;
  consumePendingClipboardText?: () => Promise<string | null>;
  prepareClipboardImage?: (uriString: string) => Promise<string>;
}

const getNative = (): FileTransferNative | undefined =>
  NativeModules.FileTransfer as FileTransferNative | undefined;

type ProgressListener = (progress: FileTransferProgress | null) => void;
type ReceivedListListener = () => void;

const progressListeners = new Set<ProgressListener>();
const receivedListeners = new Set<ReceivedListListener>();
let currentProgress: FileTransferProgress | null = null;
let emitterInitialized = false;

function ensureEmitter() {
  if (emitterInitialized || Platform.OS !== 'android') return;
  const native = NativeModules.FileTransfer;
  if (!native) return;
  emitterInitialized = true;
  const emitter = new NativeEventEmitter(native);
  emitter.addListener('FileTransferProgress', (event: FileTransferProgress) => {
    currentProgress = event;
    progressListeners.forEach((cb) => cb(event));
  });
}

function clearProgressNow() {
  currentProgress = null;
  progressListeners.forEach((cb) => cb(null));
}

export const FileTransferService = {
  subscribe(cb: ProgressListener): () => void {
    ensureEmitter();
    progressListeners.add(cb);
    cb(currentProgress);
    return () => {
      progressListeners.delete(cb);
    };
  },

  subscribeReceivedFiles(cb: ReceivedListListener): () => void {
    receivedListeners.add(cb);
    return () => {
      receivedListeners.delete(cb);
    };
  },

  notifyReceivedFilesChanged() {
    receivedListeners.forEach((cb) => cb());
  },

  async pickAndSendFile(ip: string): Promise<{ status: string; fileName?: string }> {
    ensureEmitter();
    const native = getNative();
    if (!native?.pickAndSendFile) {
      throw new Error('File transfer requires the Android build');
    }
    try {
      return await native.pickAndSendFile(ip);
    } finally {
      clearProgressNow();
    }
  },

  async downloadPendingFile(ip: string): Promise<{ status: string; fileName?: string; uri?: string }> {
    ensureEmitter();
    const native = getNative();
    if (!native?.downloadPendingFile) {
      throw new Error('File transfer requires the Android build');
    }
    try {
      const res = await native.downloadPendingFile(ip);
      if (res.status === 'success') {
        this.notifyReceivedFilesChanged();
      }
      return res;
    } finally {
      clearProgressNow();
    }
  },

  async pickDownloadFolder(): Promise<{ status: string; label?: string }> {
    const native = getNative();
    if (!native?.pickDownloadFolder) {
      throw new Error('Folder picker requires the Android build');
    }
    return native.pickDownloadFolder();
  },

  async getDownloadFolderLabel(): Promise<string> {
    const native = getNative();
    if (!native?.getDownloadFolderLabel) return 'Downloads/RemotePC';
    return native.getDownloadFolderLabel();
  },

  async resetDownloadFolder(): Promise<string> {
    const native = getNative();
    if (!native?.resetDownloadFolder) return 'Downloads/RemotePC';
    return native.resetDownloadFolder();
  },

  async getReceivedFiles(): Promise<ReceivedFileItem[]> {
    const native = getNative();
    if (!native?.getReceivedFiles) return [];
    return native.getReceivedFiles();
  },

  async clearReceivedFiles(): Promise<void> {
    const native = getNative();
    await native?.clearReceivedFiles?.();
    this.notifyReceivedFilesChanged();
  },

  async openFile(uri: string, mimeType?: string | null): Promise<void> {
    const native = getNative();
    if (!native?.openFile) {
      throw new Error('Open file requires the Android build');
    }
    await native.openFile(uri, mimeType ?? null);
  },

  async consumePendingClipboardText(): Promise<string | null> {
    const native = getNative();
    if (!native?.consumePendingClipboardText) return null;
    return native.consumePendingClipboardText();
  },

  async prepareClipboardImage(uri: string): Promise<string | null> {
    const native = getNative();
    if (!native?.prepareClipboardImage) return null;
    return native.prepareClipboardImage(uri);
  },
};
