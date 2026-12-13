import { useEffect, useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { isTVDevice } from '@/theme/responsive';
import { colors } from '@/theme/tokens';

/**
 * Pressable with a visible keyboard/remote focus state (tablet & TV
 * phase). The grey outline + slight scale appears only for keyboard or
 * remote focus: on web it is gated by input modality (Tab/arrows vs
 * pointer), so mouse clicks and touch never show a ring, per the owner's
 * no-visible-focus-ring rule for touch. On native, focus events come from
 * a remote, keyboard or accessibility focus, all of which should show it.
 *
 * The style/children callbacks receive { pressed, focused }.
 */

export type FocusPressableState = { pressed: boolean; focused: boolean; hovered: boolean };

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle> | ((state: FocusPressableState) => StyleProp<ViewStyle>);
  children?: ReactNode | ((state: FocusPressableState) => ReactNode);
  /** Scale applied while focused. Use 1 for full-width rows. */
  focusScale?: number;
  /** Disable the grey focus ring (e.g. player transport buttons). */
  focusRing?: boolean;
  /**
   * Request initial remote focus (hasTVPreferredFocus). Only forwarded on
   * native; stock RN types do not declare it on Pressable, and web would
   * leak it to the DOM.
   */
  tvPreferredFocus?: boolean;
  /** Web-only hover elevation (desktop poster cards). */
  hoverLift?: boolean;
};

// Web input modality, shared across instances: keyboard navigation turns
// the ring on, pointer use turns it off.
let keyboardModality = false;
const modalityListeners = new Set<(value: boolean) => void>();

function setKeyboardModality(value: boolean) {
  if (keyboardModality === value) return;
  keyboardModality = value;
  modalityListeners.forEach((listener) => listener(value));
}

let modalityInstalled = false;
function installModalityTracking() {
  if (modalityInstalled || Platform.OS !== 'web' || typeof window === 'undefined') return;
  modalityInstalled = true;
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab' || event.key.startsWith('Arrow')) setKeyboardModality(true);
  });
  window.addEventListener('pointerdown', () => setKeyboardModality(false));
}

export function FocusPressable({
  style,
  children,
  focusScale = 1.03,
  focusRing = true,
  tvPreferredFocus,
  hoverLift,
  onFocus,
  onBlur,
  onHoverIn,
  onHoverOut,
  ...props
}: Props) {
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [keyboard, setKeyboard] = useState(keyboardModality);

  useEffect(() => {
    installModalityTracking();
    modalityListeners.add(setKeyboard);
    return () => {
      modalityListeners.delete(setKeyboard);
    };
  }, []);

  const showRing = focusRing && focused && (Platform.OS !== 'web' || keyboard || isTVDevice);
  const state: FocusPressableState = { pressed: false, focused: showRing, hovered };

  const tvProps =
    tvPreferredFocus && Platform.OS !== 'web'
      ? ({ hasTVPreferredFocus: true } as Record<string, unknown>)
      : null;

  return (
    <Pressable
      {...props}
      {...tvProps}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onHoverIn={(event) => {
        setHovered(true);
        onHoverIn?.(event);
      }}
      onHoverOut={(event) => {
        setHovered(false);
        onHoverOut?.(event);
      }}
      style={(pressState) => {
        const base =
          typeof style === 'function'
            ? style({ pressed: pressState.pressed, focused: showRing, hovered })
            : style;
        return [
          base,
          hoverLift &&
            Platform.OS === 'web' &&
            ({
              transitionProperty: 'transform, box-shadow',
              transitionDuration: '220ms',
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              transform: hovered ? [{ translateY: -4 }, { scale: 1.02 }] : [{ translateY: 0 }, { scale: 1 }],
            } as ViewStyle),
          showRing && {
            outlineWidth: isTVDevice ? 3 : 2,
            outlineColor: colors.accent,
            outlineStyle: 'solid',
            outlineOffset: 2,
            transform: [{ scale: focusScale }],
            zIndex: 1,
          },
        ];
      }}>
      {typeof children === 'function'
        ? (pressState) => children({ pressed: pressState.pressed, focused: state.focused, hovered })
        : children}
    </Pressable>
  );
}
