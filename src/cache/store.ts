import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Small persistent cache layer shared by the catalogue, series details and
 * API responses.
 *
 * Records live under `cine.cache.v1.*` only, so cache cleanup can never
 * touch downloads (`cine.downloads.*`), playback progress (`cine.progress.*`),
 * the language choice or the StarNet session. Each record carries a fresh
 * window (`expiresAt`) and a hard stale limit (`maxAgeAt`): inside the fresh
 * window it is served without a request, between the two it is served as a
 * fallback when the network fails, and past the hard limit it is discarded.
 */
export type CacheRecord<T> = {
  key: string;
  value: T;
  savedAt: number;
  expiresAt: number;
  maxAgeAt: number;
};

export const CACHE_PREFIX = 'cine.cache.v1.';
export const CACHE_TTL = {
  catalogue: 3 * 60 * 60 * 1000,
  catalogueMaxAge: 7 * 24 * 60 * 60 * 1000,
  series: 24 * 60 * 60 * 1000,
  seriesMaxAge: 30 * 24 * 60 * 60 * 1000,
  search: 6 * 60 * 60 * 1000,
  searchMaxAge: 3 * 24 * 60 * 60 * 1000,
} as const;

const memory = new Map<string, CacheRecord<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

export function cacheStorageKey(key: string): string {
  return `${CACHE_PREFIX}${key}`;
}

function isRecord(value: unknown): value is CacheRecord<unknown> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<CacheRecord<unknown>>;
  return (
    typeof record.savedAt === 'number' &&
    typeof record.expiresAt === 'number' &&
    typeof record.maxAgeAt === 'number'
  );
}

export async function readCacheRecord<T>(key: string): Promise<CacheRecord<T> | null> {
  const mem = memory.get(key);
  if (mem) return mem as CacheRecord<T>;
  try {
    const raw = await AsyncStorage.getItem(cacheStorageKey(key));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) return null;
    const record = { ...parsed, key } as CacheRecord<T>;
    memory.set(key, record as CacheRecord<unknown>);
    return record;
  } catch {
    return null;
  }
}

/** Memory-only read for callers that already hydrated the cache at boot. */
export function peekCacheRecord<T>(key: string): CacheRecord<T> | null {
  return (memory.get(key) as CacheRecord<T> | undefined) ?? null;
}

export async function writeCacheRecord<T>(
  key: string,
  value: T,
  ttlMs: number,
  maxAgeMs: number,
): Promise<void> {
  const now = Date.now();
  const record: CacheRecord<T> = {
    key,
    value,
    savedAt: now,
    expiresAt: now + ttlMs,
    maxAgeAt: now + Math.max(maxAgeMs, ttlMs),
  };
  memory.set(key, record as CacheRecord<unknown>);
  try {
    await AsyncStorage.setItem(cacheStorageKey(key), JSON.stringify(record));
  } catch {
    // The memory copy still serves this session; persistence is best-effort.
  }
}

export async function deleteCacheRecord(key: string): Promise<void> {
  memory.delete(key);
  try {
    await AsyncStorage.removeItem(cacheStorageKey(key));
  } catch {
    // Best-effort.
  }
}

function isExpired(record: CacheRecord<unknown>, now: number): boolean {
  return now >= record.maxAgeAt;
}

/**
 * Returns a fresh cached value when one exists, otherwise runs `fetcher`
 * once (concurrent callers share the same promise). On failure, a value
 * inside its stale window is returned instead of an error.
 */
