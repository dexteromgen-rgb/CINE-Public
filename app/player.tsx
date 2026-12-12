import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { PlayerScreen } from '@/components/player/PlayerScreen';
import type {
  PlayerArtwork,
  PlayerContentType,
  PlayerKind,
  PlayerRequest,
  StarNetPlayRef,
} from '@/player/types';

const KINDS: PlayerKind[] = ['movie', 'episode', 'local'];
const CONTENT_TYPES: PlayerContentType[] = ['auto', 'progressive', 'hls', 'dash', 'smoothStreaming'];

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

/**
 * Player route. Params are memoized by their primitive strings so orientation
 * changes or parent re-renders never recreate `request` or interrupt playback.
 */
export default function PlayerRoute() {
  const params = useLocalSearchParams();
  const uri = first(params.uri);
  const mediaId = first(params.mediaId);
  const title = first(params.title);
  const subtitle = first(params.subtitle);
  const kindRaw = first(params.kind);
  const contentTypeRaw = first(params.contentType);
  const headersRaw = first(params.headers);
  const fallbackUrisRaw = first(params.fallbackUris);
  const starnetRefRaw = first(params.starnetRef);
  const artworkRaw = first(params.artwork);
  const yearRaw = first(params.year);
  const mediaTypeRaw = first(params.mediaType);
  const posterPaletteRaw = first(params.posterPalette);
  const posterMotifRaw = first(params.posterMotif);
  const posterUrlRaw = first(params.posterUrl);

  const request = useMemo<PlayerRequest | null>(() => {
    if (!uri) return null;

    const kind = KINDS.includes(kindRaw as PlayerKind) ? (kindRaw as PlayerKind) : 'movie';
    const contentType = CONTENT_TYPES.includes(contentTypeRaw as PlayerContentType)
      ? (contentTypeRaw as PlayerContentType)
      : 'auto';

    let headers: Record<string, string> | undefined;
    try {
      if (headersRaw) headers = JSON.parse(headersRaw) as Record<string, string>;
    } catch {
      headers = undefined;
    }

    let fallbackUris: string[] | undefined;
    try {
      if (fallbackUrisRaw) {
        const parsed = JSON.parse(fallbackUrisRaw) as unknown;
        if (Array.isArray(parsed)) {
          fallbackUris = parsed.filter((item): item is string => typeof item === 'string');
        }
      }
    } catch {
      fallbackUris = undefined;
    }

    let starnetRef: StarNetPlayRef | undefined;
    try {
      if (starnetRefRaw) starnetRef = JSON.parse(starnetRefRaw) as StarNetPlayRef;
    } catch {
      starnetRef = undefined;
    }

    let artwork: PlayerArtwork | undefined;
    try {
      if (artworkRaw) artwork = JSON.parse(artworkRaw) as PlayerArtwork;
    } catch {
      artwork = undefined;
    }

    const paletteParts = posterPaletteRaw.split(',');
    const posterPalette =
      paletteParts.length === 2 ? (paletteParts as [string, string]) : undefined;
    const posterMotif =
      posterMotifRaw !== '' && [0, 1, 2, 3].includes(Number(posterMotifRaw))
        ? (Number(posterMotifRaw) as PlayerRequest['posterMotif'])
        : undefined;

    return {
      mediaId: mediaId || uri,
      title,
      subtitle: subtitle || undefined,
      kind,
      fallbackUris,
      starnetRef,
      year: Number(yearRaw) || undefined,
      mediaType: mediaTypeRaw === 'tv' ? 'tv' : mediaTypeRaw === 'movie' ? 'movie' : undefined,
      posterPalette,
      posterMotif,
      posterUrl: posterUrlRaw || undefined,
      artwork,
      source: {
        uri,
        headers,
        contentType,
      },
    };
  }, [
    artworkRaw,
    contentTypeRaw,
    fallbackUrisRaw,
    headersRaw,
    kindRaw,
    mediaId,
    mediaTypeRaw,
    posterMotifRaw,
    posterPaletteRaw,
    posterUrlRaw,
    starnetRefRaw,
    subtitle,
    title,
    uri,
    yearRaw,
  ]);

  return <PlayerScreen request={request} />;
}
