/**
 * Development mock data for Phase 02. There is no data source yet, so every
 * item here is invented preview content, flagged with `isPlaceholder`, and
 * the Home screen labels it as preview data. Replace this module with the
 * real catalogue layer in a later phase; components only read these types.
 */

export type MediaType = 'movie' | 'tv';

export type MediaItem = {
  id: string;
  rawId?: string;
  type: MediaType;
  title: string;
  year: number;
  rating: number;
  genre: string;
  genreSlug?: string;
  categoryId?: string;
  containerExtension?: string;
  overview?: string;
  posterUrl?: string;
  backdropUrl?: string;
  rawPosterUrl?: string;
  rawBackdropUrl?: string;
  palette: [string, string];
  motif: 0 | 1 | 2 | 3;
  isPlaceholder?: boolean;
};

export type FeaturedItem = MediaItem & {
  description: string;
};

export type Collection = {
  id: string;
  slug?: string;
  name: string;
  description: string;
  titleCount: number;
  posterUrl?: string;
  rawPosterUrl?: string;
  palette: [string, string];
  motif: 0 | 1 | 2 | 3;
  isPlaceholder?: boolean;
};

export type UpcomingItem = {
  id: string;
  type: MediaType;
  title: string;
  /** Never invent a date: TBA until a real source provides one. */
  releaseLabel: string;
  posterUrl?: string;
  rawPosterUrl?: string;
  palette: [string, string];
  motif: 0 | 1 | 2 | 3;
  isPlaceholder?: boolean;
};

const PALETTES: [string, string][] = [
  ['#2E4057', '#8AA8C8'],
  ['#7A2E2E', '#D99A6C'],
  ['#274436', '#8FB996'],
  ['#4A3566', '#B79FD1'],
  ['#8A6D3B', '#E3C878'],
  ['#1F4E5F', '#6FB3B8'],
  ['#6B2737', '#C97B84'],
  ['#33393F', '#9AA5B1'],
];

/**
 * `offset` must not overlap with the offset of any other row of the same
 * type: the generated ids are item keys in the carousels, and the
 * top-rated list merges two rows, so a repeated id gives duplicate keys.
 */
function media(
  type: MediaType,
  rows: [title: string, year: number, rating: number, genre: string][],
  offset: number,
): MediaItem[] {
  return rows.map(([title, year, rating, genre], index) => ({
    id: `${type}-${offset + index}`,
    type,
    title,
    year,
    rating,
    genre,
    palette: PALETTES[(offset + index) % PALETTES.length],
    motif: ((offset + index) % 4) as MediaItem['motif'],
    isPlaceholder: true,
  }));
}

export const featured: FeaturedItem = {
  id: 'featured-1',
  type: 'movie',
  title: 'The Last Reel',
  year: 2026,
  rating: 8.4,
  genre: 'Drama',
  palette: ['#1E2A38', '#C96F4A'],
  motif: 3,
  isPlaceholder: true,
  description:
    'A projectionist in a closing cinema races to save the last print of a lost film. Preview synopsis for layout only.',
};

export const latestMovies = media(
  'movie',
  [
    ['Glass Harbor', 2026, 7.8, 'Thriller'],
    ['Paper Moons', 2026, 7.5, 'Romance'],
    ['Northern Light', 2025, 8.1, 'Drama'],
    ['The Cartographer', 2026, 7.9, 'Adventure'],
    ['Velvet Static', 2025, 7.2, 'Crime'],
    ['A Quiet Orbit', 2026, 8.3, 'Science Fiction'],
    ['The Ninth Season', 2025, 7.6, 'Drama'],
    ['Salt and Smoke', 2026, 7.4, 'Western'],
  ],
  0,
);

export const latestTvShows = media(
  'tv',
  [
    ['Harbor Lights', 2026, 8.2, 'Drama'],
    ['Signal and Smoke', 2026, 8.0, 'Crime'],
    ['The Long Table', 2025, 7.7, 'Comedy'],
    ['Winter Court', 2026, 8.5, 'Drama'],
    ['Field Notes', 2025, 7.9, 'Documentary'],
    ['The Glasshouse', 2026, 7.8, 'Mystery'],
    ['Low Country', 2025, 8.1, 'Thriller'],
    ['Starling', 2026, 7.6, 'Science Fiction'],
  ],
  0,
);

