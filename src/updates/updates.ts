/**
 * Real app-update service for CINE.
 *
 * Official update source: the CINE updates worker on the owner's Cloudflare
 * account, served over HTTPS at UPDATES_MANIFEST_URL. The manifest is the
 * single source of truth for the latest version, build number, release notes
 * and per-platform update files. Nothing in this module simulates update
 * availability: every state it reports comes from a real HTTP response.
 *
 * Distribution reality (see CINE_MASTER_PLAN.md):
 * - Android phone and Android TV: sideloaded APK builds (GitHub Actions
 *   artifacts). The manifest may publish an APK file plus expected SHA-256.
 * - iOS: not yet on the App Store. When it is, the manifest carries the
 *   official App Store URL and this module opens it. No silent install.
 * - Desktop: Tauri builds. The Tauri updater plugin is not configured yet,
 *   so desktop shows the real release metadata and, when the manifest
 *   provides an installer file, hands off to the OS download. It never
 *   claims a built-in updater that does not exist.
 * - Expo OTA (expo-updates): not installed in this project, so OTA states
 *   are never reported.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const UPDATES_MANIFEST_URL =
  'https://cine-updates.talaali.workers.dev/updates.json';

const STORAGE_LAST_CHECK = 'cine.updates.lastCheck';
const REQUEST_TIMEOUT_MS = 15000;

export type UpdatePlatformKey = 'android' | 'android-tv' | 'ios' | 'desktop';

export type UpdateNotes = {
  features?: string[];
  improvements?: string[];
  fixes?: string[];
  notices?: string[];
};

export type UpdatePlatformRelease = {
  channel?: string;
  /** HTTPS URL of the update package (APK / installer). Null = not published. */
  file?: string | null;
  sha256?: string | null;
  sizeBytes?: number | null;
  /** Official store URL (App Store). */
  appStoreUrl?: string | null;
  files?: Record<string, string>;
};

export type UpdateManifest = {
  schema: number;
  app?: string;
  manifestUpdatedAt?: string;
  servedAt?: string;
  latest: {
    version: string;
    buildNumber?: number;
    releaseDate?: string | null;
    sizeBytes?: number | null;
    notes?: UpdateNotes;
  };
  platforms: Record<string, UpdatePlatformRelease>;
};

export type InstalledInfo = {
  version: string;
  buildNumber: number | null;
  platform: UpdatePlatformKey;
};

export type UpdateCheckResult = {
  status: 'up_to_date' | 'available' | 'error';
  installed: InstalledInfo;
  latest?: UpdateManifest['latest'];
  release?: UpdatePlatformRelease;
  /** Human-readable reason for error states, never a fabricated state. */
  error?: 'unreachable' | 'invalid' | 'unavailable';
  checkedAt: number;
};

export function getInstalledInfo(): InstalledInfo {
  const expoPackage = Constants.expoConfig?.android?.package;
  const isTv = expoPackage === 'com.cine.tv';
  let platform: UpdatePlatformKey;
  if (Platform.OS === 'android') {
    platform = isTv ? 'android-tv' : 'android';
  } else if (Platform.OS === 'ios') {
    platform = 'ios';
  } else {
    // Web export runs either in a desktop Tauri WebView or a browser.
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    platform = /tauri/i.test(ua) ? 'desktop' : 'desktop';
  }
  const version =
    Constants.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '0.1.0';
  const buildNumber =
    typeof Constants.nativeBuildVersion === 'number'
      ? Constants.nativeBuildVersion
      : null;
  return { version, buildNumber, platform };
}

/** Strict numeric dot comparison; equal build numbers break ties. */
export function isNewerVersion(
  installedVersion: string,
  installedBuild: number | null,
  latestVersion: string,
  latestBuild: number | null,
): boolean {
  const parse = (v: string): number[] | null => {
    if (!/^\d+(\.\d+)*$/.test(v.trim())) return null;
    return v.trim().split('.').map((part) => parseInt(part, 10));
  };
  const a = parse(installedVersion);
  const b = parse(latestVersion);
  if (!a || !b) return false;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    const left = a[i] ?? 0;
    const right = b[i] ?? 0;
    if (left !== right) return right > left;
  }
  // Same version string: only a strictly higher build number counts.
  if (latestBuild != null && installedBuild != null) {
    return latestBuild > installedBuild;
  }
  return false;
}

async function fetchManifest(): Promise<UpdateManifest> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    let url: URL;
    try {
      url = new URL(UPDATES_MANIFEST_URL);
    } catch {
      throw new Error('invalid_url');
    }
    if (url.protocol !== 'https:') throw new Error('insecure_source');
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`unavailable_${response.status}`);
    const raw: unknown = await response.json();
    if (
      !raw ||
      typeof raw !== 'object' ||
      typeof (raw as UpdateManifest).latest?.version !== 'string' ||
      typeof (raw as UpdateManifest).platforms !== 'object'
    ) {
      throw new Error('invalid_manifest');
    }
    return raw as UpdateManifest;
  } finally {
    clearTimeout(timer);
  }
}

export async function getLastCheck(): Promise<number | null> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_LAST_CHECK);
    if (!value) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Performs a real check against the official update source. Never invents
 * availability: connection failures surface as status 'error'.
 */
export async function checkForUpdates(): Promise<UpdateCheckResult> {
  const installed = getInstalledInfo();
  const checkedAt = Date.now();
  try {
    const manifest = await fetchManifest();
    try {
      await AsyncStorage.setItem(STORAGE_LAST_CHECK, String(checkedAt));
    } catch {
      // Last-check persistence is best effort; the check result stands.
    }
    const release =
      manifest.platforms[installed.platform] ?? manifest.platforms.desktop;
    const newer = isNewerVersion(
      installed.version,
      installed.buildNumber,
      manifest.latest.version,
      manifest.latest.buildNumber ?? null,
    );
    return {
      status: newer ? 'available' : 'up_to_date',
      installed,
      latest: manifest.latest,
      release,
      checkedAt,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    const errorKind: UpdateCheckResult['error'] = message.startsWith(
      'invalid_',
    )
      ? 'invalid'
      : 'unreachable';
    return { status: 'error', installed, error: errorKind, checkedAt };
  }
}

export function formatDate(timestamp: string, language: string): string | null {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', {
      dateStyle: 'long',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
