import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  buildPosterUrls,
  fetchLibrary,
  loadServerOrigin,
  saveServerOrigin,
  StarNetApiError,
  starnetLogin,
  starnetLogout,
  starnetRestoreSession,
  toggleFavoriteRemote,
  type StarNetAccount,
  type StarNetCategoryRaw,
  type StarNetEpisodeRaw,
  type StarNetLibraryRaw,
  type StarNetSeriesInfoRaw,
  type StarNetSeriesRaw,
  type StarNetVodRaw,
} from '@/api/starnet';
import { loadCataloguePayload, readCachedCatalogue, type CataloguePayload } from '@/cache/catalogue';
import { loadSeriesDetailsCached, peekCachedSeriesDetails } from '@/cache/details';
import { initializeCaches } from '@/cache/manager';
import {
  getRecentViews,
  recentViewToMedia,
  recordRecentView as persistRecentView,
} from '@/cache/recent';
import { dedupeTitles, type CollectionKey } from '@/data/collections';
import type { Collection, FeaturedItem, MediaItem } from '@/data/homeMock';
import type { Genre, LibraryTitle } from '@/data/libraryMock';

const MONO_PALETTES: [string, string][] = [
  ['#161616', '#2E2E2E'],
  ['#1A1A1A', '#363636'],
  ['#121212', '#2A2A2A'],
  ['#1D1D1D', '#3B3B3B'],
  ['#141414', '#303030'],
  ['#181818', '#343434'],
];

export type CatalogueEpisode = {
  rawId: string;
  number: number;
  title: string;
  containerExtension: string;
  runtimeMinutes?: number;
  airDate?: string;
  overview?: string;
  stillUrl?: string;
  rawStillUrl?: string;
};

export type CatalogueSeason = {
  number: number;
  name: string;
  episodes: CatalogueEpisode[];
};

export type LoadedSeriesInfo = {
  overview?: string;
  backdropUrl?: string;
  rawBackdropUrl?: string;
  posterUrl?: string;
  rawPosterUrl?: string;
  year?: number;
  rating?: number;
  seasons: CatalogueSeason[];
};

type AuthStatus = 'booting' | 'signed_out' | 'signed_in';

type CatalogueContextValue = {
  authStatus: AuthStatus;
  account: StarNetAccount | null;
  authError: string | null;
  signingIn: boolean;
  signIn: (username: string, password: string, serverUrl?: string) => Promise<boolean>;
  signOut: () => Promise<void>;

  loading: boolean;
  catalogueError: string | null;
  reloadCatalogue: () => Promise<void>;

  featured: FeaturedItem | null;
  heroItems: FeaturedItem[];
  latestMovies: MediaItem[];
  latestTvShows: MediaItem[];
  trendingMovies: MediaItem[];
  trendingTvShows: MediaItem[];
  topRatedMovies: MediaItem[];
  topRatedTvShows: MediaItem[];
  collections: Collection[];
  genres: Genre[];

  findTitleById: (id: string) => MediaItem | undefined;
  similarTitles: (item: MediaItem, limit?: number) => MediaItem[];
  getGenreBySlug: (slug: string) => Genre | undefined;
  getGenreTitles: (genre: Genre) => LibraryTitle[];
  searchTitles: (query: string, limit?: number) => MediaItem[];
  /** Complete ordered list for a View All collection, deduplicated. */
  getCollectionTitles: (key: CollectionKey) => MediaItem[];

  isInWatchlist: (item: MediaItem) => boolean;
  toggleWatchlist: (item: MediaItem) => Promise<void>;
  loadSeriesDetails: (rawSeriesId: string) => Promise<LoadedSeriesInfo | null>;
  /** Cached seasons for an instant first paint, or null when not cached. */
  getCachedSeriesDetails: (rawSeriesId: string) => LoadedSeriesInfo | null;
  /** Titles opened recently, newest first, independent from watch history. */
  recentViews: MediaItem[];
  recordRecentView: (item: MediaItem) => Promise<void>;
  /** When the displayed catalogue was last refreshed, epoch ms. */
  catalogueUpdatedAt: number | null;
};

const CatalogueContext = createContext<CatalogueContextValue | null>(null);

function cleanCategoryName(raw?: string): string {
  const base = String(raw ?? '')
    .split('·')[0]
    .trim();
  return base || 'عام';
}

