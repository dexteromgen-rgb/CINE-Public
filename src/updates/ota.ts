/**
 * Over-the-air (OTA) JavaScript updates via expo-updates.
 *
 * The update server is the CINE worker: /api/manifest serves the
 * expo-updates protocol (multipart manifest + assets streamed from the
 * public CINE-Releases OTA release, assembled by the CI pipeline).
 *
 * Behavior: a check runs at launch (after the first auto-check tick). When
 * a matching runtimeVersion update exists it is downloaded silently in the
 * background; expo-updates launches the downloaded bundle the next time the
 * app starts, so no action and no disruption mid-session. Any failure is
 * silent — the APK sideload popup remains the channel for native-version
 * updates. Nothing here invents an update state.
 */

import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

export type OtaResult = 'downloaded' | 'none' | 'unavailable';

export async function checkAndDownloadOta(): Promise<OtaResult> {
  // OTA only exists in release builds; dev clients always run the current
  // code and the web build has no native update target.
  if (__DEV__ || Platform.OS !== 'android') return 'unavailable';
  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) return 'none';
    const fetched = await Updates.fetchUpdateAsync();
    return fetched.isNew ? 'downloaded' : 'none';
  } catch {
    // Server unreachable, protocol mismatch, or no embedded config:
    // the APK channel stays the source of truth, so fail silently.
    return 'unavailable';
  }
}

export function otaActive(): boolean {
  try {
    return !__DEV__ && Updates.isEnabled;
  } catch {
    return false;
  }
}
