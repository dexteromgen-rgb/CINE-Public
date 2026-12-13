import { Platform } from 'react-native';

import * as Haptics from 'expo-haptics';

/**
 * Tab navigation feedback. A subtle selection tick, native touch devices
 * only: no-op on web, desktop and TV. Failures are swallowed so haptics can
 * never block or break navigation.
 */
export function tabSelectionHaptic(): void {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  if (Platform.isTV) return;
  try {
    void Haptics.selectionAsync().catch(() => undefined);
  } catch {
    // Ignore: haptic feedback is best-effort decoration.
  }
}
