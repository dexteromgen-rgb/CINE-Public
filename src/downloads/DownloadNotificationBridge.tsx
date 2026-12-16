import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import {
  configureDownloadNotifications,
  restoreDownloadNotifications,
} from './notifications';
import {
  ensureDownloadsLoaded,
  getDownloadRecords,
  resumeInterruptedDownloads,
} from './manager';
import { playDownload } from './playback';

/**
 * Connects Android notifications to the real download state (2026-12-12).
 *
 * - Creates the channels and asks for permission once.
 * - Re-posts active downloads after a restart and removes notifications for
 *   downloads that no longer exist.
 * - Handles taps: a finished local download opens the CINE player after the
 *   file check; anything else opens the Downloads screen on the matching
 *   entry.
 *
 * Notifications for active downloads are pushed by the manager itself, so the
 * shade always matches the record.
 */

type ResponseData = { downloadId?: string; action?: string };

function openDownloads(focusId?: string): void {
  const path = focusId ? `/downloads?focus=${encodeURIComponent(focusId)}` : '/downloads';
  try {
    router.push(path);
  } catch {
    // Navigation can be unavailable for a moment on a cold start.
  }
}

async function handleResponse(response: Notifications.NotificationResponse): Promise<void> {
  const data = (response.notification.request.content.data ?? {}) as ResponseData;
  const id = data.downloadId;
  if (!id) return;

  await ensureDownloadsLoaded();
  const record = getDownloadRecords().find((entry) => entry.id === id);

  if (!record) {
    openDownloads();
    return;
  }

  if (record.status === 'completed' && data.action === 'play' && record.localUri) {
    const result = await playDownload(record);
    if (!result.ok) openDownloads(record.id);
    return;
  }

  openDownloads(record.id);
}

export function DownloadNotificationBridge() {
  const handledRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const run = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (handledRef.current.has(key)) return;
      handledRef.current.add(key);
      // Let the router mount before navigating, which covers a cold start.
      setTimeout(() => {
        void handleResponse(response).catch(() => {});
      }, 300);
    };

    let removed = false;
    void (async () => {
      const ok = await configureDownloadNotifications();
      await ensureDownloadsLoaded();
      if (removed) return;
      // Interrupted downloads continue from their saved bytes at startup.
      void resumeInterruptedDownloads().catch(() => {});
      if (ok) await restoreDownloadNotifications(getDownloadRecords());
    })();

    const subscription = Notifications.addNotificationResponseReceivedListener(run);
    void Notifications.getLastNotificationResponseAsync().then(run).catch(() => {});

    return () => {
      removed = true;
      subscription.remove();
    };
  }, []);

  return null;
}
