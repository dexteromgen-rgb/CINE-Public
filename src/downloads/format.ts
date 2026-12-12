import { Platform } from 'react-native';

/** Byte, date and speed formatting shared by the download screens. */

export function formatBytes(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  const mb = bytes / 1048576;
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatSpeed(bytesPerSecond: number | undefined): string | null {
  if (!bytesPerSecond || bytesPerSecond <= 0) return null;
  const mb = bytesPerSecond / 1048576;
  if (mb >= 1) return `${mb.toFixed(1)} MB/s`;
  return `${Math.max(1, Math.round(bytesPerSecond / 1024))} KB/s`;
}

/** Plain DD/MM/YYYY: no Intl dependency, same shape in both languages. */
export function formatDate(timestamp: number | undefined): string {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

export function episodeCode(seasonNumber?: number, episodeNumber?: number): string {
  if (seasonNumber === undefined || episodeNumber === undefined) return '';
  return `S${String(seasonNumber).padStart(2, '0')} E${String(episodeNumber).padStart(2, '0')}`;
}

export const isNativeFileSystem = Platform.OS !== 'web';
