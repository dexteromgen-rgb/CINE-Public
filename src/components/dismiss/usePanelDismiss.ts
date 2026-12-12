import { useEffect, useMemo, useState } from 'react';
import { BackHandler, PanResponder, Platform } from 'react-native';

/**
 * Shared dismissal behaviour for panels, sheets and menus (2026-12-12).
 *
 * A surface is dismissed by tapping outside (the owner of the surface renders
 * the backdrop), by the Android and Android TV Back button, by Escape on web
 * and desktop, and by a downward swipe on its handle or header. Content inside
 * the panel never starts a swipe, so selecting a track or a filter cannot
 * close it by accident.
 */

const isWeb = Platform.OS === 'web';

/** Android / TV hardware Back plus Escape on web. */
export function useDismissOnBack(active: boolean, onDismiss: () => void): void {
  useEffect(() => {
    if (!active) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onDismiss();
      return true;
    });
    let removeKey: (() => void) | undefined;
    if (isWeb && typeof window !== 'undefined') {
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') onDismiss();
      };
      window.addEventListener('keydown', onKey);
      removeKey = () => window.removeEventListener('keydown', onKey);
    }
    return () => {
      subscription.remove();
      removeKey?.();
    };
  }, [active, onDismiss]);
}

/**
 * Swipe-down dismissal. Spread the handlers on the grab handle or the header
 * only: a list that scrolls must not close the sheet. The offset follows the
 * finger directly, so no animation runs and the result is the same with
 * reduce motion on.
 */
export function useSwipeDownDismiss(
  onDismiss: () => void,
  options?: { threshold?: number; enabled?: boolean },
): {
  dragY: number;
  panHandlers: ReturnType<typeof PanResponder.create>['panHandlers'];
} {
  const threshold = options?.threshold ?? 64;
  const enabled = options?.enabled ?? true;
  const [dragY, setDragY] = useState(0);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          enabled && gesture.dy > 8 && gesture.dy > Math.abs(gesture.dx),
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          enabled && gesture.dy > 8 && gesture.dy > Math.abs(gesture.dx),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_event, gesture) => setDragY(Math.max(0, gesture.dy)),
        onPanResponderRelease: (_event, gesture) => {
          setDragY(0);
          if (gesture.dy > threshold || gesture.vy > 0.6) onDismiss();
        },
        onPanResponderTerminate: () => setDragY(0),
      }),
    [enabled, onDismiss, threshold],
  );

  return { dragY, panHandlers: responder.panHandlers };
}