function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseYear(
  explicitYear?: string | number,
  releaseDate?: string,
  title?: string,
): number {
  const candidates = [
    String(explicitYear ?? '').slice(0, 4),
    String(releaseDate ?? '').slice(0, 4),
  ];
  for (const c of candidates) {
    const num = Number(c);
    if (num >= 1920 && num <= 2035) return num;
  }
  const match = String(title ?? '').match(/\b(19\d{2}|20[0-3]\d)\b/);
  if (match) return Number(match[1]);
  return new Date().getFullYear();
}

function parseRating(rating?: string | number, rating5?: string | number): number {
  const r10 = Number(String(rating ?? '').replace(',', '.'));
  if (Number.isFinite(r10) && r10 > 0 && r10 <= 10) {
    return Math.round(r10 * 10) / 10;
  }
  const r5 = Number(String(rating5 ?? '').replace(',', '.'));
  if (Number.isFinite(r5) && r5 > 0 && r5 <= 5) {
    return Math.round(r5 * 2 * 10) / 10;
  }
  return 0;
}

function parseTimestamp(raw?: string | number, fallbackId?: string | number): number {
  const n = Number(raw);
  if (Number.isFinite(n) && n > 0) return n;
  const idNum = Number(fallbackId);
  return Number.isFinite(idNum) ? idNum : 0;
}

function extractBackdropRaw(backdrop?: string | string[], fallback?: string): string {
  if (Array.isArray(backdrop)) {
    const first = backdrop.find((entry) => typeof entry === 'string' && entry.trim().length > 0);
    if (first) return first.trim();
  } else if (typeof backdrop === 'string' && backdrop.trim()) {
    return backdrop.trim();
  }
  return fallback?.trim() ?? '';
}

function parseRuntimeMinutes(durationSecs?: number | string, durationStr?: string): number | undefined {
  const secs = Number(durationSecs);
  if (Number.isFinite(secs) && secs >= 60) {
    return Math.round(secs / 60);
  }
  if (typeof durationStr === 'string' && durationStr.includes(':')) {
    const parts = durationStr.split(':').map((p) => Number(p));
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      const mins = Math.round(parts[0] * 60 + parts[1] + parts[2] / 60);
      if (mins > 0) return mins;
    }
  }
  return undefined;
}

type BuiltCatalogue = {
  movies: LibraryTitle[];
  series: LibraryTitle[];
  byId: Map<string, MediaItem>;
  genres: Genre[];
  genresBySlug: Map<string, Genre>;
  featured: FeaturedItem | null;
  heroItems: FeaturedItem[];
  latestMovies: MediaItem[];
  latestTvShows: MediaItem[];
  trendingMovies: MediaItem[];
  trendingTvShows: MediaItem[];
  topRatedMovies: MediaItem[];
  topRatedTvShows: MediaItem[];
  collections: Collection[];
  /** Full collections behind the Home "View All" actions. */
  sections: Record<CollectionKey, MediaItem[]>;
};

const EMPTY_SECTIONS: Record<CollectionKey, MediaItem[]> = {
  'latest-movies': [],
  'trending-movies': [],
  'top-rated-movies': [],
  'latest-tv': [],
  'trending-tv': [],
  'top-rated-tv': [],
};

const EMPTY_CATALOGUE: BuiltCatalogue = {
  movies: [],
  series: [],
  byId: new Map(),
  genres: [],
  genresBySlug: new Map(),
  featured: null,
  heroItems: [],
  latestMovies: [],
  latestTvShows: [],
  trendingMovies: [],
  trendingTvShows: [],
  topRatedMovies: [],
  topRatedTvShows: [],
  collections: [],
  sections: EMPTY_SECTIONS,
};

