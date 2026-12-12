import { hydrateRecentViews } from './recent';
import { clearImageCache, getImageCacheStats, initializeImageCacheIndex } from './images';
import {
  cacheStorageBytes,
  clearAllCacheRecords,
  hydrateCacheNamespace,
  listCacheKeys,
  peekCacheRecord,
  trimCacheNamespace,
  type CacheRecord,
} from './store';
import type { CataloguePayload } from './catalogue';

/** Keep at most this many opened series; the oldest are dropped at boot. */
const MAX_SERIES_RECORDS = 150;

/**
 * One entry point for the cache lifecycle: warm the in-memory indexes at
 * boot, report a truthful summary to Settings, and clear cache records
 * without ever touching downloads, watch progress, history, language or
 * the signed-in session.
 */
export async function initializeCaches(): Promise<void> {
  await Promise.all([
    hydrateCacheNamespace('series.'),
    initializeImageCacheIndex(),
    hydrateRecentViews(),
  ]);
  await trimCacheNamespace('series.', MAX_SERIES_RECORDS);
}

export type CacheSummary = {
  /** Persistent API/detail records currently stored. */
  records: number;
  recordBytes: number;
  imageFiles: number;
  imageBytes: number;
  /** When the catalogue was last refreshed, epoch ms. */
  catalogueSavedAt: number | null;
};

export async function getCacheSummary(): Promise<CacheSummary> {
  const [keys, recordBytes, images, catalogue] = await Promise.all([
    listCacheKeys(),
    cacheStorageBytes(),
    getImageCacheStats(),
    Promise.resolve(peekCacheRecord<CataloguePayload>('catalogue.main')),
  ]);
  return {
    records: keys.length,
    recordBytes,
    imageFiles: images.files,
    imageBytes: images.bytes,
    catalogueSavedAt:
      (catalogue as CacheRecord<CataloguePayload> | null)?.savedAt ?? null,
  };
}

export async function clearAllCaches(): Promise<void> {
  await Promise.all([clearAllCacheRecords(), clearImageCache()]);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 100) return `${Math.round(mb)} MB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.max(1, Math.round(kb))} KB`;
}
