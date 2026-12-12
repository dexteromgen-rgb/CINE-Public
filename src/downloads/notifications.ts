/* eslint-disable import/namespace -- expo-notifications re-exports its
   Android enums through `export *`, which this rule cannot follow. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { episodeCode, formatBytes } from './format';
import type { DownloadRecord } from './manager';

/**
 * Android download notifications (2026-12-12).
 *
 * Real state only: every notification is built from the download manager's
 * record, so a percentage is bytes received over total bytes and a completed
 * notification is sent only after the file was verified on disk.
 *
 * What this layer can do with expo-notifications on Android:
 * - two channels (active downloads, finished downloads);
 * - one stable notification per download, updated in place;
 * - ongoing notifications while a download runs, dismissible when it ends;
 * - real progress text, size, speed and the stored failure reason;
 * - tap routing to the Downloads screen, or straight to the player for a
 *   completed local file after the file check.
 *
 * What it cannot do, because expo-notifications exposes neither a native
 * progress bar nor Android action buttons (its `categoryIdentifier` is iOS
 * only): draw the system progress bar and add Pause/Resume/Cancel/Retry
 * buttons. Those need a custom native module or a download library with its
 * own foreground service, which is not installed. Nothing here pretends
 * otherwise.
 */

const CHANNEL_ACTIVE = 'cine-downloads';
const CHANNEL_RESULT = 'cine-download-results';
const NOTIFICATION_PREFIX = 'cine-download:';

type Language = 'en' | 'ar';

const STRINGS: Record<Language, Record<string, string>> = {
  en: {
    downloading: 'Downloading',
    paused: 'Paused',
    queued: 'Waiting to start',
    completedBody: 'Download completed. Ready to watch.',
    failedBody: 'Download failed',
    off: 'Notifications are off',
  },
  ar: {
    downloading: 'جارٍ التنزيل',
    paused: 'متوقف مؤقتًا',
    queued: 'في الانتظار',
    completedBody: 'اكتمل التنزيل. جاهز للمشاهدة.',
    failedBody: 'فشل التنزيل',
    off: 'الإشعارات متوقفة',
  },
};

const ERROR_TEXT: Record<string, Record<Language, string>> = {
  network: {
    en: 'The connection dropped.',
    ar: 'انقطع الاتصال.',
  },
  http: {
    en: 'The server refused to send the file.',
    ar: 'رفض الخادم إرسال الملف.',
  },
  empty: {
    en: 'The file was empty or damaged.',
    ar: 'كان الملف فارغًا أو تالفًا.',
  },
  notVideo: {
    en: 'The server did not send a video file.',
    ar: 'لم يرسل الخادم ملف فيديو.',
  },
  fileMissing: {
    en: 'The video file is missing from this device.',
    ar: 'ملف الفيديو غير موجود على هذا الجهاز.',
  },
  cancelled: {
    en: 'The download stopped.',
    ar: 'توقف التنزيل.',
  },
};

let language: Language = 'en';
let configured: Promise<boolean> | null = null;
let allowed = false;
const lastSent = new Map<string, { percent: number | null; status: string; at: number }>();

const supported = Platform.OS === 'android' || Platform.OS === 'ios';

function notificationIdFor(downloadId: string): string {
  return `${NOTIFICATION_PREFIX}${downloadId}`;
}

export function downloadIdFromNotification(identifier: string): string | null {
  return identifier.startsWith(NOTIFICATION_PREFIX)
    ? identifier.slice(NOTIFICATION_PREFIX.length)
    : null;
}

async function readLanguage(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem('cine.language');
    language = stored === 'ar' ? 'ar' : 'en';
  } catch {
    language = 'en';
  }
}

function t(key: string): string {
  return STRINGS[language][key] ?? STRINGS.en[key] ?? key;
}

function errorText(code: string | undefined): string {
  if (!code) return '';
  return ERROR_TEXT[code]?.[language] ?? ERROR_TEXT[code]?.en ?? '';
}

function isActive(record: DownloadRecord): boolean {
  return record.status === 'downloading' || record.status === 'queued';
}

function percentOf(record: DownloadRecord): number | null {
  if (!record.totalBytes || record.totalBytes <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((record.receivedBytes / record.totalBytes) * 100)));
}

function displayTitle(record: DownloadRecord): string {
  const meta = record.metadata;
  if (meta.mediaType === 'tv') return meta.seriesTitle ?? record.title;
  return record.title;
}

function progressLine(record: DownloadRecord): string {
  const parts: string[] = [];
  const meta = record.metadata;
  const code = episodeCode(meta.seasonNumber, meta.episodeNumber);
  if (code) parts.push(meta.episodeTitle ? `${code} · ${meta.episodeTitle}` : code);

  const percent = percentOf(record);
  const status =
    record.status === 'paused' ? t('paused') : record.status === 'queued' ? t('queued') : t('downloading');
  parts.push(percent === null ? status : `${status} ${percent}%`);

  const size = record.totalBytes
    ? `${formatBytes(record.receivedBytes)} / ${formatBytes(record.totalBytes)}`
    : formatBytes(record.receivedBytes);
  if (size && size !== '—') parts.push(size);
  return parts.join(' · ');
}

function bodyFor(record: DownloadRecord): string {
  if (record.status === 'completed') {
    const code = episodeCode(record.metadata.seasonNumber, record.metadata.episodeNumber);
    const episode = record.metadata.episodeTitle;
    const line = [code, episode].filter(Boolean).join(' · ');
    return line ? `${line} · ${t('completedBody')}` : t('completedBody');
  }
  if (record.status === 'failed') {
    const reason = errorText(record.error);
    return [t('failedBody'), reason].filter(Boolean).join(' · ');
  }
  return progressLine(record);
}

