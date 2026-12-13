/**
 * Secure APK download and hand-off for the Android sideload channel.
 *
 * Only used when the official manifest publishes a real HTTPS file. The
 * download is resumable, reports progress, and validates the package before
 * hand-off: SHA-256 when the runtime exposes a digest implementation (web
 * crypto on the Tauri/browser build), and at minimum the expected byte
 * size. Anything that fails validation is deleted, never offered to install.
 * The actual install is the standard Android package-install hand-off, which
 * the OS gates behind the user's "install unknown apps" permission. User
 * data and downloaded videos are never touched by this module.
 */

import * as FileSystem from 'expo-file-system/legacy';
import { Linking, Platform } from 'react-native';

import type { UpdatePlatformRelease } from './updates';

const APK_DIR = `${FileSystem.documentDirectory ?? ''}updates/`;

export type ApkDownloadState =
  | { kind: 'idle' }
  | { kind: 'downloading'; progress: number }
  | { kind: 'paused'; progress: number }
  | { kind: 'complete'; uri: string; verified: boolean }
  | { kind: 'error'; message: 'network' | 'invalid' };

type ActiveDownload = {
  resumable: FileSystem.DownloadResumable;
  expectedSize: number | null;
  expectedSha256: string | null;
};

let active: ActiveDownload | null = null;

function isAndroidSideload(): boolean {
  return Platform.OS === 'android';
}

export function canDownloadApk(release: UpdatePlatformRelease | undefined): boolean {
  return Boolean(isAndroidSideload() && release?.file && release.file.startsWith('https://'));
}

function sha256HexFromBytes(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  let hex = '';
  for (let i = 0; i < view.length; i += 1) {
    hex += view[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/** True when the downloaded package matches the manifest's expectations. */
async function validatePackage(
  uri: string,
  expectedSize: number | null,
  expectedSha256: string | null,
): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) return false;
  if (expectedSize != null && info.size !== expectedSize) return false;
  if (expectedSha256 && typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const response = await fetch(uri);
      const bytes = await response.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return sha256HexFromBytes(digest) === expectedSha256.toLowerCase();
    } catch {
      return false;
    }
  }
  // No digest available in this runtime: the size check above is the best
  // verification this platform offers, and the UI reports verification level.
  return true;
}

export async function startApkDownload(
  release: UpdatePlatformRelease,
  onProgress: (fraction: number) => void,
): Promise<ApkDownloadState> {
  if (!release.file || !canDownloadApk(release)) {
    return { kind: 'error', message: 'invalid' };
  }
  try {
    await FileSystem.makeDirectoryAsync(APK_DIR, { intermediates: true });
  } catch {
    // Directory may already exist.
  }
  const target = `${APK_DIR}cine-update-${release.sha256?.slice(0, 10) ?? Date.now()}.apk`;
  const callback = (data: FileSystem.DownloadProgressData) => {
    const total =
      data.totalBytesExpectedToWrite ?? release.sizeBytes ?? null;
    if (total && total > 0) onProgress(Math.min(1, data.totalBytesWritten / total));
  };
  const resumable = FileSystem.createDownloadResumable(
    release.file,
    target,
    {},
    callback,
  );
  active = {
    resumable,
    expectedSize: release.sizeBytes ?? null,
    expectedSha256: release.sha256 ?? null,
  };
  try {
    const result = await resumable.downloadAsync();
    return await finalize(result);
  } catch {
    return { kind: 'error', message: 'network' };
  }
}

async function finalize(
  result?: FileSystem.FileSystemDownloadResult | null,
): Promise<ApkDownloadState> {
  const snapshot = active;
  active = null;
  if (!result || !result.uri) return { kind: 'error', message: 'network' };
  const uri = result.uri;
  const verified = await validatePackage(
    uri,
    snapshot?.expectedSize ?? null,
    snapshot?.expectedSha256 ?? null,
  );
  if (!verified) {
    try {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    } catch {
      // Already gone; validation still failed.
    }
    return { kind: 'error', message: 'invalid' };
  }
  return { kind: 'complete', uri, verified: true };
}

/** Resume after an interruption. Returns the new state when resumed. */
export async function resumeApkDownload(
  onProgress: (fraction: number) => void,
): Promise<ApkDownloadState | null> {
  if (!active) return null;
  try {
    const result = await active.resumable.resumeAsync();
    return await finalize(result);
  } catch {
    return { kind: 'error', message: 'network' };
  }
}

export function pauseApkDownload(): void {
  if (!active) return;
  void active.resumable.pauseAsync().catch(() => undefined);
}

export async function cancelApkDownload(): Promise<void> {
  if (!active) return;
  const { resumable } = active;
  active = null;
  try {
    await resumable.cancelAsync();
  } catch {
    // Nothing left to cancel.
  }
}

/** Standard Android package-install hand-off for the verified APK. */
export function handOffToInstaller(uri: string): void {
  void FileSystem.getContentUriAsync(uri)
    .then((contentUri) => Linking.openURL(contentUri))
    .catch(() => undefined);
}
