import { StyleSheet, Text, View } from 'react-native';
// The classic Swipeable was removed in gesture-handler 3.x; the reanimated
// implementation is only exported from its component path.

import Swipeable from 'react-native-gesture-handler/lib/module/components/ReanimatedSwipeable';

import { FocusPressable } from '@/components/FocusPressable';
import { DownloadIcon } from '@/components/downloads/DownloadIcons';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, radii } from '@/theme/tokens';

/**
 * Swipe-to-delete wrapper for downloads (episodes and movies).
 *
 * A leftward swipe reveals a single destructive action that runs the real
 * removal (with its confirmation in the caller). The swipe works from the
 * correct edge for RTL and LTR: the action row always opens on the trailing
 * side, so "swipe left to delete" behaves the same in both layouts.
 */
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

  const renderActions = () => (
    <View style={styles.actionWrap}>
      <FocusPressable
        accessibilityRole="button"
        accessibilityLabel={label ?? t('remove')}
        onPress={onConfirm}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <DownloadIcon name="trash" color="#FFFFFF" size={18} />
        <Text style={styles.actionText}>{t('remove')}</Text>
      </FocusPressable>
    </View>
  );

  return (
    <Swipeable
      renderRightActions={renderActions}
      renderLeftActions={renderActions}
      overshootRight={false}
      overshootLeft={false}
      friction={1.6}>
      {children}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  actionWrap: {
    width: 88,
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  action: {
    flex: 1,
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
