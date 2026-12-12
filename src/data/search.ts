import {
  featured,
  latestMovies,
  latestTvShows,
  trendingMovies,
  trendingTvShows,
  type MediaItem,
} from './homeMock';
import { genreCatalog, getGenreTitles } from './libraryMock';

/**
 * Local preview search over the mock catalogue. Movies and TV shows are
 * searched together and ranked by relevance in one mixed list. When a real
 * data source connects, this module is replaced by its search call and the
 * screen keeps the same contract.
 */

const pool: MediaItem[] = (() => {
  const seen = new Set<string>();
  const items: MediaItem[] = [];
  const add = (item: MediaItem) => {
    const key = `${item.type}:${item.title.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push(item);
  };
  [featured, ...latestMovies, ...latestTvShows, ...trendingMovies, ...trendingTvShows].forEach(add);
  genreCatalog.forEach((genre) => getGenreTitles(genre).forEach(add));
  return items;
})();

function relevance(item: MediaItem, term: string): number {
  const title = item.title.toLowerCase();
  if (title === term) return 100;
  if (title.startsWith(term)) return 80;
  if (title.split(/\s+/).some((word) => word.startsWith(term))) return 60;
  if (title.includes(term)) return 40;
  if (item.genre.toLowerCase().includes(term)) return 20;
  return 0;
}

const allItems: MediaItem[] = [
  featured,
  ...latestMovies,
  ...latestTvShows,
  ...trendingMovies,
  ...trendingTvShows,
  ...genreCatalog.flatMap((genre) => getGenreTitles(genre)),
];

/** Details lookup over the same preview catalogue search uses. */
export function findTitleById(id: string): MediaItem | undefined {
  return allItems.find((item) => item.id === id);
}

/** Same type only, genre matches first, then rating. Never mixes types. */
export function similarTitles(item: MediaItem, limit = 10): MediaItem[] {
  const seen = new Set<string>([item.title.toLowerCase()]);
  const result: MediaItem[] = [];
  const candidates = allItems
    .filter((candidate) => candidate.type === item.type && candidate.id !== item.id)
    .sort((a, b) => {
      const genreScore = Number(b.genre === item.genre) - Number(a.genre === item.genre);
      return genreScore || b.rating - a.rating;
    });
  for (const candidate of candidates) {
    const key = candidate.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(candidate);
    if (result.length >= limit) break;
  }
  return result;
}

export function searchTitles(query: string): MediaItem[] {
  const term = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!term) return [];
  return pool
    .map((item) => ({ item, score: relevance(item, term) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.item.rating - a.item.rating)
    .map((entry) => entry.item);
}
