import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { FocusPressable } from '@/components/FocusPressable';
import type { Genre } from '@/data/libraryMock';
import { useLanguage } from '@/i18n/LanguageProvider';
import { colors, radii, spacing } from '@/theme/tokens';

export function GenreSection({ genres }: { genres: Genre[] }) {
  const { t, genreName } = useLanguage();
  return (
    <View style={styles.grid}>
      {genres.map((genre) => (
        <FocusPressable
          key={genre.slug}
          accessibilityRole="button"
          accessibilityLabel={t('browseGenre', { genre: genreName(genre.name) })}
          onPress={() => router.push({ pathname: '/genre/[slug]', params: { slug: genre.slug } })}
          style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
          <Text style={styles.chipText}>{genreName(genre.name)}</Text>
        </FocusPressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.capsule,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.6,
  },
});