function buildCatalogue(
  vodCats: StarNetCategoryRaw[],
  vodRows: StarNetVodRaw[],
  seriesCats: StarNetCategoryRaw[],
  seriesRows: StarNetSeriesRaw[],
): BuiltCatalogue {
  const vodCatNames = new Map<string, string>();
  for (const cat of vodCats) {
    vodCatNames.set(String(cat.category_id), cleanCategoryName(cat.category_name));
  }

  const seriesCatNames = new Map<string, string>();
  for (const cat of seriesCats) {
    seriesCatNames.set(String(cat.category_id), cleanCategoryName(cat.category_name));
  }

  // Merge VOD and Series categories by normalized display name so Library works across All/Movies/TV.
  const genreGroups = new Map<
    string,
    {
      name: string;
      vodIds: Set<string>;
      seriesIds: Set<string>;
    }
  >();

  for (const cat of vodCats) {
    const name = cleanCategoryName(cat.category_name);
    const key = normalizeArabic(name);
    const group = genreGroups.get(key) ?? { name, vodIds: new Set(), seriesIds: new Set() };
    group.vodIds.add(String(cat.category_id));
    genreGroups.set(key, group);
  }

  for (const cat of seriesCats) {
    const name = cleanCategoryName(cat.category_name);
    const key = normalizeArabic(name);
    const group = genreGroups.get(key) ?? { name, vodIds: new Set(), seriesIds: new Set() };
    group.seriesIds.add(String(cat.category_id));
    genreGroups.set(key, group);
  }

  const vodCatToSlug = new Map<string, string>();
  const seriesCatToSlug = new Map<string, string>();

  const genres: Genre[] = [];
  const genresBySlug = new Map<string, Genre>();
  let gIndex = 0;

  for (const group of genreGroups.values()) {
    const slug = `cat-${gIndex}`;
    const palette = MONO_PALETTES[gIndex % MONO_PALETTES.length];
    const motif = (gIndex % 4) as 0 | 1 | 2 | 3;
    const vodCategoryIds = Array.from(group.vodIds);
    const seriesCategoryIds = Array.from(group.seriesIds);
    for (const id of vodCategoryIds) vodCatToSlug.set(id, slug);
    for (const id of seriesCategoryIds) seriesCatToSlug.set(id, slug);

    const genre: Genre = {
      slug,
      name: group.name,
      description: group.name,
      vodCategoryIds,
      seriesCategoryIds,
      palette,
      motif,
      isPlaceholder: false,
    };
    genres.push(genre);
    genresBySlug.set(slug, genre);
    gIndex += 1;
  }

  const byId = new Map<string, MediaItem>();

  const moviesWithTs: { item: LibraryTitle; ts: number }[] = [];
  vodRows.forEach((row, index) => {
    const rawId = String(row.stream_id ?? '');
    if (!rawId) return;
    const id = `vod-${rawId}`;
    if (byId.has(id)) return;
    const catId = String(row.category_id ?? '');
    const genreName = vodCatNames.get(catId) ?? 'أفلام';
    const genreSlug = vodCatToSlug.get(catId);
    const rawImg = row.stream_icon || row.cover || '';
    const { posterUrl, rawPosterUrl } = buildPosterUrls(rawImg);
    const title = String(row.name ?? '').trim() || `Movie ${rawId}`;
    const item: LibraryTitle = {
      id,
      rawId,
      type: 'movie',
      title,
      year: parseYear(row.year, row.releaseDate, title),
      rating: parseRating(row.rating, row.rating_5based),
      genre: genreName,
      genreSlug,
      categoryId: catId,
      containerExtension: row.container_extension || 'mp4',
      overview: typeof row.plot === 'string' && row.plot.trim() ? row.plot.trim() : undefined,
      posterUrl,
      backdropUrl: posterUrl,
      rawPosterUrl,
      rawBackdropUrl: rawPosterUrl,
      palette: MONO_PALETTES[index % MONO_PALETTES.length],
      motif: (index % 4) as 0 | 1 | 2 | 3,
      popularity: Math.max(1, vodRows.length - index),
      isPlaceholder: false,
    };
    byId.set(id, item);
    moviesWithTs.push({ item, ts: parseTimestamp(row.added, row.stream_id) });
  });

  const seriesWithTs: { item: LibraryTitle; ts: number }[] = [];
  seriesRows.forEach((row, index) => {
    const rawId = String(row.series_id ?? '');
    if (!rawId) return;
    const id = `ser-${rawId}`;
    if (byId.has(id)) return;
    const catId = String(row.category_id ?? '');
    const genreName = seriesCatNames.get(catId) ?? 'مسلسلات';
    const genreSlug = seriesCatToSlug.get(catId);
    const rawImg = row.cover || row.stream_icon || '';
    const rawBackdrop = extractBackdropRaw(row.backdrop_path, rawImg);
    const { posterUrl, rawPosterUrl } = buildPosterUrls(rawImg);
    const backdropBuilt = buildPosterUrls(rawBackdrop);
    const title = String(row.name ?? '').trim() || `Series ${rawId}`;
    const item: LibraryTitle = {
      id,
      rawId,
      type: 'tv',
      title,
      year: parseYear(row.year, row.releaseDate, title),
      rating: parseRating(row.rating, row.rating_5based),
      genre: genreName,
      genreSlug,
      categoryId: catId,
      overview: typeof row.plot === 'string' && row.plot.trim() ? row.plot.trim() : undefined,
      posterUrl,
      backdropUrl: backdropBuilt.posterUrl ?? posterUrl,
      rawPosterUrl,
      rawBackdropUrl: backdropBuilt.rawPosterUrl ?? rawPosterUrl,
      palette: MONO_PALETTES[(index + 2) % MONO_PALETTES.length],
      motif: ((index + 1) % 4) as 0 | 1 | 2 | 3,
      popularity: Math.max(1, seriesRows.length - index),
      isPlaceholder: false,
    };
    byId.set(id, item);
    seriesWithTs.push({
      item,
      ts: parseTimestamp(row.last_modified ?? row.added, row.series_id),
    });
  });

  const movies = moviesWithTs.map((entry) => entry.item);
  const series = seriesWithTs.map((entry) => entry.item);

  // Attach representative artwork to genres and build Collections from populated categories.
  const genreCounts = new Map<string, number>();
  for (const item of [...movies, ...series]) {
    if (!item.genreSlug) continue;
    genreCounts.set(item.genreSlug, (genreCounts.get(item.genreSlug) ?? 0) + 1);
    const g = genresBySlug.get(item.genreSlug);
    if (g && !g.posterUrl && (item.backdropUrl || item.posterUrl)) {
      g.posterUrl = item.backdropUrl ?? item.posterUrl;
      g.rawPosterUrl = item.rawBackdropUrl ?? item.rawPosterUrl;
    }
  }

  const populatedGenres = genres.filter((g) => (genreCounts.get(g.slug) ?? 0) > 0);
  const finalGenres = populatedGenres.length > 0 ? populatedGenres : genres;

  // Full, ordered collections. Home shows the first 24 of each; a View All
  // page shows every title the source returned, in the same order.
  const latestMoviesFull = dedupeTitles(
    [...moviesWithTs].sort((a, b) => b.ts - a.ts).map((e) => e.item),
  );
  const latestTvShowsFull = dedupeTitles(
    [...seriesWithTs].sort((a, b) => b.ts - a.ts).map((e) => e.item),
  );
  const trendingMoviesFull = dedupeTitles(
    [...movies].sort((a, b) => b.popularity - a.popularity),
  );
  const trendingTvShowsFull = dedupeTitles(
    [...series].sort((a, b) => b.popularity - a.popularity),
  );
  const topRatedMoviesFull = dedupeTitles(
    [...movies].sort((a, b) => b.rating - a.rating || b.popularity - a.popularity),
  );
  const topRatedTvShowsFull = dedupeTitles(
    [...series].sort((a, b) => b.rating - a.rating || b.popularity - a.popularity),
  );

  const latestMovies = latestMoviesFull.slice(0, 24);
  const latestTvShows = latestTvShowsFull.slice(0, 24);
  const trendingMovies = trendingMoviesFull.slice(0, 24);
  const trendingTvShows = trendingTvShowsFull.slice(0, 24);
  const topRatedMovies = topRatedMoviesFull.slice(0, 24);
  const topRatedTvShows = topRatedTvShowsFull.slice(0, 24);

  const sections: Record<CollectionKey, MediaItem[]> = {
    'latest-movies': latestMoviesFull,
    'trending-movies': trendingMoviesFull,
    'top-rated-movies': topRatedMoviesFull,
    'latest-tv': latestTvShowsFull,
    'trending-tv': trendingTvShowsFull,
    'top-rated-tv': topRatedTvShowsFull,
  };

  const featuredCandidate =
    latestMovies.find((m) => Boolean(m.posterUrl)) ??
    latestTvShows.find((s) => Boolean(s.posterUrl)) ??
    movies[0] ??
    series[0] ??
    null;

  const featured: FeaturedItem | null = featuredCandidate
    ? {
        ...featuredCandidate,
        description: featuredCandidate.overview ?? '',
      }
    : null;

  // Dynamic hero: the newest movies and TV shows merged and ordered by the
  // real catalog addition timestamp (movies: `added`; series:
  // `last_modified`/`added`), deduplicated, capped so the carousel never
  // loads the whole catalogue into memory.
  const heroItems: FeaturedItem[] = dedupeTitles(
    [...moviesWithTs, ...seriesWithTs]
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 12)
      .map((entry) => entry.item),
  ).map((item) => ({ ...item, description: item.overview ?? '' }));

  const collections: Collection[] = [...finalGenres]
    .map((g, idx) => ({
      id: `col-${g.slug}`,
      slug: g.slug,
      name: g.name,
      description: g.description,
      titleCount: genreCounts.get(g.slug) ?? 0,
      posterUrl: g.posterUrl,
      rawPosterUrl: g.rawPosterUrl,
      palette: MONO_PALETTES[idx % MONO_PALETTES.length],
      motif: (idx % 4) as 0 | 1 | 2 | 3,
      isPlaceholder: false,
    }))
    .filter((c) => c.titleCount > 0)
    .sort((a, b) => b.titleCount - a.titleCount)
    .slice(0, 10);

  return {
    movies,
    series,
    byId,
    genres: finalGenres,
    genresBySlug,
    featured,
    heroItems,
    latestMovies,
    latestTvShows,
    trendingMovies,
    trendingTvShows,
    topRatedMovies,
    topRatedTvShows,
    collections,
    sections,
  };
}

