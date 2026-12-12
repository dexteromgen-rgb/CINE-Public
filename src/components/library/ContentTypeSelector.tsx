import { StyleSheet, Text, View } from 'react-native';

import { useLanguage } from '@/i18n/LanguageProvider';
import type { TranslationKey } from '@/i18n/translations';
import { FocusPressable } from '@/components/FocusPressable';
import { colors, radii, spacing } from '@/theme/tokens';

export type ContentTypeFilter = 'all' | 'movie' | 'tv';

const OPTIONS: { value: ContentTypeFilter; labelKey: TranslationKey }[] = [
  { value: 'all', labelKey: 'all' },
  { value: 'movie', labelKey: 'movies' },
  { value: 'tv', labelKey: 'tvShows' },
];

type Props = {
  value: ContentTypeFilter;
  onChange: (value: ContentTypeFilter) => void;
};

export function ContentTypeSelector({ value, onChange }: Props) {
  const { t } = useLanguage();
  return (
    <View style={styles.selector} accessibilityRole="tablist">
      {OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <FocusPressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={t(option.labelKey)}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.item, selected && styles.itemSelected]}>
            <Text style={[styles.text, selected && styles.textSelected]}>{t(option.labelKey)}</Text>
          </FocusPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  selector: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    padding: 4,
    borderRadius: radii.capsule,
    backgroundColor: colors.surface,
  },
  item: {
    minHeight: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemSelected: {
    backgroundColor: colors.surfaceElevated,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  textSelected: {
    color: colors.textPrimary,
  },
});
