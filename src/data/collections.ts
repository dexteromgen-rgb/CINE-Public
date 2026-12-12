/**
 * View All collections (2026-12-12).
 *
 * One definition per Home section that has a full collection. The catalogue
 * provider builds the complete, ordered list for each key from the real StarNet
 * API response, so a collection page shows every title the source exposes,
 * not a larger copy of the Home strip.
 *
 * The source returns every VOD and series row in one response and exposes no
 * server side pagination. The collection screen therefore pages the full list
 * on the client in batches (see `PAGE_SIZE` in CollectionScreen), so the grid
 * renders progressively instead of mounting thousands of cards at once.
 */

import type { MediaItem, MediaType } from '@/data/homeMock';
import type { TranslationKey } from '@/i18n/translations';

export type CollectionSort = 'popularity' | 'rating' | 'release';

export type CollectionKey =
  | 'latest-movies'
  | 'trending-movies'
  | 'top-rated-movies'
  | 'latest-tv'
  | 'trending-tv'
  | 'top-rated-tv';

export type CollectionSpec = {
  key: CollectionKey;
  /** Section title, same key the Home header uses. */
  titleKey: TranslationKey;
  mediaType: MediaType;
  /** Order the collection opens with; the page keeps the section identity. */
  defaultSort: CollectionSort;
  /** Orders offered on the page. */
  sortable: CollectionSort[];
};

const ALL_SORTS: CollectionSort[] = ['popularity', 'rating', 'release'];

export const COLLECTION_SPECS: Record<CollectionKey, CollectionSpec> = {
  'latest-movies': {
    key: 'latest-movies',
    titleKey: 'latestMovies',
    mediaType: 'movie',
    defaultSort: 'release',
    sortable: ALL_SORTS,
  },
  'trending-movies': {
    key: 'trending-movies',
    titleKey: 'trendingMovies',
    mediaType: 'movie',
    defaultSort: 'popularity',
    sortable: ALL_SORTS,
  },
  'top-rated-movies': {
    key: 'top-rated-movies',
    titleKey: 'topRated',
    mediaType: 'movie',
    defaultSort: 'rating',
    sortable: ALL_SORTS,
  },
  'latest-tv': {
    key: 'latest-tv',
    titleKey: 'latestTv',
    mediaType: 'tv',
    defaultSort: 'release',
    sortable: ALL_SORTS,
  },
  'trending-tv': {
    key: 'trending-tv',
    titleKey: 'trendingTv',
    mediaType: 'tv',
    defaultSort: 'popularity',
    sortable: ALL_SORTS,
  },
  'top-rated-tv': {
    key: 'top-rated-tv',
    titleKey: 'topRated',
    mediaType: 'tv',
    defaultSort: 'rating',
    sortable: ALL_SORTS,
  },
};

export const COLLECTION_KEYS = Object.keys(COLLECTION_SPECS) as CollectionKey[];

export function getCollectionSpec(key: string | undefined): CollectionSpec | null {
  if (!key) return null;
  return (COLLECTION_SPECS as Record<string, CollectionSpec>)[key] ?? null;
}

/** Removes repeated ids while keeping the source order. */
export function dedupeTitles(items: MediaItem[]): MediaItem[] {
  const seen = new Set<string>();
  const out: MediaItem[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

/**
 * Local sorting. `release` uses the release year, because the source row
 * carries no full release date; `popularity` keeps the source order.
 */
export function sortTitles(items: MediaItem[], sort: CollectionSort): MediaItem[] {
  const list = [...items];
  if (sort === 'rating') {
    return list.sort((a, b) => b.rating - a.rating || b.year - a.year);
  }
  if (sort === 'release') {
    return list.sort((a, b) => b.year - a.year || b.rating - a.rating);
  }
  return list;
}