function mapSeriesInfo(raw: StarNetSeriesInfoRaw): LoadedSeriesInfo {
  const info = raw.info ?? {};
  const coverUrls = buildPosterUrls(info.cover);
  const backdropRaw = extractBackdropRaw(info.backdrop_path, info.cover);
  const backdropUrls = buildPosterUrls(backdropRaw);

  const namedSeasons = Array.isArray(raw.seasons) ? raw.seasons : [];
  const episodesMap = raw.episodes ?? {};

  const seasons: CatalogueSeason[] = Object.keys(episodesMap)
    .sort((a, b) => Number(a) - Number(b))
    .map((seasonKey) => {
      const seasonNum = Number(seasonKey) || 1;
      const rawEntry = episodesMap[seasonKey];
      const rawList: StarNetEpisodeRaw[] = Array.isArray(rawEntry)
        ? rawEntry
        : rawEntry && typeof rawEntry === 'object' && ('id' in rawEntry || 'stream_id' in rawEntry)
          ? [rawEntry as StarNetEpisodeRaw]
          : Object.values((rawEntry as Record<string, StarNetEpisodeRaw>) ?? {});

      const meta = namedSeasons.find((s) => String(s.season_number) === String(seasonKey));
      const seasonName = meta?.name?.trim() ? meta.name.trim() : `Season ${seasonNum}`;

      const episodes: CatalogueEpisode[] = rawList
        .filter((ep) => ep && (ep.id !== undefined || ep.stream_id !== undefined))
        .map((ep, idx) => {
          const epRawId = String(ep.id ?? ep.stream_id ?? '');
          const epNum = Number(ep.episode_num) || idx + 1;
          const stillCandidate = ep.info?.movie_image || ep.movie_image || ep.cover || '';
          const stillBuilt = buildPosterUrls(stillCandidate);
          const epOverview = (ep.info?.plot || ep.plot || '').trim() || undefined;
          const airDate = (ep.info?.releasedate || ep.info?.air_date || '').trim() || undefined;
          return {
            rawId: epRawId,
            number: epNum,
            title: String(ep.title ?? '').trim() || `Episode ${epNum}`,
            containerExtension: ep.container_extension || 'mp4',
            runtimeMinutes: parseRuntimeMinutes(ep.info?.duration_secs, ep.info?.duration),
            airDate,
            overview: epOverview,
            stillUrl: stillBuilt.posterUrl,
            rawStillUrl: stillBuilt.rawPosterUrl,
          };
        });

      return {
        number: seasonNum,
        name: seasonName,
        episodes,
      };
    })
    .filter((s) => s.episodes.length > 0);

  const parsedRating = parseRating(info.rating);
  const parsedYear = info.year || info.releaseDate ? parseYear(info.year, info.releaseDate) : undefined;

  return {
    overview: typeof info.plot === 'string' && info.plot.trim() ? info.plot.trim() : undefined,
    posterUrl: coverUrls.posterUrl,
    rawPosterUrl: coverUrls.rawPosterUrl,
    backdropUrl: backdropUrls.posterUrl ?? coverUrls.posterUrl,
    rawBackdropUrl: backdropUrls.rawPosterUrl ?? coverUrls.rawPosterUrl,
    year: parsedYear,
    rating: parsedRating > 0 ? parsedRating : undefined,
    seasons,
  };
}

