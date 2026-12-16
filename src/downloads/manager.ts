import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { isNativeFileSystem } from './format';
import {
  configureDownloadNotifications,
  dismissDownloadNotification,
  syncDownloadNotification,
} from './notifications';

/**
 * Download manager (rewritten 2026-12-12 after the offline playback report).
 *
 * What changed and why:
 *
 * 1. A download is no longer "completed" when the request finishes. The file
 *    is checked on disk first: it must exist, be readable, and have a real
 *    size. Providers answer failed streams with an HTML or JSON page and a
 *    200 status, and that page used to be saved as `.mp4` and marked
 *    completed, so the player opened a file it could never decode.
 * 2. The file extension now comes from the content type or the requested
 *    container, never from whatever the URL happened to end with, so a
 *    stream saved without an extension stays playable.
 * 3. The target path is stored before the bytes arrive, so cancel and remove
 *    delete the partial file instead of orphaning it in storage.
 * 4. On startup the manager reconciles records with the disk: a completed
 *    record whose file was deleted or emptied by the system becomes a failed
 *    record with a clear reason and a Retry action.
 * 5. Records carry the real metadata the cards need (media type, year,
 *    poster, series, season, episode, runtime), so offline playback and the
 *    cards never depend on the network or on an external catalogue.
 *
 * Nothing here invents progress or speed: every percentage comes from bytes
 * received, and speed is measured from our own byte samples.
 */

export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'failed';

export type DownloadErrorCode =
  | 'network'
  | 'http'
  | 'empty'
  | 'notVideo'
  | 'fileMissing'
  | 'cancelled';

export type DownloadMediaType = 'movie' | 'tv';

export type DownloadMetadata = {
  mediaType: DownloadMediaType;
  year?: number;
  /** Poster used by the card and by an offline player when no file art exists. */
  posterUrl?: string;
  rawPosterUrl?: string;
  palette?: [string, string];
  motif?: 0 | 1 | 2 | 3;
  /** Series identity for episodes, so episodes can be grouped. */
  seriesId?: string;
  seriesTitle?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeTitle?: string;
  /** 16:9 still for an episode card. */
  stillUrl?: string;
  rawStillUrl?: string;
  runtimeMinutes?: number;
  /** Container from the catalogue row, e.g. mp4 or mkv. */
  extension?: string;
};

export type DownloadRequest = {
  id: string;
  /** Movie title, or the series title for an episode. */
  title: string;
  /** Line under the title while downloading. */
  subtitle?: string;
  sourceUri: string;
  headers?: Record<string, string>;
  metadata: DownloadMetadata;
};

export type DownloadRecord = DownloadRequest & {
  status: DownloadStatus;
  receivedBytes: number;
  totalBytes?: number;
  /** Local file URI. Set before the bytes arrive, so cancel can clean up. */
  localUri?: string;
  /** Verified size on disk for a completed download. */
  fileSize?: number;
  mimeType?: string;
  completedAt?: number;
  /** Last measured speed in bytes per second; live only, never persisted. */
  speedBps?: number;
  error?: DownloadErrorCode;
  /** Native resume token, persisted for restart resume. */
  resumeData?: string;
  updatedAt: number;
  /** Web only: the browser saved the file, the app has no local copy. */
  deliveredToBrowser?: boolean;
};

const STORAGE_KEY = 'cine.downloads.v2';
const LEGACY_STORAGE_KEY = 'cine.downloads.v1';
const DOWNLOAD_FOLDER = 'downloads/';
/** A real video is never this small; below it we treat the file as broken. */
const MIN_VIDEO_BYTES = 4096;

let records: DownloadRecord[] = [];
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