export async function fetchWithCache<T>(options: {
  key: string;
  ttlMs: number;
  maxAgeMs: number;
  fetcher: () => Promise<T>;
  /** Disable the stale fallback for data that must always be live. */
  allowStaleOnError?: boolean;
  /** Skip the fresh-window check and ask the network now. */
  force?: boolean;
}): Promise<{ value: T; fromCache: boolean; stale: boolean }> {
  const { key, ttlMs, maxAgeMs, fetcher, allowStaleOnError = true, force = false } = options;
  const existing = await readCacheRecord<T>(key);
  const now = Date.now();

  if (!force && existing && !isExpired(existing, now) && now < existing.expiresAt) {
    return { value: existing.value, fromCache: true, stale: false };
  }

  const pending = inflight.get(key);
  if (pending) {
    return (await pending) as { value: T; fromCache: boolean; stale: boolean };
  }

  const promise = (async () => {
    try {
      const value = await fetcher();
      await writeCacheRecord(key, value, ttlMs, maxAgeMs);
      return { value, fromCache: false, stale: false };
    } catch (error) {
      if (allowStaleOnError && existing && !isExpired(existing, Date.now())) {
        return { value: existing.value, fromCache: true, stale: true };
      }
      throw error;
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  return promise;
}

/** Every string currently inside the cache namespace, for the cache manager. */
export async function listCacheKeys(): Promise<string[]> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    return keys.filter((key) => key.startsWith(CACHE_PREFIX));
  } catch {
    return [];
  }
}

/**
 * Loads one namespace into memory at boot so a screen can paint from cache
 * synchronously, without waiting for a storage read.
 */
export async function hydrateCacheNamespace(prefix: string): Promise<number> {
  try {
    const all = await AsyncStorage.getAllKeys();
    const keys = all.filter((key) => key.startsWith(`${CACHE_PREFIX}${prefix}`));
    if (keys.length === 0) return 0;
    const pairs = await AsyncStorage.multiGet(keys);
    let loaded = 0;
    for (const [storageKey, raw] of pairs) {
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (!isRecord(parsed)) continue;
        const shortKey = storageKey.slice(CACHE_PREFIX.length);
        memory.set(shortKey, { ...parsed, key: shortKey } as CacheRecord<unknown>);
        loaded += 1;
      } catch {
        // Skip a corrupt record and keep the rest.
      }
    }
    return loaded;
  } catch {
    return 0;
  }
}

export async function cacheStorageBytes(): Promise<number> {
  try {
    const keys = await listCacheKeys();
    if (keys.length === 0) return 0;
    const pairs = await AsyncStorage.multiGet(keys);
    let bytes = 0;
    for (const [, raw] of pairs) {
      if (raw) bytes += raw.length;
    }
    return bytes;
  } catch {
    return 0;
  }
}

/**
 * Keeps the newest `maxEntries` records in one namespace and removes the rest.
 * Used for per-series details so heavy browsing cannot grow storage forever.
 */
export async function trimCacheNamespace(prefix: string, maxEntries: number): Promise<number> {
  if (maxEntries <= 0) return 0;
  try {
    const all = await AsyncStorage.getAllKeys();
    const keys = all.filter((key) => key.startsWith(`${CACHE_PREFIX}${prefix}`));
    if (keys.length <= maxEntries) return 0;
    const pairs = await AsyncStorage.multiGet(keys);
    const entries: { storageKey: string; savedAt: number }[] = [];
    for (const [storageKey, raw] of pairs) {
      let savedAt = 0;
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<CacheRecord<unknown>>;
          if (typeof parsed.savedAt === 'number') savedAt = parsed.savedAt;
        } catch {
          // A corrupt record sorts to the oldest end.
        }
      }
      entries.push({ storageKey, savedAt });
    }
    entries.sort((a, b) => b.savedAt - a.savedAt);
    const remove = entries.slice(maxEntries).map((entry) => entry.storageKey);
    if (remove.length === 0) return 0;
    await AsyncStorage.multiRemove(remove);
    for (const storageKey of remove) {
      memory.delete(storageKey.slice(CACHE_PREFIX.length));
    }
    return remove.length;
  } catch {
    return 0;
  }
}

/**
 * Removes cache records only. Downloads, watch progress, history, the
 * language choice and the session live under other prefixes and are kept.
 */
export async function clearAllCacheRecords(): Promise<number> {
  const keys = await listCacheKeys();
  memory.clear();
  if (keys.length === 0) return 0;
  try {
    await AsyncStorage.multiRemove(keys);
  } catch {
    // Best-effort; individual records also expire on their own.
  }
  return keys.length;
}
