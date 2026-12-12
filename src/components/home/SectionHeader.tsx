import { StyleSheet, Text, View } from 'react-native';

import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { useLanguage } from '@/i18n/LanguageProvider';
import { FocusPressable } from '@/components/FocusPressable';
import { useResponsive } from '@/theme/responsive';
import { colors, spacing, typography } from '@/theme/tokens';

type Props = {
  title: string;
  onSeeAll?: () => void;
};

export function SectionHeader({ title, onSeeAll }: Props) {
  const { t, isRTL } = useLanguage();
  const { sectionTitleSize } = useResponsive();
  return (
    <View style={styles.row}>
      <Text style={[styles.title, { fontSize: sectionTitleSize }]}>{title}</Text>
      {onSeeAll && (
        <FocusPressable
          accessibilityRole="button"
          accessibilityLabel={t('seeAllLabel', { title })}
          onPress={onSeeAll}
          hitSlop={8}
          style={({ pressed }) => [styles.seeAll, pressed && styles.pressed]}>
          <Text style={styles.seeAllText}>{t('seeAll')}</Text>
          {isRTL ? (
            <ChevronLeftIcon color={colors.accentText} size={16} />
          ) : (
            <ChevronRightIcon color={colors.accentText} size={16} />
          )}
        </FocusPressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 32,
    paddingHorizontal: spacing.xs,
  },
  seeAllText: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.accentText,
  },
  pressed: {
    opacity: 0.55,
  },
});