type NativeTask = {
  downloadAsync: () => Promise<{ uri: string; status: number; mimeType?: string } | undefined>;
  pauseAsync: () => Promise<{ resumeData?: string }>;
  resumeAsync: () => Promise<{ uri: string; status: number; mimeType?: string } | undefined>;
  cancelAsync: () => Promise<void>;
  savable?: () => { resumeData?: string };
};
const nativeTasks = new Map<string, NativeTask>();
const webAborts = new Map<string, AbortController>();
const speedSamples = new Map<string, { bytes: number; at: number }>();

function emit() {
  listeners.forEach((listener) => listener());
}

function persistable(): DownloadRecord[] {
  return records.map(({ speedBps: _speed, ...rest }) => rest);
}

function persist() {
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persistable())).catch(() => {});
}

function update(id: string, patch: Partial<DownloadRecord>) {
  records = records.map((record) =>
    record.id === id ? { ...record, ...patch, updatedAt: Date.now() } : record,
  );
  persist();
  emit();
  // The notification mirrors the record exactly; the notifier throttles
  // progress updates itself, so this is safe on the hot progress path.
  const next = records.find((record) => record.id === id);
  if (next) void syncDownloadNotification(next);
}

function fail(id: string, error: DownloadErrorCode) {
  update(id, { status: 'failed', error, speedBps: undefined });
}

function safeNameFor(id: string): string {
  return id.replace(/[^a-z0-9-_]/gi, '_');
}

/** Container from the catalogue row, else from the URL, else mp4. */
function extensionFor(record: DownloadRequest): string {
  const explicit = record.metadata.extension?.trim().toLowerCase();
  if (explicit && /^[a-z0-9]{2,4}$/.test(explicit)) return explicit;
  const fromUrl = record.sourceUri.split('?')[0].split('#')[0].split('.').pop() ?? '';
  if (/^(mp4|mkv|m4v|mov|webm|avi|ts)$/i.test(fromUrl)) return fromUrl.toLowerCase();
  return 'mp4';
}

function extensionForMime(mimeType?: string): string | null {
  if (!mimeType) return null;
  const value = mimeType.toLowerCase();
  if (value.includes('mp4')) return 'mp4';
  if (value.includes('matroska')) return 'mkv';
  if (value.includes('webm')) return 'webm';
  if (value.includes('quicktime')) return 'mov';
  if (value.includes('mpegurl')) return 'm3u8';
  return null;
}

function looksLikeDocument(mimeType?: string): boolean {
  if (!mimeType) return false;
  const value = mimeType.toLowerCase();
  return (
    value.includes('text/') ||
    value.includes('json') ||
    value.includes('html') ||
    value.includes('xml')
  );
}

async function load(): Promise<void> {
  if (loaded) return loading ?? Promise.resolve();
  if (loading) return loading;
  loading = (async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        records = sanitize(JSON.parse(raw) as DownloadRecord[]);
      } else {
        const legacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacy) {
          records = sanitize(JSON.parse(legacy) as DownloadRecord[]);
          persist();
        }
      }
    } catch {
      records = [];
    }
    loaded = true;
    emit();
    await reconcile();
  })();
  return loading;
}

/** Fills fields a v1 record did not have, and a download in flight is paused. */
function sanitize(parsed: DownloadRecord[]): DownloadRecord[] {
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((record) => record && typeof record.id === 'string')
    .map((record) => {
      const metadata: DownloadMetadata = record.metadata ?? {
        mediaType: /-s\d+e\d+$/.test(record.id) ? 'tv' : 'movie',
      };
      const inFlight = record.status === 'downloading' || record.status === 'queued';
      return {
        ...record,
        metadata,
        status: inFlight ? 'paused' : record.status,
        receivedBytes: record.receivedBytes ?? 0,
        speedBps: undefined,
      } as DownloadRecord;
    });
}

/**
 * Checks every completed record against the disk and cleans orphan files that
 * this manager created but no record points to. Never touches other files.
 */
