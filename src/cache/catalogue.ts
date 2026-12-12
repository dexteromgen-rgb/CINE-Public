import {
  fetchSeriesCategories,
  fetchSeriesList,
  fetchVodCategories,
  fetchVodStreams,
  type StarNetCategoryRaw,
  type StarNetSeriesRaw,
  type StarNetVodRaw,
} from '@/api/starnet';

import {
  CACHE_TTL,
  fetchWithCache,
  peekCacheRecord,
  readCacheRecord,
  type CacheRecord,
} from './store';

export const CATALOGUE_CACHE_KEY = 'catalogue.main';

export type CataloguePayload = {
  vodCategories: StarNetCategoryRaw[];
  vodStreams: StarNetVodRaw[];
  seriesCategories: StarNetCategoryRaw[];
  seriesList: StarNetSeriesRaw[];
};

async function fetchPayload(): Promise<CataloguePayload> {
  const [vodCategories, vodStreams, seriesCategories, seriesList] = await Promise.all([
    fetchVodCategories(),
    fetchVodStreams(),
    fetchSeriesCategories(),
    fetchSeriesList(),
  ]);
  return { vodCategories, vodStreams, seriesCategories, seriesList };
}

export async function readCachedCatalogue(): Promise<CacheRecord<CataloguePayload> | null> {
  const record = await readCacheRecord<CataloguePayload>(CATALOGUE_CACHE_KEY);
  if (!record) return null;
  const payload = record.value;
  if (!payload || !Array.isArray(payload.vodStreams) || !Array.isArray(payload.seriesList)) {
    return null;
  }
  return record;
}

export function peekCachedCatalogue(): CacheRecord<CataloguePayload> | null {
  const record = peekCacheRecord<CataloguePayload>(CATALOGUE_CACHE_KEY);
  if (!record?.value || !Array.isArray(record.value.vodStreams)) return null;
  return record;
}

/**
 * Fresh cache window is three hours. After that the network is asked again,
 * but the last payload stays usable for seven days while offline.
 */
export async function loadCataloguePayload(options?: { force?: boolean }): Promise<{
  payload: CataloguePayload;
  fromCache: boolean;
  savedAt: number;
}> {
  const result = await fetchWithCache<CataloguePayload>({
    key: CATALOGUE_CACHE_KEY,
    ttlMs: CACHE_TTL.catalogue,
    maxAgeMs: CACHE_TTL.catalogueMaxAge,
    fetcher: fetchPayload,
    force: options?.force,
  });
  const record = peekCachedCatalogue();
  return {
    payload: result.value,
    fromCache: result.fromCache,
    savedAt: record?.savedAt ?? Date.now(),
  };
}
