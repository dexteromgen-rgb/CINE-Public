import type { PlayerSource } from '@/player/types';

import { featured, type MediaItem } from './homeMock';
import { findTitleById, similarTitles } from './search';

export type Episode = {
  number: number;
  title: string;
  runtimeMinutes?: number;
  airDate?: string;
  /** Short episode synopsis when the source provides one. */
  overview?: string;
  /** @deprecated Use overview. */
  description?: string;
  /** Episode still image (16:9) when the source provides one. */
  stillUrl?: string;
  watchAvailable: boolean;
  downloadAvailable: boolean;
  /** Real playback source when one exists; absent in the preview catalogue. */
  source?: PlayerSource;
  /** Real downloadable file when one exists; absent in the preview catalogue. */
  downloadSource?: PlayerSource;
};

export type Season = {
  number: number;
  name: string;
  episodes: Episode[];
};

/**
 * Details data boundary. The preview catalogue only carries title, year,
 * genre and rating, so richer fields stay undefined and the screens hide
 * them. When a real source connects, this module maps its response into
 * these shapes and the screens do not change.
 */
export type TitleDetails = {
  item: MediaItem;
  /** True only for the featured preview title, whose synopsis is UI copy. */
  isFeatured: boolean;
  watchAvailable: boolean;
  downloadAvailable: boolean;
  /** Real playback source when one exists; absent in the preview catalogue. */
  watchSource?: PlayerSource;
  similar: MediaItem[];
  seasons: Season[];
};

export function getTitleDetails(id: string): TitleDetails | undefined {
  const item = findTitleById(id);
  if (!item) return undefined;
  return {
    item,
    isFeatured: item.id === featured.id,
    watchAvailable: false,
    downloadAvailable: false,
    similar: similarTitles(item),
    seasons: [],
  };
}