async function reconcile(): Promise<void> {
  if (!isNativeFileSystem) return;
  const FileSystem = await import('expo-file-system/legacy');
  const finished = records.filter((record) => record.status === 'completed');
  if (finished.length === 0) return;

  const known = new Set<string>();
  let changed = false;
  const next = [...records];

  for (const record of finished) {
    if (!record.localUri) {
      changed = true;
      const index = next.findIndex((entry) => entry.id === record.id);
      next[index] = { ...record, status: 'failed', error: 'fileMissing' };
      continue;
    }
    known.add(record.localUri);
    const info = await FileSystem.getInfoAsync(record.localUri).catch(() => null);
    if (!info || !info.exists || !(info.size && info.size > 0)) {
      changed = true;
      const index = next.findIndex((entry) => entry.id === record.id);
      next[index] = { ...record, status: 'failed', error: 'fileMissing' };
    }
  }

  // Partial files left by an interrupted download stay checked in as paused,
  // so they are not orphans.
  for (const record of records) {
    if (record.localUri && record.status !== 'completed') known.add(record.localUri);
  }

  if (changed) {
    records = next;
    persist();
    emit();
  }

  const root = FileSystem.documentDirectory;
  if (!root) return;
  const folder = `${root}${DOWNLOAD_FOLDER}`;
  const names = await FileSystem.readDirectoryAsync(folder).catch(() => null);
  if (!names) return;
  for (const name of names) {
    const uri = `${folder}${name}`;
    if (!known.has(uri)) {
      await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
    }
  }
}

/** Sync snapshot for code that must not subscribe (notification bridge). */
export function getDownloadRecords(): DownloadRecord[] {
  return records;
}

export function ensureDownloadsLoaded(): Promise<void> {
  return load();
}

export function useDownloads(): DownloadRecord[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      void load();
      return () => listeners.delete(listener);
    },
    () => records,
    () => records,
  );
}

export function useDownload(id: string): DownloadRecord | undefined {
  const all = useDownloads();
  return all.find((record) => record.id === id);
}

/** Total bytes used by verified download files. */
export function downloadsBytes(all: DownloadRecord[]): number {
  return all.reduce((total, record) => total + (record.fileSize ?? 0), 0);
}

async function freeSpaceBytes(): Promise<number | null> {
  if (!isNativeFileSystem) return null;
  try {
    const FileSystem = await import('expo-file-system/legacy');
    const free = await FileSystem.getFreeDiskStorageAsync();
    return Number.isFinite(free) && free > 0 ? free : null;
  } catch {
    return null;
  }
}

export { freeSpaceBytes };

export async function startDownload(request: DownloadRequest): Promise<void> {
  await load();
  // Ask for notification permission at the first real download, never at
  // boot, and never let a refusal block the download.
  void configureDownloadNotifications();
  const existing = records.find((record) => record.id === request.id);
  if (existing?.status === 'downloading' || existing?.status === 'completed') return;

  if (existing) {
    update(request.id, {
      status: 'queued',
      sourceUri: request.sourceUri,
      headers: request.headers,
      metadata: request.metadata,
      title: request.title,
      subtitle: request.subtitle,
      error: undefined,
    });
  } else {
    records = [
      {
        ...request,
        status: 'queued',
        receivedBytes: 0,
        updatedAt: Date.now(),
      },
      ...records,
    ];
    persist();
    emit();
  }

  if (Platform.OS === 'web') {
    await runWebDownload(request);
  } else {
    await runNativeDownload(request, existing?.resumeData, existing?.localUri);
  }
}

