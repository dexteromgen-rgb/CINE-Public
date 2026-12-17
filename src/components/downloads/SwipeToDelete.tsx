import { I18nManager, PanResponder, StyleSheet, Text, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import { FocusPressable } from '@/components/FocusPressable';
import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, radii } from '@/theme/tokens';

/**
 * Swipe-to-delete wrapper for downloads (episodes and movies).
 *
 * Built on the plain React Native Animated + PanResponder APIs on purpose:
 * the earlier ReanimatedSwipeable deep import was the prime crash suspect
 * when the Downloads tab opened on Android, and this implementation needs no
 * external gesture/reanimated runtime at all.
 *
 * A swipe toward the screen edge reveals a single destructive action that
 * runs the real removal (with its confirmation in the caller). The action
 * always sits on the trailing side, so it behaves the same in RTL and LTR.
 */
const ACTION_WIDTH = 88;
const OPEN_OFFSET = ACTION_WIDTH;
const OPEN_THRESHOLD = 44;

export function SwipeToDelete({
  children,
  onConfirm,
  label,
}: {
  children: React.ReactNode;
  /** Runs when the revealed delete action is pressed (caller confirms). */
  onConfirm: () => void;
  /** Accessible label of the revealed action (defaults to Remove). */
  label?: string;
}) {
  const { t } = useLanguage();
  const isRTL = I18nManager.getConstants().isRTL;
  // LTR: the row slides left (negative x) to reveal the action on the right.
  // RTL: the row slides right (positive x) to reveal it on the left.
  const translateX = useRef(new Animated.Value(0)).current;
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, gesture) =>
        Math.abs(gesture.dx) > 8 && Math.abs(gesture.dy) < 24,
      onPanResponderMove: (_e, gesture) => {
        const clamped = isRTL
          ? Math.max(0, Math.min(OPEN_OFFSET, gesture.dx))
          : Math.max(-OPEN_OFFSET, Math.min(0, gesture.dx));
        translateX.setValue(clamped);
      },
      onPanResponderRelease: (_e, gesture) => {
        const shouldOpen = isRTL
          ? gesture.dx > OPEN_THRESHOLD
          : gesture.dx < -OPEN_THRESHOLD;
        Animated.spring(translateX, {
          toValue: shouldOpen ? (isRTL ? OPEN_OFFSET : -OPEN_OFFSET) : 0,
          useNativeDriver: true,
          bounciness: 0,
        }).start();
        openRef.current = shouldOpen;
        setOpen(shouldOpen);
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateX, {
          toValue: openRef.current ? (isRTL ? OPEN_OFFSET : -OPEN_OFFSET) : 0,
          useNativeDriver: true,
          bounciness: 0,
        }).start();
      },
    }),
  ).current;

  const close = () => {
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 0,
    }).start();
    openRef.current = false;
    setOpen(false);
  };

  const action = (
    <View
      pointerEvents={open ? 'auto' : 'none'}
      style={[styles.actionWrap, isRTL ? styles.actionLead : styles.actionTrail]}>
      <FocusPressable
        accessibilityRole="button"
        accessibilityLabel={label ?? t('remove')}
        onPress={() => {
          close();
          onConfirm();
        }}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <DownloadIcon name="trash" color="#FFFFFF" size={18} />
        <Text style={styles.actionText}>{t('remove')}</Text>
      </FocusPressable>
    </View>
  );

  return (
    <View style={styles.wrap}>
      {action}
      <Animated.View
        {...panResponder.panHandlers}
        style={{ transform: [{ translateX }] }}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    borderRadius: radii.md,
  },
  actionWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
  },
  // Explicit left/right: logical sides flip under RTL, so the action must be
  // pinned to the trailing edge physically, not logically.
  actionTrail: {
    right: 0,
  },
  actionLead: {
    left: 0,
  },
  action: {
    width: ACTION_WIDTH,
    height: '96%',
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginVertical: 4,
  },
  actionText: { fontSize: 12, color: colors.textPrimary, fontWeight: '600' },
  pressed: { opacity: 0.7 },
});
