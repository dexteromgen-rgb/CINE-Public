import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import type { PlayerContentType, PlayerSource } from '@/player/types';

export const STARNET_ORIGIN = ''; // No bundled server: the user provides their own URL.
const LOCAL_WEB_PROXY = 'http://localhost:8787';

const STORAGE_DEVICE_ID = 'cine.starnet.deviceId';
const STORAGE_COOKIE = 'cine.starnet.cookie';
const STORAGE_CREDENTIALS = 'cine.starnet.credentials';
const STORAGE_SERVER_URL = 'cine.server.url';

/**
 * Public build: the catalogue server is not bundled. The user enters their
 * own server URL on the sign-in screen; it is persisted and loaded at boot
 * before any request is made.
 */
let serverOrigin = '';

export async function loadServerOrigin(): Promise<string> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_SERVER_URL);
    if (raw) serverOrigin = normalizeOrigin(raw);
  } catch {
    // Fall through: no stored server yet.
  }
  return serverOrigin;
}

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export async function saveServerOrigin(raw: string): Promise<string> {
  const origin = normalizeOrigin(raw);
  if (!/^https?:\/\/.+/i.test(origin)) {
    throw new Error('invalid_server_url');
  }
  serverOrigin = origin;
  try {
    await AsyncStorage.setItem(STORAGE_SERVER_URL, origin);
  } catch {
    // Best effort persistence.
  }
  return origin;
}

export function hasServerOrigin(): boolean {
  return serverOrigin.length > 0;
}

export type StarNetAccount = {
  username: string;
  name?: string;
  profile?: string;
  expiration?: string;
  enabled?: string;
  remainingDays?: number | string;
};

export type StarNetCategoryRaw = {
  category_id: string | number;
  category_name?: string;
};

export type StarNetVodRaw = {
  stream_id: string | number;
  name?: string;
  stream_icon?: string;
  cover?: string;
  category_id?: string | number;
  container_extension?: string;
  year?: string | number;
  releaseDate?: string;
  added?: string | number;
  rating?: string | number;
  rating_5based?: string | number;
  plot?: string;
};

export type StarNetSeriesRaw = {
  series_id: string | number;
  name?: string;
  cover?: string;
  stream_icon?: string;
  backdrop_path?: string | string[];
  category_id?: string | number;
  year?: string | number;
  releaseDate?: string;
  last_modified?: string | number;
  added?: string | number;
  rating?: string | number;
  rating_5based?: string | number;
  plot?: string;
};

export type StarNetEpisodeRaw = {
  id?: string | number;
  stream_id?: string | number;
  episode_num?: string | number;
  title?: string;
  container_extension?: string;
  added?: string;
  movie_image?: string;
  cover?: string;
  plot?: string;
  info?: {
    movie_image?: string;
    plot?: string;
    duration_secs?: number | string;
    duration?: string;
    releasedate?: string;
    air_date?: string;
  };
};

export type StarNetSeriesInfoRaw = {
  info?: {
    name?: string;
    plot?: string;
    cover?: string;
    backdrop_path?: string | string[];
    releaseDate?: string;
    year?: string | number;
    rating?: string | number;
    genre?: string;
  };
  seasons?: {
    season_number?: string | number;
    name?: string;
  }[];
  episodes?: Record<string, StarNetEpisodeRaw[] | Record<string, StarNetEpisodeRaw> | StarNetEpisodeRaw>;
};

export type StarNetLibraryItem = {
  id: string | number;
  kind: 'movie' | 'series' | 'episode' | 'live';
  name?: string;
  img?: string;
  ext?: string;
  position?: number;
  duration?: number;
};

export type StarNetLibraryRaw = {
  favorites?: StarNetLibraryItem[];
  history?: StarNetLibraryItem[];
};

export type StarNetPlayRaw = {
  remux?: string;
  url?: string;
  direct?: string;
  ts?: string;
  mpegts?: boolean;
};

export class StarNetApiError extends Error {
  status: number;
  blocked: boolean;

  constructor(message: string, status = 0, blocked = false) {
    super(message);
    this.name = 'StarNetApiError';
    this.status = status;
    this.blocked = blocked;
  }
}

let memoryCookie = '';
let cookieLoaded = false;

export function getApiBase(): string {
  if (serverOrigin) {
    return serverOrigin;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return LOCAL_WEB_PROXY;
  }
  return STARNET_ORIGIN;
}