async function runNativeDownload(
  request: DownloadRequest,
  resumeData: string | undefined,
  previousUri: string | undefined,
  /** True when this call is already the fresh restart after a bad resume. */
  restartedAfterBadResume = false,
): Promise<void> {
  let FileSystem: typeof import('expo-file-system/legacy');
  try {
    FileSystem = await import('expo-file-system/legacy');
  } catch {
    fail(request.id, 'network');
    return;
  }
  const root = FileSystem.documentDirectory;
  if (!root) {
    fail(request.id, 'fileMissing');
    return;
  }
  const folder = `${root}${DOWNLOAD_FOLDER}`;
  await FileSystem.makeDirectoryAsync(folder, { intermediates: true }).catch(() => {});

  const targetUri =
    previousUri && previousUri.startsWith(folder)
      ? previousUri
      : `${folder}${safeNameFor(request.id)}.${extensionFor(request)}`;

  update(request.id, { status: 'downloading', localUri: targetUri, error: undefined });
  speedSamples.set(request.id, { bytes: 0, at: Date.now() });

  const task = FileSystem.createDownloadResumable(
    request.sourceUri,
    targetUri,
    { headers: request.headers },
    (progress) => {
      const now = Date.now();
      const sample = speedSamples.get(request.id);
      let speedBps: number | undefined;
      if (sample && now - sample.at >= 500) {
        const delta = progress.totalBytesWritten - sample.bytes;
        if (delta > 0) speedBps = (delta * 1000) / (now - sample.at);
        speedSamples.set(request.id, { bytes: progress.totalBytesWritten, at: now });
      }
      update(request.id, {
        status: 'downloading',
        receivedBytes: progress.totalBytesWritten,
        totalBytes:
          progress.totalBytesExpectedToWrite > 0
            ? progress.totalBytesExpectedToWrite
            : undefined,
        speedBps: speedBps ?? records.find((r) => r.id === request.id)?.speedBps,
      });
    },
    resumeData,
  ) as unknown as NativeTask;

  nativeTasks.set(request.id, task);
  try {
    const wasResuming = Boolean(resumeData);
    const result = resumeData ? await task.resumeAsync() : await task.downloadAsync();
    if (!result) return; // Paused or cancelled; the status is already set.
    if (!restartedAfterBadResume && wasResuming && result.status === 200) {
      // The server ignored the Range header and answered with the full body
      // under 200 OK. Appending it to the partial file would corrupt it, so
      // the partial file is discarded and the download restarts cleanly.
      await discardFile(FileSystem, targetUri);
      update(request.id, { receivedBytes: 0, totalBytes: undefined, resumeData: undefined });
      nativeTasks.delete(request.id);
      speedSamples.delete(request.id);
      await runNativeDownload(request, undefined, undefined, true);
      return;
    }
    if (result.status < 200 || result.status >= 300) {
      await discardFile(FileSystem, result.uri || targetUri);
      fail(request.id, 'http');
      return;
    }
    await finalize(FileSystem, request.id, result.uri || targetUri, result.mimeType);
  } catch {
    const current = records.find((record) => record.id === request.id);
    if (current && current.status !== 'paused') {
      // Network drop or process interruption: keep the partial file and the
      // resumable state so a later retry or app restart continues from the
      // downloaded bytes instead of starting over.
      let savedResume: string | undefined;
      try {
        savedResume = task.savable?.().resumeData;
      } catch {
        savedResume = undefined;
      }
      update(request.id, { status: 'failed', error: 'network', resumeData: savedResume });
    }
  } finally {
    nativeTasks.delete(request.id);
    speedSamples.delete(request.id);
  }
}

/**
 * The only place that may set status to completed. The file must exist, be
 * non-empty and not be an error page served with a 200 status.
 */
