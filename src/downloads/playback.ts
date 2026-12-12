import { resolveLocalFile, type DownloadRecord } from './manager';
import { episodeCode } from './format';
import { openPlayer } from '@/player/types';

export type PlayDownloadResult =
  | { ok: true }
  | { ok: false; error: 'fileMissing' | 'notReady' };

/**
 * Opens a downloaded file in the CINE player without any network request.
 *
 * The saved URI is checked against the disk first; if the file is gone the
 * record is marked failed so the card shows a recovery action instead of
 * opening a player that would only show a decoding error.
 */
export async function playDownload(record: DownloadRecord): Promise<PlayDownloadResult> {
  if (record.status !== 'completed' || !record.localUri) {
    return { ok: false, error: 'notReady' };
  }
  const resolved = await resolveLocalFile(record);
  if ('error' in resolved) return { ok: false, error: 'fileMissing' };

  const isEpisode =
    record.metadata.mediaType === 'tv' && record.metadata.seasonNumber !== undefined;
  const code = episodeCode(record.metadata.seasonNumber, record.metadata.episodeNumber);
  const subtitle = isEpisode
    ? [code, record.metadata.episodeTitle ?? record.subtitle].filter(Boolean).join(' · ')
    : record.subtitle;

  openPlayer({
    mediaId: record.id,
    title: isEpisode ? (record.metadata.seriesTitle ?? record.title) : record.title,
    subtitle: subtitle || undefined,
    kind: 'local',
    year: record.metadata.year,
    mediaType: record.metadata.mediaType,
    posterPalette: record.metadata.palette,
    posterMotif: record.metadata.motif,
    posterUrl: record.metadata.posterUrl,
    artwork: {
      posterUrl: record.metadata.posterUrl,
      rawPosterUrl: record.metadata.rawPosterUrl,
      stillUrl: record.metadata.stillUrl,
      rawStillUrl: record.metadata.rawStillUrl,
      seriesTitle: record.metadata.seriesTitle,
      seasonNumber: record.metadata.seasonNumber,
      episodeNumber: record.metadata.episodeNumber,
      episodeTitle: record.metadata.episodeTitle,
    },
    source: { uri: resolved.uri, contentType: 'auto' },
  });
  return { ok: true };
}
