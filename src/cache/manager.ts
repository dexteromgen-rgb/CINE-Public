import { hydrateRecentViews } from './recent';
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
 * the signed-in session. Images are not cached by the app at all; they
 * load straight from their remote URLs through the platform's own cache.
 */
export async function initializeCaches(): Promise<void> {
  await Promise.all([
    hydrateCacheNamespace('series.'),
    hydrateRecentViews(),
  ]);
  await trimCacheNamespace('series.', MAX_SERIES_RECORDS);
}

export type CacheSummary = {
  /** Persistent API/detail records currently stored. */
  records: number;
  recordBytes: number;
  /** When the catalogue was last refreshed, epoch ms. */
  catalogueSavedAt: number | null;
};

export async function getCacheSummary(): Promise<CacheSummary> {
  const [keys, recordBytes, catalogue] = await Promise.all([
    listCacheKeys(),
    cacheStorageBytes(),
    Promise.resolve(peekCacheRecord<CataloguePayload>('catalogue.main')),
  ]);
  return {
    records: keys.length,
    recordBytes,
    catalogueSavedAt:
      (catalogue as CacheRecord<CataloguePayload> | null)?.savedAt ?? null,
  };
}

export async function clearAllCaches(): Promise<void> {
  await clearAllCacheRecords();
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 100) return `${Math.round(mb)} MB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.max(1, Math.round(kb))} KB`;
}