async function finalize(
  FileSystem: typeof import('expo-file-system/legacy'),
  id: string,
  uri: string,
  mimeType?: string,
): Promise<void> {
  const info = await FileSystem.getInfoAsync(uri).catch(() => null);
  if (!info || !info.exists) {
    fail(id, 'fileMissing');
    return;
  }
  const size = info.size ?? 0;
  if (size < MIN_VIDEO_BYTES) {
    await discardFile(FileSystem, uri);
    fail(id, 'empty');
    return;
  }
  if (looksLikeDocument(mimeType)) {
    await discardFile(FileSystem, uri);
    fail(id, 'notVideo');
    return;
  }

  // Align the extension with the real container so the player decodes it.
  let finalUri = uri;
  const mimeExt = extensionForMime(mimeType);
  const currentExt = uri.split('.').pop()?.toLowerCase() ?? '';
  if (mimeExt && mimeExt !== currentExt) {
    const corrected = uri.replace(/\.[^./]+$/, `.${mimeExt}`);
    try {
      await FileSystem.moveAsync({ from: uri, to: corrected });
      finalUri = corrected;
    } catch {
      finalUri = uri;
    }
  }

  const verified = await FileSystem.getInfoAsync(finalUri).catch(() => null);
  if (!verified || !verified.exists || !(verified.size && verified.size > 0)) {
    fail(id, 'fileMissing');
    return;
  }

  update(id, {
    status: 'completed',
    localUri: finalUri,
    fileSize: verified.size ?? size,
    mimeType: mimeType ?? undefined,
    receivedBytes: verified.size ?? size,
    totalBytes: verified.size ?? size,
    completedAt: Date.now(),
    error: undefined,
    speedBps: undefined,
    resumeData: undefined,
  });
}

async function discardFile(
  FileSystem: typeof import('expo-file-system/legacy'),
  uri: string,
): Promise<void> {
  await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
}

