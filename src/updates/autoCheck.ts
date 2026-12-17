/**
 * Automatic update detection for CINE.
 *
 * Runs a real check against the official update source (see updates.ts):
 * - once when the app mounts (after sign-in),
 * - when the app returns to the foreground, throttled by
 *   AUTO_CHECK_INTERVAL_MS,
 * - never on a tight timer: the foreground throttle is the only repetition
 *   mechanism, so offline launches and background churn cause no requests.
 *
 * Failures are silent here (status 'error' is simply not surfaced as a
 * popup); the Settings screen still shows honest status text from its own
 * forced check. A popup is proposed at most once per available version:
 * dismissing stores the version, and a strictly newer version re-opens it.
 * No fake availability is ever produced — an 'available' state can only
 * come from a real manifest response.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import {
  checkForUpdates,
  getInstalledInfo,
  type UpdateCheckResult,
} from './updates';
import { checkAndDownloadOta } from './ota';

const AUTO_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const STORAGE_DISMISSED_VERSION = 'cine.updates.dismissedVersion';

export async function getDismissedUpdateVersion(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(STORAGE_DISMISSED_VERSION);
  } catch {
    return null;
  }
}

export async function dismissUpdateVersion(version: string): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_DISMISSED_VERSION, version);
  } catch {
    // Best effort only: worst case the popup is offered again.
  }
}

/**
 * Runs the real check when the last check is older than the interval
 * (or `force` is set). Never throws: network failures resolve to null.
 */
export async function autoCheckForUpdates(force = false): Promise<UpdateCheckResult | null> {
  if (!force) {
    const last = await import('./updates').then((m) => m.getLastCheck());
    if (last != null && Date.now() - last < AUTO_CHECK_INTERVAL_MS) {
      return null;
    }
  }
  try {
    return await checkForUpdates();
  } catch {
    return null;
  }
}

export type AutoUpdateState = {
  /** Latest completed real check result, or null before the first one. */
  result: UpdateCheckResult | null;
  /** Version the popup should show for, or null (up to date / dismissed). */
  popupVersion: string | null;
  /** The full available-update payload matching popupVersion. */
  available: UpdateCheckResult | null;
  dismiss: () => Promise<void>;
};

/**
 * Root-level watcher: checks on mount and on every foreground return
 * (throttled), and exposes the once-per-version popup state. The popup
 * never appears when the app is up to date or offline failures occurred.
 */
export function useAutoUpdateWatcher(): AutoUpdateState {
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const lastRunRef = useRef<number>(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    void getDismissedUpdateVersion().then((value) => {
      if (mountedRef.current) setDismissed(value);
    });

    const run = () => {
      // Respect the throttle across both mount and foreground events.
      if (Date.now() - lastRunRef.current < AUTO_CHECK_INTERVAL_MS) return;
      lastRunRef.current = Date.now();
      // OTA (JS-only) updates download silently in the background; the
      // downloaded bundle is launched on the next app start.
      void checkAndDownloadOta().catch(() => {});
      void autoCheckForUpdates(true).then((next) => {
        if (mountedRef.current && next) setResult(next);
      });
    };

    run();

    const onAppState = (_next: AppStateStatus) => {
      if (AppState.currentState === 'active') run();
    };
    const sub = AppState.addEventListener('change', onAppState);
    return () => {
      mountedRef.current = false;
      sub.remove();
    };
  }, []);

  const available =
    result && result.status === 'available' ? result : null;
  const latestVersion = available?.latest?.version ?? null;
  const popupVersion =
    available && latestVersion && dismissed !== latestVersion
      ? latestVersion
      : null;

  const dismiss = async () => {
    if (!latestVersion) return;
    await dismissUpdateVersion(latestVersion);
    setDismissed(latestVersion);
  };

  return { result, popupVersion, available, dismiss };
}

/** Convenience read for the Settings screen status row. */
export { getInstalledInfo };