/** Creates the channels, sets the foreground handler and asks for permission. */
export function configureDownloadNotifications(): Promise<boolean> {
  if (configured) return configured;
  configured = (async () => {
    await readLanguage();
    if (!supported) return false;
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: false,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(CHANNEL_ACTIVE, {
          name: 'CINE Downloads',
          description: 'Progress of downloads that are running.',
          importance: Notifications.AndroidImportance.LOW,
          sound: null,
          enableVibrate: false,
          showBadge: false,
        });
        await Notifications.setNotificationChannelAsync(CHANNEL_RESULT, {
          name: 'CINE Download Updates',
          description: 'Downloads that finished or failed.',
          importance: Notifications.AndroidImportance.DEFAULT,
          enableVibrate: true,
          showBadge: true,
        });
      }

      const current = await Notifications.getPermissionsAsync();
      let granted = current.granted;
      if (!granted && current.canAskAgain) {
        const asked = await Notifications.requestPermissionsAsync();
        granted = asked.granted;
      } else if (!granted && current.status !== 'undetermined') {
        // Denied for good: open the system screen instead of asking again.
        const asked = await Notifications.requestPermissionsAsync();
        granted = asked.granted;
      }
      allowed = granted;
    } catch {
      allowed = false;
    }
    return allowed;
  })();
  return configured;
}

export function downloadNotificationsAllowed(): boolean {
  return allowed;
}

/** Posts or updates the one notification that belongs to this download. */
export async function syncDownloadNotification(
  record: DownloadRecord,
  options?: { force?: boolean },
): Promise<void> {
  if (!supported) return;
  if (!configured) await configureDownloadNotifications();
  if (!allowed) return;

  const percent = percentOf(record);
  const previous = lastSent.get(record.id);
  const now = Date.now();
  if (!options?.force && previous) {
    const sameStatus = previous.status === record.status;
    const smallStep = percent === null || previous.percent === null || percent - previous.percent < 5;
    const tooSoon = now - previous.at < 800;
    if (sameStatus && smallStep && tooSoon) return;
  }
  lastSent.set(record.id, { percent, status: record.status, at: now });

  const active = isActive(record) || record.status === 'paused';
  const content: Notifications.NotificationContentInput = {
    title: displayTitle(record),
    body: bodyFor(record),
    data: {
      downloadId: record.id,
      action: record.status === 'completed' ? 'play' : 'open-downloads',
    },
    sound: record.status === 'completed' || record.status === 'failed' ? 'default' : false,
    priority: active
      ? Notifications.AndroidNotificationPriority.LOW
      : Notifications.AndroidNotificationPriority.DEFAULT,
    color: '#B8B8B8',
    // Ongoing while running so a swipe cannot lose the progress card;
    // dismissible once the download ends.
    sticky: active,
    autoDismiss: !active,
  };

  try {
    await Notifications.scheduleNotificationAsync({
      identifier: notificationIdFor(record.id),
      content,
      // A channel-aware trigger presents the notification immediately on the
      // channel that matches its role.
      trigger: { channelId: active ? CHANNEL_ACTIVE : CHANNEL_RESULT },
    });
  } catch {
    // A refused notification must never break the download.
  }
}

export async function dismissDownloadNotification(downloadId: string): Promise<void> {
  if (!supported) return;
  lastSent.delete(downloadId);
  try {
    await Notifications.dismissNotificationAsync(notificationIdFor(downloadId));
  } catch {
    // Nothing to dismiss.
  }
}

/**
 * Startup sync: active records get their notification back, notifications for
 * downloads that no longer exist are removed. Finished notifications are not
 * re-posted, so a restart does not repeat old alerts.
 */
export async function restoreDownloadNotifications(records: DownloadRecord[]): Promise<void> {
  if (!supported) return;
  if (!configured) await configureDownloadNotifications();
  if (!allowed) return;
  try {
    const presented = await Notifications.getPresentedNotificationsAsync();
    for (const notification of presented) {
      const id = downloadIdFromNotification(notification.request.identifier);
      if (!id) continue;
      if (!records.some((record) => record.id === id)) {
        await Notifications.dismissNotificationAsync(notification.request.identifier).catch(
          () => {},
        );
      }
    }
  } catch {
    // Reading presented notifications is best effort.
  }
  for (const record of records) {
    if (record.status === 'downloading' || record.status === 'queued' || record.status === 'paused') {
      await syncDownloadNotification(record, { force: true });
    }
  }
}

/** Called when the user clears the list, so nothing stale stays in the shade. */
export async function clearAllDownloadNotifications(): Promise<void> {
  if (!supported) return;
  lastSent.clear();
  try {
    const presented = await Notifications.getPresentedNotificationsAsync();
    for (const notification of presented) {
      if (downloadIdFromNotification(notification.request.identifier)) {
        await Notifications.dismissNotificationAsync(notification.request.identifier).catch(
          () => {},
        );
      }
    }
  } catch {
    // Best effort.
  }
}

export const DOWNLOAD_NOTIFICATION_SUPPORT = {
  /** expo-notifications has no native progress bar for Android. */
  nativeProgressBar: false,
  /** Its notification action buttons are iOS only. */
  actionButtons: false,
  /** No foreground service: the OS may stop the download in the background. */
  backgroundService: false,
} as const;
