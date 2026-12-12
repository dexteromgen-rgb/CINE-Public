import { router } from 'expo-router';

/**
 * Typed player interface. Every entry point (movie details, TV details,
 * an episode row, a downloaded file) hands the player a PlayerRequest
 * carrying a real, already-resolved source. The player never invents or
 * hardcodes a playback URL: when no source exists, callers keep showing
 * the honest unavailable notice instead of opening the player.
 */

export type PlayerContentType = 'auto' | 'progressive' | 'hls' | 'dash' | 'smoothStreaming';

export type PlayerSource = {
  /** Remote URL or local file URI of the video. */
  uri: string;
  /** Headers sent with the video request (native platforms). */
  headers?: Record<string, string>;
  /**
   * Stream kind hint for URIs without a standard extension, e.g. an HLS
   * playlist served from a path that does not end in .m3u8.
   */
  contentType?: PlayerContentType;
};

export type PlayerKind = 'movie' | 'episode' | 'local';

/**
 * Artwork and TV identity for Watch History. The player stores this with the
 * progress record so history cards can draw the right image after a restart,
 * without the catalogue or the network.
 */
export type PlayerArtwork = {
  posterUrl?: string;
  rawPosterUrl?: string;
  stillUrl?: string;
  rawStillUrl?: string;
  seriesTitle?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeTitle?: string;
  episodeId?: string;
};

export type StarNetPlayRef = {
  kind: 'movie' | 'episode';
  rawId: string;
  ext: string;
  rawImg?: string;
};

export type PlayerRequest = {
  /** Stable identifier used for playback-progress storage. */
  mediaId: string;
  title: string;
  /** Secondary line, e.g. "S1 E2 · Episode title" for episodes. */
  subtitle?: string;
  kind: PlayerKind;
  source: PlayerSource;
  /** Ordered fallback URIs tried automatically if primary stream fails. */
  fallbackUris?: string[];
  /** Reference for remote progress sync and token-fresh resume. */
  starnetRef?: StarNetPlayRef;
  /** Optional catalogue metadata, stored in watch history at playback. */
  year?: number;
  mediaType?: 'movie' | 'tv';
  posterPalette?: [string, string];
  posterMotif?: 0 | 1 | 2 | 3;
  posterUrl?: string;
  /** Episode still, series identity and raw paths for Watch History. */
  artwork?: PlayerArtwork;
  /**
   * Neighbouring episodes when a real queue exists. Reserved for the
   * episode queue: route params carry one request at a time today, so
   * next/previous controls appear only once a queue is wired through.
   */
  next?: PlayerRequest;
  previous?: PlayerRequest;
};

/** Opens the full-screen player route for a resolved request. */
export function openPlayer(request: PlayerRequest) {
  router.push({
    pathname: '/player',
    params: {
      mediaId: request.mediaId,
      title: request.title,
      subtitle: request.subtitle ?? '',
      kind: request.kind,
      uri: request.source.uri,
      contentType: request.source.contentType ?? 'auto',
      headers: request.source.headers ? JSON.stringify(request.source.headers) : '',
      fallbackUris: request.fallbackUris?.length ? JSON.stringify(request.fallbackUris) : '',
      starnetRef: request.starnetRef ? JSON.stringify(request.starnetRef) : '',
      year: request.year ? String(request.year) : '',
      mediaType: request.mediaType ?? '',
      posterPalette: request.posterPalette ? request.posterPalette.join(',') : '',
      posterMotif: request.posterMotif !== undefined ? String(request.posterMotif) : '',
      posterUrl: request.posterUrl ?? '',
      artwork: request.artwork ? JSON.stringify(request.artwork) : '',
    },
  });
}