export const trendingMovies = media(
  'movie',
  [
    ['Midnight City', 2025, 8.6, 'Crime'],
    ['The Hollow Crown', 2026, 8.2, 'Drama'],
    ['Echo Park', 2025, 7.9, 'Romance'],
    ['Iron Meadow', 2026, 8.0, 'Action'],
    ['The Archivist', 2025, 8.4, 'Mystery'],
    ['Blue Hour', 2026, 7.7, 'Drama'],
    ['Feral Hearts', 2025, 7.5, 'Thriller'],
    ['The Glass Sea', 2026, 8.1, 'Adventure'],
  ],
  8,
);

export const trendingTvShows = media(
  'tv',
  [
    ['The Night Desk', 2026, 8.7, 'Crime'],
    ['Cedar Falls', 2025, 8.3, 'Drama'],
    ['Orbital', 2026, 8.4, 'Science Fiction'],
    ['The Baker Street Club', 2025, 7.8, 'Comedy'],
    ['Ashes of Empire', 2026, 8.6, 'Drama'],
    ['Quiet Rooms', 2025, 8.0, 'Horror'],
    ['The Ferry', 2026, 7.9, 'Mystery'],
    ['Golden Hour', 2025, 8.2, 'Romance'],
  ],
  8,
);

export const topRatedMovies = [...trendingMovies, ...latestMovies]
  .sort((a, b) => b.rating - a.rating)
  .slice(0, 8);

export const topRatedTvShows = [...trendingTvShows, ...latestTvShows]
  .sort((a, b) => b.rating - a.rating)
  .slice(0, 8);

export const collections: Collection[] = [
  {
    id: 'col-harry-potter',
    name: 'Harry Potter',
    description: 'The complete wizarding saga, from first year to final battle.',
    titleCount: 8,
    palette: ['#2B2340', '#8E7CC3'],
    motif: 0,
    isPlaceholder: true,
  },
  {
    id: 'col-star-wars',
    name: 'Star Wars',
    description: 'A galaxy of trilogies, spin-offs and animated chapters.',
    titleCount: 11,
    palette: ['#101820', '#7E8CA3'],
    motif: 3,
    isPlaceholder: true,
  },
  {
    id: 'col-lotr',
    name: 'The Lord of the Rings',
    description: 'Middle-earth in extended editions and companion journeys.',
    titleCount: 6,
    palette: ['#22392B', '#A8B56B'],
    motif: 1,
    isPlaceholder: true,
  },
  {
    id: 'col-crime',
    name: 'Best Crime Movies',
    description: 'Heists, detectives and slow-burn moral collapses.',
    titleCount: 24,
    palette: ['#33272A', '#B5654D'],
    motif: 2,
    isPlaceholder: true,
  },
  {
    id: 'col-nineties',
    name: '1990s Cinema',
    description: 'The decade that rewired blockbusters and indie film alike.',
    titleCount: 32,
    palette: ['#3D348B', '#9A93B8'],
    motif: 0,
    isPlaceholder: true,
  },
  {
    id: 'col-psych',
    name: 'Psychological Thrillers',
    description: 'Unreliable minds, locked rooms and endings that reframe all.',
    titleCount: 18,
    palette: ['#232946', '#B8C1EC'],
    motif: 1,
    isPlaceholder: true,
  },
];

export const genres = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Drama',
  'Horror',
  'Romance',
  'Science Fiction',
  'Thriller',
  'Documentary',
];

export const upcoming: UpcomingItem[] = [
  { id: 'up-1', type: 'movie', title: 'The Winter Archive', releaseLabel: 'Date TBA', palette: PALETTES[0], motif: 1, isPlaceholder: true },
  { id: 'up-2', type: 'tv', title: 'Empire of Salt', releaseLabel: 'Date TBA', palette: PALETTES[3], motif: 0, isPlaceholder: true },
  { id: 'up-3', type: 'movie', title: 'A Field of Static', releaseLabel: 'Date TBA', palette: PALETTES[5], motif: 2, isPlaceholder: true },
  { id: 'up-4', type: 'movie', title: 'The Cartel of Birds', releaseLabel: 'Date TBA', palette: PALETTES[6], motif: 3, isPlaceholder: true },
  { id: 'up-5', type: 'tv', title: 'Northbound', releaseLabel: 'Date TBA', palette: PALETTES[2], motif: 1, isPlaceholder: true },
  { id: 'up-6', type: 'movie', title: 'Paper Empire', releaseLabel: 'Date TBA', palette: PALETTES[4], motif: 0, isPlaceholder: true },
];
