import { fetchSeriesInfo } from '@/api/starnet';
import type { LoadedSeriesInfo } from '@/data/catalogue';

import { CACHE_TTL, fetchWithCache, peekCacheRecord, readCacheRecord } from './store';

const keyFor = (rawSeriesId: string) => `series.${rawSeriesId}`;

/**
 * Seasons and episodes change rarely, so a series stays fresh for a day and
 * remains readable for thirty days offline. Concurrent opens share one
 * request; a failed refresh falls back to the last complete season list.
 */
export async function loadSeriesDetailsCached(
  rawSeriesId: string,
  mapper: (raw: Awaited<ReturnType<typeof fetchSeriesInfo>>) => LoadedSeriesInfo,
): Promise<LoadedSeriesInfo> {
  const result = await fetchWithCache<LoadedSeriesInfo>({
    key: keyFor(rawSeriesId),
    ttlMs: CACHE_TTL.series,
    maxAgeMs: CACHE_TTL.seriesMaxAge,
    fetcher: async () => mapper(await fetchSeriesInfo(rawSeriesId)),
  });
  return result.value;
}

export async function readCachedSeriesDetails(
  rawSeriesId: string,
): Promise<LoadedSeriesInfo | null> {
  const record = await readCacheRecord<LoadedSeriesInfo>(keyFor(rawSeriesId));
  return record?.value ?? null;
}

/** Synchronous read after boot hydration, for a spinner-free first paint. */
export function peekCachedSeriesDetails(rawSeriesId: string): LoadedSeriesInfo | null {
  return peekCacheRecord<LoadedSeriesInfo>(keyFor(rawSeriesId))?.value ?? null;
}