function mergeCookies(existing: string, setCookieHeader: string): string {
  const jar = new Map<string, string>();
  if (existing) {
    for (const pair of existing.split(';')) {
      const trimmed = pair.trim();
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        jar.set(trimmed.slice(0, eq).trim(), trimmed.slice(eq + 1).trim());
      }
    }
  }
  const parts = setCookieHeader.split(/,(?=\s*[A-Za-z0-9!#$%&'*+.^_`|~-]+=)/);
  for (const part of parts) {
    const firstSegment = part.split(';')[0]?.trim() ?? '';
    const eq = firstSegment.indexOf('=');
    if (eq > 0) {
      const name = firstSegment.slice(0, eq).trim();
      const val = firstSegment.slice(eq + 1).trim();
      if (val) {
        jar.set(name, val);
      } else {
        jar.delete(name);
      }
    }
  }
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function ensureCookieLoaded(): Promise<void> {
  if (cookieLoaded || Platform.OS === 'web') {
    cookieLoaded = true;
    return;
  }
  try {
    const saved = await AsyncStorage.getItem(STORAGE_COOKIE);
    if (saved) memoryCookie = saved;
  } catch {
    // Ignore storage read errors.
  }
  cookieLoaded = true;
}

async function captureResponseCookies(res: Response): Promise<void> {
  if (Platform.OS === 'web') return;
  const raw = res.headers.get('set-cookie');
  if (!raw) return;
  const next = mergeCookies(memoryCookie, raw);
  if (next && next !== memoryCookie) {
    memoryCookie = next;
    try {
      await AsyncStorage.setItem(STORAGE_COOKIE, next);
    } catch {
      // Best-effort persistence.
    }
  }
}

export function getAuthHeaders(): Record<string, string> | undefined {
  if (Platform.OS === 'web' || !memoryCookie) return undefined;
  return { Cookie: memoryCookie };
}

async function getDeviceId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(STORAGE_DEVICE_ID);
    if (existing) return existing;
    const created = `cine-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(STORAGE_DEVICE_ID, created);
    return created;
  } catch {
    return `cine-${Date.now().toString(36)}`;
  }
}

function getDeviceLabel(): string {
  if (Platform.isTV) return 'شاشة';
  if (Platform.OS === 'android' || Platform.OS === 'ios') return 'هاتف';
  return 'جهاز';
}

async function saveCredentials(username: string, password: string): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_CREDENTIALS, JSON.stringify({ username, password }));
  } catch {
    // Best-effort.
  }
}

async function loadCredentials(): Promise<{ username: string; password: string } | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_CREDENTIALS);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { username?: string; password?: string };
    if (parsed.username && parsed.password) {
      return { username: parsed.username, password: parsed.password };
    }
  } catch {
    // Ignore malformed record.
  }
  const envUser = process.env.EXPO_PUBLIC_STARNET_USER?.trim();
  const envPass = process.env.EXPO_PUBLIC_STARNET_PASS?.trim();
  if (envUser && envPass) {
    return { username: envUser, password: envPass };
  }
  return null;
}

export async function clearStoredSession(): Promise<void> {
  memoryCookie = '';
  try {
    await AsyncStorage.multiRemove([STORAGE_COOKIE, STORAGE_CREDENTIALS]);
  } catch {
    // Best-effort.
  }
}

async function rawRequest<T>(
  path: string,
  options: RequestInit = {},
  allowRelogin = true,
): Promise<T> {
  await ensureCookieLoaded();
  const base = getApiBase();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(Platform.OS !== 'web' && memoryCookie ? { Cookie: memoryCookie } : {}),
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };

  let res: Response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    res = await fetch(`${base}${path}`, {
      ...options,
      headers,
      credentials: 'include',
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timeout);
    throw new StarNetApiError(
      Platform.OS === 'web'
        ? 'تعذر الاتصال بالخادم. عند التجربة على المتصفح محلياً شغّل python scripts/dev_proxy.py أولاً.'
        : 'تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت.',
      0,
    );
  }
  clearTimeout(timeout);

  await captureResponseCookies(res);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (res.status === 401 && allowRelogin && path !== '/api/login') {
    const creds = await loadCredentials();
    if (creds) {
      try {
        await performLogin(creds.username, creds.password, false);
        return await rawRequest<T>(path, options, false);
      } catch {
        // Fall through to normal 401 handling.
      }
    }
  }

  if (res.status === 401) {
    throw new StarNetApiError(
      typeof data.error === 'string' ? data.error : 'يلزم تسجيل الدخول',
      401,
    );
  }

  if (res.status === 403 && data.blocked) {
    throw new StarNetApiError(
      typeof data.error === 'string' ? data.error : 'الاشتراك غير فعّال',
      403,
      true,
    );
  }

  if (!res.ok) {
    throw new StarNetApiError(
      typeof data.error === 'string' ? data.error : 'تعذر إكمال الطلب',
      res.status,
    );
  }

  return data as T;
}

async function performLogin(
  username: string,
  password: string,
  persist: boolean,
): Promise<StarNetAccount> {
  const deviceId = await getDeviceId();
  const data = await rawRequest<{
    account?: StarNetAccount;
    blocked?: boolean;
    reason?: string;
    admin?: boolean;
    agent?: boolean;
  }>(
    '/api/login',
    {
      method: 'POST',
      body: JSON.stringify({
        username: username.trim(),
        password,
        deviceId,
        deviceLabel: getDeviceLabel(),
      }),
    },
    false,
  );

  if (data.blocked) {
    throw new StarNetApiError(data.reason || 'الاشتراك غير فعّال حالياً', 403, true);
  }

  const account: StarNetAccount = data.account ?? { username: username.trim() };
  if (persist) {
    await saveCredentials(username.trim(), password);
  }
  return account;
}

export async function starnetLogin(username: string, password: string): Promise<StarNetAccount> {
  return performLogin(username, password, true);
}

export async function starnetLogout(): Promise<void> {
  try {
    await rawRequest('/api/logout', { method: 'POST', body: '{}' }, false);
  } catch {
    // Ignore logout network failures.
  }
  await clearStoredSession();
}

export async function starnetRestoreSession(): Promise<{
  loggedIn: boolean;
  account: StarNetAccount | null;
  blockedReason?: string;
}> {
  await ensureCookieLoaded();
  let networkUnreachable = false;
  try {
    const me = await rawRequest<{
      loggedIn?: boolean;
      account?: StarNetAccount;
      blocked?: boolean;
      reason?: string;
    }>('/api/me', {}, false);

    if (me.loggedIn && !me.blocked) {
      return {
        loggedIn: true,
        account: me.account ?? { username: '' },
      };
    }
    if (me.loggedIn && me.blocked) {
      return {
        loggedIn: false,
        account: null,
        blockedReason: me.reason || 'الاشتراك غير فعّال حالياً',
      };
    }
  } catch (err) {
    // A reachability failure is different from an expired session: the
    // device may still hold a valid cookie and a cached catalogue.
    networkUnreachable = err instanceof StarNetApiError && err.status === 0;
  }

  const creds = await loadCredentials();
  if (creds) {
    if (networkUnreachable) {
      // Start on the cached catalogue when the device is offline. Actions
      // that need the network still fail and say so; nothing is fabricated.
      return { loggedIn: true, account: { username: creds.username } };
    }
    try {
      const account = await performLogin(creds.username, creds.password, false);
      return { loggedIn: true, account };
    } catch (err) {
      if (err instanceof StarNetApiError && err.blocked) {
        return { loggedIn: false, account: null, blockedReason: err.message };
      }
    }
  }

  return { loggedIn: false, account: null };
}

export function buildPosterUrls(rawUrl?: string | null): {
  posterUrl?: string;
  rawPosterUrl?: string;
} {
  const clean = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!clean) return {};
  const proxied = `${getApiBase()}/api/poster?src=${encodeURIComponent(clean)}`;
  const direct = /^https?:\/\//i.test(clean) ? clean : undefined;
  return {
    posterUrl: proxied,
    rawPosterUrl: direct,
  };
}

export function toAbsoluteStreamUrl(pathOrUrl?: string | null): string {
  const clean = typeof pathOrUrl === 'string' ? pathOrUrl.trim() : '';
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  const base = getApiBase();
  return `${base}${clean.startsWith('/') ? '' : '/'}${clean}`;
}

export function isHlsUri(uri: string): boolean {
  return /\/api\/vod-hls\/|\.m3u8(\?|$)/i.test(uri);
}

function webSupportsNativeHls(): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return true;
  try {
    const video = document.createElement('video');
    return Boolean(
      video.canPlayType('application/vnd.apple.mpegurl') ||
        video.canPlayType('audio/mpegurl'),
    );
  } catch {
    return false;
  }
}

export type ResolvedPlaySources = {
  watchSource: PlayerSource;
  fallbackUris: string[];
  downloadSource?: PlayerSource;
};

export async function fetchVodCategories(): Promise<StarNetCategoryRaw[]> {
  const rows = await rawRequest<StarNetCategoryRaw[]>('/api/vod/categories');
  return Array.isArray(rows) ? rows : [];
}

export async function fetchVodStreams(): Promise<StarNetVodRaw[]> {
  const rows = await rawRequest<StarNetVodRaw[]>('/api/vod/streams');
  return Array.isArray(rows) ? rows : [];
}

export async function fetchSeriesCategories(): Promise<StarNetCategoryRaw[]> {
  const rows = await rawRequest<StarNetCategoryRaw[]>('/api/series/categories');
  return Array.isArray(rows) ? rows : [];
}

export async function fetchSeriesList(): Promise<StarNetSeriesRaw[]> {
  const rows = await rawRequest<StarNetSeriesRaw[]>('/api/series');
  return Array.isArray(rows) ? rows : [];
}

export async function fetchSeriesInfo(rawSeriesId: string): Promise<StarNetSeriesInfoRaw> {
  return rawRequest<StarNetSeriesInfoRaw>(
    `/api/series-info?id=${encodeURIComponent(rawSeriesId)}`,
  );
}

export async function fetchLibrary(): Promise<StarNetLibraryRaw> {
  return rawRequest<StarNetLibraryRaw>('/api/library');
}

export async function toggleFavoriteRemote(payload: {
  id: string;
  kind: 'movie' | 'series';
  name: string;
  img?: string;
  ext?: string;
}): Promise<StarNetLibraryRaw> {
  return rawRequest<StarNetLibraryRaw>('/api/library/favorite', {
    method: 'POST',
    body: JSON.stringify({
      id: payload.id,
      kind: payload.kind,
      name: payload.name,
      img: payload.img ?? '',
      ext: payload.ext ?? '',
    }),
  });
}

export async function saveProgressRemote(payload: {
  id: string;
  kind: 'movie' | 'episode';
  name: string;
  img?: string;
  ext?: string;
  position: number;
  duration: number;
}): Promise<void> {
  try {
    await rawRequest('/api/library/progress', {
      method: 'POST',
      body: JSON.stringify({
        id: payload.id,
        kind: payload.kind,
        name: payload.name,
        img: payload.img ?? '',
        ext: payload.ext ?? '',
        position: payload.position,
        duration: payload.duration,
      }),
    });
  } catch {
    // Non-blocking remote sync.
  }
}

export async function fetchVodInfo(
  rawId: string,
  ext = '',
): Promise<Record<string, unknown> | null> {
  // Optional enrichment endpoint: when the server exposes a single-movie
  // info call we merge its plot/rating/year; when it does not (404 or any
  // failure) the app keeps the catalogue-row fields and hides what it does
  // not have. Nothing is invented here.
  try {
    return await rawRequest<Record<string, unknown>>(
      `/api/vod-info?id=${encodeURIComponent(rawId)}&ext=${encodeURIComponent(ext)}`,
    );
  } catch {
    return null;
  }
}

export async function resolvePlaySources(
  kind: 'movie' | 'episode',
  rawId: string,
  ext = '',
): Promise<ResolvedPlaySources | null> {
  const play = await rawRequest<StarNetPlayRaw>(
    `/api/play?kind=${kind}&id=${encodeURIComponent(rawId)}&ext=${encodeURIComponent(ext)}`,
  );

  const remuxUri = toAbsoluteStreamUrl(play.remux);
  const urlUri = toAbsoluteStreamUrl(play.url);
  const directUri = toAbsoluteStreamUrl(play.direct);
  const authHeaders = getAuthHeaders();

  const ordered: string[] = [];
  const pushUnique = (candidate: string) => {
    if (candidate && !ordered.includes(candidate)) {
      ordered.push(candidate);
    }
  };

  const nativeHlsOk = webSupportsNativeHls();
  if (Platform.OS === 'web' && !nativeHlsOk) {
    // Prefer progressive / fMP4 streams first on browsers without native HLS.
    for (const candidate of [remuxUri, urlUri, directUri]) {
      if (candidate && !isHlsUri(candidate)) pushUnique(candidate);
    }
  }

  pushUnique(remuxUri);
  if (remuxUri && /\/api\/(remux|vod-hls)\//i.test(remuxUri) && !remuxUri.includes('aac=1')) {
    pushUnique(remuxUri.includes('?') ? `${remuxUri}&aac=1` : `${remuxUri}?aac=1`);
  }
  pushUnique(urlUri);
  pushUnique(directUri);

  if (ordered.length === 0) return null;

  const primary = ordered[0];
  const contentType: PlayerContentType = isHlsUri(primary) ? 'hls' : 'auto';
  const primaryNeedsCookies = primary.startsWith(getApiBase());

  const watchSource: PlayerSource = {
    uri: primary,
    contentType,
    headers: primaryNeedsCookies ? authHeaders : undefined,
  };

  const downloadableCandidate = [urlUri, directUri].find(
    (candidate) => candidate && !isHlsUri(candidate),
  );
  const downloadSource: PlayerSource | undefined = downloadableCandidate
    ? {
        uri: downloadableCandidate,
        contentType: 'progressive',
        headers: downloadableCandidate.startsWith(getApiBase()) ? authHeaders : undefined,
      }
    : undefined;

  return {
    watchSource,
    fallbackUris: ordered.slice(1),
    downloadSource,
  };
}
