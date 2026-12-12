import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { getApiBase, getAuthHeaders } from '@/api/starnet';

/**
 * Persistent poster / backdrop / episode-still cache.
 *
 * Images are downloaded once into the app cache directory under a
 * content-independent but stable URL hash, then reused on every later
 * launch. The index is scanned once at boot so a poster can be resolved
 * synchronously and painted without a network round trip. The cache is
 * bounded; the oldest files are evicted when it grows past the limits.
 *
 * Web keeps the browser's own HTTP cache and skips this module entirely.
 */
const ENABLED = Platform.OS !== 'web';
const DIRECTORY_NAME = 'cine-images';
const MAX_FILES = 120;
const MAX_BYTES = 80 * 1024 * 1024;
const MAX_PARALLEL = 3;

type IndexEntry = { uri: string; size: number };

let directory: Directory | null = null;
let initialized = false;
const index = new Map<string, IndexEntry>();
const inflight = new Map<string, Promise<string | null>>();
let activeDownloads = 0;
const waiting: (() => void)[] = [];
let trimScheduled = false;

function hash(input: string): string {
  let first = 0x811c9dc5;
  let second = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    first = Math.imul(first ^ code, 0x01000193);
    second = Math.imul(second ^ (code + i), 0x85ebca6b);
  }
  return `${(first >>> 0).toString(36)}${(second >>> 0).toString(36)}`;
}

function extensionFor(url: string): string {
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'png';
  if (clean.endsWith('.webp')) return 'webp';
  if (clean.endsWith('.gif')) return 'gif';
  if (clean.endsWith('.jpeg') || clean.endsWith('.jpg')) return 'jpg';
  return 'img';
}

function fileNameFor(url: string): string {
  return `${hash(url)}.${extensionFor(url)}`;
}

function getDirectory(): Directory | null {
  if (!ENABLED) return null;
  if (directory) return directory;
  try {
    const dir = new Directory(Paths.cache, DIRECTORY_NAME);
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    directory = dir;
    return dir;
  } catch {
    return null;
  }
}

async function acquireSlot(): Promise<void> {
  if (activeDownloads < MAX_PARALLEL) {
    activeDownloads += 1;
    return;
  }
  await new Promise<void>((resolve) => waiting.push(resolve));
  activeDownloads += 1;
}

function releaseSlot(): void {
  activeDownloads = Math.max(0, activeDownloads - 1);
  const next = waiting.shift();
  if (next) next();
}

/** Scan the cache directory once so lookups are synchronous afterwards. */
export async function initializeImageCacheIndex(): Promise<number> {
  if (!ENABLED || initialized) return index.size;
  initialized = true;
  const dir = getDirectory();
  if (!dir) return 0;
  try {
    if (!dir.exists) return 0;
    for (const entry of dir.list()) {
      if (!(entry instanceof File)) continue;
      try {
        if (!entry.exists) continue;
        index.set(entry.name, { uri: entry.uri, size: entry.size });
      } catch {
        // Ignore one unreadable file.
      }
    }
    scheduleTrim();
  } catch {
    // A missing or unreadable cache directory simply means no cached art.
  }
  return index.size;
}

/** Local file for this URL when it is already indexed, otherwise null. */
export function getCachedImageUriSync(url: string | undefined): string | null {
  if (!ENABLED || !url) return null;
  if (!url.startsWith('http://') && !url.startsWith('https://')) return null;
  return index.get(fileNameFor(url))?.uri ?? null;
}

async function download(url: string): Promise<string | null> {
  const dir = getDirectory();
  if (!dir) return null;
  const name = fileNameFor(url);
  const target = new File(dir, name);
  try {
    if (target.exists) {
      index.set(name, { uri: target.uri, size: target.size });
      return target.uri;
    }
    const needsAuth = url.startsWith(getApiBase());
    const downloaded = await File.downloadFileAsync(url, target, {
      idempotent: true,
      headers: needsAuth ? getAuthHeaders() : undefined,
    });
    if (!downloaded.exists) return null;
    index.set(name, { uri: downloaded.uri, size: downloaded.size });
    scheduleTrim();
    return downloaded.uri;
  } catch {
    try {
      if (target.exists) target.delete();
    } catch {
      // Ignore a partial file we cannot remove.
    }
    return null;
  }
}

/**
 * Resolves to the local cached file for `url`, downloading it in the
 * background the first time. Duplicate requests share one download.
 * Returns null when caching is unavailable; callers then use the remote URL.
 */
export async function ensureCachedImage(url: string | undefined): Promise<string | null> {
  if (!ENABLED || !url) return null;
  if (!url.startsWith('http://') && !url.startsWith('https://')) return null;

  const name = fileNameFor(url);
  const known = index.get(name);
  if (known) return known.uri;

  const pending = inflight.get(url);
  if (pending) return pending;

  const promise = (async () => {
    await acquireSlot();
    try {
      return await download(url);
    } finally {
      releaseSlot();
    }
  })();

  inflight.set(url, promise);
  try {
    return await promise;
  } finally {
    inflight.delete(url);
  }
}

function scheduleTrim(): void {
  if (!ENABLED || trimScheduled) return;
  trimScheduled = true;
  setTimeout(() => {
    trimScheduled = false;
    void trimImageCache();
  }, 1500);
}

/** LRU-style eviction by modification time; never touches downloads. */
export async function trimImageCache(): Promise<void> {
  if (!ENABLED) return;
  const dir = getDirectory();
  if (!dir || !dir.exists) return;
  try {
    const files = dir
      .list()
      .filter((entry): entry is File => entry instanceof File && entry.exists)
      .map((file) => ({
        file,
        size: Number.isFinite(file.size) ? file.size : 0,
        modified: file.modificationTime ?? 0,
      }))
      .sort((a, b) => b.modified - a.modified);

    let total = files.reduce((sum, entry) => sum + entry.size, 0);
    let count = files.length;
    for (let i = files.length - 1; i >= 0; i -= 1) {
      if (count <= MAX_FILES && total <= MAX_BYTES) break;
      const entry = files[i];
      try {
        entry.file.delete();
        index.delete(entry.file.name);
        total -= entry.size;
        count -= 1;
      } catch {
        // Keep going; one locked file should not stop eviction.
      }
    }
  } catch {
    // Trimming is maintenance only; failures are harmless.
  }
}

export async function getImageCacheStats(): Promise<{ files: number; bytes: number }> {
  if (!ENABLED) return { files: 0, bytes: 0 };
  const dir = getDirectory();
  if (!dir || !dir.exists) return { files: 0, bytes: 0 };
  try {
    let files = 0;
    let bytes = 0;
    for (const entry of dir.list()) {
      if (!(entry instanceof File) || !entry.exists) continue;
      files += 1;
      bytes += Number.isFinite(entry.size) ? entry.size : 0;
    }
    return { files, bytes };
  } catch {
    return { files: index.size, bytes: 0 };
  }
}

/** Removes cached artwork only. Downloaded video files live elsewhere. */
export async function clearImageCache(): Promise<void> {
  if (!ENABLED) return;
  index.clear();
  const dir = getDirectory();
  if (!dir || !dir.exists) return;
  try {
    for (const entry of dir.list()) {
      try {
        entry.delete();
      } catch {
        // Best-effort.
      }
    }
  } catch {
    // Best-effort.
  }
}
