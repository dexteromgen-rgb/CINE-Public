import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MediaItem, MediaType } from '@/data/homeMock';

/**
 * Browsing history, kept apart from watch history. Opening a details screen
 * records the title here so the same screen can paint its poster and copy
 * instantly on the next launch, before the catalogue request finishes.
 * Watching a title is recorded only by the player in `player/progress.ts`.
 */
export type RecentView = {
  id: string;
  type: MediaType;
  title: string;
  year?: number;
  rating?: number;
  genre?: string;
  genreSlug?: string;
  rawId?: string;
  categoryId?: string;
  containerExtension?: string;
  overview?: string;
  posterUrl?: string;
  backdropUrl?: string;
  rawPosterUrl?: string;
  rawBackdropUrl?: string;
  palette: [string, string];
  motif: 0 | 1 | 2 | 3;
  viewedAt: number;
};

const STORAGE_KEY = 'cine.recent.v1';
const LIMIT = 40;

let memory: RecentView[] = [];
let hydrated = false;
let hydrating: Promise<void> | null = null;

const DEFAULT_PALETTE: [string, string] = ['#161616', '#2E2E2E'];

function sanitize(entry: unknown): RecentView | null {
  if (!entry || typeof entry !== 'object') return null;
  const raw = entry as Partial<RecentView>;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (raw.type !== 'movie' && raw.type !== 'tv') return null;
  if (typeof raw.title !== 'string' || !raw.title) return null;
  const palette =
    Array.isArray(raw.palette) && raw.palette.length === 2
      ? ([String(raw.palette[0]), String(raw.palette[1])] as [string, string])
      : DEFAULT_PALETTE;
  return {
    id: raw.id,
    type: raw.type,
    title: raw.title,
    year: typeof raw.year === 'number' ? raw.year : undefined,
    rating: typeof raw.rating === 'number' ? raw.rating : undefined,
    genre: typeof raw.genre === 'string' ? raw.genre : undefined,
    genreSlug: typeof raw.genreSlug === 'string' ? raw.genreSlug : undefined,
    rawId: typeof raw.rawId === 'string' ? raw.rawId : undefined,
    categoryId: typeof raw.categoryId === 'string' ? raw.categoryId : undefined,
    containerExtension:
      typeof raw.containerExtension === 'string' ? raw.containerExtension : undefined,
    overview: typeof raw.overview === 'string' ? raw.overview : undefined,
    posterUrl: typeof raw.posterUrl === 'string' ? raw.posterUrl : undefined,
    backdropUrl: typeof raw.backdropUrl === 'string' ? raw.backdropUrl : undefined,
    rawPosterUrl: typeof raw.rawPosterUrl === 'string' ? raw.rawPosterUrl : undefined,
    rawBackdropUrl: typeof raw.rawBackdropUrl === 'string' ? raw.rawBackdropUrl : undefined,
    palette,
    motif:
      raw.motif === 0 || raw.motif === 1 || raw.motif === 2 || raw.motif === 3 ? raw.motif : 0,
    viewedAt: typeof raw.viewedAt === 'number' ? raw.viewedAt : 0,
  };
}

async function persist(): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // Best-effort; the in-memory list still serves this session.
  }
}

export async function hydrateRecentViews(): Promise<RecentView[]> {
  if (hydrated) return memory;
  if (!hydrating) {
    hydrating = (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          memory = Array.isArray(parsed)
            ? parsed.map(sanitize).filter((entry): entry is RecentView => entry !== null)
            : [];
        }
      } catch {
        memory = [];
      }
      hydrated = true;
      hydrating = null;
    })();
  }
  await hydrating;
  return memory;
}

export function getRecentViews(): RecentView[] {
  return memory;
}

export function findRecentView(id: string): RecentView | null {
  return memory.find((entry) => entry.id === id) ?? null;
}

export function recentViewToMedia(entry: RecentView): MediaItem {
  return {
    id: entry.id,
    rawId: entry.rawId,
    type: entry.type,
    title: entry.title,
    year: entry.year ?? new Date().getFullYear(),
    rating: entry.rating ?? 0,
    genre: entry.genre ?? '',
    genreSlug: entry.genreSlug,
    categoryId: entry.categoryId,
    containerExtension: entry.containerExtension,
    overview: entry.overview,
    posterUrl: entry.posterUrl,
    backdropUrl: entry.backdropUrl,
    rawPosterUrl: entry.rawPosterUrl,
    rawBackdropUrl: entry.rawBackdropUrl,
    palette: entry.palette,
    motif: entry.motif,
    isPlaceholder: false,
  };
}

export async function recordRecentView(item: MediaItem): Promise<RecentView[]> {
  await hydrateRecentViews();
  const next: RecentView = {
    id: item.id,
    type: item.type,
    title: item.title,
    year: item.year,
    rating: item.rating,
    genre: item.genre,
    genreSlug: item.genreSlug,
    rawId: item.rawId,
    categoryId: item.categoryId,
    containerExtension: item.containerExtension,
    overview: item.overview,
    posterUrl: item.posterUrl,
    backdropUrl: item.backdropUrl,
    rawPosterUrl: item.rawPosterUrl,
    rawBackdropUrl: item.rawBackdropUrl,
    palette: item.palette,
    motif: item.motif,
    viewedAt: Date.now(),
  };
  memory = [next, ...memory.filter((entry) => entry.id !== item.id)].slice(0, LIMIT);
  await persist();
  return memory;
}

/** Browsing history is user data, so it is not part of cache clearing. */
export async function clearRecentViews(): Promise<void> {
  memory = [];
  hydrated = true;
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Best-effort.
  }
}