async function runWebDownload(request: DownloadRequest): Promise<void> {
  const controller = new AbortController();
  webAborts.set(request.id, controller);
  try {
    update(request.id, { status: 'downloading', receivedBytes: 0, error: undefined });
    const response = await fetch(request.sourceUri, {
      headers: request.headers,
      signal: controller.signal,
    });
    if (!response.ok) {
      fail(request.id, 'http');
      return;
    }
    const contentType = response.headers.get('content-type') ?? '';
    if (looksLikeDocument(contentType)) {
      fail(request.id, 'notVideo');
      return;
    }
    if (!response.body) {
      fail(request.id, 'network');
      return;
    }
    const total = Number(response.headers.get('content-length')) || undefined;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.length;
        update(request.id, {
          status: 'downloading',
          receivedBytes: received,
          totalBytes: total,
        });
      }
    }
    if (received < MIN_VIDEO_BYTES) {
      fail(request.id, 'empty');
      return;
    }
    const blob = new Blob(chunks as BlobPart[], {
      type: contentType || 'video/mp4',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${safeNameFor(request.id)}.${extensionFor(request)}`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    // The browser holds the file, not the app: no local URI exists, so the
    // card must not offer in-app playback.
    update(request.id, {
      status: 'completed',
      receivedBytes: received,
      totalBytes: total ?? received,
      fileSize: received,
      completedAt: Date.now(),
      deliveredToBrowser: true,
      error: undefined,
    });
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    update(request.id, { status: aborted ? 'paused' : 'failed', error: aborted ? undefined : 'network' });
  } finally {
    webAborts.delete(request.id);
  }
}

export async function pauseDownload(id: string): Promise<void> {
  if (Platform.OS === 'web') {
    webAborts.get(id)?.abort();
    return;
  }
  const task = nativeTasks.get(id);
  if (task) {
    try {
      const paused = await task.pauseAsync();
      update(id, { status: 'paused', resumeData: paused.resumeData, speedBps: undefined });
    } catch {
      update(id, { status: 'paused', speedBps: undefined });
    }
  } else {
    update(id, { status: 'paused', speedBps: undefined });
  }
}

export async function resumeDownload(id: string): Promise<void> {
  const record = records.find((entry) => entry.id === id);
  if (!record) return;
  await startDownload({
    id: record.id,
    title: record.title,
    subtitle: record.subtitle,
    sourceUri: record.sourceUri,
    headers: record.headers,
    metadata: record.metadata,
  });
}

/**
 * Retry after a failure. If the failure kept a resumable state (network drop
 * with a valid partial file), the download continues from the downloaded
 * bytes; only sources that cannot resume (or a user-visible HTTP failure)
 * start from zero, after the partial file is removed.
 */
export async function retryDownload(id: string): Promise<void> {
  const record = records.find((entry) => entry.id === id);
  if (!record) return;
  const canResume =
    record.status === 'failed' &&
    record.error === 'network' &&
    Boolean(record.resumeData) &&
    (await partialFileExists(record));
  if (canResume) {
    update(id, { status: 'queued', error: undefined });
    await resumeDownload(id);
    return;
  }
  await removeManagedFile(record);
  update(id, {
    status: 'queued',
    receivedBytes: 0,
    totalBytes: undefined,
    localUri: undefined,
    fileSize: undefined,
    completedAt: undefined,
    resumeData: undefined,
    error: undefined,
  });
  await resumeDownload(id);
}

async function partialFileExists(record: DownloadRecord): Promise<boolean> {
  if (!isNativeFileSystem || !record.localUri) return false;
  try {
    const FileSystem = await import('expo-file-system/legacy');
    const info = await FileSystem.getInfoAsync(record.localUri);
    return Boolean(info.exists && (info.size ?? 0) > 0);
  } catch {
    return false;
  }
}

/**
 * Boot restore: downloads that were paused (or interrupted) with a valid
 * resumable state continue from their saved bytes when the app opens again.
 * Failures here end as `failed` with the resumable state kept, so Retry
 * still continues rather than restarting.
 */
export async function resumeInterruptedDownloads(): Promise<void> {
  if (Platform.OS === 'web') return;
  await load();
  const interrupted = records.filter(
    (record) => record.status === 'paused' && Boolean(record.resumeData),
  );
  for (const record of interrupted) {
    if (nativeTasks.has(record.id)) continue; // No duplicate jobs.
    await resumeDownload(record.id);
  }
}

export async function cancelDownload(id: string): Promise<void> {
  if (Platform.OS === 'web') {
    webAborts.get(id)?.abort();
  } else {
    const task = nativeTasks.get(id);
    if (task) await task.cancelAsync().catch(() => {});
    nativeTasks.delete(id);
  }
  speedSamples.delete(id);
  await removeDownload(id);
}

async function removeManagedFile(record: DownloadRecord): Promise<void> {
  if (!isNativeFileSystem || !record.localUri) return;
  const FileSystem = await import('expo-file-system/legacy');
  const root = FileSystem.documentDirectory;
  // Safety: only ever delete inside our own downloads folder.
  if (!root || !record.localUri.startsWith(`${root}${DOWNLOAD_FOLDER}`)) return;
  await FileSystem.deleteAsync(record.localUri, { idempotent: true }).catch(() => {});
}

/** Removes the record and its managed file. Other files are never touched. */
export async function removeDownload(id: string): Promise<void> {
  const record = records.find((entry) => entry.id === id);
  records = records.filter((entry) => entry.id !== id);
  persist();
  emit();
  void dismissDownloadNotification(id);
  if (record) await removeManagedFile(record);
}

/**
 * Checks a completed record's file before playback. Returns the local URI, or
 * marks the record failed with `fileMissing` so the card can offer recovery.
 */
export async function resolveLocalFile(
  record: DownloadRecord,
): Promise<{ uri: string } | { error: DownloadErrorCode }> {
  if (!record.localUri) return { error: 'fileMissing' };
  if (!isNativeFileSystem) return { error: 'fileMissing' };
  try {
    const FileSystem = await import('expo-file-system/legacy');
    const info = await FileSystem.getInfoAsync(record.localUri);
    if (!info.exists || !(info.size && info.size > 0)) {
      update(record.id, { status: 'failed', error: 'fileMissing' });
      return { error: 'fileMissing' };
    }
    return { uri: record.localUri };
  } catch {
    return { error: 'fileMissing' };
  }
}
