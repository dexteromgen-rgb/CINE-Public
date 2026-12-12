import AsyncStorage from '@react-native-async-storage/async-storage';

import type { StarNetPlayRef } from './types';

/**
 * Local playback progress, one record per media id. Stored on device
 * only in this phase; the shape is deliberately flat so a future sync
 * layer (e.g. Firebase) can lift it unchanged. Opening a details screen
 * never writes here: only actual playback does.
 */
export type PlaybackProgress = {
  mediaId: string;
  /** Seconds from the start. */
  position: number;
  /** Total duration in seconds, 0 when unknown. */
  duration: number;
  completed: boolean;
  /** Epoch milliseconds of the last save. */
  updatedAt: number;
  /** Watch-history metadata, captured when playback actually plays. */
  title?: string;
  kind?: 'movie' | 'episode' | 'local';
  subtitle?: string;
  year?: number;
  mediaType?: 'movie' | 'tv';
  posterPalette?: [string, string];
  posterMotif?: number;
  posterUrl?: string;
  /** Direct image path, kept so the poster URL can be rebuilt at any time. */
  rawPosterUrl?: string;
  /** Episode still, used by history before the series poster. */
  stillUrl?: string;
  rawStillUrl?: string;
  /** TV identity for the history card. */
  seriesTitle?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeTitle?: string;
  episodeId?: string;
  /** Stored so history can resume; only ever a source already played. */
  sourceUri?: string;
  contentType?: string;
  starnetRef?: StarNetPlayRef;
};

const keyFor = (mediaId: string) => `cine.progress.${mediaId}`;

export async function loadProgress(mediaId: string): Promise<PlaybackProgress | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(mediaId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlaybackProgress>;
    if (typeof parsed.position !== 'number') return null;
    return { ...parsed, mediaId, position: parsed.position,
      duration: typeof parsed.duration === 'number' ? parsed.duration : 0,
      completed: parsed.completed === true,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0 };
  } catch {
    return null;
  }
}

export async function saveProgress(progress: Omit<PlaybackProgress, 'updatedAt'>): Promise<void> {
  try {
    const record: PlaybackProgress = { ...progress, updatedAt: Date.now() };
    await AsyncStorage.setItem(keyFor(progress.mediaId), JSON.stringify(record));
  } catch {
    // Progress is best-effort; a storage failure must not break playback.
  }
}

export async function clearProgress(mediaId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(keyFor(mediaId));
  } catch {
    // Best-effort, as above.
  }
}

/**
 * Where playback should resume, or null to start from the beginning:
 * completed items restart, and a few seconds in or from the end is not
 * worth resuming into.
 */
export function resumePosition(progress: PlaybackProgress | null): number | null {
  if (!progress || progress.completed) return null;
  if (progress.position < 5) return null;
  if (progress.duration > 0 && progress.position > progress.duration - 10) return null;
  return progress.position;
}

/** All history entries, most recently watched first. One per mediaId. */
export async function listHistory(): Promise<PlaybackProgress[]> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('cine.progress.'));
    const pairs = await AsyncStorage.multiGet(keys);
    const entries: PlaybackProgress[] = [];
    for (const [key, raw] of pairs) {
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as Partial<PlaybackProgress>;
        if (typeof parsed.position !== 'number' || !parsed.title) continue;
        entries.push({ ...parsed, mediaId: key.slice('cine.progress.'.length),
          position: parsed.position,
          duration: typeof parsed.duration === 'number' ? parsed.duration : 0,
          completed: parsed.completed === true,
          updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0 });
      } catch { /* skip corrupt record */ }
    }
    return entries.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function clearAllHistory(): Promise<void> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('cine.progress.'));
    await AsyncStorage.multiRemove(keys);
  } catch { /* best-effort */ }
}
