import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';
import { useSyncExternalStore } from 'react';

/**
 * Connectivity detection for Offline Mode.
 *
 * A connected Wi-Fi or cell network does not mean internet access exists, so
 * the state is validated in two steps:
 *
 * 1. `expo-network` reports `isInternetReachable`. An explicit `false` is the
 *    strongest offline signal; `true` is trusted directly.
 * 2. When reachability is undetermined (undefined) but the device claims a
 *    connection, a lightweight real reachability probe decides: a small HEAD
 *    request with a 4 second timeout.
 *
 * Unstable links must not flap the whole app between modes, so a change is
 * only applied after it survives a second confirming probe
 * (CONFIRM_DELAY_MS later). Until then the previous stable state stays.
 */

/** How long a changed reading must hold before it becomes the stable state. */
const CONFIRM_DELAY_MS = 3000;
/** Real reachability probe timeout. */
const PROBE_TIMEOUT_MS = 4000;
/** Periodic re-probe while a device sits online (catches silent drops). */
const ONLINE_REPROBE_MS = 15000;

type Listener = () => void;
const listeners = new Set<Listener>();

let stableOnline = true;
let pendingOnline: boolean | null = null;
let confirmTimer: ReturnType<typeof setTimeout> | null = null;
let reprobeTimer: ReturnType<typeof setTimeout> | null = null;
let started = false;

function emit() {
  for (const listener of listeners) listener();
}

async function rawProbe(): Promise<boolean | null> {
  try {
    const state = await getNetworkStateAsync();
    if (state.isInternetReachable === false) return false;
    if (state.isInternetReachable === true) return true;
    if (state.isConnected === false) return false;
  } catch {
    return null;
  }
  // Reachability undetermined: validate actual internet with a real request.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    const response = await fetch('https://www.gstatic.com/generate_204', {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    return response.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function probeAndDebounce() {
  const result = await rawProbe();
  if (result === null) return; // sensor unavailable: keep the stable state
  if (result === stableOnline) {
    pendingOnline = null;
    if (confirmTimer) {
      clearTimeout(confirmTimer);
      confirmTimer = null;
    }
    return;
  }
  if (pendingOnline === result) {
    // The changed reading survived the confirmation delay: apply it.
    pendingOnline = null;
    stableOnline = result;
    emit();
    return;
  }
  pendingOnline = result;
  if (confirmTimer) clearTimeout(confirmTimer);
  confirmTimer = setTimeout(() => {
    confirmTimer = null;
    void probeAndDebounce();
  }, CONFIRM_DELAY_MS);
}

function probeNow() {
  void probeAndDebounce();
}

/** Idempotent boot: listener + periodic online re-probe. */
export function startConnectivityMonitoring() {
  if (started) return;
  started = true;
  addNetworkStateListener(() => probeNow());
  const scheduleReprobe = () => {
    if (reprobeTimer) clearTimeout(reprobeTimer);
    reprobeTimer = setTimeout(() => {
      reprobeTimer = null;
      probeNow();
      scheduleReprobe();
    }, ONLINE_REPROBE_MS);
  };
  scheduleReprobe();
  probeNow();
}

export function subscribeConnectivity(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getConnectivitySnapshot(): boolean {
  return stableOnline;
}

/** True while the device has no validated internet access. */
export function useConnectivity(): boolean {
  return useSyncExternalStore(subscribeConnectivity, getConnectivitySnapshot, getConnectivitySnapshot);
}