function buildFromPayload(payload: CataloguePayload): BuiltCatalogue {
  return buildCatalogue(
    payload.vodCategories,
    payload.vodStreams,
    payload.seriesCategories,
    payload.seriesList,
  );
}

export function CatalogueProvider({ children }: { children: ReactNode }) {
  const [authStatus, setAuthStatus] = useState<AuthStatus>('booting');
  const [account, setAccount] = useState<StarNetAccount | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [loading, setLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState<string | null>(null);
  const [catalogue, setCatalogue] = useState<BuiltCatalogue>(EMPTY_CATALOGUE);
  const [favoriteKeys, setFavoriteKeys] = useState<Set<string>>(new Set());
  const [recentViews, setRecentViews] = useState<MediaItem[]>([]);
  const [catalogueUpdatedAt, setCatalogueUpdatedAt] = useState<number | null>(null);

  const seriesCacheRef = useRef<Map<string, LoadedSeriesInfo>>(new Map());
  const hasCatalogueRef = useRef(false);

  const syncLibraryFavorites = useCallback((lib?: StarNetLibraryRaw | null) => {
    if (!lib || !Array.isArray(lib.favorites)) return;
    const keys = new Set<string>();
    for (const fav of lib.favorites) {
      if (fav.kind === 'movie') keys.add(`vod-${fav.id}`);
      else if (fav.kind === 'series') keys.add(`ser-${fav.id}`);
    }
    setFavoriteKeys(keys);
  }, []);

  const applyCatalogue = useCallback((payload: CataloguePayload, savedAt: number) => {
    const built = buildFromPayload(payload);
    setCatalogue(built);
    setCatalogueUpdatedAt(savedAt);
    hasCatalogueRef.current = true;
    // Browsing history keeps its own record, but any fresh metadata for the
    // same id replaces the stale copy on screen right away.
    setRecentViews((previous) =>
      previous.map((entry) => built.byId.get(entry.id) ?? entry),
    );
  }, []);

  const loadAllContent = useCallback(
    async (options?: { force?: boolean }) => {
      const hasData = hasCatalogueRef.current;
      if (!hasData) setLoading(true);
      setCatalogueError(null);
      try {
        const [result, lib] = await Promise.all([
          loadCataloguePayload({ force: options?.force }),
          fetchLibrary().catch(() => null),
        ]);
        applyCatalogue(result.payload, result.savedAt);
        syncLibraryFavorites(lib);
      } catch (err) {
        if (err instanceof StarNetApiError && err.status === 401) {
          setAuthStatus('signed_out');
          setAccount(null);
          return;
        }
        if (err instanceof StarNetApiError && err.blocked) {
          setAuthError(err.message);
          setAuthStatus('signed_out');
          setAccount(null);
          return;
        }
        setCatalogueError(err instanceof Error ? err.message : 'تعذر تحميل المحتوى');
      } finally {
        setLoading(false);
      }
    },
    [applyCatalogue, syncLibraryFavorites],
  );

  /**
   * Paint the persisted catalogue first, then let the network replace it.
   * A fresh cache (inside its three-hour window) is enough on its own; a
   * stale one is shown immediately and refreshed in the background.
   */
  const startContent = useCallback(async () => {
    const cached = await readCachedCatalogue();
    if (cached) {
      applyCatalogue(cached.value, cached.savedAt);
      setLoading(false);
      if (Date.now() < cached.expiresAt) return;
    }
    await loadAllContent();
  }, [applyCatalogue, loadAllContent]);

  useEffect(() => {
    void initializeCaches().then(() => {
      const restored = getRecentViews().map(recentViewToMedia);
      if (restored.length > 0) setRecentViews(restored);
    });
  }, []);

  useEffect(() => {
    let alive = true;
    // Public build: the server URL is user-provided and must be loaded
    // before any restore/login request can target it.
    void loadServerOrigin()
      .then(() => starnetRestoreSession())
      .then((restored) => {
        if (!alive) return;
        if (restored.loggedIn) {
          setAccount(restored.account);
          setAuthStatus('signed_in');
          void startContent();
        } else {
          if (restored.blockedReason) setAuthError(restored.blockedReason);
          setAuthStatus('signed_out');
        }
      })
      .catch(() => {
        if (alive) setAuthStatus('signed_out');
      });
    return () => {
      alive = false;
    };
  }, [startContent]);

  const signIn = useCallback(
    async (username: string, password: string, serverUrl?: string): Promise<boolean> => {
      setSigningIn(true);
      setAuthError(null);
      try {
        if (serverUrl) {
          await saveServerOrigin(serverUrl);
        }
        const loggedAccount = await starnetLogin(username, password);
        setAccount(loggedAccount);
        setAuthStatus('signed_in');
        await startContent();
        return true;
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول');
        return false;
      } finally {
        setSigningIn(false);
      }
    },
    [startContent],
  );

  const signOut = useCallback(async () => {
    await starnetLogout();
    seriesCacheRef.current.clear();
    hasCatalogueRef.current = false;
    setCatalogue(EMPTY_CATALOGUE);
    setCatalogueUpdatedAt(null);
    setFavoriteKeys(new Set());
    setAccount(null);
    setAuthError(null);
    setLoading(false);
    setAuthStatus('signed_out');
  }, []);

  const recentById = useMemo(() => {
    const map = new Map<string, MediaItem>();
    for (const item of recentViews) map.set(item.id, item);
    return map;
  }, [recentViews]);

  const findTitleById = useCallback(
    (id: string) => catalogue.byId.get(id) ?? recentById.get(id),
    [catalogue, recentById],
  );

  const recordRecentView = useCallback(async (item: MediaItem) => {
    const next = await persistRecentView(item);
    setRecentViews(next.map(recentViewToMedia));
  }, []);

  const similarTitles = useCallback(
    (item: MediaItem, limit = 12): MediaItem[] => {
      const pool = item.type === 'movie' ? catalogue.movies : catalogue.series;
      const sameCategory: MediaItem[] = [];
      const fallback: MediaItem[] = [];
      for (const candidate of pool) {
        if (candidate.id === item.id) continue;
        if (candidate.categoryId && candidate.categoryId === item.categoryId) {
          sameCategory.push(candidate);
          if (sameCategory.length >= limit) return sameCategory;
        } else if (fallback.length < limit) {
          fallback.push(candidate);
        }
      }
      return [...sameCategory, ...fallback].slice(0, limit);
    },
    [catalogue],
  );

  const getGenreBySlug = useCallback(
    (slug: string) => {
      const direct = catalogue.genresBySlug.get(slug);
      if (direct) return direct;
      const norm = normalizeArabic(slug);
      return catalogue.genres.find(
        (g) => g.slug === slug || normalizeArabic(g.name) === norm,
      );
    },
    [catalogue],
  );

  const getGenreTitles = useCallback(
    (genre: Genre): LibraryTitle[] => {
      const vodSet = new Set(genre.vodCategoryIds ?? []);
      const serSet = new Set(genre.seriesCategoryIds ?? []);
      const matchedMovies = catalogue.movies.filter(
        (m) => (m.categoryId && vodSet.has(m.categoryId)) || m.genreSlug === genre.slug,
      );
      const matchedSeries = catalogue.series.filter(
        (s) => (s.categoryId && serSet.has(s.categoryId)) || s.genreSlug === genre.slug,
      );
      return [...matchedMovies, ...matchedSeries];
    },
    [catalogue],
  );

  const searchTitles = useCallback(
    (query: string, limit = 60): MediaItem[] => {
      const term = normalizeArabic(query);
      if (!term) return [];

      const scored: { item: MediaItem; score: number }[] = [];
      const checkPool = (pool: LibraryTitle[]) => {
        for (const item of pool) {
          const normTitle = normalizeArabic(item.title);
          let score = 0;
          if (normTitle === term) score = 100;
          else if (normTitle.startsWith(term)) score = 85;
          else if (normTitle.includes(` ${term}`)) score = 70;
          else if (normTitle.includes(term)) score = 50;
          else if (normalizeArabic(item.genre).includes(term)) score = 20;
          if (score > 0) {
            scored.push({ item, score });
          }
        }
      };

      checkPool(catalogue.movies);
      checkPool(catalogue.series);

      scored.sort((a, b) => b.score - a.score || b.item.rating - a.item.rating);
      return scored.slice(0, limit).map((entry) => entry.item);
    },
    [catalogue],
  );

  const getCollectionTitles = useCallback(
    (key: CollectionKey): MediaItem[] => catalogue.sections[key] ?? [],
    [catalogue],
  );

  const isInWatchlist = useCallback(
    (item: MediaItem) => favoriteKeys.has(item.id),
    [favoriteKeys],
  );

  const toggleWatchlist = useCallback(
    async (item: MediaItem) => {
      const optimisticNext = new Set(favoriteKeys);
      if (optimisticNext.has(item.id)) optimisticNext.delete(item.id);
      else optimisticNext.add(item.id);
      setFavoriteKeys(optimisticNext);

      if (!item.rawId) return;
      try {
        const updated = await toggleFavoriteRemote({
          id: item.rawId,
          kind: item.type === 'tv' ? 'series' : 'movie',
          name: item.title,
          img: item.rawPosterUrl ?? '',
          ext: item.containerExtension ?? '',
        });
        syncLibraryFavorites(updated);
      } catch {
        // Keep optimistic state if offline.
      }
    },
    [favoriteKeys, syncLibraryFavorites],
  );

  const loadSeriesDetails = useCallback(async (rawSeriesId: string): Promise<LoadedSeriesInfo | null> => {
    if (!rawSeriesId) return null;
    const cached = seriesCacheRef.current.get(rawSeriesId);
    if (cached) return cached;
    try {
      const mapped = await loadSeriesDetailsCached(rawSeriesId, mapSeriesInfo);
      seriesCacheRef.current.set(rawSeriesId, mapped);
      return mapped;
    } catch {
      // The persistent layer already tried its stale copy; a screen can
      // still paint the memory copy when one was hydrated at boot.
      return peekCachedSeriesDetails(rawSeriesId);
    }
  }, []);

  const getCachedSeriesDetails = useCallback(
    (rawSeriesId: string): LoadedSeriesInfo | null =>
      seriesCacheRef.current.get(rawSeriesId) ?? peekCachedSeriesDetails(rawSeriesId),
    [],
  );

  const reloadCatalogue = useCallback(
    () => loadAllContent({ force: true }),
    [loadAllContent],
  );

  const value = useMemo<CatalogueContextValue>(
    () => ({
      authStatus,
      account,
      authError,
      signingIn,
      signIn,
      signOut,
      loading,
      catalogueError,
      reloadCatalogue,
      featured: catalogue.featured,
      heroItems: catalogue.heroItems,
      latestMovies: catalogue.latestMovies,
      latestTvShows: catalogue.latestTvShows,
      trendingMovies: catalogue.trendingMovies,
      trendingTvShows: catalogue.trendingTvShows,
      topRatedMovies: catalogue.topRatedMovies,
      topRatedTvShows: catalogue.topRatedTvShows,
      collections: catalogue.collections,
      genres: catalogue.genres,
      findTitleById,
      similarTitles,
      getGenreBySlug,
      getGenreTitles,
      searchTitles,
      getCollectionTitles,
      isInWatchlist,
      toggleWatchlist,
      loadSeriesDetails,
      getCachedSeriesDetails,
      recentViews,
      recordRecentView,
      catalogueUpdatedAt,
    }),
    [
      authStatus,
      account,
      authError,
      signingIn,
      signIn,
      signOut,
      loading,
      catalogueError,
      reloadCatalogue,
      catalogue,
      findTitleById,
      similarTitles,
      getGenreBySlug,
      getGenreTitles,
      searchTitles,
      getCollectionTitles,
      isInWatchlist,
      toggleWatchlist,
      loadSeriesDetails,
      getCachedSeriesDetails,
      recentViews,
      recordRecentView,
      catalogueUpdatedAt,
    ],
  );

  return <CatalogueContext.Provider value={value}>{children}</CatalogueContext.Provider>;
}

export function useCatalogue(): CatalogueContextValue {
  const ctx = useContext(CatalogueContext);
  if (!ctx) {
    throw new Error('useCatalogue must be used inside CatalogueProvider');
  }
  return ctx;
}
