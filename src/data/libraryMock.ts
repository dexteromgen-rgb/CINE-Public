import type { MediaItem, MediaType } from './homeMock';

/**
 * Development mock genre catalog for Phase 03. The Library tab is a
 * genre-only discovery area. When a real data source connects, its genre
 * list replaces this catalog; screens must not assume these 18 are all.
 * Counts are deliberately absent: never imply preview counts are live.
 */

export type Genre = {
  slug: string;
  name: string;
  description: string;
  posterUrl?: string;
  rawPosterUrl?: string;
  vodCategoryIds?: string[];
  seriesCategoryIds?: string[];
  palette: [string, string];
  motif: 0 | 1 | 2 | 3;
  isPlaceholder?: boolean;
};

export type LibraryTitle = MediaItem & {
  popularity: number;
};

const GENRE_ROWS: [name: string, description: string, palette: [string, string]][] = [
  ['Action', 'High stakes, set pieces and momentum.', ['#7A2E2E', '#D99A6C']],
  ['Adventure', 'Journeys, quests and far places.', ['#274436', '#8FB996']],
  ['Animation', 'Drawn, rendered and stop-motion worlds.', ['#3D348B', '#F7B801']],
  ['Comedy', 'Wit, warmth and well-timed chaos.', ['#8A6D3B', '#E3C878']],
  ['Crime', 'Heists, detectives and moral grey.', ['#33272A', '#B5654D']],
  ['Documentary', 'Real people, real places, true stories.', ['#1F4E5F', '#6FB3B8']],
  ['Drama', 'Character first, consequences always.', ['#2E4057', '#8AA8C8']],
  ['Family', 'Stories for every generation together.', ['#5B7553', '#C9D6A3']],
  ['Fantasy', 'Magic, myth and secondary worlds.', ['#4A3566', '#B79FD1']],
  ['History', 'Periods, empires and turning points.', ['#5C4033', '#C8A24A']],
  ['Horror', 'Dread, darkness and things unseen.', ['#232946', '#6C7BA2']],
  ['Music', 'Performers, scenes and soundtracks.', ['#6B2737', '#C97B84']],
  ['Mystery', 'Clues, secrets and slow reveals.', ['#33393F', '#9AA5B1']],
  ['Romance', 'Love in all its timing problems.', ['#8E4A5B', '#E3A6B0']],
  ['Science Fiction', 'Futures, first contact and big ideas.', ['#143C4B', '#4FA3A5']],
  ['Thriller', 'Tension engineered to the last frame.', ['#3A2E39', '#9C6B8F']],
  ['War', 'Conflict, sacrifice and survival.', ['#4B4A3A', '#A3A380']],
  ['Western', 'Frontiers, outlaws and long horizons.', ['#7A4A21', '#D9A05B']],
];

export const genreCatalog: Genre[] = GENRE_ROWS.map(([name, description, palette], index) => ({
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  name,
  description,
  palette,
  motif: (index % 4) as Genre['motif'],
  isPlaceholder: true,
}));

export function getGenre(slug: string): Genre | undefined {
  return genreCatalog.find((genre) => genre.slug === slug);
}

const TITLE_A = ['Iron', 'Silent', 'Golden', 'Broken', 'Hidden', 'Scarlet', 'Northern', 'Velvet', 'Hollow', 'Burning', 'Quiet', 'Electric'];
const TITLE_B = ['Harbor', 'Empire', 'Signal', 'Garden', 'Meridian', 'Archive', 'Horizon', 'Compass', 'Lantern', 'Frontier', 'Season', 'Requiem'];

/**
 * Deterministic preview titles for a genre: 6 movies and 6 TV shows.
 * Invented for layout and interaction testing, flagged as placeholder.
 */
export function getGenreTitles(genre: Genre): LibraryTitle[] {
  const seed = genreCatalog.indexOf(genre) * 7;
  return Array.from({ length: 12 }, (_, index) => {
    const type: MediaType = index % 2 === 0 ? 'movie' : 'tv';
    const title = `${TITLE_A[(seed + index) % TITLE_A.length]} ${TITLE_B[(seed + index * 5) % TITLE_B.length]}`;
    return {
      id: `${genre.slug}-${index}`,
      type,
      title,
      year: 2015 + ((seed + index * 3) % 12),
      rating: Math.round((6.4 + ((seed + index * 37) % 26) / 10) * 10) / 10,
      genre: genre.name,
      palette: [genre.palette[0], genre.palette[1]] as [string, string],
      motif: ((seed + index) % 4) as MediaItem['motif'],
      popularity: 100 - index * 6 - (seed % 5),
      isPlaceholder: true as const,
    };
  });
}
